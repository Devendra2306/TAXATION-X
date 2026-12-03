from decimal import Decimal, InvalidOperation
from urllib.parse import urlencode
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Optional

from ..database import get_db
from ..models.payment import Payment
from ..models.user import User
from ..routers.auth import get_current_user
from ..services.payu_service import PayUService
from ..config import settings

router = APIRouter(prefix="/api/payment", tags=["payment"])

class InitiatePaymentRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount in INR")
    productinfo: str = Field(..., min_length=1, max_length=255)
    firstname: Optional[str] = "Taxpayer"
    phone: Optional[str] = "9999999999"

@router.post("/initiate")
def initiate_payment(
    payload: InitiatePaymentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Creates a pending payment transaction in the DB and returns
    the PayU form fields and action URL needed to submit to PayU.
    """
    if not settings.PAYU_KEY.strip() or not settings.PAYU_SALT.strip():
        raise HTTPException(status_code=503, detail="Payment gateway is unavailable.")

    firstname = current_user.full_name or payload.firstname or "Taxpayer"
    email = current_user.email

    txnid = PayUService.generate_txnid(prefix="OFS")

    # Create record in DB
    payment_record = Payment(
        user_id=current_user.id,
        txnid=txnid,
        amount=payload.amount,
        productinfo=payload.productinfo,
        status="pending"
    )
    db.add(payment_record)
    db.commit()
    db.refresh(payment_record)

    # Generate PayU parameters
    payu_data = PayUService.prepare_payment_data(
        txnid=txnid,
        amount=payload.amount,
        productinfo=payload.productinfo,
        firstname=firstname,
        email=email,
        phone=payload.phone or "9999999999",
        user_id=current_user.id,
    )

    return {
        "success": True,
        "txnid": txnid,
        "action_url": payu_data["action_url"],
        "params": payu_data["params"]
    }

@router.post("/callback/success")
async def payu_success_callback(request: Request, db: Session = Depends(get_db)):
    """
    Handles POST callback from PayU after successful transaction.
    Verifies hash and redirects user to /export?payment=success.
    """
    form_data = await request.form()
    payload = dict(form_data)

    txnid = payload.get("txnid")
    if not isinstance(txnid, str) or not txnid:
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/select-plan?payment=error&reason=no_txnid",
            status_code=status.HTTP_303_SEE_OTHER
        )

    payment_record = db.query(Payment).filter(Payment.txnid == txnid).first()
    try:
        callback_amount = Decimal(str(payload.get("amount", "")))
    except InvalidOperation:
        callback_amount = None
    if (
        payment_record is None
        or payload.get("status") != "success"
        or callback_amount is None
        or not callback_amount.is_finite()
        or callback_amount != Decimal(f"{payment_record.amount:.2f}")
        or payload.get("productinfo") != payment_record.productinfo
        or not PayUService.verify_response_hash(payload)
    ):
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/select-plan?payment=error",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    payment_record.status = "success"
    payment_record.payu_mihpayid = payload.get("mihpayid")
    payment_record.payu_mode = payload.get("mode")
    payment_record.payu_bank_ref_num = payload.get("bank_ref_num")
    db.commit()

    return RedirectResponse(
        url=f"{settings.FRONTEND_URL}/export?payment=success&txnid={txnid}",
        status_code=status.HTTP_303_SEE_OTHER
    )

@router.post("/callback/failure")
async def payu_failure_callback(request: Request, db: Session = Depends(get_db)):
    """
    Handles POST callback from PayU after failed transaction.
    Redirects user back to /select-plan?payment=failed.
    """
    form_data = await request.form()
    payload = dict(form_data)
    txnid = payload.get("txnid")
    if (
        not isinstance(txnid, str)
        or not txnid
        or payload.get("status") != "failure"
        or not PayUService.verify_response_hash(payload)
    ):
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/select-plan?payment=error",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    db.query(Payment).filter(Payment.txnid == txnid, Payment.status != "success").update({
        Payment.status: "failed",
        Payment.payu_mihpayid: payload.get("mihpayid"),
        Payment.payu_mode: payload.get("mode"),
        Payment.payu_error_message: payload.get("error_Message") or payload.get("errorMessage"),
    })
    db.commit()

    query = urlencode({"payment": "failed", "txnid": txnid})
    return RedirectResponse(
        url=f"{settings.FRONTEND_URL}/select-plan?{query}",
        status_code=status.HTTP_303_SEE_OTHER
    )

@router.get("/status/{txnid}")
def get_payment_status(
    txnid: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    payment_record = db.query(Payment).filter(
        Payment.txnid == txnid, Payment.user_id == current_user.id,
    ).first()
    if not payment_record:
        raise HTTPException(status_code=404, detail="Transaction not found")

    payment_status = payment_record.status
    if payment_record.payu_mihpayid == "SIMULATED_TEST_MIHPAYID":
        payment_status = "simulated"

    return {
        "txnid": payment_record.txnid,
        "amount": payment_record.amount,
        "productinfo": payment_record.productinfo,
        "status": payment_status,
        "created_at": payment_record.created_at,
        "payu_mihpayid": payment_record.payu_mihpayid
    }
