import { CARE_ACTIONS, FISH_COLORS, MAX_GROWTH, roleOf, SELECTION, SNACK_EXP, SPECIES, STAGE_THRESHOLDS } from '../constants';
import type { Student } from '../types';

export const STAGE_SCORE = [0, 4, 8, 13, 18];
export const BASE_ESCAPE = [0, 5, 15, 30, 45];

export function todayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function weekStr(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function needsDailyReset(lastResetDate: string): boolean {
  return lastResetDate !== todayStr();
}

/** 有裝備幹部法具時才回傳職務 id（用於加成與魚身上的徽章） */
export function shownTool(s: Student): string {
  return s.equippedTool ? s.roleId : '';
}

/** 裝備加成：已裝備的幹部法具(1~3) + 盔甲(+1) + 寶劍(+1) */
export function equipBonus(s: Student): number {
  return roleOf(shownTool(s)).bonus + (s.equippedArmor ? 1 : 0) + (s.equippedSword ? 1 : 0);
}

/** 總健康值 = 當日健康血條 + 幹部法具 + 盔甲 + 寶劍 */
export function totalHealth(s: Student): number {
  return s.dailyHealth + equipBonus(s);
}

export function canJoinFeeding(s: Student): boolean {
  return s.fishStage >= 1 && totalHealth(s) > 0;
}

/** 爆冷門機率：每一個名次有此機率由隨機一條魚搶走 */
export const UPSET_RATE = 0.15;

/** 搶食排位：成長階段高者優先，同階段比總健康值，同分隨機 */
export function feedRank(a: Student, b: Student): number {
  return b.fishStage - a.fishStage || totalHealth(b) - totalHealth(a);
}

/** 搶食順序：依排位逐一取出，每個名次有 UPSET_RATE 機率爆冷門 */
export function feedOrder(students: Student[], rand: () => number = Math.random): number[] {
  const pool = students
    .filter(canJoinFeeding)
    .map((s) => ({ s, tie: rand() }))
    .sort((a, b) => feedRank(a.s, b.s) || a.tie - b.tie)
    .map((x) => x.s);
  const order: number[] = [];
  while (pool.length > 0) {
    const idx = pool.length > 1 && rand() < UPSET_RATE ? 1 + Math.floor(rand() * (pool.length - 1)) : 0;
    order.push(pool[idx].seat);
    pool.splice(idx, 1);
  }
  return order;
}

/** 掙脫率(%) = 基礎掙脫率 + 總裝備加成 * 5，上限 95 */
export function escapeRate(s: Student): number {
  return Math.min(95, BASE_ESCAPE[s.fishStage] + equipBonus(s) * 5);
}

export function nextThreshold(stage: number): number | null {
  return stage + 1 < STAGE_THRESHOLDS.length ? STAGE_THRESHOLDS[stage + 1] : null;
}

export function canEvolve(s: Student): boolean {
  const next = nextThreshold(s.fishStage);
  return next !== null && s.growth >= next;
}

/** 照顧行為消耗 n 份點心（1 份 = 成長 +1）；中魚期間計入分支次數；滿級後轉榮譽值 */
export function applyCare(growth: number, n: number): { growth: number; honor: number; counted: number } {
  let g = growth;
  let honor = 0;
  let counted = 0;
  for (let i = 0; i < n; i++) {
    if (g >= SELECTION.countsStartAtXp && g < SELECTION.countsStopBeforeXp) counted += 1;
    if (g >= MAX_GROWTH) honor += 1;
    else g = Math.min(MAX_GROWTH, g + SNACK_EXP);
  }
  return { growth: g, honor, counted };
}

/** 首次進入大魚：依中魚照顧紀錄加權抽魚種；顏色沿用魚卵時選的，沒選過才隨機 */
export function revealAdult(careCounts: Record<string, number>, chosenColor: string, rand: () => number = Math.random) {
  const weights = SPECIES.map((sp) => {
    const bonus = CARE_ACTIONS.filter((a) => a.favoredSpecies.includes(sp.id))
      .reduce((sum, a) => sum + (careCounts[a.id] ?? 0) * SELECTION.weightPerFavoringAction, 0);
    return { id: sp.id, w: SELECTION.baseSpeciesWeight + bonus };
  });
  const total = weights.reduce((a, x) => a + x.w, 0);
  let r = rand() * total;
  let species = weights[weights.length - 1].id;
  for (const x of weights) {
    r -= x.w;
    if (r < 0) {
      species = x.id;
      break;
    }
  }
  const color = chosenColor || FISH_COLORS[Math.floor(rand() * FISH_COLORS.length)].id;
  return { species, color };
}

export function growthProgress(s: Student): { current: number; target: number; pct: number } {
  const next = nextThreshold(s.fishStage) ?? MAX_GROWTH;
  const prev = STAGE_THRESHOLDS[s.fishStage];
  const span = Math.max(1, next - prev);
  const pct = s.fishStage >= STAGE_THRESHOLDS.length - 1 ? 100 : Math.min(100, Math.round(((s.growth - prev) / span) * 100));
  return { current: s.growth, target: next, pct: Math.max(0, pct) };
}
