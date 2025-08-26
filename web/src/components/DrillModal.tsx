// import { useEffect, useMemo, useState } from "react"

// /** Minimal skill tags that map to your scope graph ids */
// type SkillTag = "components_split" | "t_flight" | "range_formula"

// type DrillItem = {
//   id: string
//   skill: SkillTag
//   prompt: string            // what the learner sees
//   expect?: string           // optional expected expression (if we grade)
//   hint?: string
//   inputPlaceholder?: string
// }

// /**
//  * Very small, local drill bank (extend later).
//  * IMPORTANT: each item is scoped to a single skill tag.
//  * We will choose items based on (a) the errorTag passed in and
//  * (b) whether that skill is in currentNodes (unlocks only what learner has reached).
//  */
// const DRILL_BANK: DrillItem[] = [
//   // components_split
//   {
//     id: "vx_component",
//     skill: "components_split",
//     prompt: "Write vx in terms of v and θ. Don’t include gravity.",
//     expect: "v*cosθ",
//     hint: "vx comes from adjacent side in a right triangle with angle θ.",
//     inputPlaceholder: "e.g. v*cosθ",
//   },
//   {
//     id: "vy_component",
//     skill: "components_split",
//     prompt: "Write vy in terms of v and θ. Don’t include gravity.",
//     expect: "v*sinθ",
//     hint: "vy comes from the opposite side for angle θ.",
//     inputPlaceholder: "e.g. v*sinθ",
//   },

//   // t_flight (only appears if learner has reached t_flight)
//   {
//     id: "flight_time_symbolic",
//     skill: "t_flight",
//     prompt: "Symbolically, time of flight for equal launch/landing heights?",
//     expect: "2*v*sinθ/g",
//     hint: "Up then down; vertical symmetry; depends on vy and g.",
//     inputPlaceholder: "e.g. 2*v*sinθ/g",
//   },

//   // range_formula (only after range node is unlocked)
//   {
//     id: "range_symbolic",
//     skill: "range_formula",
//     prompt: "Symbolically, the range on flat ground with equal heights?",
//     expect: "v^2*sin(2θ)/g",
//     hint: "R = vx · t_flight and use sin(2θ) identity.",
//     inputPlaceholder: "e.g. v^2*sin(2θ)/g",
//   },
// ]

// export default function DrillModal({
//   open,
//   onClose,
//   lessonId,
//   /** which subskill triggered the drill; e.g. "components_split" */
//   errorTag,
//   /** gate what can be drilled right now (from /scope/graph current_nodes) */
//   currentNodes,
// }: {
//   open: boolean
//   onClose: () => void
//   lessonId: string
//   errorTag: SkillTag
//   currentNodes: string[] // e.g. ["components_split","t_flight","range_formula"]
// }) {
//   const [idx, setIdx] = useState(0)
//   const [val, setVal] = useState("")
//   const [res, setRes] = useState<null | { correct: boolean; feedback?: string }>(null)
//   const [busy, setBusy] = useState(false)

//   // Filter bank:
//   // 1) Must match the errorTag first (we repair what just broke)
//   // 2) Additional items are allowed only if their skill is present in currentNodes
//   const sequence = useMemo(() => {
//     const primary = DRILL_BANK.filter(d => d.skill === errorTag)
//     const unlocked = DRILL_BANK.filter(
//       d => d.skill !== errorTag && currentNodes.includes(d.skill)
//     )
//     // keep it short: max 3 items (1–2 core + 1 adjacent)
//     return [...primary, ...unlocked].slice(0, 3)
//   }, [errorTag, currentNodes])

//   useEffect(() => {
//     if (!open) return
//     setIdx(0)
//     setVal("")
//     setRes(null)
//   }, [open, errorTag])

//   if (!open || sequence.length === 0) return null
//   const item = sequence[idx]

//   const check = async () => {
//     if (!item.expect) {
//       // no auto-grading; just advance
//       setRes({ correct: true })
//       return
//     }
//     setBusy(true)
//     try {
//       const r = await fetch("/api/v1/grade", {
//         method: "POST",
//         headers: { "content-type": "application/json" },
//         body: JSON.stringify({ kind: "ask_text", input: val, expect: item.expect }),
//       }).then(r => r.json())
//       setRes({ correct: !!r.correct, feedback: r.feedback })
//     } catch {
//       setRes({ correct: false, feedback: "Offline." })
//     } finally {
//       setBusy(false)
//     }
//   }

//   const next = () => {
//     if (idx < sequence.length - 1) {
//       setIdx(i => i + 1)
//       setVal("")
//       setRes(null)
//     } else {
//       onClose()
//     }
//   }

//   return (
//     <div style={{
//       position: "fixed", inset: 0, background: "rgba(0,0,0,0.16)",
//       display: "grid", placeItems: "center", zIndex: 80
//     }}>
//       <div style={{
//         width: "min(920px, 92vw)", background: "#fff", borderRadius: 16,
//         padding: 20, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", position: "relative"
//       }}>
//         <button
//           onClick={onClose}
//           style={{
//             position: "absolute", top: 16, right: 16,
//             border: "1px solid #e5e7eb", borderRadius: 12, padding: "8px 12px",
//             background: "#fff"
//           }}
//         >
//           Stop practicing and get back to the concept
//         </button>

//         <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 6 }}>Method repair drill</div>
//         <div style={{ color: "#475569", marginBottom: 16 }}>
//           We’ll just fix the part you missed. You can stop anytime.
//         </div>

//         <div style={{ fontSize: 18, marginBottom: 6 }}>
//           {item.prompt}
//         </div>

