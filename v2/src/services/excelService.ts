import { readSheet } from 'read-excel-file/browser';
import writeXlsxFile from 'write-excel-file/browser';
import { GRADES, QUIZ_SUBJECTS } from '../constants';
import type { Question } from '../types';

const HEADER = ['科目', '年級', '題目', '選項A', '選項B', '選項C', '選項D', '正解'];

export function downloadTemplate(): Promise<void> {
  const rows = [
    HEADER,
    ['國語', 5, '「畫龍點睛」比喻什麼？', '在關鍵處加上精彩一筆', '畫畫很厲害', '做事半途而廢', '多此一舉', 'A'],
    ['數學', 5, '3/4 + 1/8 = ?', '4/12', '7/8', '1', '5/8', 'B'],
  ];
  return writeXlsxFile(rows).toFile('題庫範本.xlsx');
}

/** 讀取 Excel：第一列為標題；正解可填 A–D 或 1–4。回傳有效題目與略過列數 */
export async function parseExcel(file: File): Promise<{ items: Omit<Question, 'id'>[]; skipped: number }> {
  const rows = await readSheet(file);
  const items: Omit<Question, 'id'>[] = [];
  let skipped = 0;
  rows.slice(1).forEach((row) => {
    const cell = (i: number) => String(row[i] ?? '').trim();
    const subject = cell(0);
    const grade = Number(cell(1).replace(/[^\d]/g, ''));
    const text = cell(2);
    const options = [cell(3), cell(4), cell(5), cell(6)].filter(Boolean);
    const raw = cell(7).toUpperCase();
    const letter = 'ABCD'.indexOf(raw);
    const answer = letter >= 0 ? letter : Number(raw) - 1;
    const ok =
      QUIZ_SUBJECTS.includes(subject) && GRADES.includes(grade) && text && options.length >= 2 && answer >= 0 && answer < options.length;
    if (ok) items.push({ subject, grade, text, options, answer });
    else if (row.some((c) => c !== null && c !== undefined && String(c).trim())) skipped += 1;
  });
  return { items, skipped };
}
