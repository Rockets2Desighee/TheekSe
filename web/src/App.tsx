

// import { BrowserRouter, Routes, Route, Link } from "react-router-dom"
// import Dashboard from "./routes/Dashboard"
// import SubjectMap from "./routes/SubjectMap"
// import Lesson from "./routes/Lesson"
// import ExamPractice from "./routes/ExamPractice"
// import Revision from "./routes/Revision"


// export default function App() {
//   return (
//     <BrowserRouter>
//       <div style={{
//         display: "flex",
//         alignItems: "center",
//         gap: 12,
//         padding: "10px 14px",
//         borderBottom: "1px solid var(--border)",
//         background: "#fff",
//         position: "sticky", top: 0, zIndex: 20
//       }}>
//         <Link to="/" style={{ textDecoration: "none", fontWeight: 700 }}>Adaptive Coach</Link>
//         <Link to="/subject" style={{ textDecoration: "none" }}>Subject Map</Link>
//         <Link to="/lesson/phys_projectile_range?mode=teach" style={{ textDecoration: "none" }}>Sample Lesson</Link>
//         <Link to="/exam" style={{ textDecoration: "none" }}>Exam Practice</Link>
//       </div>

//       <Routes>
//         <Route path="/" element={<Dashboard />} />
//         <Route path="/subject" element={<SubjectMap />} />
//         <Route path="/lesson/:lessonId" element={<Lesson />} />
//         <Route path="/exam" element={<ExamPractice />} />
//         <Route path="/revision" element={<Revision />} />

//       </Routes>
//     </BrowserRouter>
//   )
// }










import { BrowserRouter, Routes, Route, Link, Navigate } from "react-router-dom"
import SubjectMap from "./routes/SubjectMap"
import Lesson from "./routes/Lesson"
import Practice from "./routes/Practice"
import Revision from "./routes/Revision"
import ExamPractice from "./routes/ExamPractice"

export default function App(){
  return (
    <BrowserRouter>
      <div style={{ padding: "10px 14px", borderBottom: "1px solid #eee", display: "flex", gap: 14 }}>
        <strong>Adaptive Coach</strong>
        <Link to="/map">Subject Map</Link>
        <Link to="/lesson/phys_projectile_range?mode=teach">Sample Lesson</Link>
        <Link to="/practice">Practice</Link>
        <Link to="/revision">Revision</Link>
        <Link to="/exam_practice">Exam Practice</Link>
      </div>
      <div style={{ padding: 14 }}>
        <Routes>
          <Route path="/" element={<Navigate to="/map" replace />} />
          <Route path="/map" element={<SubjectMap />} />
          <Route path="/lesson/:lessonId" element={<Lesson />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/revision" element={<Revision />} />
          <Route path="/exam_practice" element={<ExamPractice />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
