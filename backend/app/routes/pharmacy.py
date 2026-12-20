from typing import List, Optional
from fastapi import APIRouter, Depends, Query

from app.middleware.auth import get_current_user
from app.models import User
from app.schemas import FormularyItemOut, FormularyResponse

router = APIRouter(prefix="/api/pharmacy", tags=["Pharmacy Formulary"])

FORMULARY_DISCLAIMER = (
    "Educational Demo Only — Not Medical Advice. This hospital formulary reference "
    "provides general educational details (generic name, dosage form, storage, and "
    "general precaution notes). It never recommends tablets for symptoms or replaces "
    "a licensed physician's evaluation and prescription."
)

# Curated educational Hospital Formulary Reference (includes items aligned with seeded demo prescriptions)
HOSPITAL_FORMULARY: List[dict] = [
    {
        "id": "FORM-001",
        "name": "Demo Wellness Supplement Omega-3",
        "generic_name": "Omega-3 Fatty Acids (EPA / DHA Reference)",
        "category": "Preventive Supplements",
        "dosage_form": "Softgel Capsule",
        "standard_strength": "500 mg",
        "prescription_status": "Doctor / Wellness Advised",
        "storage_note": "Store below 25°C in a cool, dry container away from direct sunlight.",
        "precaution_note": "Educational reference only. Take with meals as advised by your doctor; inform your physician if you take blood-thinning medicines.",
    },
    {
        "id": "FORM-002",
        "name": "Demo Electrolyte Hydration Pack",
        "generic_name": "Oral Rehydration Salts (Sodium, Potassium, Citrate)",
        "category": "Hydration & Electrolytes",
        "dosage_form": "Oral Powder Sachet",
        "standard_strength": "1 sachet / 200 mL clean water",
        "prescription_status": "Supportive Formulary Item",
        "storage_note": "Keep unopened sachets in a moisture-free cabinet at room temperature.",
        "precaution_note": "Educational reference only. Dissolve strictly in clean drinking water; consult a clinician if you have kidney or sodium-restricted conditions.",
    },
    {
        "id": "FORM-003",
        "name": "Demo Vitamin B-Complex Tablet",
        "generic_name": "Multivitamin B1, B6, B12 Reference",
        "category": "Preventive Supplements",
        "dosage_form": "Film-Coated Tablet",
        "standard_strength": "1 tablet",
        "prescription_status": "Doctor / Wellness Advised",
        "storage_note": "Store in a tightly closed bottle below 25°C.",
        "precaution_note": "Educational reference only. Do not exceed the duration or schedule specified on your issued prescription.",
    },
    {
        "id": "FORM-004",
        "name": "Demo Vitamin D3 Capsule",
        "generic_name": "Cholecalciferol (Vitamin D3 Reference)",
        "category": "Preventive Supplements",
        "dosage_form": "Oral Softgel / Tablet",
        "standard_strength": "1000 IU",
        "prescription_status": "Doctor / Wellness Advised",
        "storage_note": "Protect from heat and humidity; keep out of reach of children.",
        "precaution_note": "Educational reference only. Periodic blood level monitoring may be advised by your physician before long-term supplementation.",
    },
    {
        "id": "FORM-005",
        "name": "Paracetamol Tablet (Formulary Reference)",
        "generic_name": "Acetaminophen (Paracetamol)",
        "category": "Fever & Pain Reference",
        "dosage_form": "Scored Tablet",
        "standard_strength": "500 mg",
        "prescription_status": "Physician Review Recommended",
        "storage_note": "Store at room temperature (15°C–25°C) away from moisture.",
        "precaution_note": "Educational reference only. Never exceed prescribed daily limits or combine with other paracetamol-containing products without medical guidance.",
    },
    {
        "id": "FORM-006",
        "name": "Cetirizine Tablet (Formulary Reference)",
        "generic_name": "Cetirizine Hydrochloride",
        "category": "Allergy Reference",
        "dosage_form": "Film-Coated Tablet",
        "standard_strength": "10 mg",
        "prescription_status": "Physician Review Recommended",
        "storage_note": "Keep in original blister pack in a dry place below 30°C.",
        "precaution_note": "Educational reference only. May cause mild drowsiness in some individuals; avoid driving if affected and follow doctor instructions.",
    },
    {
        "id": "FORM-007",
        "name": "Pantoprazole Tablet (Formulary Reference)",
        "generic_name": "Pantoprazole Sodium",
        "category": "Gastrointestinal Reference",
        "dosage_form": "Enteric-Coated Tablet",
        "standard_strength": "40 mg",
        "prescription_status": "Prescription Only (Rx Reference)",
        "storage_note": "Store in a dry place below 25°C; swallow tablet whole without crushing.",
        "precaution_note": "Educational reference only. Requires doctor evaluation for duration of therapy; do not crush or chew enteric-coated tablets.",
    },
    {
        "id": "FORM-008",
        "name": "Calcium + Vitamin D3 Tablet (Formulary Reference)",
        "generic_name": "Calcium Carbonate + Cholecalciferol",
        "category": "Bone & Joint Reference",
        "dosage_form": "Film-Coated Tablet",
        "standard_strength": "500 mg / 250 IU",
        "prescription_status": "Doctor / Wellness Advised",
        "storage_note": "Store tightly capped below 25°C in a dry cabinet.",
        "precaution_note": "Educational reference only. Maintain adequate hydration and review spacing from thyroid or iron supplements with your clinician.",
    },
    {
        "id": "FORM-009",
        "name": "Calamine Soothing Lotion (Formulary Reference)",
        "generic_name": "Calamine & Zinc Oxide Topical Suspension",
        "category": "Dermatology Reference",
        "dosage_form": "Topical Lotion (External Use)",
        "standard_strength": "8% w/v",
        "prescription_status": "Topical Supportive Item",
        "storage_note": "Shake bottle gently before inspection; store upright below 30°C.",
        "precaution_note": "Educational reference only. Strictly for external skin application only; avoid contact with eyes or broken skin.",
    },
]


@router.get("/formulary", response_model=FormularyResponse)
def list_hospital_formulary(
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None, max_length=80),
    current_user: User = Depends(get_current_user),
):
    """
    Return the read-only Hospital Formulary Reference for educational lookup.
    Does not suggest medications for symptoms or provide medical advice.
    """
    _ = current_user  # Authenticated portal access
    categories = sorted({item["category"] for item in HOSPITAL_FORMULARY})

    items = HOSPITAL_FORMULARY
    if category and category.strip() and category.strip().lower() != "all":
        cat_lower = category.strip().lower()
        items = [item for item in items if item["category"].lower() == cat_lower]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            item
            for item in items
            if (
                q in item["name"].lower()
                or q in item["generic_name"].lower()
                or q in item["category"].lower()
                or q in item["dosage_form"].lower()
                or q in item["id"].lower()
            )
        ]

    return FormularyResponse(
        educational_demo_only=True,
        disclaimer=FORMULARY_DISCLAIMER,
        categories=categories,
        items=[FormularyItemOut(**item) for item in items],
    )
