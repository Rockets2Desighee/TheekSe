
import { useEffect, useMemo, useState } from "react"
import SafeLLMSidePanel from "./SafeLLMSidePanel"



/** ---------- Step types ---------- */
type StepSay = { kind: "say"; title: string; text: string }
type StepAskText = { kind: "ask_text"; title: string; prompt: string; expect: string }
type StepAskNumber = { kind: "ask_number"; title: string; prompt: string; expect: number; tolerance?: number }
type ChainItem = { slot: string; expect: string }
type StepChain = { kind: "derive_chain"; title: string; chain: ChainItem[] }
type Choice = { id: string; label: string }
type StepChoice = { kind: "ask_choice"; title: string; prompt: string; choices: Choice[]; correct: string[] }
type StepExplain = { kind: "explain_box"; title: string; prompt: string; keywords?: string[]; min_words?: number }
type Step = StepSay | StepAskText | StepAskNumber | StepChain | StepChoice | StepExplain

/** ---------- Type guards ---------- */
const isSay = (s: Step): s is StepSay => s.kind === "say"
const isAskText = (s: Step): s is StepAskText => s.kind === "ask_text"
const isAskNumber = (s: Step): s is StepAskNumber => s.kind === "ask_number"
const isChain = (s: Step): s is StepChain => s.kind === "derive_chain"
const isChoice = (s: Step): s is StepChoice => s.kind === "ask_choice"
const isExplain = (s: Step): s is StepExplain => s.kind === "explain_box"

/** ---------- Sticky / thread types ---------- */
export type StickyAnchor = {
  lessonId: string
  stepIndex: number
  start: number
  end: number
  text: string
  key: string
}
type Sticky = { start: number; end: number; text: string; key: string }

/** --- drill wiring helpers ---*/
function callDrillForSlot(slot: string) {
    const fn = (window as any).openDrillFromSlot || (window as any).openDrill;
    if (typeof fn === "function") fn(slot);
  }
  
  // map ask_text titles/prompts → slot names used by the drill router
  function inferSlotFromAskText(stepTitle: string, prompt: string) {
    const t = `${stepTitle} ${prompt}`.toLowerCase();
    if (t.includes("vx")) return "vx";            // → components_split
    if (t.includes("vy")) return "vy";            // → components_split
    return "range";                               // safe default
  }
  

/** ---------- LocalStorage helpers (for highlights only) ---------- */
const STICKIES_KEY = (lessonId: string, stepIndex: number) => `stickies:${lessonId}:${stepIndex}`
const loadStickies = (lessonId: string, stepIndex: number): Sticky[] => {
  try { return JSON.parse(localStorage.getItem(STICKIES_KEY(lessonId, stepIndex)) || "[]") } catch { return [] }
}
const saveStickies = (lessonId: string, stepIndex: number, arr: Sticky[]) => {
  localStorage.setItem(STICKIES_KEY(lessonId, stepIndex), JSON.stringify(arr))
}

/** ---------- Utilities ---------- */
function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") }
function findSpan(full: string, snippet: string): { start: number; end: number } | null {
  if (!snippet.trim()) return null
  const i = full.indexOf(snippet)
  if (i >= 0) return { start: i, end: i + snippet.length }
  const pattern = escapeRe(snippet.trim()).replace(/\s+/g, "\\s+")
  const re = new RegExp(pattern, "m")
  const m = re.exec(full)
  if (m && typeof m.index === "number") return { start: m.index, end: m.index + m[0].length }
  return null
}

/** ======================================================================= */
/**                                MAIN                                     */
/** ======================================================================= */
export default function ExpositionDoc({ steps, lessonId = "lesson" }: { steps: Step[]; lessonId?: string }) {
  // Side panel state lives here; no lists, no global store.
  const [panelOpen, setPanelOpen] = useState(false)
  const [panelAnchor, setPanelAnchor] = useState<StickyAnchor | null>(null)

  return (
    <>
      <div style={{ display: "grid", gap: 12 }}>
        {steps.map((s, i) => (
          <StepView
            key={i}
            step={s}
            lessonId={lessonId}
            stepIndex={i}
            onOpen={(a) => { setPanelAnchor(a); setPanelOpen(true) }}
          />
        ))}
      </div>

      <SafeLLMSidePanel
        open={panelOpen}
        anchor={panelAnchor}
        onClose={() => setPanelOpen(false)}
      />
    </>
  )
}

