import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import RequireTeacher from './components/RequireTeacher';
import EntryHome from './pages/EntryHome';
import BoardPage from './pages/board/BoardPage';
import StudentPage from './pages/student/StudentPage';
import MobileTeacher from './pages/teacher/MobileTeacher';
import AdminPage from './pages/admin/AdminPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<EntryHome />} />
        <Route path="/board/:classId" element={<RequireTeacher><BoardPage /></RequireTeacher>} />
        <Route path="/teacher/mobile/:classId" element={<RequireTeacher><MobileTeacher /></RequireTeacher>} />
        <Route path="/teacher/admin/:classId" element={<RequireTeacher><AdminPage /></RequireTeacher>} />
        {/* 學生掃 QR：不需 Google 帳號，座號＋PIN 驗證後只能用自己的魚 */}
        <Route path="/student/:classId" element={<StudentPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
