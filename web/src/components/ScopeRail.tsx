// import { useEffect, useMemo, useState } from "react"
// import { useLocation } from "react-router-dom"

// type Node = { id: string; name: string; depth: "school" | "iit" | "research"; prereqs: string[]; summary?: string }
// type Edge = { fro: string; to: string }
// type Graph = { subject: string; nodes: Node[]; edges: Edge[]; mastery: Record<string, number>; current_nodes: string[] }

// export default function ScopeRail() {
//   const loc = useLocation()
//   const lessonMatch = loc.pathname.match(/\/lesson\/([^/?#]+)/)
//   const lessonId = lessonMatch ? decodeURIComponent(lessonMatch[1]) : undefined

//   const [g, setG] = useState<Graph | null>(null)
//   useEffect(() => {
//     const url = lessonId ? `/api/v1/scope/graph?lesson_id=${lessonId}` : "/api/v1/scope/graph"
//     fetch(url).then(r => r.json()).then(setG).catch(() => setG(null))
//   }, [lessonId])

//   if (!g) return <Card title="Scope & Plan">Loading…</Card>

//   const byId: Record<string, Node> = useMemo(() => Object.fromEntries(g.nodes.map(n => [n.id, n])), [g.nodes])
//   const indeg = useMemo(() => {
//     const d: Record<string, number> = {}
//     g.nodes.forEach(n => d[n.id] = 0)
//     g.edges.forEach(e => d[e.to] = (d[e.to] || 0) + 1)
//     return d
//   }, [g.edges, g.nodes])

//   // simple topological-ish order: prereqs first
//   const ordered = useMemo(() => {
//     const res: Node[] = []
//     const visited = new Set<string>()
//     const adj: Record<string, string[]> = {}
//     g.edges.forEach(e => (adj[e.fro] = (adj[e.fro] || []).concat(e.to)))
//     const indegCopy: Record<string, number> = { ...indeg }
//     const q = g.nodes.filter(n => indegCopy[n.id] === 0).map(n => n.id)
//     while (q.length) {
//       const id = q.shift()!
//       if (visited.has(id)) continue
//       visited.add(id)
//       res.push(byId[id])
//       for (const nxt of (adj[id] || [])) {
//         indegCopy[nxt] -= 1
//         if (indegCopy[nxt] === 0) q.push(nxt)
//       }
//     }
//     // fallback if some nodes weren’t reached
//     g.nodes.forEach(n => { if (!visited.has(n.id)) res.push(n) })
//     return res
//   }, [g.nodes, g.edges, indeg, byId])

//   const here = new Set(g.current_nodes)

//   // plan = next nodes with lowest mastery among immediate successors of your current nodes (or overall low if none)
//   const succ = useMemo(() => {
//     const s = new Set<string>()
//     g.edges.forEach(e => { if (here.has(e.fro)) s.add(e.to) })
//     return Array.from(s)
//   }, [g.edges, here])
//   const plan = (succ.length ? succ : ordered.map(n => n.id))
//     .map(id => ({ id, m: g.mastery[id] ?? 0 }))
//     .sort((a, b) => (a.m - b.m))
//     .slice(0, 3)

//   return (
//     <Card title="Scope & Plan">
//       <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Subject: {g.subject}</div>

//       {plan.length > 0 && (
//         <div style={{ marginBottom: 10 }}>
//           <div style={{ fontWeight: 600, marginBottom: 4 }}>Today’s focus</div>
//           <div style={{ display: "grid", gap: 6 }}>
//             {plan.map(p => (
//               <NodeRow key={p.id} n={byId[p.id]} mastery={g.mastery[p.id] ?? 0} current={here.has(p.id)} compact />
//             ))}
//           </div>
//         </div>
//       )}

//       <div style={{ fontWeight: 600, margin: "8px 0 4px" }}>Map</div>
//       <div style={{ display: "grid", gap: 6, maxHeight: 420, overflow: "auto", paddingRight: 4 }}>
//         {ordered.map(n => (
//           <NodeRow key={n.id} n={n} mastery={g.mastery[n.id] ?? 0} current={here.has(n.id)} />
//         ))}
//       </div>
//     </Card>
//   )
// }

