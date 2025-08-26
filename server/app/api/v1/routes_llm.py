from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

class ExplainReq(BaseModel):
    span: str
    question: str | None = None
    mode: str | None = "teach"

class ExplainResp(BaseModel):
    answer: str
    mode: str = "stub"

@router.post("/llm/explain", response_model=ExplainResp)
def explain(req: ExplainReq):
    span = (req.span or "").strip()
    q = (req.question or "").strip()
    # ultra-simple, deterministic “explanation” so we don’t need a model yet
    gloss = span.replace("vx", "horizontal speed (vx)")\
                .replace("vy", "vertical speed (vy)")\
                .replace("θ", "theta")\
                .replace("g", "gravity (g)")
    answer = (
        f"In plain words: {gloss}.\n"
        + (f"You asked: “{q}”. Short hint: focus on the role of units and which component (cos vs sin) matches adjacent/opposite.\n" if q else "")
        + "This is a stubbed explainer; when the local LLM is connected we’ll swap this for a true rewrite."
    )
    return ExplainResp(answer=answer, mode="stub")
