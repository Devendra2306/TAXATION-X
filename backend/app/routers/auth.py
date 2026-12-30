from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from datetime import timedelta
import jwt
import logging
import requests
import secrets
from cachecontrol import CacheControl
from google.auth.exceptions import GoogleAuthError, TransportError
from google.oauth2 import id_token as google_id_token
from google.auth.transport import requests as google_requests

from .. import models, schemas
from ..database import get_db
from ..core import security
from ..config import settings

logger = logging.getLogger(__name__)

# Reuse Google's public certificates for the lifetime set by its HTTP cache headers.
_google_request_adapter = google_requests.Request(session=CacheControl(requests.Session()))
_GOOGLE_CLOCK_SKEW_SECONDS = 10
_GOOGLE_VERIFICATION_REASONS = (
    ("Token used too early", "issued_in_future"),
    ("Token expired", "expired"),
    ("Token has wrong audience", "audience_mismatch"),
    ("Wrong issuer", "issuer_mismatch"),
    ("Certificate for key id", "unknown_signing_key"),
    ("Could not verify token signature", "invalid_signature"),
)

router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

# Rate limiter (imported from main_limiter to avoid circular imports)
from ..main_limiter import limiter


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8)


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _find_user_by_email(db: Session, email: str) -> models.User | None:
    normalized = _normalize_email(email)
    return db.query(models.User).filter(func.lower(models.User.email) == normalized).first()


def _record_audit(db: Session, user_id: int | None, action: str, detail: str = "", ip: str | None = None) -> None:
    try:
        db.add(models.AuditLog(user_id=user_id, action=action, resource="auth", detail=detail, ip_address=ip))
        db.commit()
    except Exception:
        db.rollback()


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=_normalize_email(email))
        token_version = payload.get("tv")
    except jwt.InvalidTokenError:
        raise credentials_exception

    user = _find_user_by_email(db, token_data.email)
    if user is None:
        raise credentials_exception
    if token_version is not None and token_version != getattr(user, "token_version", 1):
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated.",
        )
    return user


def get_optional_current_user(token: str = Depends(oauth2_scheme_optional), db: Session = Depends(get_db)):
    """
    Returns the authenticated user if a valid Bearer token is provided, or None if guest/unauthenticated.
    """
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            return None
        user = _find_user_by_email(db, email)
        token_version = payload.get("tv")
        if not user or not user.is_active:
            return None
        if token_version is not None and token_version != getattr(user, "token_version", 1):
            return None
        return user
    except Exception:
        return None


