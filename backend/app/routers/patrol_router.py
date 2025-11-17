# app/routers/patrol_router.py

from fastapi import APIRouter, HTTPException, Request
from app.database import SessionLocal
from app import models
from app.utils.geo import haversine_meters
from datetime import datetime, date

router = APIRouter(prefix="/api/patrol", tags=["patrol"])

@router.post("/scan")
async def scan_handler(request: Request):
    """
    QR me sirf checkpoint number hota hai.
    Frontend se: guard_id, gps_lat, gps_lng, checkpoint_number aayega.
    """
    body = await request.json()

    checkpoint_number = body.get("checkpoint_number")
    gps_lat = body.get("gps_lat")
    gps_lng = body.get("gps_lng")
    guard_id = body.get("guard_id")

    if not all([checkpoint_number, gps_lat, gps_lng, guard_id]):
        raise HTTPException(status_code=400, detail="Missing parameters")

    try:
        checkpoint_number = int(str(checkpoint_number).strip())
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid checkpoint number")

    db = SessionLocal()
    try:
        # ✅ CHECKPOINT BY NUMBER
        checkpoint = db.query(models.Checkpoint).filter(
            models.Checkpoint.number == checkpoint_number
        ).first()

        if not checkpoint:
            raise HTTPException(status_code=404, detail="Checkpoint not found")

        checkpoint_lat = float(checkpoint.lat)
        checkpoint_lng = float(checkpoint.lng)

        # ✅ Distance check
        dist = haversine_meters(checkpoint_lat, checkpoint_lng, float(gps_lat), float(gps_lng))
        if dist > 5:
            raise HTTPException(status_code=403, detail=f"Out of range: {dist:.2f} meters")

        # ✅ Route + order validation (same as pehle)
        assignment = db.query(models.Assignment).filter(
            models.Assignment.guard_id == guard_id,
            models.Assignment.date == date.today()
        ).first()

        if not assignment:
            raise HTTPException(status_code=403, detail="No route assigned for today")

        route_checkpoints = db.query(models.RouteCheckpoint).filter(
            models.RouteCheckpoint.route_id == assignment.route_id
        ).order_by(models.RouteCheckpoint.order).all()

        last_log = db.query(models.PatrolLog).filter(
            models.PatrolLog.guard_id == guard_id,
            models.PatrolLog.route_id == assignment.route_id
        ).order_by(models.PatrolLog.id.desc()).first()

        next_order = 1 if not last_log else (last_log.order_number or 0) + 1

        if next_order > len(route_checkpoints):
            raise HTTPException(status_code=400, detail="Route already completed today")

        expected_cp = route_checkpoints[next_order - 1]
        if checkpoint.id != expected_cp.checkpoint_id:
            raise HTTPException(
                status_code=403,
                detail=f"Please scan checkpoint #{expected_cp.order} next"
            )

        # ✅ SAVE LOG
        log = models.PatrolLog(
            guard_id=guard_id,
            route_id=assignment.route_id,
            checkpoint_id=checkpoint.id,
            gps_lat=float(gps_lat),
            gps_lng=float(gps_lng),
            status="verified",
            order_number=next_order,
            scanned_at=datetime.now()
        )
        db.add(log)
        db.commit()
        db.refresh(log)

        return {
            "ok": True,
            "message": f"Checkpoint {checkpoint.name} verified successfully",
            "order": next_order,
            "distance_m": round(dist, 2)
        }

    finally:
        db.close()
