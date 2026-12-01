"""VYORA API application and router registration."""

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

import models
from database import Base, engine
from routers import approvals, employees, tasks
from routers import ai

load_dotenv(Path(__file__).with_name(".env"))


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Create missing tables at startup for the initial development phase."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="VYORA API",
    description="REST API for the VYORA company operating system.",
    version="0.1.0",
    lifespan=lifespan,
)

configured_origins = os.getenv(
    "CORS_ORIGINS", "http://localhost:4200,http://127.0.0.1:4200"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in configured_origins.split(",") if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)

app.include_router(employees.router, prefix="/api/employees", tags=["employees"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(approvals.router, prefix="/api/approvals", tags=["approvals"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])


@app.get("/")
def home() -> dict[str, str]:
    return {"message": "Welcome to VYORA API"}


@app.get("/health/db")
def database_health() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"database": "Connected successfully!"}
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Database connection failed") from None