// function NodeRow({ n, mastery, current, compact = false }: { n: Node; mastery: number; current: boolean; compact?: boolean }) {
//   const pct = Math.round((mastery ?? 0) * 100)
//   const color = mastery >= 0.7 ? "#059669" : mastery >= 0.4 ? "#eab308" : "#ef4444"
//   return (
//     <div style={{
//       border: current ? "2px solid #2563eb" : "1px solid #e5e7eb",
//       borderRadius: 8, padding: 8, background: "#fff"
//     }}>
//       <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
//         <span style={{ fontWeight: 600 }}>{n.name}</span>
//         <span style={{ fontSize: 11, padding: "0 6px", border: "1px solid #e5e7eb", borderRadius: 999 }}>{n.depth}</span>
//         <div style={{ marginLeft: "auto", fontSize: 12, color }}>
//           {pct}% mastery
//         </div>
//       </div>
//       {!compact && n.summary && <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>{n.summary}</div>}
//       {current && <div style={{ marginTop: 6, fontSize: 12, color: "#2563eb" }}>you’re working here</div>}
//     </div>
//   )
// }

// function Card({ title, children }: { title: string; children: any }) {
//   return (
//     <div style={{ padding: 12, border: "1px solid #e5e7eb", borderRadius: 12, background: "#fafafa" }}>
//       <div style={{ fontWeight: 700, marginBottom: 6 }}>{title}</div>
//       {children}
//     </div>
//   )
// }


















// import { useEffect, useMemo, useState } from "react"
// import { Link, useLocation, useParams } from "react-router-dom"
// import { useUI } from "../state/ui"

// type GraphResp = {
//   subject: string
//   current_nodes?: string[]
// }

// export default function ScopeRail() {
//   const { lessonId: routeLessonId } = useParams()
//   const location = useLocation()
//   const lessonId = useMemo(() => {
//     // read from URL if present (/lesson/:lessonId); otherwise use a default
//     if (location.pathname.startsWith("/lesson/") && routeLessonId) return routeLessonId
//     return "phys_projectile_range"
//   }, [location.pathname, routeLessonId])

//   const [graph, setGraph] = useState<GraphResp | null>(null)
//   const ui = useUI()
//   const highlights = ui.loadFromLocal(lessonId)

//   useEffect(() => {
//     const url = `/api/v1/scope/graph?lesson_id=${encodeURIComponent(lessonId)}`
//     fetch(url).then(r => r.json()).then(setGraph).catch(() => setGraph(null))
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [lessonId])

//   return (
//     <div style={{ display: "grid", gap: 12 }}>
//       <div style={{ border: "1px solid #eee", borderRadius: 8, padding: 12, background: "#fff" }}>
//         <div style={{ fontWeight: 700, marginBottom: 6 }}>Scope & Plan</div>
//         <div style={{ fontSize: 12, color: "#475569" }}>
//           {graph ? `Subject: ${graph.subject}` : "Loading…"}
//         </div>

//         {graph?.current_nodes?.length ? (
//           <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
//             {graph.current_nodes.map(n => (
//               <span key={n} style={{ fontSize: 12, border: "1px solid #e5e7eb", borderRadius: 999, padding: "2px 8px", background: "#f8fafc" }}>
//                 {n}
//               </span>
//             ))}
//           </div>
//         ) : null}

//         <div style={{ fontSize: 12, marginTop: 10 }}>
//           <Link to={`/lesson/${lessonId}`} style={{ textDecoration: "underline" }}>Open lesson</Link>
//         </div>
//       </div>

//       <div style={{ border: "1px solid #eee", borderRadius: 8, padding: 12, background: "#fff" }}>
//         <div style={{ fontWeight: 700, marginBottom: 6 }}>Highlights</div>
//         {highlights.length === 0 && (
//           <div style={{ fontSize: 12, color: "#64748b" }}>No highlights yet. Select text in the lesson and click “Ask about highlight”.</div>
//         )}
//         {highlights.length > 0 && (
//           <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
//             {highlights.map(h => {
//               const label = h.quote.length > 48 ? h.quote.slice(0, 45) + "…" : h.quote
//               return (
//                 <button
//                   key={h.anchorId}
//                   onClick={() => ui.openForAnchor(h.lessonId, h.anchorId, h.quote)}
//                   title={h.quote}
//                   style={{
//                     textAlign: "left", fontSize: 12,
//                     border: "1px solid #e5e7eb", background: "#fff", borderRadius: 999,
//                     padding: "6px 10px", cursor: "pointer"
//                   }}
//                 >
//                   {label}
//                 </button>
//               )
//             })}
//           </div>
//         )}
//       </div>
//     </div>
//   )
// }










import React from "react"

type NodeChip = { id: string; name: string }

export default function ScopeRail({
  currentNodes = [],
}: {
  currentNodes?: NodeChip[]
}) {
  return (
    <aside className="scope-rail">
      <div className="title">Scope &amp; Plan</div>

      <div className="section-label">Current nodes</div>
      <div className="chips">
        {currentNodes.map((n) => (
          <span key={n.id} className="chip">
            {n.name}
          </span>
        ))}
        {currentNodes.length === 0 && (
          <span className="empty">None</span>
        )}
      </div>
    </aside>
  )
}
