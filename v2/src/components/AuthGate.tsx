import type { ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Card } from './ui';

/** 所有頁面先完成登入（匿名或 Google），Firestore 規則要求必須登入 */
export default function AuthGate({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (user) return <>{children}</>;
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="p-6 text-center max-w-sm">
        {ready ? '無法連線登入，請確認 Firebase 已啟用「匿名」登入方式後重新整理。' : '連線中…'}
      </Card>
    </div>
  );
}
