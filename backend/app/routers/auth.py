from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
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

# Rate limiter (imported from main.py where it's initialized)
from ..main_limiter import limiter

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
        token_data = schemas.TokenData(email=email)
    except jwt.InvalidTokenError:
        raise credentials_exception
    
    user = db.query(models.User).filter(models.User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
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
        return db.query(models.User).filter(models.User.email == email).first()
    except Exception:
        return None


@router.post("/register", response_model=schemas.UserOut)
@limiter.limit("3/minute")
def register_user(request: Request, user: schemas.UserCreate, db: Session = Depends(get_db)):
    if len(user.password) < 8 or len(user.password.encode("utf-8")) > 72:
        raise HTTPException(status_code=422, detail="Use at least 8 characters and at most 72 UTF-8 bytes for your password.")

    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = security.get_password_hash(user.password)
    new_user = models.User(email=user.email, full_name=user.full_name, hashed_password=hashed_password)
    
    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.query(models.User).filter(models.User.email == user.email).first():
            raise HTTPException(status_code=400, detail="Email already registered")
        raise
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=schemas.Token)
@limiter.limit("5/minute")
def login_for_access_token(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.post("/google", response_model=schemas.Token)
@limiter.limit("10/minute")
def google_login(request: Request, auth_data: schemas.GoogleAuthRequest, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google sign-in is unavailable.")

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
    if not isinstance(email, str) or not email or decoded_token.get("email_verified") is not True:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google sign-in requires a verified email address.",
        )

    identity = db.get(models.GoogleIdentity, subject)
    if identity is None:
        user = db.query(models.User).filter(models.User.email == email).first()
        if user is None:
            user = models.User(
                email=email,
                full_name=decoded_token.get("name"),
                hashed_password=security.get_password_hash(secrets.token_urlsafe(32)),
            )
        else:
            # Match pre-existing accounts only when Google manages the email address.
            google_manages_email = email.lower().endswith("@gmail.com") or bool(decoded_token.get("hd"))
            already_linked = db.query(models.GoogleIdentity).filter_by(user_id=user.id).first()
            if not google_manages_email or already_linked:
                raise HTTPException(
                    status_code=409,
                    detail="This email already belongs to an account. Use your original sign-in method or contact support.",
                )

        identity = models.GoogleIdentity(subject=subject, user=user)
        db.add(identity)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            identity = db.get(models.GoogleIdentity, subject)
            if identity is None:
                raise HTTPException(
                    status_code=409,
                    detail="The account changed during sign-in. Please try again.",
                )

    user = identity.user
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = security.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=schemas.UserOut)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

