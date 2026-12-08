import { doc, increment, runTransaction, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { ADULT_STAGE, BACKPACK_SIZE, roleOf } from '../constants';
import type { BackpackSlot, Student } from '../types';
import { applyCare, canEvolve, revealAdult } from './fishEngine';
import { studentRef, txCol } from './refs';

export interface Delta {
  points?: number;
  snacks?: number;
  health?: number;
}

export interface Adjustment extends Delta {
  seat: number;
}

/** 原子加減：積分／點心／健康值，並寫入流水帳 */
export async function adjustMany(
  classId: string,
  items: Adjustment[],
  type: string,
  note: string,
  operator: string,
): Promise<void> {
  const batch = writeBatch(db);
  const at = Date.now();
  for (const it of items) {
    const patch: Record<string, ReturnType<typeof increment>> = {};
    if (it.points) patch.currentPoints = increment(it.points);
    if (it.snacks) patch.snacks = increment(it.snacks);
    if (it.health) patch.dailyHealth = increment(it.health);
    if (Object.keys(patch).length === 0) continue;
    batch.update(studentRef(classId, it.seat), patch);
    batch.set(doc(txCol(classId)), {
      at,
      seat: it.seat,
      type,
      note,
      points: it.points ?? 0,
      snacks: it.snacks ?? 0,
      health: it.health ?? 0,
      operator,
    });
  }
  await batch.commit();
}

export function adjust(
  classId: string,
  seat: number,
  delta: Delta,
  type: string,
  note: string,
  operator: string,
): Promise<void> {
  return adjustMany(classId, [{ seat, ...delta }], type, note, operator);
}

export function adjustAll(classId: string, seats: number[], delta: Delta, type: string, note: string, operator: string) {
  return adjustMany(classId, seats.map((seat) => ({ seat, ...delta })), type, note, operator);
}

/** 照顧行為：消耗 1 份點心 → 成長值；中魚期間累計分支次數；滿級後轉榮譽值 */
export async function care(classId: string, seat: number, actionId: string, n: number): Promise<void> {
  const ref = studentRef(classId, seat);
  await runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    if (n < 1 || s.snacks < n) throw new Error('點心不足');
    const r = applyCare(s.growth, n);
    const patch: Record<string, unknown> = { snacks: increment(-n), growth: r.growth };
    if (r.honor) patch.honorPoints = increment(r.honor);
    if (r.counted) patch[`careCounts.${actionId}`] = increment(r.counted);
    tx.update(ref, patch);
  });
}

/** 學生自行決定進化；首次進入大魚時揭曉魚種與配色並永久保存 */
export async function evolve(classId: string, seat: number): Promise<Student> {
  const ref = studentRef(classId, seat);
  return runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    if (!canEvolve(s)) throw new Error('尚未達到進化門檻');
    const stage = s.fishStage + 1;
    const patch: Partial<Student> = { fishStage: stage };
    if (stage === ADULT_STAGE && !s.fishSpecies) {
      const r = revealAdult(s.careCounts ?? {}, s.fishColor);
      patch.fishSpecies = r.species;
      patch.fishColor = r.color;
    }
    tx.update(ref, patch);
    return { ...s, ...patch };
  });
}

export function setEquip(classId: string, seat: number, field: 'equippedArmor' | 'equippedSword' | 'equippedTool', on: boolean) {
  return updateDoc(studentRef(classId, seat), { [field]: on });
}

export function updateStudent(classId: string, seat: number, patch: Partial<Student>) {
  return updateDoc(studentRef(classId, seat), patch);
}

export function bumpQuizCount(classId: string, seat: number) {
  return updateDoc(studentRef(classId, seat), { quizCount: increment(1) });
}

/** 指派幹部：移除舊的幹部法具、把新職務的法具放進背包並直接裝備在魚身上（學生可在背包卸下） */
export async function setRole(classId: string, seat: number, roleId: string): Promise<void> {
  const ref = studentRef(classId, seat);
  await runTransaction(db, async (tx) => {
    const s = (await tx.get(ref)).data() as Student;
    const bp: BackpackSlot[] = Array.from({ length: BACKPACK_SIZE }, (_, i) => s.backpack[i] ?? null).map((b) =>
      b?.kind === 'tool' ? null : b,
    );
    const role = roleOf(roleId);
    if (role.bonus > 0) {
      const idx = bp.findIndex((b) => b === null);
      if (idx < 0) throw new Error(`${seat} 號背包已滿，放不下幹部法具`);
      bp[idx] = { uid: `tool-${role.id}-${Date.now()}`, name: `${role.name}・${role.tool}`, kind: 'tool', rarity: 'epic', at: Date.now() };
    }
    tx.update(ref, { roleId, backpack: bp, equippedTool: role.bonus > 0 });
  });
}
