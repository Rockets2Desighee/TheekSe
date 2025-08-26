from pathlib import Path
import json
from typing import Any, Dict, List

class ContentStore:
    def __init__(self, content_dir: Path):
        self.content_dir = content_dir
        self.lessons: Dict[str, Dict[str, Any]] = {}
        self.content_dir.mkdir(parents=True, exist_ok=True)

    def reload(self):
        self.lessons.clear()
        for p in self.content_dir.glob("*.json"):
            try:
                pack = json.loads(p.read_text())
                for L in pack.get("lessons", []):
                    self.lessons[L["id"]] = L
            except Exception as e:
                print("Failed to load", p.name, e)

    def list_lessons(self) -> List[Dict[str, Any]]:
        return [
            {"id": lid, "title": L.get("title",""), "subject": L.get("subject","")}
            for lid, L in self.lessons.items()
        ]

    def get_lesson(self, lesson_id: str) -> Dict[str, Any] | None:
        return self.lessons.get(lesson_id)
