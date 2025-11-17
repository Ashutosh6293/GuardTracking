from sqlalchemy import Column, Integer, String, DateTime, Enum, Float, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
import enum
from datetime import datetime

# ---------- ENUM CLASSES ----------
class RoleEnum(str, enum.Enum):
    admin = "admin"
    guard = "guard"

class StatusEnum(str, enum.Enum):
    on_time = "on-time"
    late = "late"
    invalid = "invalid"
    out_of_range = "out-of-range"

# ---------- USER MODEL ----------
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    phone = Column(String(50), unique=True, index=True)
    password_hash = Column(String(255))
    role = Column(Enum(RoleEnum), default=RoleEnum.guard)

# ---------- CHECKPOINT MODEL ----------
class Checkpoint(Base):
    __tablename__ = "checkpoints"

    id = Column(Integer, primary_key=True, index=True)
    number = Column(Integer, unique=True, index=True)
    name = Column(String(255))
    lat = Column(Float(precision=7))
    lng = Column(Float(precision=7))
    qr_path = Column(String(255), nullable=True)
    qr_data = Column(String(1024), nullable=True)   # <-- added: store original QR payload/text

    # Reverse relationship for route checkpoints
    route_links = relationship("RouteCheckpoint", back_populates="checkpoint")

# ---------- ROUTE MODEL ----------
class Route(Base):
    __tablename__ = "routes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)

    # Relationship with RouteCheckpoint
    checkpoints = relationship("RouteCheckpoint", back_populates="route", cascade="all, delete-orphan")

# ---------- ROUTE-CHECKPOINT LINK MODEL ----------
class RouteCheckpoint(Base):
    __tablename__ = "route_checkpoints"

    id = Column(Integer, primary_key=True, index=True)
    route_id = Column(Integer, ForeignKey("routes.id"))
    checkpoint_id = Column(Integer, ForeignKey("checkpoints.id"))
    order = Column(Integer)

    route = relationship("Route", back_populates="checkpoints")
    checkpoint = relationship("Checkpoint")

# ---------- ASSIGNMENT MODEL ----------
class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True)
    route_id = Column(Integer, ForeignKey("routes.id"))
    guard_id = Column(Integer, ForeignKey("users.id"))
    date = Column(Date)

# ---------- PATROL LOG MODEL ----------
class PatrolLog(Base):
    __tablename__ = "patrol_logs"

    id = Column(Integer, primary_key=True)
    guard_id = Column(Integer, ForeignKey("users.id"))
    route_id = Column(Integer, ForeignKey("routes.id"))
    checkpoint_id = Column(Integer, ForeignKey("checkpoints.id"))
    gps_lat = Column(Float(precision=7))
    gps_lng = Column(Float(precision=7))
    status = Column(String(50), default="completed")
    scanned_at = Column(DateTime, default=datetime.utcnow)
    time = Column(DateTime, default=datetime.utcnow)
    order_number = Column(Integer, nullable=True)
    photo_path = Column(String(255), nullable=True)
