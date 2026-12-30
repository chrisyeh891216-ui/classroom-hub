import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import RequireTeacher from './components/RequireTeacher';
import FishingLoader from './components/FishingLoader';
import EntryHome from './pages/EntryHome';

// 各端分開載入：學生平板只下載學生頁，大白板只下載大白板
const BoardPage = lazy(() => import('./pages/board/BoardPage'));
const StudentPage = lazy(() => import('./pages/student/StudentPage'));
const MobileTeacher = lazy(() => import('./pages/teacher/MobileTeacher'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const GuidePage = lazy(() => import('./pages/guide/GuidePage'));
const PrivacyPage = lazy(() => import('./pages/privacy/PrivacyPage'));

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<FishingLoader />}>
      <Routes>
        <Route path="/" element={<EntryHome />} />
        <Route path="/board/:classId" element={<RequireTeacher><BoardPage /></RequireTeacher>} />
        <Route path="/teacher/mobile/:classId" element={<RequireTeacher><MobileTeacher /></RequireTeacher>} />
        <Route path="/teacher/admin/:classId" element={<RequireTeacher><AdminPage /></RequireTeacher>} />
        {/* 學生掃 QR：不需 Google 帳號，點自己的魚＋PIN 驗證後只能用自己的魚 */}
        <Route path="/student/:classId" element={<StudentPage />} />
        <Route path="/guide" element={<GuidePage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </HashRouter>
  );
}
