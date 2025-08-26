// import { useEffect, useState } from "react"

// type Card = { id: string; front: string; back: string }
// type TodayRes = { cards: Card[] }
// const LS = "srs:local"

// export default function SRSWidget() {
//   const [cards, setCards] = useState<Card[]>([])
//   const [idx, setIdx] = useState(0)
//   const [showBack, setShowBack] = useState(false)

//   // try API → fallback to local seed
//   useEffect(() => {
//     (async () => {
//       try {
//         const r: TodayRes = await fetch("/api/v1/srs/today").then(r => r.json())
//         if (r?.cards?.length) { setCards(r.cards); return }
//         throw new Error("no api cards")
//       } catch {
//         const local = loadLocal()
//         if (local.length === 0) seedLocal()
//         setCards(loadLocal().slice(0, 8))
//       }
//     })()
//   }, [])

//   const card = cards[idx]

//   const mark = async (verdict: "again" | "hard" | "good" | "easy") => {
//     setShowBack(false)
//     try {
//       await fetch("/api/v1/srs/answer", {
//         method: "POST", headers: { "content-type": "application/json" },
//         body: JSON.stringify({ id: card.id, verdict })
//       })
//     } catch {
//       // local bump: move good/easy later; again to front
//       const rest = cards.filter((c, i) => i !== idx)
//       const next =
//         verdict === "again" ? [card, ...rest] :
//         verdict === "hard"  ? [...rest, card] :
//         verdict === "good"  ? [...rest, card] :
//         /* easy */           [...rest, card]
//       saveLocal(next)
//       setCards(next)
//     }
//     setIdx(i => Math.min(i, Math.max(cards.length - 2, 0)))
//   }

//   if (!card) return null

//   return (
//     <div style={{ border: "1px solid #eee", borderRadius: 10, padding: 12 }}>
//       <div style={{ fontWeight: 700, marginBottom: 6 }}>SRS — Today</div>

//       <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: 12, minHeight: 90 }}>
//         <div style={{ color: "#0f172a", fontWeight: 600 }}>Q.</div>
//         <div style={{ whiteSpace: "pre-wrap" }}>{card.front}</div>
//         {showBack && (
//           <div style={{ marginTop: 10, borderTop: "1px dashed #e5e7eb", paddingTop: 10 }}>
//             <div style={{ color: "#0f172a", fontWeight: 600 }}>A.</div>
//             <div style={{ whiteSpace: "pre-wrap" }}>{card.back}</div>
//           </div>
//         )}
//       </div>

//       <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
//         {!showBack ? (
//           <button onClick={() => setShowBack(true)} style={btn}>Show answer</button>
//         ) : (
//           <>
//             <button onClick={() => mark("again")} style={btn}>Again</button>
//             <button onClick={() => mark("hard")}  style={btn}>Hard</button>
//             <button onClick={() => mark("good")}  style={btn}>Good</button>
//             <button onClick={() => mark("easy")}  style={btn}>Easy</button>
//           </>
//         )}
//       </div>
//     </div>
//   )
// }

// const btn: React.CSSProperties = { padding: "6px 10px", borderRadius: 8, border: "1px solid #ddd", background: "#fff" }

// function loadLocal(): Card[] { try { return JSON.parse(localStorage.getItem(LS) || "[]") } catch { return [] } }
// function saveLocal(cs: Card[]) { localStorage.setItem(LS, JSON.stringify(cs)) }
// function seedLocal() {
//   const seed: Card[] = [
//     { id: "c1", front: "Write vx in terms of v and θ.", back: "vx = v cosθ" },
//     { id: "c2", front: "Write vy in terms of v and θ.", back: "vy = v sinθ" },
//     { id: "c3", front: "Projectile range (equal heights)?", back: "R = v² sin(2θ) / g" },
//   ]
//   saveLocal(seed)
// }






















import { useState } from "react"

type Card = {
  id: string
  q: string
  a: string
  input?: boolean   // if true, show input; else flip-card style
}

const SEED: Card[] = [
  { id: "vx",  q: "Recall: vx in terms of v and θ.", a: "vx = v cosθ", input: false },
  { id: "vy",  q: "Recall: vy in terms of v and θ.", a: "vy = v sinθ", input: false },
  { id: "tof", q: "Recall: time of flight (equal heights).", a: "t = 2 v sinθ / g", input: false },
]

export default function SRSWidget() {
  const [i, setI] = useState(0)
  const [show, setShow] = useState(false)
  const [typed, setTyped] = useState("")
  const card = SEED[i]

  const rate = (grade: "again"|"hard"|"good"|"easy") => {
    // stub spacing; wire to SM-2-lite later
    setShow(false)
    setTyped("")
    setI((i+1) % SEED.length)
  }

  const checkTyped = async () => {
    // optional light-grade with backend if you want
    setShow(true)
  }

  if (!card) return null

  return (
    <div style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 12 }}>
      <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>SRS — Today</div>

      <div style={{ fontWeight: 700, marginBottom: 6 }}>Q.</div>
      <div style={{ marginBottom: 12 }}>{card.q}</div>

      {card.input ? (
        <>
          <input
            value={typed}
            onChange={(e)=>setTyped(e.target.value)}
            placeholder="Say it or type it…"
            style={{ width: "100%", padding: 10, border: "1px solid #e5e7eb", borderRadius: 10 }}
          />
          <div style={{ marginTop: 8, display: "flex", gap: 10 }}>
            <button onClick={checkTyped} disabled={!typed.trim()} style={btn}>Check</button>
            <button onClick={()=>{ setTyped(""); setShow(true); }} style={btn}>Show</button>
          </div>
        </>
      ) : (
        <button onClick={()=>setShow(s=>!s)} style={btn}>
          {show ? "Hide answer" : "Flip to see answer"}
        </button>
      )}

      {show && (
        <>
          <div style={{ fontWeight: 700, marginTop: 16 }}>A.</div>
          <div style={{ marginTop: 4 }}>{card.a}</div>
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button onClick={()=>rate("again")} style={btn}>Again</button>
            <button onClick={()=>rate("hard")}  style={btn}>Hard</button>
            <button onClick={()=>rate("good")}  style={btn}>Good</button>
            <button onClick={()=>rate("easy")}  style={btn}>Easy</button>
          </div>
        </>
      )}
    </div>
  )
}

const btn: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid #e5e7eb",
  background: "#fff"
}
