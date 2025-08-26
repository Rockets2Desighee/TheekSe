import { useEffect, useMemo, useState } from "react"

type PracticeItem =
  | { kind: "ask_text"; id: string; prompt: string; expect: string; hint?: string }
  | { kind: "ask_number"; id: string; prompt: string; expect: number; tolerance?: number; units?: string }

type GradeRes = { correct: boolean; feedback?: string; normalized_input?: string }

const LS_KEY = (lessonId: string) => `practice-history:${lessonId}`

export default function PracticePanel({ lessonId }: { lessonId: string }) {
  const [items, setItems] = useState<PracticeItem[]>([])
  const [current, setCurrent] = useState<number>(0)
  const [answer, setAnswer] = useState<string>("")
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<GradeRes | null>(null)
  const [showDrill, setShowDrill] = useState<null | { item: PracticeItem; why: string }>(null)

  // seed a tiny hand‑rolled set for now (could come from server later)
  useEffect(() => {
    setItems([
      { kind: "ask_text", id: "vx_def", prompt: "Write vx in terms of v and θ", expect: "v*cosθ", hint: "component along horizontal" },
      { kind: "ask_text", id: "vy_def", prompt: "Write vy in terms of v and θ", expect: "v*sinθ" },
      { kind: "ask_number", id: "quick_num", prompt: "With v=10 m/s, θ=30°, g=9.80, estimate R (m).", expect: 8.7, tolerance: 0.4, units: "m" },
    ])
  }, [])

  const item = items[current]

  const history = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY(lessonId)) || "[]") } catch { return [] }
  }, [lessonId, current, res])

  const grade = async () => {
    if (!item || !answer.trim()) return
    setBusy(true); setRes(null)
    const body =
      item.kind === "ask_text"
        ? { kind: "ask_text", input: answer, expect: item.expect }
        : { kind: "ask_number", input: answer, expect: item.expect, tolerance: item.tolerance ?? 0 }

    const r: GradeRes = await fetch("/api/v1/grade", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then(r => r.json()).catch(() => ({ correct: false, feedback: "Offline." }))

    setRes(r); setBusy(false)

    // record to local history
    const rec = { id: item.id, ok: !!r.correct, ts: Date.now() }
    const prev = (() => { try { return JSON.parse(localStorage.getItem(LS_KEY(lessonId)) || "[]") } catch { return [] } })()
    localStorage.setItem(LS_KEY(lessonId), JSON.stringify([rec, ...prev].slice(0, 200)))

    // if wrong → pop the drill modal
    if (!r.correct) {
      const why =
        item.kind === "ask_text"
          ? "Check your component: vx should involve cos(θ) and vy uses sin(θ)."
          : "Re‑compute: R = v² sin(2θ)/g (deg vs rad errors are common)."
      setShowDrill({ item, why })
    }
  }

  const next = () => {
    setAnswer(""); setRes(null)
    setCurrent(i => (i + 1) % Math.max(items.length, 1))
  }

  if (!item) return null

  return (
    <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Practice</div>

      <div style={{ color: "#334" }}>{item.prompt}</div>

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <input
          value={answer}
          onChange={e => setAnswer(e.target.value)}
          className="input"
          placeholder={item.kind === "ask_text" ? "e.g. v cos theta" : item.units ? `e.g. 8.7 ${item.units}` : "Your answer"}
          style={{ flex: 1 }}
        />
        <button onClick={grade} disabled={busy || !answer.trim()} style={btnStyle}>
          {busy ? "Checking…" : "Check"}
        </button>
        <button onClick={next} style={btnStyle}>Next</button>
      </div>

      {item.kind === "ask_text" && item.hint && (
        <div style={{ marginTop: 6, fontSize: 12, color: "#6b7280" }}>Hint: {item.hint}</div>
      )}

      {res && (
        <div style={{ marginTop: 8, fontWeight: 600, color: res.correct ? "#059669" : "#b91c1c" }}>
          {res.correct ? "Correct ✅" : "Try again ❌"}
          {!res.correct && res.feedback && <div style={{ marginTop: 4, fontWeight: 400, color: "#7f1d1d" }}>{res.feedback}</div>}
        </div>
      )}

      {showDrill && (
        <DrillModal
          open={!!showDrill}
          onClose={() => setShowDrill(null)}
          lessonId={lessonId}
          seed={showDrill}
        />
      )}

      <div style={{ marginTop: 12, fontSize: 12, color: "#64748b" }}>
        Recent: {history.slice(0, 6).map((h: any, i: number) => <span key={i} style={{ marginRight: 6 }}>{h.ok ? "🟢" : "🟠"}</span>)}
      </div>
    </div>
  )
}