@router.post("/register", response_model=schemas.UserRegisterOut)
@limiter.limit("3/minute")
def register_user(request: Request, user: schemas.UserCreate, db: Session = Depends(get_db)):
    if len(user.password) < 8 or len(user.password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Use at least 8 characters and at most 72 UTF-8 bytes for your password.")

    cleaned_name = user.full_name.strip() if user.full_name is not None else None
    if user.full_name is not None and len(cleaned_name) < 2:
        raise HTTPException(status_code=422, detail="Please enter your full name (at least 2 characters).")

    normalized_email = _normalize_email(str(user.email))
    db_user = _find_user_by_email(db, normalized_email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = security.get_password_hash(user.password)
    new_user = models.User(
        email=normalized_email,
        full_name=cleaned_name,
        hashed_password=hashed_password,
        auth_provider="email",
        email_verified=False,
        token_version=1,
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email already registered")

    _record_audit(db, new_user.id, "auth.register", "email signup")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": new_user.email, "tv": new_user.token_version},
        expires_delta=access_token_expires,
    )
    return {
        "id": new_user.id,
        "email": new_user.email,
        "full_name": new_user.full_name,
        "is_active": new_user.is_active,
        "created_at": new_user.created_at,
        "access_token": access_token,
        "token_type": "bearer",
        "user": new_user,
    }


@router.post("/login", response_model=schemas.Token)
@limiter.limit("5/minute")
def login_for_access_token(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    normalized_email = _normalize_email(form_data.username)
    user = _find_user_by_email(db, normalized_email)
    if not user:
        security.verify_dummy_password(form_data.password)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not security.verify_password(form_data.password, user.hashed_password) or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user.email, "tv": getattr(user, "token_version", 1)},
        expires_delta=access_token_expires,
    )
    _record_audit(db, user.id, "auth.login", "email login")
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.get("/google/config")
def get_google_oauth_config():
    """Returns non-secret Google Identity Services OAuth client configuration."""
    cid = (settings.GOOGLE_CLIENT_ID or "").strip()
    is_valid = bool(cid and "REPLACE_ME" not in cid)
    return {"enabled": is_valid, "client_id": cid if is_valid else None}


@router.post("/google", response_model=schemas.Token)
@limiter.limit("10/minute")
def google_login(request: Request, auth_data: schemas.GoogleAuthRequest, db: Session = Depends(get_db)):
    """
    Verifies a Google Identity Services ID token server-side before trusting user data.
    If an unverified password stub existed for the same email, replaces the password hash
    on verified Google claim to prevent pre-account takeover.
    """
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured on the server.",
        )
    try:
        decoded_token = google_id_token.verify_oauth2_token(
            auth_data.id_token,
            _google_request_adapter,
            audience=settings.GOOGLE_CLIENT_ID,
            clock_skew_in_seconds=_GOOGLE_CLOCK_SKEW_SECONDS,
        )
    except TransportError:
        logger.warning("Unable to fetch Google sign-in verification keys")
        raise HTTPException(status_code=503, detail="Google sign-in is temporarily unavailable.")
    except (ValueError, GoogleAuthError) as error:
        # Verification exceptions can contain token claims. Log only a fixed reason.
        message = str(error)
        reason = next(
            (reason for prefix, reason in _GOOGLE_VERIFICATION_REASONS if message.startswith(prefix)),
            "invalid_token",
        )
        logger.info("Google ID token verification failed (%s)", reason)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Google authentication token. Please try again.",
        )

    subject = decoded_token.get("sub")
    email = decoded_token.get("email")
    if not isinstance(subject, str) or not 1 <= len(subject) <= 255:
        raise HTTPException(status_code=401, detail="Google authentication token has no valid account ID.")
    if (
        decoded_token.get("iss") not in {"accounts.google.com", "https://accounts.google.com"}
        or not isinstance(email, str)
        or not email.strip()
        or decoded_token.get("email_verified") is not True
    ):
        raise HTTPException(status_code=401, detail="Google sign-in requires a verified Google account email.")

    identity = db.get(models.GoogleIdentity, subject)
    if identity is None:
        normalized_email = _normalize_email(email)
        user = _find_user_by_email(db, normalized_email)
        claimed_name = decoded_token.get("name")
        full_name = claimed_name.strip() if isinstance(claimed_name, str) else ""
        if user is None:
            user = models.User(
                email=normalized_email,
                full_name=full_name or "Google User",
                hashed_password=security.get_password_hash(secrets.token_urlsafe(32)),
                auth_provider="google",
                email_verified=True,
                token_version=1,
            )
        else:
            if not user.is_active:
                raise HTTPException(status_code=401, detail="Account is deactivated.")
            # Match existing accounts only when Google is authoritative for the address.
            google_manages_email = normalized_email.endswith("@gmail.com") or bool(decoded_token.get("hd"))
            already_linked = db.query(models.GoogleIdentity).filter_by(user_id=user.id).first()
            if not google_manages_email or already_linked:
                raise HTTPException(
                    status_code=409,
                    detail="This email already belongs to an account. Use your original sign-in method or contact support.",
                )
            if not user.email_verified and user.auth_provider == "email":
                user.hashed_password = security.get_password_hash(secrets.token_urlsafe(32))
                user.auth_provider = "google"
                user.token_version = (user.token_version or 1) + 1
                user.full_name = user.full_name or full_name or "Google User"

        identity = models.GoogleIdentity(subject=subject, user=user)
        db.add(identity)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            identity = db.get(models.GoogleIdentity, subject)
            if identity is None:
                raise HTTPException(status_code=409, detail="The account changed during sign-in. Please try again.")

    user = identity.user
    if not user.is_active:
        raise HTTPException(status_code=401, detail="Account is deactivated.")
    if not user.email_verified:
        user.email_verified = True
        db.commit()

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user.email, "tv": getattr(user, "token_version", 1)},
        expires_delta=access_token_expires,
    )
    _record_audit(db, user.id, "auth.google_login", "google identity services")
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.post("/logout")
def logout_user(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.token_version = (getattr(current_user, "token_version", 1) or 1) + 1
    db.commit()
    _record_audit(db, current_user.id, "auth.logout", "token revoked")
    return {"message": "Logged out successfully"}


@router.post("/change-password", response_model=schemas.Token)
def change_password(
    payload: ChangePasswordRequest,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if len(payload.new_password) < 8 or len(payload.new_password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Use at least 8 characters and at most 72 UTF-8 bytes for your new password.")
    if not security.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=401, detail="Current password is incorrect.")

    current_user.hashed_password = security.get_password_hash(payload.new_password)
    current_user.token_version = (getattr(current_user, "token_version", 1) or 1) + 1
    db.commit()
    db.refresh(current_user)
    _record_audit(db, current_user.id, "auth.change_password", "password updated")

    access_token = security.create_access_token(
        data={"sub": current_user.email, "tv": current_user.token_version},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    return {"access_token": access_token, "token_type": "bearer", "user": current_user}


@router.get("/me", response_model=schemas.UserOut)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user
