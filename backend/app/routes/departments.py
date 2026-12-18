from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import require_roles
from app.models import Department, Doctor, UserRole
from app.schemas import DepartmentCreate, DepartmentOut, DepartmentUpdate

router = APIRouter(prefix="/api/departments", tags=["Departments"])


@router.get("/", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    departments = db.query(Department).order_by(Department.id.asc()).all()
    results = []
    for dept in departments:
        doc_count = db.query(Doctor).filter(Doctor.department_id == dept.id).count()
        results.append(
            DepartmentOut(
                id=dept.id,
                name=dept.name,
                description=dept.description,
                doctor_count=doc_count,
            )
        )
    return results


@router.get("/{department_id}", response_model=DepartmentOut)
def get_department(department_id: int, db: Session = Depends(get_db)):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    doc_count = db.query(Doctor).filter(Doctor.department_id == dept.id).count()
    return DepartmentOut(
        id=dept.id,
        name=dept.name,
        description=dept.description,
        doctor_count=doc_count,
    )


@router.post("/", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED)
def create_department(
    payload: DepartmentCreate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    existing = db.query(Department).filter(Department.name.ilike(payload.name.strip())).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department already exists")

    dept = Department(name=payload.name.strip(), description=payload.description)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return DepartmentOut(id=dept.id, name=dept.name, description=dept.description, doctor_count=0)


@router.put("/{department_id}", response_model=DepartmentOut)
def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    if payload.name is not None:
        dept.name = payload.name.strip()
    if payload.description is not None:
        dept.description = payload.description

    db.commit()
    db.refresh(dept)
    doc_count = db.query(Doctor).filter(Doctor.department_id == dept.id).count()
    return DepartmentOut(id=dept.id, name=dept.name, description=dept.description, doctor_count=doc_count)


@router.delete("/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_roles([UserRole.ADMIN.value])),
):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    db.delete(dept)
    db.commit()
