from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from app import models, schemas
from app.database import SessionLocal

router = APIRouter(prefix="/api/routes", tags=["routes"])

# ---------- DB Dependency ----------
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ---------- CREATE ROUTE ----------
@router.post("/create", response_model=schemas.RouteOut)
def create_route(route: schemas.RouteCreate, db: Session = Depends(get_db)):
    if not route.checkpoint_ids:
        raise HTTPException(status_code=400, detail="At least one checkpoint required")

    new_route = models.Route(name=route.name)
    db.add(new_route)
    db.commit()
    db.refresh(new_route)

    for idx, cp_id in enumerate(route.checkpoint_ids, start=1):
        checkpoint = db.query(models.Checkpoint).filter(models.Checkpoint.id == cp_id).first()
        if not checkpoint:
            raise HTTPException(status_code=404, detail=f"Checkpoint ID {cp_id} not found")
        db.add(models.RouteCheckpoint(route_id=new_route.id, checkpoint_id=cp_id, order=idx))

    db.commit()
    db.refresh(new_route)

    checkpoints = db.query(models.RouteCheckpoint).filter(
        models.RouteCheckpoint.route_id == new_route.id
    ).order_by(models.RouteCheckpoint.order).all()

    return {
        "id": new_route.id,
        "name": new_route.name,
        "checkpoints": [
            {
                "order": rc.order,
                "checkpoint": {
                    "id": rc.checkpoint.id,
                    "number": rc.checkpoint.number,
                    "name": rc.checkpoint.name,
                    "lat": rc.checkpoint.lat,
                    "lng": rc.checkpoint.lng,
                    "qr_path": rc.checkpoint.qr_path,
                },
            }
            for rc in checkpoints
        ],
    }

# ---------- PATROL LOGS ----------
@router.get("/patrol-logs")
def get_patrol_logs(db: Session = Depends(get_db)):
    logs = db.query(models.PatrolLog).all()
    result = []
    for log in logs:
        checkpoint = db.query(models.Checkpoint).filter(models.Checkpoint.id == log.checkpoint_id).first()
        guard = db.query(models.Guard).filter(models.Guard.id == log.guard_id).first()
        result.append({
            "id": log.id,
            "checkpoint_name": checkpoint.name if checkpoint else None,
            "checkpoint_number": checkpoint.number if checkpoint else None,
            "guard_name": guard.name if guard else None,
            "gps_lat": log.gps_lat,
            "gps_lng": log.gps_lng,
            "status": log.status,
            "timestamp": log.timestamp.isoformat() if hasattr(log, "timestamp") else None,
        })
    return {"ok": True, "logs": result}

# ---------- LIST ROUTES ----------
@router.get("/", response_model=list[schemas.RouteOut])
def list_routes(db: Session = Depends(get_db)):
    routes = db.query(models.Route).all()
    out = []
    for r in routes:
        cps = db.query(models.RouteCheckpoint).filter(
            models.RouteCheckpoint.route_id == r.id
        ).order_by(models.RouteCheckpoint.order).all()
        out.append({
            "id": r.id,
            "name": r.name,
            "checkpoints": [
                {
                    "order": rc.order,
                    "checkpoint": {
                        "id": rc.checkpoint.id,
                        "number": rc.checkpoint.number,
                        "name": rc.checkpoint.name,
                        "lat": rc.checkpoint.lat,
                        "lng": rc.checkpoint.lng,
                        "qr_path": rc.checkpoint.qr_path,
                    },
                } for rc in cps
            ],
        })
    return out


# ---------- MAP ROUTE ----------
@router.get("/map/{route_id}")
def get_route_map(route_id: int, db: Session = Depends(get_db)):
    route = db.query(models.Route).filter(models.Route.id == route_id).first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    cps = db.query(models.RouteCheckpoint).filter(
        models.RouteCheckpoint.route_id == route.id
    ).order_by(models.RouteCheckpoint.order).all()

    return {
        "id": route.id,
        "name": route.name,
        "points": [
            {"lat": rc.checkpoint.lat, "lng": rc.checkpoint.lng, "name": rc.checkpoint.name}
            for rc in cps
        ],
    }
