from passlib.context import CryptContext
from jose import jwt, JWTError
from datetime import datetime, timedelta
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app.config import JWT_SECRET
from app import models
from app.database import SessionLocal

# ✅ Proper bcrypt context
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")


# ✅ Hash password safely
def get_password_hash(password: str):
    if not password:
        raise ValueError("Password cannot be empty")

    print("🔐 Raw password received:", repr(password))
    print("🔢 Byte length before truncate:", len(password.encode('utf-8')))

    clean_bytes = password.encode("utf-8")[:72]
    clean_pass = clean_bytes.decode("utf-8", errors="ignore")

    print("✅ Byte length after truncate:", len(clean_pass.encode('utf-8')))

    return pwd_ctx.hash(clean_pass)



def verify_password(plain, hashed):
    clean_bytes = plain.encode("utf-8")[:72]
    clean_pass = clean_bytes.decode("utf-8", errors="ignore")
    return pwd_ctx.verify(clean_pass, hashed)


def create_access_token(data: dict, expires_minutes: int = 12 * 60):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=expires_minutes)
    to_encode.update({"exp": expire})
    encoded = jwt.encode(to_encode, JWT_SECRET, algorithm="HS256")
    return encoded


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials"
    )
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id: int = payload.get("id")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    db = SessionLocal()
    user = db.query(models.User).filter(models.User.id == user_id).first()
    db.close()
    if user is None:
        raise credentials_exception
    return user