/** ---------- Step router ---------- */
function StepView({
  step, lessonId, stepIndex, onOpen
}: {
  step: Step
  lessonId: string
  stepIndex: number
  onOpen: (a: StickyAnchor) => void
}) {
  if (isSay(step)) return <SayWithHighlight step={step} lessonId={lessonId} stepIndex={stepIndex} onOpen={onOpen} />
  if (isAskText(step)) return <AskText step={step} />
  if (isAskNumber(step)) return <AskNumber step={step} />
  if (isChain(step)) return <DeriveChain step={step} />
  if (isChoice(step)) return <AskChoice step={step} />
  if (isExplain(step)) return <ExplainBox step={step} />
  return <div>Unsupported step</div>
}

/** ---------- SAY with highlight only (no lists anywhere) ---------- */
function SayWithHighlight({
  step, lessonId, stepIndex, onOpen
}: {
  step: StepSay
  lessonId: string
  stepIndex: number
  onOpen: (a: StickyAnchor) => void
}) {
  const [selection, setSelection] = useState<{ start: number; end: number; text: string } | null>(null)
  const [stickies, setStickies] = useState<Sticky[]>(() => loadStickies(lessonId, stepIndex))
  const id = `say-${lessonId}-${stepIndex}`

  useEffect(() => { setStickies(loadStickies(lessonId, stepIndex)) }, [lessonId, stepIndex])

  // watch selection within this paragraph
  useEffect(() => {
    const handler = () => {
      const s = window.getSelection()
      const container = document.getElementById(id)
      if (!s || !container || s.isCollapsed) { setSelection(null); return }
      const touches =
        container.contains(s.anchorNode as any) ||
        container.contains(s.focusNode as any)
      if (!touches) { setSelection(null); return }
      const snippet = s.toString()
      const span = findSpan(container.innerText, snippet)
      if (!span) { setSelection(null); return }
      setSelection({ start: span.start, end: span.end, text: container.innerText.slice(span.start, span.end) })
    }
    document.addEventListener("selectionchange", handler)
    return () => document.removeEventListener("selectionchange", handler)
  }, [id])

  // render text with marks for saved stickies
  const parts = useMemo(() => {
    if (!stickies.length) return [{ t: step.text, mark: false, start: 0, end: step.text.length }]
    const sorted = [...stickies].sort((a, b) => a.start - b.start)
    const res: { t: string; mark: boolean; start: number; end: number }[] = []
    let cursor = 0
    for (const s of sorted) {
      if (cursor < s.start) res.push({ t: step.text.slice(cursor, s.start), mark: false, start: cursor, end: s.start })
      res.push({ t: step.text.slice(s.start, s.end), mark: true, start: s.start, end: s.end })
      cursor = s.end
    }
    if (cursor < step.text.length) res.push({ t: step.text.slice(cursor), mark: false, start: cursor, end: step.text.length })
    return res
  }, [stickies, step.text])

  const openThread = (start: number, end: number, text: string) => {
    const key = `${lessonId}:${stepIndex}:${start}-${end}`
    onOpen({ lessonId, stepIndex, start, end, text, key })
  }

  const addStickyAndOpen = () => {
    if (!selection) return
    const key = `${lessonId}:${stepIndex}:${selection.start}-${selection.end}`
    // persist highlight
    const next = [...stickies.filter(s => !(s.start === selection.start && s.end === selection.end)), { start: selection.start, end: selection.end, text: selection.text, key }]
    setStickies(next)
    saveStickies(lessonId, stepIndex, next)
    // open the panel for this highlight
    openThread(selection.start, selection.end, selection.text)
    // clear browser selection
    setSelection(null)
    const sel = window.getSelection(); sel && sel.removeAllRanges()
  }

  return (
    <Card title={step.title}>
      <p id={id} style={{ color: "#334", margin: 0, lineHeight: 1.6, userSelect: "text" }}>
        {parts.map((p, i) =>
          p.mark ? (
            <mark
              key={i}
              style={{ background: "#fef3c7", padding: "0 2px", cursor: "pointer" }}
              onClick={() => openThread(p.start, p.end, p.t)}
              title="Open notes for this highlight"
            >
              {p.t}
            </mark>
          ) : (
            <span key={i}>{p.t}</span>
          )
        )}
      </p>

      {selection && (
        <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
          <button onClick={addStickyAndOpen} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }}>
            Ask about highlight
          </button>
          <button
            onClick={() => { setSelection(null); const sel = window.getSelection(); sel && sel.removeAllRanges() }}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }}
          >
            Cancel
          </button>
        </div>
      )}
    </Card>
  )
}

