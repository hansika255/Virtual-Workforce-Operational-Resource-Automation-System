"""Validated API input and response schemas."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

EmployeeStatus = Literal["Available", "Working", "In review"]
TaskPriority = Literal["Low", "Medium", "High"]
TaskStatus = Literal["Pending", "In progress", "Awaiting approval", "Completed"]
ApprovalStatus = Literal["Pending", "Approved", "Rejected"]


class EmployeeBase(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    role: str = Field(min_length=1, max_length=120)
    department: str = Field(min_length=1, max_length=120)
    provider: str | None = Field(default=None, max_length=80)
    model: str | None = Field(default=None, max_length=120)
    personality: str | None = None
    status: EmployeeStatus = "Available"


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    role: str | None = Field(default=None, min_length=1, max_length=120)
    department: str | None = Field(default=None, min_length=1, max_length=120)
    provider: str | None = Field(default=None, max_length=80)
    model: str | None = Field(default=None, max_length=120)
    personality: str | None = None
    status: EmployeeStatus | None = None


class EmployeeRead(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class TaskBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    assigned_employee_id: int | None = None
    department: str = Field(min_length=1, max_length=120)
    priority: TaskPriority = "Medium"
    status: TaskStatus = "Pending"
    due_date: date | None = None
    progress: int = Field(default=0, ge=0, le=100)


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    assigned_employee_id: int | None = None
    department: str | None = Field(default=None, min_length=1, max_length=120)
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    due_date: date | None = None
    progress: int | None = Field(default=None, ge=0, le=100)


class TaskRead(TaskBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class ApprovalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = None
    requested_by_id: int
    related_task_id: int | None = None


class ApprovalUpdate(BaseModel):
    status: Literal["Approved", "Rejected"]
    ceo_comment: str | None = None


class ApprovalRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    requested_by_id: int | None
    related_task_id: int | None
    status: ApprovalStatus
    ceo_comment: str | None
    created_at: datetime
    updated_at: datetime
