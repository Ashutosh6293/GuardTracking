# from backend.app.routers import assignments
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routers import (
    auth_router, 
    checkpoint_router, 
    patrol_router,
    route_router,
    patrol_logs_router,
    users, routes, assignments
)
import os
import uvicorn

app = FastAPI(title="Guard Tracking System")

# ✅ CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Serve static QR images
qr_dir = os.path.join(os.getcwd(), "app", "static", "qrcodes")
os.makedirs(qr_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory="app/static"), name="static")

# ✅ Include Routers
app.include_router(auth_router.router)
app.include_router(checkpoint_router.router)
app.include_router(patrol_router.router)
app.include_router(route_router.router)
app.include_router(assignments.router)
app.include_router(users.router)
app.include_router(routes.router)
app.include_router(patrol_logs_router.router)


@app.get("/")
def root():
    return {"message": "Guard Tracking System API Running"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