//         {/* No auto-showing the answer. We only show a hint if they ask. */}
//         {item.hint && (
//           <details style={{ margin: "8px 0 12px 0" }}>
//             <summary style={{ cursor: "pointer" }}>Need a hint?</summary>
//             <div style={{ color: "#475569", marginTop: 6 }}>{item.hint}</div>
//           </details>
//         )}

//         <input
//           value={val}
//           onChange={e => setVal(e.target.value)}
//           placeholder={item.inputPlaceholder || "Type your expression…"}
//           style={{
//             width: "100%", padding: "12px 14px", borderRadius: 12,
//             border: "1px solid #e5e7eb", fontSize: 18
//           }}
//         />

//         {res && (
//           <div style={{
//             marginTop: 10, fontWeight: 700,
//             color: res.correct ? "#059669" : "#b91c1c"
//           }}>
//             {res.correct ? "✓ Looks good" : "✗ Not quite"}
//             {!res.correct && res.feedback && (
//               <div style={{ fontWeight: 400, color: "#7f1d1d", marginTop: 4 }}>
//                 {res.feedback}
//               </div>
//             )}
//           </div>
//         )}

//         <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
//           <button
//             onClick={check}
//             disabled={busy || !val.trim()}
//             style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: "#fff" }}
//           >
//             {busy ? "Checking…" : "Check"}
//           </button>
//           <button
//             onClick={next}
//             style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #e5e7eb", background: "#fff" }}
//           >
//             Next
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }
















import React, { useEffect, useMemo, useState } from "react"

type SkillTag = "components_split" | "t_flight" | "range_formula"

export default function DrillModal({
  open,
  onClose,
  lessonId,
  errorTag,
  currentNodes,
}: {
  open: boolean
  onClose: () => void
  lessonId: string
  errorTag: SkillTag
  currentNodes: string[]
}) {
  // Build a tiny queue: strictly start with errorTag, then (optionally) one adjacent unlocked item.
  const queue = useMemo<SkillTag[]>(() => {
    const first: SkillTag = errorTag
    // adjacency (very small & explicit)
    const neighbors: Record<SkillTag, SkillTag[]> = {
      components_split: ["t_flight", "range_formula"],
      t_flight: ["components_split", "range_formula"],
      range_formula: ["components_split", "t_flight"],
    }
    const unlocked = new Set<string>(currentNodes || [])
    const pick = neighbors[first].find((n) => unlocked.has(n)) as SkillTag | undefined
    return pick ? [first, pick] : [first]
  }, [errorTag, currentNodes])

  const [idx, setIdx] = useState(0)
  const [input, setInput] = useState("")

  // whenever it opens or the failing tag changes, reset to the first card
  useEffect(() => {
    if (open) {
      setIdx(0)
      setInput("")
    }
  }, [open, errorTag])

  if (!open) return null

  const tag = queue[Math.min(idx, queue.length - 1)]

  const title = "Method repair drill"
  const { prompt, hint, placeholder } = promptFor(tag)

  const next = () => {
    if (idx + 1 < queue.length) {
      setIdx(idx + 1)
      setInput("")
    } else {
      onClose()
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.28)",
        zIndex: 60,
        display: "grid",
        placeItems: "center",
        padding: 12,
      }}
      aria-modal
      role="dialog"
    >
      <div
        style={{
          width: "min(900px, 92vw)",
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          boxShadow: "0 25px 60px rgba(0,0,0,0.15)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", padding: 16, borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ fontSize: 22, fontWeight: 750 }}>{title}</div>
          <button
            onClick={onClose}
            style={{ marginLeft: "auto", border: "1px solid #e2e8f0", borderRadius: 10, padding: "6px 10px", background: "#fff" }}
          >
            Stop practicing and get back to the concept
          </button>
        </div>

        <div style={{ padding: 16 }}>
          <div style={{ color: "#0f172a", fontSize: 18, marginBottom: 6 }}>{prompt}</div>
          <div style={{ color: "#475569", fontSize: 14, marginBottom: 12 }}>{hint}</div>

          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: 10,
              border: "1px solid #e5e7eb",
              fontSize: 18,
              outline: "none",
            }}
          />

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            <button
              onClick={next}
              style={{
                padding: "8px 14px",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#fff",
                fontWeight: 600,
              }}
            >
              {idx + 1 < queue.length ? "Next question" : "Finish"}
            </button>
          </div>

          {/* Progress dots */}
          <div style={{ marginTop: 10, display: "flex", gap: 6 }}>
            {queue.map((_, i) => (
              <div
                key={i}
                title={`Question ${i + 1}`}
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  background: i === idx ? "#4f46e5" : "#e2e8f0",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** simple prompt catalog for the three tags */
function promptFor(tag: SkillTag) {
  switch (tag) {
    case "components_split":
      return {
        prompt: "Check your component: vx should involve cos(θ) and vy uses sin(θ).",
        hint: "Write vx in terms of v and θ.",
        placeholder: "e.g. v*cosθ",
      }
    case "t_flight":
      return {
        prompt: "Time of flight with equal launch/landing heights.",
        hint: "Express in terms of initial vertical speed vy and g.",
        placeholder: "e.g. 2*vy/g",
      }
    case "range_formula":
      return {
        prompt: "Projectile range with equal launch/landing heights.",
        hint: "Write the compact identity in v, θ, g.",
        placeholder: "e.g. v^2*sin(2θ)/g",
      }
    default:
      return { prompt: "", hint: "", placeholder: "" }
  }
}
