from decimal import Decimal
from hashlib import sha256

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
import os
import tempfile

from .. import models
from ..core.assessment_year import current_assessment_year
from ..database import get_db
from ..routers.auth import get_current_user as get_user
from ..parsing.form16 import extract_form16_data
from ..parsing.form16_employer import extract_employer_form16

router = APIRouter()

MAX_BATCH_FILES = 5
MAX_PDF_BYTES = 8 * 1024 * 1024

@router.post("/form16")
async def upload_form16(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_user)
):
    if not (file.filename or '').lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Save uploaded file to a temporary location
    tmp_path = None
    try:
        contents = await file.read(MAX_PDF_BYTES + 1)
        if len(contents) > MAX_PDF_BYTES:
            raise HTTPException(status_code=413, detail="The Form 16 PDF exceeds the 8 MB limit.")
        if not contents.startswith(b"%PDF-"):
            raise HTTPException(status_code=422, detail="The uploaded file is not a readable PDF.")
        suffix = os.path.splitext(file.filename)[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            tmp.write(contents)
        
        # Parse PDF asynchronously in threadpool to prevent blocking the event loop
        parsed_data = await run_in_threadpool(extract_form16_data, tmp_path)
        
        if not parsed_data:
            raise HTTPException(status_code=422, detail="Failed to parse PDF data. The file appears to be empty or corrupted.")
            
        if parsed_data.get("error") == "password_protected":
            raise HTTPException(
                status_code=400,
                detail=parsed_data.get("message", "This Form 16 PDF is password-protected. Please upload an unencrypted PDF or remove the password first.")
            )
            
        if parsed_data.get("error"):
            raise HTTPException(
                status_code=422,
                detail=parsed_data.get("message", "Failed to parse Form 16 document.")
            )
            
        # Save to database
        doc = models.Document(
            user_id=current_user.id,
            filename=file.filename,
            document_type="Form16",
            gross_salary=parsed_data.get("gross_salary", 0),
            deductions_80c=parsed_data.get("deductions_80c", 0),
            tds_deducted=parsed_data.get("tds_deducted", 0),
            employer_name=parsed_data.get("employer_name", ""),
            pan=parsed_data.get("pan", "")
        )
        db.add(doc)
        
        # Also update the user's TaxProfile so they can review it immediately
        from ..models.tax_profile import TaxProfile
        profile = db.query(TaxProfile).filter(TaxProfile.user_id == current_user.id).first()
        if not profile:
            profile = TaxProfile(user_id=current_user.id)
            db.add(profile)
            
        profile.gross_salary = parsed_data.get("gross_salary", 0)
        profile.deductions_80c = parsed_data.get("deductions_80c", 0)
        profile.tds_deducted = parsed_data.get("tds_deducted", 0)
        profile.employer_name = parsed_data.get("employer_name", "")
        profile.pan = parsed_data.get("pan", "")
        previous_import = db.get(models.Form16Import, current_user.id)
        if previous_import:
            db.delete(previous_import)
        
        db.commit()
        db.refresh(doc)
        
        return {
            "message": "Form 16 uploaded and parsed successfully",
            "document_id": doc.id,
            "parsed_data": parsed_data
        }
        
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unable to import the Form 16 PDF.") from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass


@router.post("/form16/batch")
async def upload_form16_batch(
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_user),
):
    if not 2 <= len(files) <= MAX_BATCH_FILES:
        raise HTTPException(status_code=400, detail=f"Choose between 2 and {MAX_BATCH_FILES} Form 16 PDFs.")

    year = current_assessment_year()
    fingerprints = set()
    employers = {}
    pan = None
    salary_total = Decimal(0)
    tds_total = Decimal(0)

    with tempfile.TemporaryDirectory(prefix="form16-batch-") as directory:
        for index, file in enumerate(files, start=1):
            if not (file.filename or "").lower().endswith(".pdf"):
                raise HTTPException(status_code=400, detail=f"File {index} must be a PDF.")

            content = await file.read(MAX_PDF_BYTES + 1)
            if len(content) > MAX_PDF_BYTES:
                raise HTTPException(status_code=413, detail=f"File {index} exceeds the 8 MB limit.")
            if not content.startswith(b"%PDF-"):
                raise HTTPException(status_code=400, detail=f"File {index} is not a readable PDF.")
            digest = sha256(content).hexdigest()
            if digest in fingerprints:
                raise HTTPException(status_code=422, detail=f"File {index} duplicates another PDF in this upload.")
            fingerprints.add(digest)

            path = os.path.join(directory, f"{index}.pdf")
            with open(path, "wb") as pdf:
                pdf.write(content)
            try:
                extracted = await run_in_threadpool(extract_employer_form16, path)
            except ValueError as error:
                raise HTTPException(status_code=422, detail=f"File {index}: {error}") from error

            if extracted["assessment_year"] != year:
                raise HTTPException(status_code=422, detail=f"File {index} must be for AY {year}.")
            if pan is not None and extracted["pan"] != pan:
                raise HTTPException(status_code=422, detail="All Form 16 PDFs must belong to the same employee PAN.")
            if extracted["tan"] in employers:
                raise HTTPException(status_code=422, detail="More than one PDF lists the same employer TAN. Choose one complete certificate per employer.")

            pan = extracted["pan"]
            salary_total += extracted["gross_salary"]
            tds_total += extracted["tds_deducted"]
            employers[extracted["tan"]] = {
                "filename": file.filename,
                "employer_name": extracted["employer_name"],
                "gross_salary": float(extracted["gross_salary"]),
                "tds_deducted": float(extracted["tds_deducted"]),
            }

    user_id = current_user.id
    db.query(models.User.id).filter_by(id=user_id).with_for_update().one()
    profile = db.query(models.TaxProfile).filter_by(user_id=user_id).first()
    if profile and profile.pan and profile.pan.strip().upper() != pan:
        raise HTTPException(status_code=422, detail="The employee PAN on these PDFs does not match your saved tax profile.")

    fingerprint = sha256(f"{year}:{''.join(sorted(fingerprints))}".encode()).hexdigest()
    previous_import = db.get(models.Form16Import, user_id)
    if not previous_import or previous_import.fingerprint != fingerprint or not profile:
        if not profile:
            profile = models.TaxProfile(user_id=user_id)
            db.add(profile)
        if not previous_import:
            previous_import = models.Form16Import(user_id=user_id)
            db.add(previous_import)

        previous_import.assessment_year = year
        previous_import.fingerprint = fingerprint
        previous_import.employers = list(employers.values())
        for employer in previous_import.employers:
            db.add(models.Document(user_id=user_id, document_type="Form16", pan=pan, **employer))

        profile.pan = pan
        profile.employer_name = "Multiple employers"
        profile.gross_salary = float(salary_total)
        profile.tds_deducted = float(tds_total)
        # Annual deductions and other income remain separate from employer totals.
        try:
            db.commit()
        except IntegrityError as error:
            db.rollback()
            raise HTTPException(status_code=409, detail="Another import changed your draft. Open Review or retry this upload.") from error

    return {
        "assessment_year": previous_import.assessment_year,
        "employers": previous_import.employers,
        "parsed_data": {
            "pan": profile.pan,
            "employer_name": profile.employer_name,
            "gross_salary": profile.gross_salary,
            "tds_deducted": profile.tds_deducted,
            "deductions_80c": profile.deductions_80c,
            "capital_gains": profile.capital_gains,
            "other_income": profile.other_income,
            "home_loan_interest": profile.home_loan_interest,
        },
    }
