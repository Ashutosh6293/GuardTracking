# backend/app/routers/routes.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models

router = APIRouter(prefix="/api/routes", tags=["Routes"])

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/")
def get_routes(db: Session = Depends(get_db)):
    try:
        routes = db.query(models.Route).all()
        return {"routes": [{"id": r.id, "name": r.name} for r in routes]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
