from fastapi import APIRouter, Query
from pydantic import BaseModel
from pathlib import Path
import json
from typing import Dict, List, Optional

router = APIRouter()

SCOPE_FILE = Path("server/content/scope_physics.json")

class Node(BaseModel):
    id: str
    name: str
    depth: str
    prereqs: List[str] = []
    summary: Optional[str] = None

class Edge(BaseModel):
    fro: str
    to: str

class GraphPayload(BaseModel):
    subject: str
    nodes: List[Node]
    edges: List[Edge]
    mastery: Dict[str, float]
    current_nodes: List[str]

@router.get("/scope/graph", response_model=GraphPayload)
def get_scope_graph(subject: str = Query("Physics"), lesson_id: Optional[str] = None):
    if not SCOPE_FILE.exists():
        return GraphPayload(subject=subject, nodes=[], edges=[], mastery={}, current_nodes=[])
    raw = json.loads(SCOPE_FILE.read_text())
    nodes = [Node(**n) for n in raw.get("nodes", [])]
    edges = [Edge(fro=e.get("from"), to=e.get("to")) for e in raw.get("edges", [])]
    # seed mastery (placeholder): everything low, lesson-related a bit higher
    mastery = {n.id: 0.25 for n in nodes}
    if lesson_id:
        for nid in raw.get("lesson_map", {}).get(lesson_id, []):
            mastery[nid] = 0.45
    return GraphPayload(
        subject=raw.get("subject", subject),
        nodes=nodes,
        edges=edges,
        mastery=mastery,
        current_nodes=raw.get("lesson_map", {}).get(lesson_id or "", [])
    )
