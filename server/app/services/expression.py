import re

RE_SPACE = re.compile(r"\s+")

def normalize_expr(s: str) -> str:
    """
    Make tolerant, canonical strings for simple step checks.
    - lowercase
    - theta -> θ
    - 'root of' -> sqrt
    - remove all whitespace
    - collapse trig parentheses: cos(θ) -> cosθ
    - normalize unicode: ×· -> *, ² -> ^2
    - remove '*' so implicit/explicit multiplication compare equal: v*cosθ == vcosθ
    """
    if s is None:
        return ""
    s = s.strip().lower()
    s = s.replace("theta", "θ")
    s = s.replace("root of", "sqrt")
    s = s.replace("×", "*").replace("·", "*")
    s = s.replace("²", "^2")
    # collapse common trig/paren variants
    s = s.replace("cos (θ)", "cosθ").replace("sin (θ)", "sinθ")
    s = s.replace("cos(θ)", "cosθ").replace("sin(θ)", "sinθ")
    s = s.replace("cos theta", "cosθ").replace("sin theta", "sinθ")
    # strip all spaces
    s = RE_SPACE.sub("", s)
    # remove literal '*' so implicit mult matches explicit mult
    s = s.replace("*", "")
    return s
