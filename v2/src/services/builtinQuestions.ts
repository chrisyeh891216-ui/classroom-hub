import { counts, loaders } from 'virtual:question-bank';
import type { Question } from '../types';

type Raw = Omit<Question, 'builtin' | 'level'> & { level: number };

/**
 * 內建題庫：1–6 年級國英數社自原創選擇題，隨網站發布，所有老師帳號共用。
 * 建置時按「科目×年級」切成小檔（見 vite.config.ts），選了哪一科哪一年級才下載那一份；
 * 題數直接寫在程式裡，選年級、看題數表都不用先下載題目。不存資料庫，學生練習不花資料庫讀取次數。
 */
export function builtinCount(subject: string, grade: number): number {
  return counts[subject]?.[grade] ?? 0;
}

export async function builtinQuestions(subject: string, grade: number): Promise<Question[]> {
  const load = loaders[`${subject}-${grade}`];
  if (!load) return [];
  const list = (await load()).default as Raw[];
  return list.map((q) => ({ ...q, level: q.level as Question['level'], builtin: true }));
}
