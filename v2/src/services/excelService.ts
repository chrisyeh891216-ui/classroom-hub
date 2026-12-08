import { GRADES, QUIZ_SUBJECTS, ROLES } from '../constants';
import type { Question } from '../types';

/** Excel 套件只有老師上傳、下載時才用到，用到時才載入，學生平板不用多下載 */
async function readSheet(file: File) {
  return (await import('read-excel-file/browser')).readSheet(file);
}

async function saveXlsx(rows: (string | number)[][], fileName: string): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile(rows).toFile(fileName);
}

const HEADER = ['科目', '年級', '題目', '選項A', '選項B', '選項C', '選項D', '正解'];

export function downloadTemplate(): Promise<void> {
  const rows: (string | number)[][] = [
    HEADER,
    ['國語', 5, '「畫龍點睛」比喻什麼？', '在關鍵處加上精彩一筆', '畫畫很厲害', '做事半途而廢', '多此一舉', 'A'],
    ['數學', 5, '3/4 + 1/8 = ?', '4/12', '7/8', '1', '5/8', 'B'],
  ];
  return saveXlsx(rows, '題庫範本.xlsx');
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

export interface RosterRow {
  seat: number;
  name: string;
  pin?: string;
  roleId?: string;
}

const ROSTER_HEADER = ['座號', '姓名', 'PIN（4 位數字，可留空）', '幹部（可留空）'];

export function downloadRosterTemplate(): Promise<void> {
  const rows: (string | number)[][] = [ROSTER_HEADER, [1, '王小明', '1234', '班長'], [2, '李小華', '', ''], [3, '陳大同', '', '']];
  return saveXlsx(rows, '學生名冊範本.xlsx');
}

/** 讀取名冊：座號 1–99、姓名必填，有幾列就建幾位學生；PIN 不是 4 位數字或幹部名稱不認得時回報錯誤 */
export async function parseRoster(file: File): Promise<{ rows: RosterRow[]; errors: string[] }> {
  const data = await readSheet(file);
  const rows: RosterRow[] = [];
  const errors: string[] = [];
  data.slice(1).forEach((row, i) => {
    const cell = (k: number) => String(row[k] ?? '').trim();
    if (!cell(0) && !cell(1)) return;
    const line = i + 2;
    const seat = Number(cell(0));
    const name = cell(1);
    const pin = cell(2).replace(/\.0$/, '');
    const roleName = cell(3);
    if (!Number.isInteger(seat) || seat < 1 || seat > 99) return errors.push(`第 ${line} 列：座號需為 1–99`);
    if (rows.some((r) => r.seat === seat)) return errors.push(`第 ${line} 列：${seat} 號重複`);
    if (!name) return errors.push(`第 ${line} 列：${seat} 號缺少姓名`);
    if (pin && !/^\d{4}$/.test(pin.padStart(4, '0'))) return errors.push(`第 ${line} 列：${seat} 號 PIN 需為 4 位數字`);
    const role = roleName ? ROLES.find((r) => r.name === roleName) : undefined;
    if (roleName && !role) return errors.push(`第 ${line} 列：不認得幹部「${roleName}」`);
    rows.push({ seat, name, pin: pin ? pin.padStart(4, '0') : undefined, roleId: role?.id });
  });
  return { rows, errors };
}