/** lightweight button style */
const btnStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 8,
  border: "1px solid #ddd",
  background: "#fff",
}

/** inline import to avoid an extra file hop */
function DrillModal({ open, onClose, lessonId, seed }: {
  open: boolean; onClose: () => void;
  lessonId: string; seed: { item: PracticeItem; why: string }
}) {
  const [step, setStep] = useState(0)
  const [inputs, setInputs] = useState<{ t: string; range: string; simp: string }>({ t: "", range: "", simp: "" })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<any>(null)

  const gradeChain = async () => {
    setBusy(true); setResult(null)
    const chain = [
      { slot: "t_flight", expect: "2*v*sinθ/g" },
      { slot: "horizontal_distance", expect: "v*cosθ*(2*v*sinθ/g)" },
      { slot: "simplify", expect: "v^2*sin(2*θ)/g" },
    ]
    const inputsArr = [
      { slot: "t_flight", input: inputs.t },
      { slot: "horizontal_distance", input: inputs.range },
      { slot: "simplify", input: inputs.simp },
    ]
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "derive_chain", inputs: inputsArr, chain })
    }).then(r => r.json()).catch(() => ({ correct: false }))
    setBusy(false); setResult(r)
  }

  if (!open) return null
  return (
    <div style={modalWrap}>
      <div style={modalCard}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Method repair drill</div>
          <button onClick={onClose} style={{ marginLeft: "auto", ...btnStyle }}>Close</button>
        </div>

        <div style={{ marginTop: 8, fontSize: 14, color: "#334" }}>{seed.why}</div>

        {step === 0 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Write time of flight</div>
            <input className="input" value={inputs.t} onChange={e => setInputs(s => ({ ...s, t: e.target.value }))} placeholder="2*v*sinθ/g" />
            <button style={{ ...btnStyle, marginTop: 8 }} onClick={() => setStep(1)}>Next</button>
          </div>
        )}
        {step === 1 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Horizontal distance = vx * t</div>
            <input className="input" value={inputs.range} onChange={e => setInputs(s => ({ ...s, range: e.target.value }))} placeholder="v*cosθ*(2*v*sinθ/g)" />
            <button style={{ ...btnStyle, marginTop: 8 }} onClick={() => setStep(2)}>Next</button>
          </div>
        )}
        {step === 2 && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Simplify</div>
            <input className="input" value={inputs.simp} onChange={e => setInputs(s => ({ ...s, simp: e.target.value }))} placeholder="v^2*sin(2*θ)/g" />
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <button style={btnStyle} onClick={gradeChain} disabled={busy}>{busy ? "Checking…" : "Check chain"}</button>
              {result?.correct && <div style={{ alignSelf: "center", color: "#059669", fontWeight: 600 }}>All steps correct ✅</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const modalWrap: React.CSSProperties = {
  position: "fixed", inset: 0, background: "rgba(0,0,0,0.2)", display: "grid", placeItems: "center", zIndex: 60
}
const modalCard: React.CSSProperties = {
  width: "min(720px, 92vw)", background: "#fff", border: "1px solid #e5e7eb",
  borderRadius: 12, padding: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.12)"
}
