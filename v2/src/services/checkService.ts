import { addDoc, deleteDoc, deleteField, doc, getDocs, increment, query, runTransaction, where, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import type { CheckField, ClassInfo, CorrectionItem, Question } from '../types';
import { todayStr } from './fishEngine';
import { allBuiltinQuestions, builtinQuestions } from './builtinQuestions';
import { checkRef, classRef, questionsCol, studentRef, uid } from './refs';

/**
 * 每日健康打勾（作業／訂正／運動）：打勾 = 積分 +1、當日健康 +1，取消則扣回。
 * by 為顯示用的打勾者（「老師」或「8號」），存在當天的打勾紀錄裡。
 * 為了節省資料庫用量，打勾不另寫流水帳；打勾紀錄與學生分數用同一批寫入。
 * 訂正打勾時，同時把該生所有待訂正項目標記完成。
 */
export async function toggleCheck(classId: string, field: CheckField, seat: number, on: boolean, by: string): Promise<void> {
  const d = on ? 1 : -1;
  const batch = writeBatch(db);
  batch.set(checkRef(classId, todayStr()), { [field]: { [seat]: on ? by : deleteField() } }, { merge: true });
  batch.update(studentRef(classId, seat), { currentPoints: increment(d), dailyHealth: increment(d) });
  await batch.commit();
  if (field === 'correction' && on) await resolveCorrections(classId, seat);
}

async function mutateCorrections(classId: string, fn: (items: CorrectionItem[]) => CorrectionItem[]) {
  await runTransaction(db, async (tx) => {
    const info = (await tx.get(classRef(classId))).data() as ClassInfo;
    tx.update(classRef(classId), { corrections: fn(info.corrections) });
  });
}

export function addCorrection(classId: string, title: string): Promise<string> {
  const id = uid();
  return mutateCorrections(classId, (items) => [...items, { id, title, at: Date.now(), pending: [] }]).then(() => id);
}

export function removeCorrection(classId: string, id: string) {
  return mutateCorrections(classId, (items) => items.filter((x) => x.id !== id));
}

/** 在某訂正項目上切換某座號的待訂正狀態 */
export function togglePending(classId: string, id: string, seat: number) {
  return mutateCorrections(classId, (items) =>
    items.map((x) =>
      x.id !== id ? x : { ...x, pending: x.pending.includes(seat) ? x.pending.filter((s) => s !== seat) : [...x.pending, seat].sort((a, b) => a - b) },
    ),
  );
}

/** 該生訂正完成：從所有項目移除；項目全部完成則自動消失 */
function resolveCorrections(classId: string, seat: number) {
  return mutateCorrections(classId, (items) =>
    items.map((x) => ({ ...x, pending: x.pending.filter((s) => s !== seat) })).filter((x) => x.pending.length > 0),
  );
}

export function pendingCount(items: CorrectionItem[]): number {
  return items.reduce((a, x) => a + x.pending.length, 0);
}

/** 某科目全部年級的題目：內建題庫＋老師自己的題目（學生端選年級前先載入，可顯示各年級題數） */
export async function loadSubjectQuestions(ownerUid: string, subject: string): Promise<Question[]> {
  const [builtin, snap] = await Promise.all([
    builtinQuestions(subject),
    getDocs(query(questionsCol(ownerUid), where('subject', '==', subject))),
  ]);
  return [...builtin, ...snap.docs.map((d) => ({ ...(d.data() as Omit<Question, 'id'>), id: d.id }))];
}

export async function loadAllQuestions(ownerUid: string): Promise<Question[]> {
  const [builtin, snap] = await Promise.all([allBuiltinQuestions(), getDocs(questionsCol(ownerUid))]);
  return [...builtin, ...snap.docs.map((d) => ({ ...(d.data() as Omit<Question, 'id'>), id: d.id }))];
}

export function addQuestion(ownerUid: string, q: Omit<Question, 'id'>) {
  return addDoc(questionsCol(ownerUid), q);
}

export function deleteQuestion(ownerUid: string, id: string) {
  return deleteDoc(doc(questionsCol(ownerUid), id));
}

export async function importQuestions(ownerUid: string, items: Omit<Question, 'id'>[]): Promise<void> {
  for (let i = 0; i < items.length; i += 400) {
    const batch = writeBatch(db);
    items.slice(i, i + 400).forEach((q) => batch.set(doc(questionsCol(ownerUid)), q));
    await batch.commit();
  }
}

export function pickRandom<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
