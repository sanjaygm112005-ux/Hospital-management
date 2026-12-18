from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import get_current_user, require_roles
from app.models import Appointment, Bill, Doctor, PaymentStatus, User, UserRole
from app.routes.helpers import serialize_bill
from app.schemas import BillOut, BillPayRequest, BillUpdate

router = APIRouter(prefix="/api/billing", tags=["Billing"])


def _bill_query(db: Session):
    return db.query(Bill).options(
        joinedload(Bill.patient),
        joinedload(Bill.appointment).joinedload(Appointment.doctor).joinedload(Doctor.user),
    )


@router.get("/", response_model=List[BillOut])
def list_bills(
    current_user: User = Depends(require_roles([UserRole.PATIENT.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    query = _bill_query(db)
    if current_user.role == UserRole.PATIENT.value:
        query = query.filter(Bill.patient_id == current_user.id)

    bills = query.order_by(Bill.created_at.desc()).all()
    return [serialize_bill(b) for b in bills]


@router.post("/{bill_id}/pay", response_model=BillOut)
def pay_bill(
    bill_id: int,
    payload: BillPayRequest,
    current_user: User = Depends(require_roles([UserRole.PATIENT.value, UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    bill = _bill_query(db).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")

    if current_user.role == UserRole.PATIENT.value and bill.patient_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    if bill.payment_status == PaymentStatus.PAID.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Bill is already paid")
    if bill.payment_status == PaymentStatus.REFUNDED.value:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Refunded bill cannot be paid")

    bill.payment_status = PaymentStatus.PAID.value
    bill.payment_method = payload.payment_method.strip()
    db.commit()
    db.refresh(bill)
    return serialize_bill(bill)


@router.put("/{bill_id}", response_model=BillOut)
def update_bill(
    bill_id: int,
    payload: BillUpdate,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    bill = _bill_query(db).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bill not found")

    if payload.payment_status is not None:
        bill.payment_status = payload.payment_status
    if payload.payment_method is not None:
        bill.payment_method = payload.payment_method.strip()
    if payload.amount is not None:
        bill.amount = payload.amount

    db.commit()
    db.refresh(bill)
    return serialize_bill(bill)
