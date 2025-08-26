// import { useEffect, useState } from 'react'
// import { Link } from 'react-router-dom'

// export default function Dashboard(){
//   const [lessons,setLessons] = useState<any[]>([])
//   useEffect(()=>{ fetch('/api/v1/catalog').then(r=>r.json()).then(d=>setLessons(d.lessons||[])) },[])
//   return (
//     <div style={{padding:12,border:'1px solid #eee',borderRadius:12}}>
//       <h2 style={{margin:'0 0 8px',fontSize:18,fontWeight:600}}>Lessons</h2>
//       <ul style={{margin:0,paddingLeft:16}}>
//         {lessons.map(L => <li key={L.id}><Link to={`/lesson/${L.id}`}>{L.title}</Link></li>)}
//       </ul>
//     </div>
//   )
// }




export default function Dashboard() {
  return (
    <div style={{ padding: 16 }}>
      <h1 style={{ marginTop: 0 }}>Dashboard</h1>
      <p className="small-muted">Jump into a lesson or open the Subject Map.</p>
    </div>
  )
}
