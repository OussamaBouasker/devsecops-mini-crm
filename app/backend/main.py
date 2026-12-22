import os
from datetime import datetime
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/minicrm"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ServiceRequestModel(Base):
    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)
    client_name = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    service = Column(String(120), nullable=False)
    scheduled_date = Column(String(30), nullable=True)
    status = Column(String(30), default="En attente")
    created_at = Column(DateTime, default=datetime.utcnow)


class RequestCreate(BaseModel):
    client_name: str
    phone: str
    service: str
    scheduled_date: Optional[str] = None


class RequestResponse(RequestCreate):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


app = FastAPI(title="DevSecOps Mini-CRM API")

# Autoriser le front Angular en local et en K8s
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/requests", response_model=List[RequestResponse])
def list_requests():
    with SessionLocal() as db:
        return db.query(ServiceRequestModel).order_by(ServiceRequestModel.id.desc()).all()


@app.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(payload: RequestCreate):
    with SessionLocal() as db:
        item = ServiceRequestModel(**payload.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item


@app.delete("/requests/{request_id}", status_code=204)
def delete_request(request_id: int):
    with SessionLocal() as db:
        item = db.query(ServiceRequestModel).filter(ServiceRequestModel.id == request_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Request not found")
        db.delete(item)
        db.commit()