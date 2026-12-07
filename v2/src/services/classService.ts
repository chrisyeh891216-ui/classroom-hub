import {
  deleteDoc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  DEFAULT_CLASS_POOL,
  DEFAULT_PERSONAL_POOL,
  DEFAULT_SUBJECTS,
  SEATS,
  defaultGroups,
  roleOf,
  WEEKLY_SALARY,
} from '../constants';
import type { ClassInfo, DailyCheck, LiveEvent, Student } from '../types';
import type { RosterRow } from './excelService';
import { escapeRate, feedOrder, todayStr, weekStr } from './fishEngine';
import { checkRef, classRef, studentRef, studentsCol, txCol, uid } from './refs';
import { adjustMany, setRole } from './studentService';

export function newStudent(seat: number): Student {
  return {
    seat,
    name: `${seat} 號`,
    pin: '0000',
    currentPoints: 0,
    snacks: 0,
    growth: 0,
    dailyHealth: 0,
    fishStage: 0,
    fishSpecies: '',
    fishColor: '',
    careCounts: {},
    roleId: '',
    equippedArmor: false,
    equippedSword: false,
    equippedTool: false,
    backpack: Array(25).fill(null),
    quizCount: 0,
    honorPoints: 0,
  };
}

export async function classExists(classId: string): Promise<boolean> {
  return (await getDoc(classRef(classId))).exists();
}

export async function createClass(classId: string, name: string, ownerUid: string): Promise<void> {
  if (await classExists(classId)) throw new Error('此班級代碼已存在');
  const students = SEATS.map(newStudent);
  const info: ClassInfo = {
    name,
    ownerUid,
    announcement: '歡迎來到班級魚缸！',
    lastResetDate: todayStr(),
    lastSalaryWeek: '',
    personalPool: DEFAULT_PERSONAL_POOL,
    classPool: DEFAULT_CLASS_POOL,
    checkers: [],
    groups: defaultGroups(),
    subjects: DEFAULT_SUBJECTS,
    roster: students.map((s) => ({ seat: s.seat, name: s.name })),
    classPrizes: [],
    corrections: [],
    activeCards: [],
    grade: 5,
    liveEvent: null,
  };
  const batch = writeBatch(db);
  batch.set(classRef(classId), info);
  students.forEach((s) => batch.set(studentRef(classId, s.seat), s));
  await batch.commit();
}

/** 跨日自動將全班當日健康血條歸零（裝備與法具加成由公式另計，不受影響） */
export async function ensureDailyReset(classId: string): Promise<void> {
  const today = todayStr();
  const won = await runTransaction(db, async (tx) => {
    const snap = await tx.get(classRef(classId));
    if (!snap.exists() || (snap.data() as ClassInfo).lastResetDate === today) return false;
    tx.update(classRef(classId), { lastResetDate: today });
    return true;
  });
  if (!won) return;
  const batch = writeBatch(db);
  SEATS.forEach((seat) => batch.update(studentRef(classId, seat), { dailyHealth: 0 }));
  await batch.commit();
}

export function updateClass(classId: string, patch: Partial<ClassInfo>) {
  return updateDoc(classRef(classId), patch);
}

export async function syncRoster(classId: string): Promise<void> {
  const snap = await getDocs(studentsCol(classId));
  const roster = snap.docs
    .map((d) => d.data() as Student)
    .sort((a, b) => a.seat - b.seat)
    .map((s) => ({ seat: s.seat, name: s.name }));
  await updateDoc(classRef(classId), { roster });
}

export async function triggerFeed(classId: string, students: Student[], pellets: number): Promise<LiveEvent> {
  const order = feedOrder(students);
  const winners = order.slice(0, pellets);
  const ev: LiveEvent = { type: 'feed', id: uid(), order, winners };
  await updateDoc(classRef(classId), { liveEvent: ev });
  if (winners.length > 0) {
    await adjustMany(classId, winners.map((seat) => ({ seat, snacks: 1 })), 'feed', '餵魚搶食獲得點心', 'teacher');
  }
  return ev;
}

export async function triggerCatch(classId: string, students: Student[]): Promise<LiveEvent> {
  const target = students[Math.floor(Math.random() * students.length)];
  const rate = escapeRate(target);
  const ev: LiveEvent = { type: 'catch', id: uid(), seat: target.seat, rate, escaped: Math.random() * 100 < rate };
  await updateDoc(classRef(classId), { liveEvent: ev });
  return ev;
}

/** 每週職務俸祿：同一週僅能發放一次 */
export async function payWeeklySalary(classId: string, students: Student[]): Promise<number> {
  const week = weekStr();
  const ok = await runTransaction(db, async (tx) => {
    const c = (await tx.get(classRef(classId))).data() as ClassInfo;
    if (c.lastSalaryWeek === week) return false;
    tx.update(classRef(classId), { lastSalaryWeek: week });
    return true;
  });
  if (!ok) throw new Error(`本週（${week}）俸祿已發放過`);
  const paid = students.filter((s) => roleOf(s.roleId).bonus > 0);
  await adjustMany(classId, paid.map((s) => ({ seat: s.seat, points: WEEKLY_SALARY })), 'salary', `${week} 職務俸祿`, 'teacher');
  return paid.length;
}

/** 清除今日打勾並扣回今日點數 */
export async function resetToday(classId: string): Promise<void> {
  const ref = checkRef(classId, todayStr());
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const c = snap.data() as DailyCheck;
  const counts = new Map<number, number>();
  for (const map of [c.homework ?? {}, c.correction ?? {}, c.exercise ?? {}]) {
    Object.keys(map).forEach((seat) => counts.set(Number(seat), (counts.get(Number(seat)) ?? 0) + 1));
  }
  const items = [...counts.entries()].map(([seat, n]) => ({ seat, points: -n, health: -n }));
  if (items.length) await adjustMany(classId, items, 'reset', '清除今日打勾扣回點數', 'teacher');
  await deleteDoc(ref);
}

export async function zeroAllPoints(classId: string): Promise<void> {
  const batch = writeBatch(db);
  SEATS.forEach((seat) => batch.update(studentRef(classId, seat), { currentPoints: 0 }));
  await batch.commit();
}

export async function clearDrawHistory(classId: string): Promise<void> {
  const snap = await getDocs(query(txCol(classId), where('type', 'in', ['draw', 'classDraw'])));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await updateDoc(classRef(classId), { classPrizes: [] });
}

/** 依 Excel 名冊一次寫入姓名、PIN、幹部，並同步座號牆名單 */
export async function applyRoster(classId: string, rows: RosterRow[]): Promise<void> {
  const batch = writeBatch(db);
  rows.forEach((r) => {
    const patch: Partial<Student> = { name: r.name };
    if (r.pin) patch.pin = r.pin;
    batch.update(studentRef(classId, r.seat), patch);
  });
  await batch.commit();
  for (const r of rows) if (r.roleId) await setRole(classId, r.seat, r.roleId);
  await syncRoster(classId);
}
