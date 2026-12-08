import { useEffect, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import type { ClassInfo, ClassLobby, DailyCheck, PrivateRoster, Student } from '../types';
import { todayStr } from '../services/fishEngine';
import { checkRef, classRef, lobbyRef, privateRosterRef, studentRef, studentsCol } from '../services/refs';
import { ensureDailyReset, ensureWeeklySalary, repairClass, syncLobby } from '../services/classService';

/**
 * 訂閱班級資料。讀不到（不存在、不是自己的班、刪除中）一律視為 missing，
 * 畫面統一顯示「無法開啟此班級」，不透露班級是否存在。
 * dailyReset 只在教師端開啟（跨日把全班健康值歸零）。
 */
export function useClassInfo(classId: string | undefined, dailyReset = false) {
  const [info, setInfo] = useState<ClassInfo | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!classId) return;
    setInfo(null);
    setMissing(false);
    if (dailyReset) {
      repairClass(classId)
        .then(() => Promise.all([ensureDailyReset(classId), ensureWeeklySalary(classId)]))
        .catch(() => undefined);
    }
    return onSnapshot(
      classRef(classId),
      (snap) => {
        const data = snap.data() as ClassInfo | undefined;
        const ok = !!data && !data.deleting;
        setMissing(!ok);
        // 早期建立的班級補齊欄位前先不顯示，避免畫面讀到缺的欄位當掉
        setInfo(ok && Array.isArray(data.seats) ? (data as ClassInfo) : null);
      },
      () => {
        setMissing(true);
        setInfo(null);
      },
    );
  }, [classId, dailyReset]);
  return { info, missing };
}

/** 老師私有名冊（姓名、PIN），只有班級擁有者讀得到 */
export function useRoster(classId: string | undefined) {
  const [roster, setRoster] = useState<PrivateRoster>({ names: {}, pins: {} });
  useEffect(() => {
    if (!classId) return;
    return onSnapshot(privateRosterRef(classId), (snap) => {
      const d = snap.data() as Partial<PrivateRoster> | undefined;
      setRoster({ names: d?.names ?? {}, pins: d?.pins ?? {} });
    }, () => undefined);
  }, [classId]);
  return roster;
}

/** 教師端用：學生資料合併私有名冊的姓名 */
export function useNamedStudents(classId: string | undefined) {
  const students = useStudents(classId);
  const roster = useRoster(classId);
  return students.map((s) => ({ ...s, name: roster.names[s.seat] ?? `${s.seat} 號` }));
}

export function useStudents(classId: string | undefined, enabled = true) {
  const [students, setStudents] = useState<Student[]>([]);
  useEffect(() => {
    if (!classId || !enabled) return;
    return onSnapshot(studentsCol(classId), (snap) => {
      setStudents(snap.docs.map((d) => d.data() as Student).sort((a, b) => a.seat - b.seat));
    }, () => setStudents([]));
  }, [classId, enabled]);
  return students;
}

export function useStudent(classId: string | undefined, seat: number | null) {
  const [student, setStudent] = useState<Student | null>(null);
  useEffect(() => {
    if (!classId || seat === null) return;
    return onSnapshot(studentRef(classId, seat), (snap) => setStudent(snap.exists() ? (snap.data() as Student) : null), () => setStudent(null));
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
    }, () => undefined);
  }, [classId]);
  return check;
}

/** 選魚大廳：登入前就能讀。undefined＝載入中，null＝還沒有大廳 */
export function useLobby(classId: string | undefined) {
  const [lobby, setLobby] = useState<ClassLobby | null | undefined>(undefined);
  useEffect(() => {
    if (!classId) return;
    return onSnapshot(lobbyRef(classId), (snap) => setLobby(snap.exists() ? (snap.data() as ClassLobby) : null), () => setLobby(null));
  }, [classId]);
  return lobby;
}

/** 老師端開著時，讓選魚大廳跟著學生的魚更新 */
export function useLobbySync(classId: string, students: Student[]) {
  const lobby = useLobby(classId);
  useEffect(() => {
    if (lobby === undefined || students.length === 0) return;
    syncLobby(classId, students, lobby)?.catch(() => undefined);
  }, [classId, students, lobby]);
}
