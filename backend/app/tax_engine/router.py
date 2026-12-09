from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Annotated
from .calculator import AgeGroup, compute_regimes
from app.core.assessment_year import validate_assessment_year

router = APIRouter(prefix="/api/tax", tags=["tax"])

Amount = Annotated[float, Field(ge=0, le=1_000_000_000_000, allow_inf_nan=False)]


class TaxComputationRequest(BaseModel):
    gross_salary: Amount
    standard_deduction: float = 75000.0
    chapter_vi_a_deductions: Amount = 0.0
    total_tax_deducted: Amount = 0.0
    other_income: Amount = 0.0
    interest_income: Amount = 0.0
    home_loan_interest: Amount = 0.0
    salary_exemptions: Amount = 0.0
    nps_deduction: Amount = 0.0
    medical_deduction: Amount = 0.0
    interest_deduction: Amount = 0.0
    age_group: AgeGroup = "below60"
    assessment_year: str = Field(..., description="Assessment year in YYYY-YY format, e.g. '2026-27'")

@router.post("/compute-direct")
async def compute_tax_endpoint(request: TaxComputationRequest):
    try:
        ay = validate_assessment_year(request.assessment_year)
        interest_cap = 10_000 if request.age_group == "below60" else 50_000
        additional_deductions = (
            min(request.nps_deduction, 50_000)
            + min(request.medical_deduction, 100_000)
            + min(request.interest_deduction, request.interest_income, interest_cap)
        )
        result = compute_regimes(
            gross_salary=request.gross_salary,
            other_income=request.other_income + request.interest_income,
            deductions_80c=request.chapter_vi_a_deductions,
            home_loan_interest=request.home_loan_interest,
            tds_deducted=request.total_tax_deducted,
            assessment_year=ay,
            age_group=request.age_group,
            salary_exemptions=request.salary_exemptions,
            additional_deductions=additional_deductions,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
