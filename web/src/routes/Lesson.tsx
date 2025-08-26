// import React, { useEffect, useState } from "react"
// import ExpositionDoc from "../components/ExpositionDoc"
// import ScopeRail from "../components/ScopeRail"
// import { useSearchParams, useParams } from "react-router-dom"
// import PracticePanel from "../components/PracticePanel"
// import SRSWidget from "../components/SRSWidget"
// import DrillModal from "../components/DrillModal"

// type Lesson = {
//   id: string
//   title: string
//   mode: "teach" | "revision" | "exam_practice" | "exam"
//   walkthrough: any[]
// }

// type ScopeGraphResponse = {
//   current_nodes: string[] | undefined
//   nodes?: Array<{ id: string; name: string }>
// }

// type SkillTag = "components_split" | "t_flight" | "range_formula"


// // tiny helper to map ids->names for the rail
// function toNodeChips(ids: string[] = [], lookup?: Record<string, string>) {
//   return ids.map((id) => ({ id, name: lookup?.[id] ?? id }))
// }

// export default function Lesson() {
//   const { lessonId = "" } = useParams()
//   const [sp] = useSearchParams()
//   const mode = (sp.get("mode") as Lesson["mode"]) || "teach"

//   const [lesson, setLesson] = useState<Lesson | null>(null)
//   const [nodeChips, setNodeChips] = useState<Array<{ id: string; name: string }>>(
//     []
//   )

//   // fetch lesson
//   useEffect(() => {
//     fetch(`/api/v1/lesson/${lessonId}?mode=${mode}`)
//       .then((r) => r.json())
//       .then((data) => setLesson(data))
//       .catch(() => setLesson(null))
//   }, [lessonId, mode])

//   // fetch scope graph (for current nodes only)
//   useEffect(() => {
//     fetch(`/api/v1/scope/graph?lesson_id=${lessonId}`)
//       .then((r) => r.json())
//       .then((g: any) => {
//         const lookup: Record<string, string> = {}
//         if (Array.isArray(g.nodes)) {
//           for (const n of g.nodes) lookup[n.id] = n.name || n.id
//         }
//         const chips = toNodeChips(g.current_nodes || g.currentNodes || g.current || [], lookup)
//         setNodeChips(chips)
//       })
//       .catch(() => setNodeChips([]))
//   }, [lessonId])

//   if (!lesson) return <div style={{ padding: 16 }}>Loading…</div>

//   return (
//     <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16 }}>
//       <main>
//         <h1 style={{ margin: "4px 0 12px" }}>
//           {lesson.title} <span style={{ fontSize: 12, color: "#64748b" }}>({mode})</span>
//         </h1>
//         <ExpositionDoc steps={lesson.walkthrough} lessonId={lesson.id} />
//         {/* practice + srs row */}
//         <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16 }}></div>
//           <PracticePanel lessonId={lesson.id} />
//           <SRSWidget />
//       </main>

//       {/* Right rail: ONLY current nodes. No highlight list. */}
//       <ScopeRail currentNodes={nodeChips} />
//     </div>
//   )
// }


















import React, { useEffect, useState } from "react"
import ExpositionDoc from "../components/ExpositionDoc"
import ScopeRail from "../components/ScopeRail"
import { useSearchParams, useParams } from "react-router-dom"
import PracticePanel from "../components/PracticePanel"
import SRSWidget from "../components/SRSWidget"
import DrillModal from "../components/DrillModal"

type Lesson = {
  id: string
  title: string
  mode: "teach" | "revision" | "exam_practice" | "exam"
  walkthrough: any[]
}

type ScopeGraphResponse = {
  current_nodes?: string[]
  nodes?: Array<{ id: string; name: string }>
}

type SkillTag = "components_split" | "t_flight" | "range_formula"

function toNodeChips(ids: string[] = [], lookup?: Record<string, string>) {
  return ids.map((id) => ({ id, name: lookup?.[id] ?? id }))
}

export default function Lesson() {
  const { lessonId = "" } = useParams()
  const [sp] = useSearchParams()
  const mode = (sp.get("mode") as Lesson["mode"]) || "teach"

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [nodeChips, setNodeChips] = useState<Array<{ id: string; name: string }>>([])
  const [currentNodes, setCurrentNodes] = useState<string[]>([])

  // ---- Drill state ----
  const [drillOpen, setDrillOpen] = useState(false)
  const [drillTag, setDrillTag] = useState<SkillTag>("components_split")

  // expose a tiny global so ExpositionDoc can trigger the drill without prop-drilling
  useEffect(() => {
    ;(window as any).openDrillFromSlot = (slot: string) => {
      // slot comes from grader step names or our AskText inference:
      // "vx" | "vy" -> components_split
      // "t_flight" -> t_flight
      // "range" | "range_formula" -> range_formula
      const map = (s: string): SkillTag => {
        const t = s.toLowerCase()
        if (t === "vx" || t === "vy" || t === "components_split") return "components_split"
        if (t === "t_flight") return "t_flight"
        if (t === "range" || t === "range_formula") return "range_formula"
        return "components_split"
      }
      const tag = map(slot)
      setDrillTag(tag)
      setDrillOpen(true)
    }
    return () => { delete (window as any).openDrillFromSlot }
  }, [])

  // fetch lesson
  useEffect(() => {
    fetch(`/api/v1/lesson/${lessonId}?mode=${mode}`)
      .then((r) => r.json())
      .then((data) => setLesson(data))
      .catch(() => setLesson(null))
  }, [lessonId, mode])

  // fetch scope graph (current nodes for the right rail *and* the drill unlocks)
  useEffect(() => {
    fetch(`/api/v1/scope/graph?lesson_id=${lessonId}`)
      .then((r) => r.json())
      .then((g: ScopeGraphResponse & any) => {
        const lookup: Record<string, string> = {}
        if (Array.isArray(g.nodes)) for (const n of g.nodes) lookup[n.id] = n.name || n.id
        const current = g.current_nodes || g.currentNodes || g.current || []
        setCurrentNodes(current)
        setNodeChips(toNodeChips(current, lookup))
      })
      .catch(() => { setNodeChips([]); setCurrentNodes([]) })
  }, [lessonId])

  if (!lesson) return <div style={{ padding: 16 }}>Loading…</div>

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16 }}>
      <main>
        <h1 style={{ margin: "4px 0 12px" }}>
          {lesson.title} <span style={{ fontSize: 12, color: "#64748b" }}>({mode})</span>
        </h1>

        <ExpositionDoc steps={lesson.walkthrough} lessonId={lesson.id} />

        {/* practice + srs row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16 }}>
          <PracticePanel lessonId={lesson.id} />
          <SRSWidget />
        </div>
      </main>

      {/* Right rail: ONLY current nodes. */}
      <ScopeRail currentNodes={nodeChips} />

      {/* Drill modal — opens on the *correct* subskill based on the failing slot */}
      <DrillModal
        open={drillOpen}
        onClose={() => setDrillOpen(false)}
        lessonId={lesson.id}
        errorTag={drillTag}
        currentNodes={currentNodes}
      />
    </div>
  )
}
