import type { Question } from '../types';

type Raw = Omit<Question, 'builtin' | 'level'> & { level: number };

/**
 * 內建題庫：1–6 年級國英數社自原創選擇題，隨網站發布，所有老師帳號共用。
 * 每科一個檔案，用到哪一科才下載；不存資料庫，學生練習不花資料庫讀取次數。
 */
const FILES: Record<string, () => Promise<{ default: Raw[] }>> = {
  國語: () => import('../data/questions/chinese.json'),
  數學: () => import('../data/questions/math.json'),
  英語: () => import('../data/questions/english.json'),
  自然: () => import('../data/questions/science.json'),
  社會: () => import('../data/questions/social.json'),
};

export async function builtinQuestions(subject: string): Promise<Question[]> {
  const load = FILES[subject];
  if (!load) return [];
  const { default: list } = await load();
  return list.map((q) => ({ ...q, level: q.level as Question['level'], builtin: true }));
}

export async function allBuiltinQuestions(): Promise<Question[]> {
  return (await Promise.all(Object.keys(FILES).map(builtinQuestions))).flat();
}
