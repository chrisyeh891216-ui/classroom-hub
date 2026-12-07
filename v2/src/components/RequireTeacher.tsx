import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * 教師頁面的門：先確認是 Google 登入，才掛上頁面並開始讀班級資料。
 * 沒登入（含登出、按上一頁、貼舊網址）一律回登入頁；
 * 以帳號 uid 當 key，換帳號時整頁重建，上一位老師的畫面與資料監聽會被清掉。
 */
export default function RequireTeacher({ children }: { children: ReactNode }) {
  const { user, ready, isTeacher } = useAuth();
  if (!ready) return <div className="min-h-screen flex items-center justify-center text-ink/60">確認登入中…</div>;
  if (!isTeacher || !user) return <Navigate to="/" replace />;
  return <div key={user.uid}>{children}</div>;
}
