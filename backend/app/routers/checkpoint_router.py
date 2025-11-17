from fastapi import APIRouter, HTTPException, Depends
import os
from app import schemas, models
from app.database import SessionLocal
from app.utils.qrcode_utils import generate_qr_file
import json

router = APIRouter(prefix="/api/checkpoints", tags=["checkpoints"])


@router.post("/create")
def create_checkpoint(cp: schemas.CheckpointCreate, current_user=Depends(lambda: None)):
    db = SessionLocal()

    existing = db.query(models.Checkpoint).filter(models.Checkpoint.number == cp.number).first()
    if existing:
        db.close()
        raise HTTPException(status_code=400, detail="Checkpoint number already exists")

    checkpoint = models.Checkpoint(
        number=cp.number,
        name=cp.name,
        lat=cp.lat,
        lng=cp.lng
    )
    db.add(checkpoint)
    db.commit()
    db.refresh(checkpoint)

    # ✅ ab QR ke andar sirf number hoga
    qr_path, qr_text = generate_qr_file(cp.number, cp.lat, cp.lng)

    checkpoint.qr_path = "/" + qr_path
    checkpoint.qr_data = qr_text    # "8" jaise plain text
    db.add(checkpoint)
    db.commit()
    db.refresh(checkpoint)
    db.close()

    return {
        "ok": True,
        "checkpoint": {
            "id": checkpoint.id,
            "number": checkpoint.number,
            "name": checkpoint.name,
            "lat": checkpoint.lat,
            "lng": checkpoint.lng,
            "qr_path": checkpoint.qr_path,
            "qr_data": checkpoint.qr_data,
        }
    }

@router.get("/")
def list_checkpoints():
    db = SessionLocal()
    cps = db.query(models.Checkpoint).all()
    result = [
        {
            "id": c.id,
            "number": c.number,
            "name": c.name,
            "lat": c.lat,
            "lng": c.lng,
            "qr_path": getattr(c, "qr_path", None),
        }
        for c in cps
    ]
    db.close()
    return {"ok": True, "checkpoints": result}
