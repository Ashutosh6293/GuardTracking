from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

# ---------- USER ----------
class UserCreate(BaseModel):
    name: str
    phone: str
    password: str
    role: Optional[str] = "guard"

class UserOut(BaseModel):
    id: int
    name: str
    phone: str
    role: str

    class Config:
        orm_mode = True

class TokenResp(BaseModel):
    access_token: str
    token_type: str = "bearer"

# ---------- CHECKPOINT ----------
class CheckpointCreate(BaseModel):
    number: int
    name: str
    lat: float
    lng: float

class CheckpointOut(BaseModel):
    id: int
    number: int
    name: str
    lat: float
    lng: float
    qr_path: Optional[str]

    class Config:
        orm_mode = True

# ---------- ROUTE CREATION ----------
class RouteCreate(BaseModel):
    name: str
    checkpoint_ids: List[int]

class RouteCheckpointOut(BaseModel):
    order: int
    checkpoint: CheckpointOut

    class Config:
        orm_mode = True

class RouteOut(BaseModel):
    id: int
    name: str
    checkpoints: List[RouteCheckpointOut]

    class Config:
        orm_mode = True
