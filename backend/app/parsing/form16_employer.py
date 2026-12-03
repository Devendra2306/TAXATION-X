import re
from decimal import Decimal

from .form16 import extract_raw_text_from_pdf, parse_form16_regex


AMOUNT = r"\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?"
RUPEES = r"(?:Rs\.?|INR|₹)[ \t]*"


def _field_amount(text: str, label: str) -> Decimal | None:
    matches = re.findall(
        rf"^[ \t]*(?:{label})[ \t:]*(?:\r?\n[ \t]*)?(?:{RUPEES})?({AMOUNT})[ \t]*(?:/-)?[ \t]*$",
        text,
        re.IGNORECASE | re.MULTILINE,
    )
    values = {Decimal(amount.replace(",", "")) for amount in matches}
    return next(iter(values)) if len(values) == 1 else None


def extract_employer_form16(pdf_path: str) -> dict:
    """Read identifiable employer-specific amounts from a text-based Form 16 PDF."""
    raw_text, error = extract_raw_text_from_pdf(pdf_path)
    if error == "password_protected":
        raise ValueError("Use an unlocked Form 16 PDF.")

    parts = re.split(r"\bPART\s+B\b", raw_text, maxsplit=1, flags=re.IGNORECASE)
    if len(parts) != 2 or not re.search(r"\bForm\s*(?:No\.?\s*)?16\b.*?\bPart\s+A\b", parts[0], re.IGNORECASE | re.DOTALL):
        raise ValueError("Choose a text-based Form 16 PDF containing Part A and Part B.")
    part_a, part_b = parts

    years = {
        f"{start}-{end[-2:]}"
        for start, end in re.findall(r"Assessment\s*Year\s*:?\s*(\d{4})\s*[-–]\s*(\d{4}|\d{2})\b", part_a, re.IGNORECASE)
    }
    pans = set(re.findall(r"\b[A-Z]{3}P[A-Z]\d{4}[A-Z]\b", part_a.upper()))
    tans = set(re.findall(r"\b[A-Z]{4}\d{5}[A-Z]\b", part_a.upper()))
    if len(years) != 1 or len(pans) != 1 or len(tans) != 1:
        raise ValueError("The assessment year, employee PAN and employer TAN must be readable in Part A.")

    salary = _field_amount(part_b, r"(?:3\.[ \t]*)?Total amount of salary received from current employer(?:[ \t]*\[1\(d\)[ \t]*-[ \t]*2\(i\)\])?")
    if salary is None:
        raise ValueError("Could not read the salary from the current employer in Part B. Enter the combined figures in Review.")

    summary_rows = re.findall(
        rf"^[ \t]*Total(?:[ \t]*\(Rs\.?\))?[ \t]+(?:{AMOUNT})[ \t]+({AMOUNT})[ \t]+(?:{AMOUNT})[ \t]*$",
        part_a,
        re.IGNORECASE | re.MULTILINE,
    )
    totals = {Decimal(amount.replace(",", "")) for amount in summary_rows}
    labeled_total = _field_amount(part_a, r"Total (?:TDS|tax deducted(?: at source)?)")
    if labeled_total is not None:
        totals.add(labeled_total)
    if len(totals) != 1:
        raise ValueError("Could not read a single employer TDS total in Part A. Enter the combined figures in Review.")

    tan = tans.pop()
    name = parse_form16_regex(part_a)["employer_name"]
    return {
        "assessment_year": years.pop(),
        "pan": pans.pop(),
        "tan": tan,
        "employer_name": f"Employer {tan}" if name == "Unknown" else name,
        "gross_salary": salary,
        "tds_deducted": totals.pop(),
    }
