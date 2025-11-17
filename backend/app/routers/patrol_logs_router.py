from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import SessionLocal
from app import models

router = APIRouter(prefix="/api/patrol_logs", tags=["Patrol Logs"])

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ✅ GET: All patrol logs (for admin)
@router.get("/")
def get_all_logs(db: Session = Depends(get_db)):
    logs = db.query(models.PatrolLog).order_by(models.PatrolLog.time.desc()).all()
    out = []
    for log in logs:
        checkpoint = db.query(models.Checkpoint).filter(models.Checkpoint.id == log.checkpoint_id).first()
        guard = db.query(models.User).filter(models.User.id == log.guard_id).first()
        route = db.query(models.Route).filter(models.Route.id == log.route_id).first()
        out.append({
            "id": log.id,
            "guard_name": guard.name if guard else "Unknown",
            "route_name": route.name if route else "Unknown",
            "checkpoint_name": checkpoint.name if checkpoint else "Unknown",
            "gps_lat": log.gps_lat,
            "gps_lng": log.gps_lng,
            "status": log.status,
            "order": log.order_number,
            "time": log.time.isoformat() if log.time else None
        })
    return {"ok": True, "logs": out}


# ✅ POST: Save new patrol log (for guard app)
from pydantic import BaseModel

class PatrolLogCreate(BaseModel):
    guard_id: int
    route_id: int
    checkpoint_id: int
    gps_lat: float
    gps_lng: float
    status: str = "completed"
    order_number: int | None = None


@router.post("/create")
def create_patrol_log(payload: PatrolLogCreate, db: Session = Depends(get_db)):
    print("📩 Received payload:", payload)

    # Validate existence
    guard = db.query(models.User).filter(models.User.id == payload.guard_id).first()
    route = db.query(models.Route).filter(models.Route.id == payload.route_id).first()
    checkpoint = db.query(models.Checkpoint).filter(models.Checkpoint.id == payload.checkpoint_id).first()

    if not guard:
        raise HTTPException(status_code=404, detail="Guard not found")
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    if not checkpoint:
        raise HTTPException(status_code=404, detail="Checkpoint not found")

    new_log = models.PatrolLog(
        guard_id=payload.guard_id,
        route_id=payload.route_id,
        checkpoint_id=payload.checkpoint_id,
        gps_lat=payload.gps_lat,
        gps_lng=payload.gps_lng,
        status=payload.status,
        time=datetime.utcnow(),
    )

    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    print("✅ New patrol log saved:", new_log.id)
    return {"message": "✅ Patrol log saved successfully", "log_id": new_log.id}
