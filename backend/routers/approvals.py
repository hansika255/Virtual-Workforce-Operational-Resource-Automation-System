"""Approval request and CEO decision endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from models import Approval, Employee, Task
from schemas import ApprovalCreate, ApprovalRead, ApprovalUpdate

router = APIRouter()


@router.get("", response_model=list[ApprovalRead])
def list_approvals(db: Session = Depends(get_db)) -> list[Approval]:
    return list(db.scalars(select(Approval).order_by(Approval.id)).all())


@router.get("/{approval_id}", response_model=ApprovalRead)
def get_approval(approval_id: int, db: Session = Depends(get_db)) -> Approval:
    approval = db.get(Approval, approval_id)
    if approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval


@router.post("", response_model=ApprovalRead, status_code=status.HTTP_201_CREATED)
def create_approval(payload: ApprovalCreate, db: Session = Depends(get_db)) -> Approval:
    if db.get(Employee, payload.requested_by_id) is None:
        raise HTTPException(status_code=404, detail="Requesting employee not found")
    if payload.related_task_id is not None and db.get(Task, payload.related_task_id) is None:
        raise HTTPException(status_code=404, detail="Related task not found")
    approval = Approval(**payload.model_dump())
    db.add(approval)
    try:
        db.commit()
        db.refresh(approval)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not create approval") from None
    return approval


@router.patch("/{approval_id}", response_model=ApprovalRead)
def update_approval(
    approval_id: int, payload: ApprovalUpdate, db: Session = Depends(get_db)
) -> Approval:
    approval = db.get(Approval, approval_id)
    if approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if approval.status != "Pending":
        raise HTTPException(status_code=409, detail="Only pending approvals can be decided")
    approval.status = payload.status
    if "ceo_comment" in payload.model_fields_set:
        approval.ceo_comment = payload.ceo_comment
    try:
        db.commit()
        db.refresh(approval)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not update approval") from None
    return approval
