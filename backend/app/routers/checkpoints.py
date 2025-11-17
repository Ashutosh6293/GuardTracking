from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models

router = APIRouter(prefix="/api/checkpoints", tags=["Checkpoints"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/", summary="List checkpoints")
def list_checkpoints(db: Session = Depends(get_db)):
    cps = db.query(models.Checkpoint).all()
    out = []
    for c in cps:
        out.append({
            "id": c.id,
            "name": c.name,
            "number": c.number,
            "lat": c.lat,
            "lng": c.lng,
            "qr_path": c.qr_path,
            "qr_data": c.qr_data,
        })
    return {"ok": True, "checkpoints": out}

@router.get("/{checkpoint_id}/qr_text", summary="Get stored QR payload/text for checkpoint")
def get_checkpoint_qr_text(checkpoint_id: int, db: Session = Depends(get_db)):
    cp = db.query(models.Checkpoint).filter(models.Checkpoint.id == checkpoint_id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Checkpoint not found")
    return {"ok": True, "qr_text": cp.qr_data}