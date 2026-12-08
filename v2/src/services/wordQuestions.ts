/**
 * 從 Word 選擇題自動拆出題目、選項與答案。
 * 老師的排版各不相同，這裡認得常見的寫法：
 *   題號：1.  1、  1)  (1)  第1題
 *   答案寫在題號前的括號：( B )1. 題目      （台灣考卷常見）
 *   選項：(A)…(B)…  A.…B.…  A、…  ①②③④  (1)(2)(3)(4)，可以同一行或分行
 *   答案寫在題目裡：答案：B、答：B、Ans: B、【B】
 *   答案集中在最後：「答案」「解答」標題之後的 1.B 2.C… 或 BCAD…
 * 拆不出答案的題目留給老師在預覽畫面點選。
 */

export interface DraftQuestion {
  num: number | null;
  text: string;
  options: string[];
  answer: number | null;
}

const LETTERS = 'ABCDE';
const CIRCLED = '①②③④⑤';

/** 全形英數與括號換成半形，方便比對 */
function normalize(s: string): string {
  return s
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/．/g, '.')
    .replace(/：/g, ':')
    .replace(/　/g, ' ')
    .replace(/\t/g, ' ');
}

/** 答案字元（A–E 或 1–5）轉成選項索引 */
function answerIndex(raw: string): number | null {
  const c = raw.trim().toUpperCase();
  if (LETTERS.includes(c) && c) return LETTERS.indexOf(c);
  if (/^[1-5]$/.test(c)) return Number(c) - 1;
  const k = CIRCLED.indexOf(c);
  return k >= 0 ? k : null;
}

/** 「答案／解答」段落：1.B 2.C、1-B、1 (B)，或整串 BCAD */
function parseAnswerKey(text: string): Map<number, number> {
  const key = new Map<number, number>();
  for (const m of text.matchAll(/(\d{1,3})\s*[.、:)\-]?\s*\(?\s*([A-Ea-e①-⑤])\s*\)?/g)) {
    const a = answerIndex(m[2]);
    if (a !== null) key.set(Number(m[1]), a);
  }
  if (key.size === 0) {
    const seq = text.replace(/[^A-Ea-e]/g, '');
    [...seq].forEach((c, i) => key.set(i + 1, LETTERS.indexOf(c.toUpperCase())));
  }
  return key;
}

const QUESTION_START = /^(?:\(\s*([A-Ea-e1-5①-⑤]?)\s*\)\s*)?(?:第\s*(\d{1,3})\s*題|(\d{1,3})\s*[.、)]|\((\d{1,3})\))\s*(.*)$/;
const INLINE_ANSWER = /(?:答案|答|Ans(?:wer)?)\s*[:：]?\s*\(?\s*([A-Ea-e①-⑤1-5])\s*\)?|【\s*([A-Ea-e])\s*】/i;

/** 依序找出選項標記，把題幹和各選項切開 */
function splitOptions(block: string): { stem: string; options: string[] } | null {
  const styles: RegExp[] = [
    /\(\s*([A-E])\s*\)/g, // (A)
    /(?:^|\s)([A-E])\s*[.、:]/g, // A.  A、
    /([①-⑤])/g, // ①
    /\(\s*([1-5])\s*\)/g, // (1)
  ];
  for (const re of styles) {
    // at：標記開始的位置（略過前面的空白）；end：標記結束、選項文字開始的位置
    const marks = [...block.matchAll(re)].map((m) => ({ key: m[1], at: m.index! + Math.max(0, m[0].search(/\S/)), end: m.index! + m[0].length }));
    // 選項標記要依序是 A、B、C…（或 ①②…），至少 2 個
    const order = re.source.includes('1-5') ? '12345' : re.source.includes('①') ? CIRCLED : LETTERS;
    const seq: typeof marks = [];
    for (const m of marks) if (m.key === order[seq.length]) seq.push(m);
    if (seq.length < 2) continue;
    const stem = block.slice(0, seq[0].at).trim();
    const options = seq.map((m, i) => block.slice(m.end, i + 1 < seq.length ? seq[i + 1].at : undefined).trim().replace(/\s+/g, ' '));
    if (stem && options.every(Boolean)) return { stem, options };
  }
  return null;
}

export function parseWordQuestions(raw: string): { items: DraftQuestion[]; skipped: number } {
  const text = normalize(raw);
  // 最後的答案區
  // 單獨一行的「答案／解答」標題，或「答案：1.B 2.C…」這種後面直接接題號的，才算答案區
  const keyAt = text.search(/^\s*(?:參考)?(?:答案|解答)(?:欄|區|表)?\s*[:：]?\s*(?:$|\d{1,3}\s*[.、:)\-]\s*\(?\s*[A-Ea-e①-⑤])/m);
  const body = keyAt >= 0 ? text.slice(0, keyAt) : text;
  const key = keyAt >= 0 ? parseAnswerKey(text.slice(keyAt).replace(/^[^\n]*?(?:答案|解答)\s*[:：]?/, '')) : new Map<number, number>();

  // 依題號切成一題一題
  const blocks: { lead: string; num: number | null; lines: string[] }[] = [];
  for (const line of body.split(/\n+/).map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(QUESTION_START);
    // 「(1)(2)…」可能是題號也可能是選項：上一題還沒拆出選項時，當成上一題的選項
    const prev = blocks.length ? blocks[blocks.length - 1].lines.join('\n') : '';
    const prevNumbered = [...prev.matchAll(/\(\s*([1-5])\s*\)/g)].map((x) => Number(x[1]));
    const parenNumberAsOption =
      !!m && m[4] !== undefined && blocks.length > 0 &&
      (!splitOptions(prev) || (prevNumbered.length > 0 && Number(m[4]) === prevNumbered[prevNumbered.length - 1] + 1 && Number(m[4]) <= 5));
    if (m && m[5] !== undefined && !parenNumberAsOption) {
      blocks.push({ lead: m[1] ?? '', num: Number(m[2] ?? m[3] ?? m[4]), lines: [m[5]] });
    } else if (blocks.length) {
      blocks[blocks.length - 1].lines.push(line);
    }
  }

  const items: DraftQuestion[] = [];
  let skipped = 0;
  for (const b of blocks) {
    let block = b.lines.join('\n');
    let answer = b.lead ? answerIndex(b.lead) : null;
    const inline = block.match(INLINE_ANSWER);
    if (inline) {
      answer ??= answerIndex(inline[1] ?? inline[2]);
      block = block.replace(INLINE_ANSWER, '');
    }
    if (answer === null && b.num !== null && key.has(b.num)) answer = key.get(b.num)!;
    const parts = splitOptions(block);
    if (!parts) {
      skipped++;
      continue;
    }
    if (answer !== null && answer >= parts.options.length) answer = null;
    items.push({ num: b.num, text: parts.stem.replace(/\s+/g, ' '), options: parts.options, answer });
  }
  return { items, skipped };
}

/** 讀 Word 檔的文字（只在上傳 Word 時才載入轉檔套件） */
export async function readDocxText(file: File): Promise<string> {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value;
}
