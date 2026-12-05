from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import auth, clients, users, audits, roles, installations, room_types

from fastapi.staticfiles import StaticFiles
import os

app = FastAPI(
    title="massEPA Admin Backend API",
    description="Python API for user authentication and clients directory management.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads folder to serve static files (like photos and floorplans)
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
uploads_dir = os.path.join(backend_dir, "uploads")
photos_dir = os.path.join(uploads_dir, "photos")
os.makedirs(uploads_dir, exist_ok=True)
os.makedirs(photos_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

app.include_router(auth.router)
app.include_router(clients.router)
app.include_router(users.router)
app.include_router(audits.router)
app.include_router(roles.router)
app.include_router(installations.router)
app.include_router(room_types.router)

@app.get("/")
def read_root():
    return {
        "message": "massEPA Admin Backend API is running.",
        "docs_url": "/docs"
    }
