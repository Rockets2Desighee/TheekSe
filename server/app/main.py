from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.api.v1.routes_scope import router as scope_router
from app.api.v1.routes_lessons import router as lessons_router
from app.api.v1.routes_practice import router as practice_router 
from .api.v1 import routes_srs


app = FastAPI(title="Adaptive Learning Platform (dev, FS store)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173","http://127.0.0.1:5173","http://localhost:3000"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

app.mount("/assets", StaticFiles(directory=str(Path("server/assets"))), name="assets")

app.include_router(scope_router, prefix="/api/v1", tags=["scope"])
app.include_router(lessons_router, prefix="/api/v1", tags=["lessons"])
app.include_router(practice_router, prefix="/api/v1", tags=["practice"])
app.include_router(routes_srs.router)


@app.get("/health")
def health():
    return {"ok": True}
