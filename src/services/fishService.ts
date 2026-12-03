import { doc, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { DEFAULT_FISH, FISH_MAX_SIZE, FishState, SNACK_COST, Student } from '../types';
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

/** 學生在平板餵點心：今天要先吃過主食，花積分讓魚長大 */
export async function feedSnack(studentId: string) {
  const ref = doc(db, 'students', studentId);
  await runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    const fish = { ...DEFAULT_FISH, ...s.fish };
    if (fish.fedDate !== getTaipeiDateString()) throw new Error('今天三項任務還沒完成，魚還沒吃主食');
    if (fish.size >= FISH_MAX_SIZE) throw new Error('魚已經長到最大了');
    if ((s.currentPoints || 0) < SNACK_COST) throw new Error(`積分不足 ${SNACK_COST} 分`);
    tx.update(ref, {
      currentPoints: s.currentPoints - SNACK_COST,
      fish: { ...fish, size: fish.size + 1, grewAt: Date.now() },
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
