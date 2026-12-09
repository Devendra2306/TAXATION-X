from dataclasses import dataclass

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.payment import Payment, PaymentOrder


@dataclass(frozen=True)
class Plan:
    productinfo: str
    amount: int
    includes_filing: bool


FILING_BASE = 1057
FILING_DISCOUNT = 636
PLANNING_ADDON = 499
LEGACY_SIMULATION = "SIMULATED_TEST_MIHPAYID"


def filing_price(addon: int = 0) -> dict[str, int]:
    subtotal = FILING_BASE - FILING_DISCOUNT + addon
    gst = (subtotal * 18 + 50) // 100
    return {
        "base": FILING_BASE, "discount": FILING_DISCOUNT, "addon": addon,
        "gst": gst, "total": subtotal + gst,
    }


PLANS = {
    "salaried": Plan("ITR Filing - Salaried Individual (ITR-1)", filing_price()["total"], True),
    "salaried_with_planning": Plan(
        "ITR Filing - Salaried Individual (ITR-1) with Tax Planning",
        filing_price(PLANNING_ADDON)["total"],
        True,
    ),
    "expert": Plan("Expert Tax Filing Assistance", 4718, True),
    "guidance_call": Plan("Live Filing Guidance Call (30 min)", 236, False),
}


def find_filing_payment(db: Session, user_id: int, assessment_year: str) -> Payment | None:
    return (
        db.query(Payment)
        .join(PaymentOrder)
        .filter(
            Payment.user_id == user_id,
            Payment.status == "success",
            Payment.payu_mihpayid != LEGACY_SIMULATION,
            Payment.payu_mihpayid != "",
            PaymentOrder.assessment_year == assessment_year,
            PaymentOrder.live.is_(True),
            PaymentOrder.plan_id.in_([plan_id for plan_id, plan in PLANS.items() if plan.includes_filing]),
        )
        .order_by(Payment.id.desc())
        .first()
    )


def require_filing_payment(db: Session, user_id: int, assessment_year: str) -> None:
    if not find_filing_payment(db, user_id, assessment_year):
        raise HTTPException(
            status_code=402,
            detail=f"A verified filing-plan payment is required for AY {assessment_year}.",
        )
