from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from typing import Annotated, Dict, Any, Optional
from datetime import datetime, date
import re

from app.core.brand import BRAND_NAME
from app.database import get_db
from app.models.form16_import import Form16Import
from app.models.user import User
from app.models.tax_profile import TaxProfile
from app.routers.auth import get_current_user
from app.core.assessment_year import current_assessment_year, validate_assessment_year
from app.services.filing_payment import require_filing_payment

router = APIRouter()

ProfileAmount = Annotated[float, Field(ge=-1_000_000_000_000, le=1_000_000_000_000, allow_inf_nan=False)]


class ProfileUpdate(BaseModel):
    gross_salary: ProfileAmount = 0
    deductions_80c: ProfileAmount = 0
    tds_deducted: ProfileAmount = 0
    home_loan_interest: ProfileAmount = 0
    capital_gains: ProfileAmount = 0
    other_income: ProfileAmount = 0
    employer_name: str | None = None
    pan: str | None = None

@router.get("")
def get_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    profile = db.query(TaxProfile).filter(TaxProfile.user_id == current_user.id).first()
    if not profile:
        return {}
    form16_import = db.get(Form16Import, current_user.id)

    return {
        "gross_salary": profile.gross_salary,
        "deductions_80c": profile.deductions_80c,
        "tds_deducted": profile.tds_deducted,
        "home_loan_interest": profile.home_loan_interest,
        "capital_gains": profile.capital_gains,
        "other_income": profile.other_income,
        "employer_name": profile.employer_name,
        "pan": profile.pan,
        "form16_employers": form16_import.employers
        if form16_import and form16_import.assessment_year == current_assessment_year() else [],
    }

@router.post("")
def save_profile(data: ProfileUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    profile = db.query(TaxProfile).filter(TaxProfile.user_id == current_user.id).first()
    
    if not profile:
        profile = TaxProfile(user_id=current_user.id)
        db.add(profile)
        
    updates = data.model_dump(exclude_unset=True)
    updated_pan = updates.get("pan", profile.pan)
    if updated_pan != profile.pan:
        form16_import = db.get(Form16Import, current_user.id)
        if form16_import:
            db.delete(form16_import)
    for field, value in updates.items():
        setattr(profile, field, value)
    
    db.commit()
    return {"message": "Profile saved successfully"}

@router.get("/export-json")
def export_itr_json(
    assessment_year: str = Query(..., description="Assessment year in YYYY-YY format (e.g. '2026-27')"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        assessment_year = validate_assessment_year(assessment_year)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    require_filing_payment(db, current_user.id, assessment_year)
    return build_itr_json(assessment_year, db, current_user)


def build_itr_json(assessment_year: str, db: Session, current_user: User):
    profile = db.query(TaxProfile).filter(TaxProfile.user_id == current_user.id).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Tax profile not found. Please review data first.")
    form16_import = db.get(Form16Import, current_user.id)
    if form16_import and form16_import.assessment_year != assessment_year:
        raise HTTPException(status_code=422, detail=f"Your imported Form 16s are for AY {form16_import.assessment_year}. Use the matching assessment year for export.")
    if profile.capital_gains:
        raise HTTPException(status_code=422, detail="This draft export does not cover capital gains or losses.")
    if (profile.gross_salary or 0) + (profile.other_income or 0) > 5_000_000:
        raise HTTPException(status_code=422, detail="This draft export only supports ITR-1 income up to ₹50 lakh.")
        
    if not profile.pan:
        raise HTTPException(status_code=400, detail="PAN is required in tax profile to generate ITR JSON.")

    if not re.match(r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$", profile.pan):
        raise HTTPException(status_code=400, detail=f"Invalid PAN format '{profile.pan}' in tax profile.")

    from app.models.tax_computation import TaxComputation
    computation = (
        db.query(TaxComputation)
        .filter(TaxComputation.user_id == current_user.id, TaxComputation.assessment_year == assessment_year)
        .order_by(TaxComputation.id.desc())
        .first()
    )
    if not computation:
        raise HTTPException(status_code=400, detail=f"Please visit the Compare Regimes page to compute your tax for AY {assessment_year} before downloading.")
        
    regime = computation.recommended_regime
    is_new = regime == "new"
    
    # Official ITD schema specifies the Assessment Year start year (e.g. '2025' for AY 2025-26, '2026' for AY 2026-27)
    ay_start_year = assessment_year.split("-")[0] if "-" in assessment_year else assessment_year
    creation_date = datetime.now().strftime("%Y-%m-%d")

    # Standard Govt ITR-1 Schema
    itr_json = {
        "ITR": {
            "ITR1": {
                "CreationInfo": {
                    "SWVersionNo": "1.0",
                    "SWCreatedBy": BRAND_NAME,
                    "XMLCreatedBy": BRAND_NAME,
                    "JSONCreatedBy": BRAND_NAME,
                    "XMLCreationDate": creation_date,
                    "JSONCreationDate": creation_date,
                    "IntermediaryCity": "Mumbai"
                },
                "Form_ITR1": {
                    "FormName": "ITR-1",
                    "Description": "For individuals being a resident having total income upto Rs.50 lakh.",
                    "AssessmentYear": ay_start_year,
                    "SchemaVer": "1.0"
                },
                "PersonalInfo": {
                    "AssesseeName": {
                        "FirstName": current_user.full_name.split()[0] if current_user.full_name else "User",
                        "SurName": current_user.full_name.split()[-1] if current_user.full_name and " " in current_user.full_name else ""
                    },
                    "PAN": profile.pan,
                    "OptingNewTaxRegime": "Y" if is_new else "N"
                },
                "ITR1_IncomeDeductions": {
                    "GrossSalary": profile.gross_salary,
                    "IncomeFromHouseProperty": -profile.home_loan_interest if not is_new else 0,
                    "IncomeFromOtherSources": profile.other_income,
                    "UsrDeductUndChapVIA": {
                        "Section80C": min(profile.deductions_80c, 150000) if not is_new else 0,
                        "TotalChapVIADeductions": min(profile.deductions_80c, 150000) if not is_new else 0
                    },
                    "TotalIncome": computation.new_taxable_income if is_new else computation.old_taxable_income
                },
                "ITR1_TaxComputation": {
                    "TotalTaxPayable": computation.new_total_tax if is_new else computation.old_total_tax,
                    "TDSClaimed": profile.tds_deducted,
                    "RefundDue": max(0, profile.tds_deducted - (computation.new_total_tax if is_new else computation.old_total_tax)),
                    "TaxPayable": max(0, (computation.new_total_tax if is_new else computation.old_total_tax) - profile.tds_deducted)
                }
            }
        }
    }
    
    return itr_json