/** ---------- ask_text ---------- */
function AskText({ step }: { step: StepAskText }) {
  const [val, setVal] = useState("")
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
//   const submit = async () => {
//     setBusy(true); setRes(null)
//     const r = await fetch("/api/v1/grade", {
//       method: "POST", headers: { "content-type": "application/json" },
//       body: JSON.stringify({ kind: "ask_text", input: val, expect: step.expect })
//     }).then(r => r.json())
//     setRes(r); setBusy(false)
//   }
const submit = async () => {
    setBusy(true); setRes(null);
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "ask_text", input: val, expect: step.expect })
    }).then(r => r.json()).catch(() => ({ correct: false }));
  
    setRes(r); setBusy(false);
  
    if (!r?.correct) {
      const slot = inferSlotFromAskText(step.title, step.prompt); // "vx" | "vy" | "range"
      // call the global opener that Lesson.tsx registered
      callDrillForSlot(slot);
    }
  };
  
  return (
    <Card title={step.title}>
      <div style={{ color: "#334" }}>{step.prompt}</div>
      <Row>
        <input value={val} onChange={e => setVal(e.target.value)} placeholder="e.g. v cos theta" className="input" />
        <Btn onClick={submit} disabled={busy || !val.trim()}>{busy ? "Checking…" : "Check"}</Btn>
      </Row>
      <Verdict res={res} />
    </Card>
  )
}

/** ---------- ask_number ---------- */
function AskNumber({ step }: { step: StepAskNumber }) {
  const [val, setVal] = useState("")
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true); setRes(null)
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "ask_number", input: val, expect: step.expect, tolerance: step.tolerance ?? 0 })
    }).then(r => r.json())
    setRes(r); setBusy(false)
  }
  return (
    <Card title={step.title}>
      <div style={{ color: "#334" }}>{step.prompt}</div>
      <Row>
        <input value={val} onChange={e => setVal(e.target.value)} placeholder="e.g. 8.7 m" className="input" />
        <Btn onClick={submit} disabled={busy || !val.trim()}>{busy ? "Checking…" : "Check"}</Btn>
      </Row>
      <Verdict res={res} />
    </Card>
  )
}

