from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.middleware.auth import require_roles
from app.models import Department, Staff, UserRole
from app.routes.helpers import serialize_staff
from app.schemas import StaffCreate, StaffOut, StaffUpdate

router = APIRouter(prefix="/api/staff", tags=["Staff"])


@router.get("/", response_model=List[StaffOut])
def list_staff(
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    members = (
        db.query(Staff)
        .options(joinedload(Staff.department))
        .order_by(Staff.id.asc())
        .all()
    )
    return [serialize_staff(s) for s in members]


@router.post("/", response_model=StaffOut, status_code=status.HTTP_201_CREATED)
def create_staff(
    payload: StaffCreate,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    existing = db.query(Staff).filter(Staff.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Staff email already exists")

    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    member = Staff(
        name=payload.name.strip(),
        email=payload.email.lower(),
        designation=payload.designation.strip(),
        department_id=payload.department_id,
    )
    db.add(member)
    db.commit()
    loaded = db.query(Staff).options(joinedload(Staff.department)).filter(Staff.id == member.id).first()
    return serialize_staff(loaded)


@router.put("/{staff_id}", response_model=StaffOut)
def update_staff(
    staff_id: int,
    payload: StaffUpdate,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    member = db.query(Staff).options(joinedload(Staff.department)).filter(Staff.id == staff_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    if payload.name is not None:
        member.name = payload.name.strip()
    if payload.email is not None:
        member.email = payload.email.lower()
    if payload.designation is not None:
        member.designation = payload.designation.strip()
    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
        member.department_id = payload.department_id

    db.commit()
    db.refresh(member)
    return serialize_staff(member)


@router.delete("/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_staff(
    staff_id: int,
    _=Depends(require_roles([UserRole.ADMIN.value])),
    db: Session = Depends(get_db),
):
    member = db.query(Staff).filter(Staff.id == staff_id).first()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")
    db.delete(member)
    db.commit()
