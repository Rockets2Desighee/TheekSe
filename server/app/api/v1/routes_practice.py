from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict, Iterable
from app.services.grading import grade_text_expr, grade_number, grade_choice, grade_explain

router = APIRouter()

class GradeReq(BaseModel):
    kind: Literal["ask_text","ask_number","derive_chain","ask_choice","explain_box"]
    input: Optional[str] = None
    expect: Optional[str | float] = None
    tolerance: Optional[float] = 0.0
    # derive_chain:
    inputs: Optional[List[Dict[str,str]]] = None
    chain: Optional[List[Dict[str,str]]] = None
    # choice:
    correct_ids: Optional[List[str]] = None
    # explain:
    keywords: Optional[List[str]] = None
    min_words: Optional[int] = 20

@router.post("/grade")
def grade(req: GradeReq):
    if req.kind == "ask_text":
        r = grade_text_expr(req.input or "", str(req.expect or ""))
        return {"correct": r.correct, "normalized_input": r.normalized_input, "expected": r.expected, "feedback": r.feedback}

    if req.kind == "ask_number":
        exp = float(req.expect) if isinstance(req.expect, (int, float)) else float(str(req.expect))
        tol = float(req.tolerance or 0.0)
        return grade_number(req.input or "", exp, tol)

    if req.kind == "derive_chain":
        exp_by_slot = {c["slot"]: c["expect"] for c in (req.chain or [])}
        inp_by_slot = {i["slot"]: i["input"] for i in (req.inputs or [])}
        per = {}
        all_ok = True
        for slot, expect in exp_by_slot.items():
            ans = inp_by_slot.get(slot, "")
            r = grade_text_expr(ans, expect)
            per[slot] = {"correct": r.correct, "input": r.normalized_input, "expected": r.expected, "feedback": r.feedback}
            all_ok = all_ok and r.correct
        return {"correct": all_ok, "per_slot": per}

    if req.kind == "ask_choice":
        return grade_choice(req.input or "", req.correct_ids or [str(req.expect or "")])

    if req.kind == "explain_box":
        return grade_explain(req.input or "", req.keywords or [], int(req.min_words or 20))

    return {"correct": False, "error": "unsupported kind"}
