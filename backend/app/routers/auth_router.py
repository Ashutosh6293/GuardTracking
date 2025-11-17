from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordRequestForm
from app import schemas, models
from app.auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_db,
)
from app.database import SessionLocal   # ✅ This import is REQUIRED

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


# ✅ REGISTER USER
@router.post("/register")
def register(user_in: schemas.UserCreate):
    db = SessionLocal()
    try:
        existing = db.query(models.User).filter(models.User.phone == user_in.phone).first()
        if existing:
            raise HTTPException(status_code=400, detail="Phone already registered")

        hashed_pwd = get_password_hash(user_in.password)
        user = models.User(
            name=user_in.name.strip(),
            phone=user_in.phone.strip(),
            password_hash=hashed_pwd,
            role=user_in.role
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {
            "ok": True,
            "user": {
                "id": user.id,
                "name": user.name,
                "phone": user.phone,
                "role": user.role.value
            }
        }
    finally:
        db.close()


# ✅ LOGIN USER (TOKEN)
@router.post("/token", response_model=schemas.TokenResp)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.phone == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect phone or password")

    token = create_access_token({"id": user.id, "role": user.role.value})
    return {"access_token": token, "token_type": "bearer"}
