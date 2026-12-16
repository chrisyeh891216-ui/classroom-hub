import { addDoc, getDocs, query, where } from 'firebase/firestore';
import type { Question, QuizAttempt } from '../types';
import { attemptsCol } from './refs';

/** 練習交卷時記下每題的作答；記錄失敗不影響練習與點心 */
export function recordAttempt(classId: string, seat: number, subject: string, grade: number, qs: Question[], chosen: number[]) {
  const attempt: QuizAttempt = {
    seat, subject, grade, at: Date.now(),
    items: qs.map((q, k) => ({ id: q.id, chosen: chosen[k], correct: chosen[k] === q.answer })),
  };
  return addDoc(attemptsCol(classId), attempt).catch(() => undefined);
}

/** 只讀這一科這一年級的作答：紀錄會一直累積，全部讀會越來越慢、越來越花資料庫讀取次數 */
export async function loadAttempts(classId: string, subject: string, grade: number): Promise<QuizAttempt[]> {
  const q = query(attemptsCol(classId), where('subject', '==', subject), where('grade', '==', grade));
  return (await getDocs(q)).docs.map((d) => d.data() as QuizAttempt);
}

export interface ItemStat {
  id: string;
  n: number;
  /** 難度：答對率 */
  p: number;
  /** 鑑別度：這題對錯與該生同科同年級其他題答對率的點二系列相關；作答人數太少時為 null */
  r: number | null;
  /** 各選項被選的次數，看誘答選項有沒有作用 */
  picks: number[];
}

/**
 * 每次練習是從題庫隨機抽 5 題，沒有固定考卷，所以不算 KR-20；
 * 改用每位學生在同科同年級所有作答的答對率當能力，算每題的答對率與點二系列鑑別度。
 */
export function analyzeItems(attempts: QuizAttempt[], subject: string, grade: number): ItemStat[] {
  const rows = attempts.filter((a) => a.subject === subject && a.grade === grade).flatMap((a) => a.items.map((it) => ({ ...it, seat: a.seat })));
  const bySeat = new Map<number, { right: number; total: number }>();
  for (const r of rows) {
    const s = bySeat.get(r.seat) ?? { right: 0, total: 0 };
    s.right += Number(r.correct);
    s.total += 1;
    bySeat.set(r.seat, s);
  }
  const byItem = new Map<string, typeof rows>();
  for (const r of rows) byItem.set(r.id, [...(byItem.get(r.id) ?? []), r]);
  return [...byItem].map(([id, rs]) => {
    const xs = rs.map((r) => Number(r.correct));
    // 能力扣掉這一題本身，避免自己跟自己相關
    const ys = rs.map((r) => {
      const s = bySeat.get(r.seat)!;
      return s.total > 1 ? (s.right - Number(r.correct)) / (s.total - 1) : NaN;
    });
    const picks = [0, 0, 0, 0];
    rs.forEach((r) => { if (r.chosen >= 0 && r.chosen < 4) picks[r.chosen] += 1; });
    return { id, n: rs.length, p: xs.reduce((a, b) => a + b, 0) / rs.length, r: rs.length >= 10 ? pearson(xs, ys) : null, picks };
  });
}

function pearson(xs: number[], ys: number[]): number | null {
  const pairs = xs.map((x, i) => [x, ys[i]]).filter(([, y]) => !Number.isNaN(y));
  if (pairs.length < 10) return null;
  const mx = pairs.reduce((a, [x]) => a + x, 0) / pairs.length;
  const my = pairs.reduce((a, [, y]) => a + y, 0) / pairs.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pairs) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy);
}
