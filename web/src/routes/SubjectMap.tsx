import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

type Node = {
  id: string
  name: string
  depth: string
  prereqs: string[]
  summary: string
}
type GraphResponse = {
  subject: string
  nodes: Node[]
  edges: { fro: string; to: string }[]
  mastery?: Record<string, number>
  current_nodes?: string[]
}

export default function SubjectMap() {
  const [g, setG] = useState<GraphResponse | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/v1/scope/graph?lesson_id=phys_projectile_range")
      .then(r => r.json())
      .then(setG)
      .catch(e => setErr(String(e)))
  }, [])

  if (err) return <div style={{ padding: 16 }}>Error: {err}</div>
  if (!g) return <div style={{ padding: 16 }}>Loading map…</div>

  const current = new Set(g.current_nodes || [])
  const mastery = g.mastery || {}

  return (
    <div style={{ padding: 16, display: "grid", gap: 12 }}>
      <h1 style={{ margin: 0 }}>{g.subject} — Subject Map</h1>
      <div className="small-muted">Click a topic to open its lesson.</div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: 12
      }}>
        {g.nodes.map(n => {
          const level = (mastery[n.id] ?? 0)
          return (
            <Link key={n.id} to={`/lesson/${n.id}?mode=teach`} style={{ textDecoration: "none" }}>
              <div style={{
                border: "1px solid var(--border)",
                background: "#fff",
                borderRadius: 12,
                padding: 12,
                display: "grid",
                gap: 6
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ fontWeight: 600 }}>{n.name}</div>
                  {current.has(n.id) && (
                    <span className="small-muted" style={{
                      marginLeft: "auto",
                      padding: "2px 6px",
                      border: "1px solid var(--border)",
                      borderRadius: 999
                    }}>current</span>
                  )}
                </div>
                <div className="small-muted">{n.summary}</div>
                <div style={{
                  height: 6,
                  background: "#f1f5f9",
                  borderRadius: 999,
                  overflow: "hidden",
                  marginTop: 4
                }}>
                  <div style={{
                    width: `${Math.round(level * 100)}%`,
                    height: "100%",
                    background: "#c7d2fe"
                  }} />
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
