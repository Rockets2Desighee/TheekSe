from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from ...services import srs as svc

router = APIRouter(prefix="/api/v1/srs", tags=["srs"])

# naive user (until auth)
def get_user_id() -> str:
    return "local_user"

@router.get("/today")
def srs_today(cap: int = 60) -> Dict[str, Any]:
    user_id = get_user_id()
    svc.ensure_seed(user_id)
    cards = svc.load_cards(user_id)
    now = __import__("time").time()
    due = [c for c in cards if c.get("due", 0) <= now]
    return {"cards": due[:cap]}

@router.post("/answer")
def srs_answer(payload: Dict[str, Any]):
    user_id = get_user_id()
    card_id = payload.get("id")
    grade = int(payload.get("grade", 3))  # 0..5
    if card_id is None:
        raise HTTPException(400, "Missing id")

    cards = svc.load_cards(user_id)
    for c in cards:
        if c["id"] == card_id:
            svc.update_sm2(c, grade)
            break
    else:
        raise HTTPException(404, "Card not found")

    svc.save_cards(user_id, cards)
    return {"ok": True}
