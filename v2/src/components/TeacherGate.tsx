import { useState, type ReactNode } from 'react';
import { signInTeacher, signOutUser, useAuth } from '../hooks/useAuth';
import type { ClassInfo } from '../types';
import { Button, Card } from './ui';

/** 教師端：必須以 Google 登入，且為此班級的建立者 */
export default function TeacherGate({ info, children }: { info: ClassInfo; children: ReactNode }) {
  const { user, isTeacher } = useAuth();
  const [err, setErr] = useState('');

  if (isTeacher && user?.uid === info.ownerUid) return <>{children}</>;

  const login = async () => {
    setErr('');
    try {
      await signInTeacher();
    } catch {
      setErr('登入失敗，請再試一次');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-sm p-6 space-y-3">
        <h1 className="text-xl font-bold">{info.name}</h1>
        {isTeacher ? (
          <>
            <p className="text-sm text-[#A0584A] font-semibold">{user?.email} 不是這個班級的老師帳號</p>
            <Button variant="secondary" className="w-full" onClick={signOutUser}>登出並換帳號</Button>
          </>
        ) : (
          <>
            <p className="text-sm text-ink/60">教師端需使用 Google 帳號登入</p>
            <Button className="w-full" onClick={login}>使用 Google 登入</Button>
          </>
        )}
        {err && <p className="text-sm text-[#A0584A]">{err}</p>}
      </Card>
    </div>
  );
}
