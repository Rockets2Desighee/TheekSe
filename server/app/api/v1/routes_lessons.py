from fastapi import APIRouter, HTTPException, Query
from pathlib import Path
from app.services.content_store import ContentStore

router = APIRouter()
_store = ContentStore(Path("server/content"))
_store.reload()

@router.get("/catalog")
def catalog():
    return {"lessons": _store.list_lessons()}

@router.get("/lesson/{lesson_id}")
def get_lesson(lesson_id: str, mode: str = Query("teach")):
    L = _store.get_lesson(lesson_id)
    if not L:
        raise HTTPException(404, "lesson not found")
    steps = L.get("walkthrough", {}).get(mode, L.get("walkthrough", {}).get("teach", []))
    return {
        "id": L["id"],
        "title": L.get("title",""),
        "subject": L.get("subject",""),
        "why": L.get("why",""),
        "mode": mode,
        "walkthrough": steps
    }