/** ---------- derive_chain ---------- */
function DeriveChain({ step }: { step: StepChain }) {
  const [vals, setVals] = useState<Record<string, string>>({})
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
//   const submit = async () => {
//     setBusy(true); setRes(null)
//     const inputs = step.chain.map(c => ({ slot: c.slot, input: vals[c.slot] || "" }))
//     const r = await fetch("/api/v1/grade", {
//       method: "POST", headers: { "content-type": "application/json" },
//       body: JSON.stringify({ kind: "derive_chain", inputs, chain: step.chain })
//     }).then(r => r.json())
//     setRes(r); setBusy(false)
//   }
const submit = async () => {
    setBusy(true); setRes(null);
    const inputs = step.chain.map(c => ({ slot: c.slot, input: vals[c.slot] || "" }));
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "derive_chain", inputs, chain: step.chain })
    }).then(r => r.json()).catch(() => ({ correct: false }));
  
    setRes(r); setBusy(false);
  
    if (!r?.correct && r?.per_slot) {
      // pick the first incorrect slot name (e.g., "t_flight", "range", "simplify")
      const firstWrong = Object.keys(r.per_slot).find(k => !r.per_slot[k]?.correct);
      if (firstWrong) callDrillForSlot(firstWrong);
    }
  };
  
  return (
    <Card title={step.title}>
      <div style={{ display: "grid", gap: 8 }}>
        {step.chain.map(c => (
          <div key={c.slot}>
            <div style={{ fontSize: 12, color: "#475569", marginBottom: 4 }}>{c.slot}</div>
            <input
              value={vals[c.slot] || ""}
              onChange={e => setVals(v => ({ ...v, [c.slot]: e.target.value }))}
              placeholder={`Type expression for ${c.slot}…`} className="input"
            />
            {res?.per_slot?.[c.slot] && (
              <div style={{ marginTop: 4, fontWeight: 600, color: res.per_slot[c.slot].correct ? "#059669" : "#b91c1c" }}>
                {res.per_slot[c.slot].correct ? "✓ correct" : "✗ mismatch"}
                {!res.per_slot[c.slot].correct && res.per_slot[c.slot].feedback && (
                  <div style={{ marginTop: 2, fontWeight: 400, color: "#7f1d1d" }}>{res.per_slot[c.slot].feedback}</div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <Row><Btn onClick={submit} disabled={busy}>{busy ? "Checking…" : "Check chain"}</Btn></Row>
      {res && res.correct && <div style={{ marginTop: 8, fontWeight: 600, color: "#059669" }}>All subgoals correct ✅</div>}
    </Card>
  )
}

/** ---------- ask_choice ---------- */
function AskChoice({ step }: { step: StepChoice }) {
  const [choice, setChoice] = useState<string>("")
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true); setRes(null)
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "ask_choice", input: choice, correct_ids: step.correct })
    }).then(r => r.json())
    setRes(r); setBusy(false)
  }
  return (
    <Card title={step.title}>
      <div style={{ color: "#334", marginBottom: 6 }}>{step.prompt}</div>
      <div style={{ display: "grid", gap: 6 }}>
        {step.choices.map(c =>
          <label key={c.id} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="radio" name={`choice-${step.title}`} value={c.id} onChange={() => setChoice(c.id)} />
            <span>{c.label}</span>
          </label>
        )}
      </div>
      <Row><Btn onClick={submit} disabled={busy || !choice}>{busy ? "Checking…" : "Check"}</Btn></Row>
      <Verdict res={res} />
    </Card>
  )
}

/** ---------- explain_box ---------- */
function ExplainBox({ step }: { step: StepExplain }) {
  const [val, setVal] = useState("")
  const [res, setRes] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true); setRes(null)
    const r = await fetch("/api/v1/grade", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "explain_box", input: val, keywords: step.keywords || [], min_words: step.min_words ?? 25 })
    }).then(r => r.json())
    setRes(r); setBusy(false)
  }
  return (
    <Card title={step.title}>
      <div style={{ color: "#334" }}>{step.prompt}</div>
      <textarea value={val} onChange={e => setVal(e.target.value)} rows={4}
        placeholder="Explain in your own words…" style={{ width: "100%", marginTop: 8, padding: 8, border: "1px solid #ddd", borderRadius: 8 }} />
      <Row><Btn onClick={submit} disabled={busy || val.trim().length < 3}>{busy ? "Checking…" : "Check"}</Btn></Row>
      <Verdict res={res} />
    </Card>
  )
}

/** ---------- tiny UI helpers ---------- */
function Card({ title, children }: { title: string; children: any }) {
  return <div style={{ padding: 12, border: "1px solid #eee", borderRadius: 8 }}>
    <div style={{ fontWeight: 600, marginBottom: 6 }}>{title}</div>{children}
  </div>
}
function Row({ children }: { children: any }) { return <div style={{ display: "flex", gap: 8, marginTop: 8 }}>{children}</div> }
function Btn({ children, ...props }: any) { return <button {...props} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }}>{children}</button> }
function Verdict({ res }: { res: any }) {
  if (!res) return null
  const ok = !!res.correct
  return <div style={{ marginTop: 8, fontWeight: 600, color: ok ? "#059669" : "#b91c1c" }}>
    {ok ? "Correct ✅" : "Try again ❌"}
    {!ok && res.feedback && <div style={{ marginTop: 4, fontWeight: 400, color: "#7f1d1d" }}>{res.feedback}</div>}
  </div>
}
