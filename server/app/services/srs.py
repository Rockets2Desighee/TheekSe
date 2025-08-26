import json, os, time
from typing import Dict, Any, List

ROOT = os.environ.get("DATA_ROOT", os.path.join(os.path.dirname(__file__), "..", "data"))
def user_file(user_id: str):  # simple per-user json
    d = os.path.join(ROOT, "users", user_id)
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "srs.json")

# Minimal SM-2-lite
def update_sm2(card: Dict[str, Any], grade: int) -> Dict[str, Any]:
    now = int(time.time())
    ef = card.get("ef", 2.5)
    rep = card.get("rep", 0)
    interval = card.get("ivl", 0)

    if grade < 3:
        rep = 0
        interval = 1
    else:
        if rep == 0:
            interval = 1
        elif rep == 1:
            interval = 6
        else:
            interval = int(round(interval * ef))
        rep += 1
        ef = ef + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02))
        if ef < 1.3:
            ef = 1.3

    card.update({"ef": ef, "rep": rep, "ivl": interval, "due": now + interval * 86400})
    return card

def load_cards(user_id: str) -> List[Dict[str, Any]]:
    path = user_file(user_id)
    if not os.path.exists(path):
        return []
    with open(path, "r") as f:
        return json.load(f)

def save_cards(user_id: str, cards: List[Dict[str, Any]]):
    path = user_file(user_id)
    with open(path, "w") as f:
        json.dump(cards, f)

# seed a few if empty
SEED = [
    {"id": "vx", "front": "Recall: vx in terms of v and θ.", "back": "vx = v cosθ"},
    {"id": "vy", "front": "Recall: vy in terms of v and θ.", "back": "vy = v sinθ"},
    {"id": "tof", "front": "Recall: time of flight (equal heights).", "back": "t = 2 v sinθ / g"},
]

def ensure_seed(user_id: str):
    cards = load_cards(user_id)
    if not cards:
        now = int(time.time())
        for c in SEED:
            c.update({"ef": 2.5, "rep": 0, "ivl": 0, "due": now})
        save_cards(user_id, SEED)
