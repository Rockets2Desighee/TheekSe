from dataclasses import dataclass
from typing import Optional
import re
from .expression import normalize_expr

import re, math
from dataclasses import dataclass
from typing import Optional, Iterable
from .expression import normalize_expr

@dataclass
class GradeResult:
    correct: bool
    normalized_input: str
    expected: str
    feedback: Optional[str] = None

# tokens like: sinθ, cosθ, sqrt, v, g, pi, numbers, and simple ^2
_TOKEN = re.compile(r"(sinθ|cosθ|tanθ|sqrt|pi|[a-z]+|\d+(?:\.\d+)?|\^2)")

def _commutative_equal(a: str, b: str) -> bool:
    """If both strings look like pure multiplicative forms (no + - /), compare as multisets of tokens."""
    if any(op in a for op in "+-/") or any(op in b for op in "+-/"):
        return False
    # If exponents appear, treat '^2' as its own token (good enough for early steps)
    ta = sorted(_TOKEN.findall(a))
    tb = sorted(_TOKEN.findall(b))
    return ta == tb and bool(ta)  # non-empty tokens

def grade_text_expr(student: str, expected: str) -> GradeResult:
    n_in = normalize_expr(student)
    n_exp = normalize_expr(expected or "")
    ok = n_in == n_exp or _commutative_equal(n_in, n_exp)
    fb = None
    if not ok:
        if "cos" in n_exp and "sin" in n_in:
            fb = "Check cos vs sin on the horizontal component."
        elif "sin" in n_exp and "cos" in n_in:
            fb = "This step expects a sine factor."
        elif "^2" in n_exp and "^2" not in n_in:
            fb = "Looks like you might be missing a square."
    return GradeResult(correct=ok, normalized_input=n_in, expected=n_exp, feedback=fb)

# ----------Number grading: tolerance + unit-friendly parsing ------------------

_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")

def _parse_number(s: str) -> Optional[float]:
    if s is None:
        return None
    m = _NUM.search(s.replace(",", ""))  # tolerate commas
    return float(m.group(0)) if m else None

def grade_number(student: str | float, expect: float, tolerance: float) -> dict:
    """Absolute tolerance check; future: add relative with a flag."""
    val = float(student) if isinstance(student, (int, float)) else _parse_number(student)
    if val is None:
        return {"correct": False, "value": None, "expected": expect, "feedback": "Enter a number (units optional)."}
    delta = abs(val - expect)
    return {
        "correct": delta <= tolerance,
        "value": val,
        "expected": expect,
        "delta": delta,
        "within": tolerance
    }





@dataclass
class GradeResult:
    correct: bool
    normalized_input: str
    expected: str
    feedback: Optional[str] = None

_TOKEN = re.compile(r"(sinθ|cosθ|tanθ|sqrt|pi|[a-z]+|\d+(?:\.\d+)?|\^2)")
_NUM = re.compile(r"[-+]?\d+(?:\.\d+)?")

def _commutative_equal(a: str, b: str) -> bool:
    if any(op in a for op in "+-/") or any(op in b for op in "+-/"):
        return False
    ta = sorted(_TOKEN.findall(a))
    tb = sorted(_TOKEN.findall(b))
    return ta == tb and bool(ta)

def grade_text_expr(student: str, expected: str) -> GradeResult:
    n_in = normalize_expr(student)
    n_exp = normalize_expr(expected or "")
    ok = n_in == n_exp or _commutative_equal(n_in, n_exp)
    fb = None
    if not ok:
        if "cos" in n_exp and "sin" in n_in:
            fb = "Check cos vs sin on the horizontal component."
        elif "sin" in n_exp and "cos" in n_in:
            fb = "This step expects a sine factor."
        elif "^2" in n_exp and "^2" not in n_in:
            fb = "Looks like you might be missing a square."
    return GradeResult(correct=ok, normalized_input=n_in, expected=n_exp, feedback=fb)

def _parse_number(s: str) -> Optional[float]:
    if s is None: return None
    m = _NUM.search(str(s).replace(",", ""))
    return float(m.group(0)) if m else None

def grade_number(student: str | float, expect: float, tolerance: float) -> dict:
    val = float(student) if isinstance(student, (int, float)) else _parse_number(student)
    if val is None:
        return {"correct": False, "value": None, "expected": expect, "feedback": "Enter a number (units optional)."}
    delta = abs(val - expect)
    return {"correct": delta <= tolerance, "value": val, "expected": expect, "delta": delta, "within": tolerance}

def grade_choice(student_id: str, correct_ids: Iterable[str]) -> dict:
    ok = str(student_id) in set(map(str, correct_ids))
    return {"correct": ok}

def grade_explain(text: str, required_keywords: Iterable[str], min_words: int = 20) -> dict:
    text = (text or "").strip().lower()
    words = len([w for w in re.findall(r"\b\w+\b", text)])
    hits = [kw for kw in required_keywords if kw.lower() in text]
    ok = words >= min_words and len(hits) >= max(2, min(4, len(list(required_keywords))))
    feedback = None
    if words < min_words:
        feedback = f"Write at least {min_words} words explaining the idea in plain language."
    elif len(hits) < 2:
        missing = [kw for kw in required_keywords if kw.lower() not in text][:3]
        feedback = "Clarify the key ideas: " + ", ".join(missing)
    return {"correct": ok, "words": words, "hits": hits, "feedback": feedback}
