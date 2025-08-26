
import { useEffect, useMemo, useState } from "react"

export type StickyAnchor = {
  lessonId: string
  stepIndex: number
  start: number
  end: number
  text: string
  key: string
}

type Msg = { role: "user" | "assistant"; content: string; ts: number }

const keyForThread = (a: StickyAnchor) =>
  `thread:${a.lessonId}:${a.stepIndex}:${a.start}-${a.end}`

function loadThread(a: StickyAnchor): Msg[] {
  try { return JSON.parse(localStorage.getItem(keyForThread(a)) || "[]") } catch { return [] }
}
function saveThread(a: StickyAnchor, msgs: Msg[]) {
  localStorage.setItem(keyForThread(a), JSON.stringify(msgs))
}

export default function SafeLLMSidePanel({
  open, onClose, anchor
}: { open: boolean; onClose: ()=>void; anchor: StickyAnchor | null }) {
  const [question, setQuestion] = useState("")
  const [msgs, setMsgs] = useState<Msg[]>([])

  useEffect(() => {
    if (!anchor) return
    setMsgs(loadThread(anchor))
    setQuestion("")
  }, [anchor])

  const ask = async () => {
    if (!anchor || !question.trim()) return
    const userMsg: Msg = { role: "user", content: question.trim(), ts: Date.now() }
    setMsgs(m => {
      const next = [...m, userMsg]
      saveThread(anchor, next)
      return next
    })
    const r = await fetch("/api/v1/llm/explain", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ span: anchor.text, question })
    }).then(r => r.json()).catch(() => ({ answer: "No answer (offline)." }))
    const ai: Msg = { role: "assistant", content: r.answer || "…", ts: Date.now() }
    setMsgs(m => {
      const next = [...m, ai]
      saveThread(anchor, next)
      return next
    })
    setQuestion("")
  }

  const title = useMemo(() => {
    if (!anchor) return "Ask about the highlight"
    const snippet = anchor.text.length > 80 ? anchor.text.slice(0, 77) + "…" : anchor.text
    return `About: “${snippet}”`
  }, [anchor])

  if (!open || !anchor) return null

  return (
    // STYLING FOR THE LLM SIDE PANEL
    <div style={{
      position: "fixed", top: 0, right: 0, height: "100vh", width: "min(600px, 50vw)", minWidth: 360, maxWidth: "100vw",
      borderLeft: "1px solid #e5e7eb", background: "#fafafa", padding: 20,
      boxShadow: "-8px 0 16px rgba(0,0,0,0.08)", fontSize: "1rem", lineHeight:1.5 , zIndex: 50
    }}>
      
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
        <button onClick={onClose} style={{ marginLeft: "auto", border: "1px solid #ddd", borderRadius: 8, padding: "2px 8px" }}>Close</button>
      </div>

      <div style={{ fontSize: 12, color: "#334", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: 8, marginTop: 8 }}>
        {anchor.text}
      </div>

      <div style={{ marginTop: 10, display: "grid", gap: 8, maxHeight: "50vh", overflow: "auto", paddingRight: 4 }}>
        {msgs.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === "user" ? "end" : "start",
            background: m.role === "user" ? "#eef2ff" : "#fff",
            border: "1px solid #e5e7eb", borderRadius: 8, padding: 8
          }}>
            <div style={{ fontSize: 12, color: "#475569" }}>{m.role === "user" ? "You" : "Coach"}</div>
            <div style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", bottom: 12, left: 12, right: 12 }}>
        <textarea value={question} onChange={e => setQuestion(e.target.value)} rows={3}
          placeholder="Ask a question about the highlighted words…"
          style={{ width: "100%", padding: 8, border: "1px solid #ddd", borderRadius: 8, background: "#fff" }} />
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
          <button onClick={ask} disabled={!question.trim()}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }}>
            Ask
          </button>
          <button onClick={() => setQuestion("")}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }}>
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}
