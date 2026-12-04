import { useEffect, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import type { ClassInfo, DailyCheck, Student } from '../types';
import { todayStr } from '../services/fishEngine';
import { checkRef, classRef, studentRef, studentsCol } from '../services/refs';
import { ensureDailyReset } from '../services/classService';

export function useClassInfo(classId: string | undefined) {
  const [info, setInfo] = useState<ClassInfo | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!classId) return;
    ensureDailyReset(classId).catch(() => undefined);
    return onSnapshot(classRef(classId), (snap) => {
      setMissing(!snap.exists());
      setInfo(snap.exists() ? (snap.data() as ClassInfo) : null);
    });
  }, [classId]);
  return { info, missing };
}

export function useStudents(classId: string | undefined, enabled = true) {
  const [students, setStudents] = useState<Student[]>([]);
  useEffect(() => {
    if (!classId || !enabled) return;
    return onSnapshot(studentsCol(classId), (snap) => {
      setStudents(snap.docs.map((d) => d.data() as Student).sort((a, b) => a.seat - b.seat));
    });
  }, [classId, enabled]);
  return students;
}

export function useStudent(classId: string | undefined, seat: number | null) {
  const [student, setStudent] = useState<Student | null>(null);
  useEffect(() => {
    if (!classId || seat === null) return;
    return onSnapshot(studentRef(classId, seat), (snap) => setStudent(snap.exists() ? (snap.data() as Student) : null));
  }, [classId, seat]);
  return student;
}

const EMPTY: DailyCheck = { homework: {}, correction: {}, exercise: {} };

export function useDailyCheck(classId: string | undefined) {
  const [check, setCheck] = useState<DailyCheck>(EMPTY);
  useEffect(() => {
    if (!classId) return;
    return onSnapshot(checkRef(classId, todayStr()), (snap) => {
      const d = snap.data() as Partial<DailyCheck> | undefined;
      setCheck({ homework: d?.homework ?? {}, correction: d?.correction ?? {}, exercise: d?.exercise ?? {} });
    });
  }, [classId]);
  return check;
}
