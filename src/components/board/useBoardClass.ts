import { useEffect, useState } from 'react';
import { findClassByCodeOrQuery, subscribeClassInfo, subscribeStudents } from '../../services/dataService';
import { ClassDoc, Student } from '../../types';

/** 依網址的班級代碼找到班級，並即時訂閱班級與學生資料 */
export function useBoardClass(code: string | null) {
  const [cls, setCls] = useState<ClassDoc | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!code) { setError('網址缺少班級代碼（?class=）'); return; }
    let unsubs: (() => void)[] = [];
    findClassByCodeOrQuery(code).then((found) => {
      if (!found) { setError(`找不到班級：${code}`); return; }
      unsubs = [
        subscribeClassInfo(found.id, (c) => setCls(c ? { ...c, id: found.id } : null)),
        subscribeStudents(found.id, setStudents),
      ];
    });
    return () => unsubs.forEach((u) => u());
  }, [code]);

  return { cls, students, error };
}
