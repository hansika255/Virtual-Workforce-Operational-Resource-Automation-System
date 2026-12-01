"""CRUD endpoints for company tasks."""

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from models import Employee, Task
from schemas import TaskCreate, TaskRead, TaskStatus, TaskUpdate

router = APIRouter()


@router.get("", response_model=list[TaskRead])
def list_tasks(
    employee_id: int | None = Query(default=None, gt=0),
    department: str | None = Query(default=None, min_length=1, max_length=120),
    status: TaskStatus | None = None,
    db: Session = Depends(get_db),
) -> list[Task]:
    query = select(Task).order_by(Task.id)
    if employee_id is not None:
        query = query.where(Task.assigned_employee_id == employee_id)
    if department:
        query = query.where(Task.department.ilike(department))
    if status:
        query = query.where(Task.status.ilike(status))
    return list(db.scalars(query).all())


@router.get("/{task_id}", response_model=TaskRead)
def get_task(task_id: int, db: Session = Depends(get_db)) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def validate_employee(db: Session, employee_id: int | None) -> None:
    if employee_id is not None and db.get(Employee, employee_id) is None:
        raise HTTPException(status_code=404, detail="Assigned employee not found")


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)) -> Task:
    validate_employee(db, payload.assigned_employee_id)
    task = Task(**payload.model_dump())
    db.add(task)
    try:
        db.commit()
        db.refresh(task)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not save task") from None
    return task


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    changes = payload.model_dump(exclude_unset=True)
    if "assigned_employee_id" in changes:
        validate_employee(db, changes["assigned_employee_id"])
    for field, value in changes.items():
        setattr(task, field, value)
    try:
        db.commit()
        db.refresh(task)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not update task") from None
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: Session = Depends(get_db)) -> Response:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Task could not be deleted") from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)
