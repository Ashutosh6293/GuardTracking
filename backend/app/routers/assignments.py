from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app import models
from app.database import get_db

router = APIRouter(prefix="/api/assignments", tags=["Assignments"])

class AssignmentCreate(BaseModel):
    guard_id: int
    route_id: int
    date: str


@router.post("/create")
def create_assignment(payload: AssignmentCreate, db: Session = Depends(get_db)):
    # Validate guard and route
    guard = db.query(models.User).filter(models.User.id == payload.guard_id).first()
    route = db.query(models.Route).filter(models.Route.id == payload.route_id).first()

    if not guard or not route:
        raise HTTPException(status_code=404, detail="Guard or Route not found")

    # Create assignment
    new_assign = models.Assignment(
        guard_id=payload.guard_id,
        route_id=payload.route_id,
        date=payload.date
    )
    db.add(new_assign)
    db.commit()
    db.refresh(new_assign)

    return {"message": "✅ Route assigned successfully", "assignment_id": new_assign.id}
# ✅ New route: get assigned route for a guard
@router.get("/guard/{guard_id}")
def get_guard_route(guard_id: int, db: Session = Depends(get_db)):
    assignment = (
        db.query(models.Assignment)
        .filter(models.Assignment.guard_id == guard_id)
        .order_by(models.Assignment.date.desc())
        .first()
    )

    if not assignment:
        raise HTTPException(status_code=404, detail="No assignment found for this guard")

    route = (
        db.query(models.Route)
        .filter(models.Route.id == assignment.route_id)
        .first()
    )

    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    checkpoints = (
        db.query(models.RouteCheckpoint)
        .filter(models.RouteCheckpoint.route_id == route.id)
        .order_by(models.RouteCheckpoint.order.asc())
        .all()
    )

    result = {
        "ok": True,
        "route": {
            "id": route.id,
            "name": route.name,
            "checkpoints": [
                {
                    "order": cp.order,
                    "checkpoint": {
                        "id": cp.checkpoint.id,
                        "number": cp.checkpoint.number,
                        "name": cp.checkpoint.name,
                        "lat": cp.checkpoint.lat,
                        "lng": cp.checkpoint.lng,
                    },
                }
                for cp in checkpoints
            ],
        },
    }

    return result