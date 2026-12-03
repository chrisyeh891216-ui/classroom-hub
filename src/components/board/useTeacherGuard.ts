import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '../../firebase/config';
import { ClassDoc } from '../../types';

/** 確認目前裝置登入的是這個班級的老師（Firebase 帳號或本機教師登入） */
export function useTeacherGuard(cls: ClassDoc | null): 'loading' | 'ok' | 'denied' {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => onAuthStateChanged(auth, (u) => {
    let local: string | undefined;
    try { local = JSON.parse(localStorage.getItem('class_teacher_session') || '{}').email; } catch { /* 無本機登入 */ }
    setIds([u?.uid, u?.email, local].filter(Boolean).map((x) => x!.toLowerCase()));
  }), []);
  if (!cls || ids === null) return 'loading';
  const owner = (cls.teacherUid || '').trim().toLowerCase();
  const localEmail = ids.find((id) => id.includes('@'));
  const localUid = localEmail ? `local_${localEmail.replace(/[^a-z0-9]/g, '_')}` : '';
  return ids.some((id) => id === owner) || owner === localUid ? 'ok' : 'denied';
}
