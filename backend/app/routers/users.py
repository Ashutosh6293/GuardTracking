# backend/app/routers/users.py
from fastapi import APIRouter, HTTPException
from app import models, database

router = APIRouter(prefix="/api", tags=["Users"])

@router.get("/users")
def get_users(role: str = None):
    session = database.SessionLocal()
    try:
        query = session.query(models.User)
        if role:
            query = query.filter(models.User.role == role)
        users = query.all()

        return {
            "users": [
                {"id": u.id, "name": u.name, "phone": u.phone, "role": u.role}
                for u in users
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        session.close()
