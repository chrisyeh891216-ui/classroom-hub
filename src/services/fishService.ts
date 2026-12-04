import { collection, doc, getDocs, increment, query, runTransaction, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { DEFAULT_FISH, FISH_MAX_SIZE, FishState, Rarity, RARITIES, Student } from '../types';
import { getTaipeiDateString } from '../utils/date';

const addDays = (d: string, n: number) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};
const isWeekday = (d: string) => ![0, 6].includes(new Date(`${d}T00:00:00Z`).getUTCDay());

/** 計算從上次結算到昨天，沒吃主食的上課日數（週末不算） */
export function countHungryDays(fish: FishState, today: string): number {
  if (!fish.settledDate) return 0;
  let n = 0;
  for (let d = addDays(fish.settledDate, 1); d < today; d = addDays(d, 1)) {
    if (isWeekday(d) && d !== fish.fedDate) n++;
  }
  return n;
}

/** 每天第一次開白板時結算：沒吃主食的上課日每天縮小 1 */
export async function settleFish(students: Student[]) {
  const today = getTaipeiDateString();
  await Promise.all(students.filter((s) => s.fish?.settledDate !== today).map((s) => {
    const fish = { ...DEFAULT_FISH, ...s.fish };
    const size = Math.max(1, fish.size - countHungryDays(fish, today));
    return updateDoc(doc(db, 'students', s.id), { fish: { ...fish, size, settledDate: today } });
  }));
}

/** 學生在平板餵點心：今天要先吃過主食，用一份點心讓魚長大 */
export async function feedSnack(studentId: string) {
  const ref = doc(db, 'students', studentId);
  await runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    const fish = { ...DEFAULT_FISH, ...s.fish };
    if (fish.fedDate !== getTaipeiDateString()) throw new Error('今天三項任務還沒完成，魚還沒吃主食');
    if (fish.size >= FISH_MAX_SIZE) throw new Error('魚已經長到最大了');
    if (!fish.snacks) throw new Error('沒有點心了，去做題目全對就能拿到');
    tx.update(ref, {
      fish: { ...fish, snacks: fish.snacks - 1, size: fish.size + 1, grewAt: Date.now() },
    });
  });
}

/** 每日任務切換時更新主食：三項全完成就算今天吃過 */
export function stapleUpdate(s: Student, allDone: boolean, today: string): FishState {
  const fish = { ...DEFAULT_FISH, ...s.fish };
  return { ...fish, fedDate: allDone ? today : fish.fedDate === today ? undefined : fish.fedDate };
}

/** 學生自己挑魚的顏色 */
export async function setFishColor(s: Student, color: number) {
  await updateDoc(doc(db, 'students', s.id), { fish: { ...DEFAULT_FISH, ...s.fish, color } });
}

/** 虛寶抽獎：花目前積分抽點心（機率：1 份 60%、2 份 30%、3 份 10%） */
export const VIRTUAL_DRAW_COST = 10;
export async function drawVirtual(studentId: string): Promise<number> {
  const ref = doc(db, 'students', studentId);
  return runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    if ((s.currentPoints || 0) < VIRTUAL_DRAW_COST) throw new Error(`積分不足 ${VIRTUAL_DRAW_COST} 分`);
    const r = Math.random();
    const n = r < 0.6 ? 1 : r < 0.9 ? 2 : 3;
    const fish = { ...DEFAULT_FISH, ...s.fish };
    tx.update(ref, { currentPoints: s.currentPoints - VIRTUAL_DRAW_COST, fish: { ...fish, snacks: (fish.snacks || 0) + n } });
    return n;
  });
}

/** 魚的階段（0 蛋～4 成魚）決定個人抽獎能抽到的稀有度：蛋只有稀有，每長一階多解鎖一級 */
export function unlockedRarities(level = 1): Rarity[] {
  const stage = Math.min(4, Math.floor((Math.max(1, level) - 1) / 2));
  return RARITIES.slice(0, stage + 1).map((r) => r.key);
}

/**
 * 老師餵魚：丟 n 份點心進魚缸，魚搶食。
 * 加權隨機：權重 = 等級×2 + 今天完成的基礎任務數 + 1；蛋不能搶。一條魚可搶到多份。
 */
export const GRAB_MIN_LEVEL = 3;
/** 孵化後（等級 3 以上）才會搶食 */
export const canGrab = (s: Student) => (s.fish?.size || 1) >= GRAB_MIN_LEVEL;
export async function teacherFeed(classId: string, students: Student[], n: number) {
  const today = getTaipeiDateString();
  const snap = await getDocs(query(collection(db, 'dailyTasks'), where('classId', '==', classId), where('date', '==', today)));
  const doneCount: Record<string, number> = {};
  snap.forEach((d) => { const t = d.data(); doneCount[t.studentId] = (t.homework ? 1 : 0) + (t.correction ? 1 : 0) + (t.lap ? 1 : 0); });
  const pool = students.filter(canGrab);
  if (!pool.length) throw new Error('魚缸裡還沒有孵化的魚');
  const weight = (s: Student) => (s.fish?.size || 1) * 2 + (doneCount[s.id] || 0) + 1;
  const winners: Student[] = [];
  for (let i = 0; i < n; i++) {
    let r = Math.random() * pool.reduce((a, s) => a + weight(s), 0);
    winners.push(pool.find((s) => (r -= weight(s)) < 0) || pool[pool.length - 1]);
  }
  await Promise.all(winners.map((w) => updateDoc(doc(db, 'students', w.id), { 'fish.snacks': increment(1) })));
  await updateDoc(doc(db, 'classes', classId), { feedEvent: { at: Date.now(), seats: winners.map((w) => w.seatNumber) } });
  return winners;
}
