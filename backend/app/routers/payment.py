from decimal import Decimal, InvalidOperation
from urllib.parse import urlencode
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional

from ..database import get_db
from ..models.payment import Payment, PaymentOrder
from ..models.user import User
from ..routers.auth import get_current_user
from ..services.payu_service import PayUService
from ..services.filing_payment import (
    LEGACY_SIMULATION, PLANNING_ADDON, PLANS, filing_price, find_filing_payment,
)
from ..config import settings
from ..core.assessment_year import validate_assessment_year
from ..tax_engine.slabs import get_tax_rules

router = APIRouter(prefix="/api/payment", tags=["payment"])

class InitiatePaymentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_id: str
    assessment_year: str
    firstname: Optional[str] = "Taxpayer"
    phone: Optional[str] = "9999999999"

    @field_validator("assessment_year")
    @classmethod
    def check_assessment_year(cls, value: str) -> str:
        ay = validate_assessment_year(value)
        get_tax_rules(ay)
        return ay


@router.get("/plans")
def get_plans():
    return {
        "salaried": filing_price(),
        "salaried_with_planning": filing_price(PLANNING_ADDON),
        "expert": {"total": PLANS["expert"].amount},
        "guidance_call": {"total": PLANS["guidance_call"].amount},
    }


@router.get("/filing-access")
def get_filing_access(
    assessment_year: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        ay = validate_assessment_year(assessment_year)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    payment = find_filing_payment(db, current_user.id, ay)
    return {"txnid": payment.txnid if payment else None}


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
    plan = PLANS.get(payload.plan_id)
    if not plan:
        raise HTTPException(status_code=422, detail="Select a valid payment plan.")
    if not settings.PAYU_KEY.strip() or not settings.PAYU_SALT.strip():
        raise HTTPException(status_code=503, detail="Payment gateway is unavailable.")

    firstname = current_user.full_name or payload.firstname or "Taxpayer"
    email = current_user.email

    txnid = PayUService.generate_txnid(prefix="OFS")

    # Create record in DB
    payment_record = Payment(
        user_id=current_user.id,
        txnid=txnid,
        amount=plan.amount,
        productinfo=plan.productinfo,
        status="pending",
        order=PaymentOrder(
            plan_id=payload.plan_id,
            assessment_year=payload.assessment_year,
            live=settings.PAYU_ENV.lower() == "prod",
        ),
    )
    db.add(payment_record)

    # Generate PayU parameters
    payu_data = PayUService.prepare_payment_data(
        txnid=txnid,
        amount=plan.amount,
        productinfo=plan.productinfo,
        firstname=firstname,
        email=email,
        phone=payload.phone or "9999999999",
        user_id=current_user.id,
    )

    db.commit()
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
    mihpayid = payload.get("mihpayid")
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
        or not isinstance(mihpayid, str)
        or not mihpayid.strip()
        or mihpayid == LEGACY_SIMULATION
        or (payment_record.order is not None and payment_record.order.live != (settings.PAYU_ENV.lower() == "prod"))
        or not PayUService.verify_response_hash(payload)
    ):
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/select-plan?payment=error",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    payment_record.status = "success"
    payment_record.payu_mihpayid = mihpayid
    payment_record.payu_mode = payload.get("mode")
    payment_record.payu_bank_ref_num = payload.get("bank_ref_num")
    db.commit()

    order = payment_record.order
    plan = PLANS.get(order.plan_id) if order else None
    destination = "/review" if plan and not plan.includes_filing else "/export"
    outcome = "simulated" if order and not order.live else "success"
    query = urlencode({"payment": outcome, "txnid": txnid})
    return RedirectResponse(
        url=f"{settings.FRONTEND_URL}{destination}?{query}",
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
    if payment_record.payu_mihpayid == LEGACY_SIMULATION or (
        payment_status == "success" and payment_record.order and not payment_record.order.live
    ):
        payment_status = "simulated"

    return {
        "txnid": payment_record.txnid,
        "amount": payment_record.amount,
        "productinfo": payment_record.productinfo,
        "plan_id": payment_record.order.plan_id if payment_record.order else None,
        "assessment_year": payment_record.order.assessment_year if payment_record.order else None,
        "status": payment_status,
        "created_at": payment_record.created_at,
        "payu_mihpayid": payment_record.payu_mihpayid
    }
