import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import AuthGate from './components/AuthGate';
import EntryHome from './pages/EntryHome';
import BoardPage from './pages/board/BoardPage';
import StudentPage from './pages/student/StudentPage';
import MobileTeacher from './pages/teacher/MobileTeacher';
import AdminPage from './pages/admin/AdminPage';

export default function App() {
  return (
    <AuthGate>
    <HashRouter>
      <Routes>
        <Route path="/" element={<EntryHome />} />
        <Route path="/board/:classId" element={<BoardPage />} />
        <Route path="/student/:classId" element={<StudentPage />} />
        <Route path="/teacher/mobile/:classId" element={<MobileTeacher />} />
        <Route path="/teacher/admin/:classId" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
    </AuthGate>
  );
}
