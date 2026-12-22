import { useEffect, useRef, useState } from 'react';
import { Button, Modal } from './ui';
import { parseWordQuestions, readDocxText, type DraftQuestion } from '../services/wordQuestions';
import { GRADES, MIN_QUIZ_QUESTIONS, QUIZ_SUBJECTS } from '../constants';
import { countOwnQuestions, importQuestions } from '../services/checkService';
import { builtinCount } from '../services/builtinQuestions';
import { downloadTemplate, parseExcel } from '../services/excelService';
import type { Question } from '../types';

interface Props {
  ownerUid: string;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
  show: (msg: string) => void;
  /** 匯入新題目後交給外層重讀（外層會重建這個面板）；沒給就自己重讀題數 */
  onChange?: () => void;
}

/** 題庫：下載範本、上傳 Excel 或 Word、科目×年級題數表 */
export default function QuestionExcelPanel({ ownerUid, run, show, onChange }: Props) {
  /** 老師自己出的題數，key 為「科目-年級」；用計數查詢，不下載題目。null＝查詢中 */
  const [own, setOwn] = useState<Record<string, number> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ items: DraftQuestion[]; skipped: number; name: string } | null>(null);

  const reload = async () => {
    const cells = QUIZ_SUBJECTS.flatMap((s) => GRADES.map((g) => [s, g] as const));
    const ns = await Promise.all(cells.map(([s, g]) => countOwnQuestions(ownerUid, s, g)));
    setOwn(Object.fromEntries(cells.map(([s, g], k) => [`${s}-${g}`, ns[k]])));
  };
  useEffect(() => {
    reload().catch(() => show('讀取題數失敗，請重新整理'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerUid]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = '';
    if (/\.docx$/i.test(file.name)) {
      try {
        const parsed = parseWordQuestions(await readDocxText(file));
        if (!parsed.items.length) throw new Error('這份 Word 裡找不到選擇題：題目要有題號，選項要標 (A)(B)… 或 A. B. 或 ①②…');
        setDraft({ ...parsed, name: file.name });
      } catch (e) {
        show(e instanceof Error ? e.message : '讀取 Word 失敗');
      }
      return;
    }
    try {
      const { items, skipped } = await parseExcel(file);
      if (!items.length) throw new Error('檔案裡沒有可匯入的題目，請對照範本格式');
      await importQuestions(ownerUid, items);
      await (onChange ? onChange() : reload());
      show(`已匯入 ${items.length} 題${skipped ? `，略過 ${skipped} 列格式不符` : ''}`);
    } catch (e) {
      show(e instanceof Error ? e.message : '匯入失敗');
    }
  };

  const count = (s: string, g: number) => builtinCount(s, g) + (own?.[`${s}-${g}`] ?? 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <button className="bg-ivory border border-line rounded-xl py-4 text-lg" onClick={() => run(downloadTemplate)}>
          下載 Excel 範本
        </button>
        <button className="bg-[#6E7B63] text-ivory rounded-xl py-4 text-lg" onClick={() => fileRef.current?.click()}>
          上傳題目
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.docx" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      <p className="text-sm text-ink/60">已內建 1–6 年級國英數社自的原創題目，學生可以直接練習。想加自己的題目，可以上傳 Excel 範本，或直接上傳 Word 選擇題（.docx），系統會自動拆出題目、選項和答案，先讓你檢查再匯入。</p>
      {draft && (
        <WordPreview draft={draft} onClose={() => setDraft(null)}
          onImport={async (items) => {
            await importQuestions(ownerUid, items);
            await (onChange ? onChange() : reload());
            setDraft(null);
            show(`已匯入 ${items.length} 題`);
          }} />
      )}
      <table className="w-full border-collapse text-center">
        <thead>
          <tr>
            <th className="border-b border-line" />
            {GRADES.map((g) => <th key={g} className="border border-line py-2 font-bold">{g}年</th>)}
          </tr>
        </thead>
        <tbody>
          {QUIZ_SUBJECTS.map((s) => (
            <tr key={s}>
              <th className="border border-line py-2 font-bold">{s}</th>
              {GRADES.map((g) => {
                const n = own === null ? null : count(s, g);
                return (
                  <td key={g} className={`border border-line ${n !== null && n > 0 && n < MIN_QUIZ_QUESTIONS ? 'text-[#A0584A]' : ''}`}>
                    {n || ''}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-ink/50">每科每年級至少要 {MIN_QUIZ_QUESTIONS} 題，學生才能練習。不足 {MIN_QUIZ_QUESTIONS} 題以紅字標示。</p>
    </div>
  );
}

const OPTION_LABEL = 'ABCDE';

/** Word 匯入預覽：選科目、年級，檢查每題的答案（沒認出答案的請點正確選項），再匯入 */
function WordPreview({ draft, onClose, onImport }: {
  draft: { items: DraftQuestion[]; skipped: number; name: string };
  onClose: () => void;
  onImport: (items: Omit<Question, 'id'>[]) => Promise<void>;
}) {
  const [items, setItems] = useState(draft.items);
  const [subject, setSubject] = useState(QUIZ_SUBJECTS[0]);
  const [grade, setGrade] = useState(5);
  const [busy, setBusy] = useState(false);
  const ready = items.filter((q) => q.answer !== null);
  const missing = items.length - ready.length;

  const setAnswer = (i: number, a: number) => setItems((list) => list.map((q, k) => (k === i ? { ...q, answer: a } : q)));
  const remove = (i: number) => setItems((list) => list.filter((_, k) => k !== i));

  return (
    <Modal open onClose={onClose} title="檢查 Word 題目">
      <div className="space-y-3 text-sm">
        <p className="text-ink/70">
          {draft.name}：認出 {draft.items.length} 題{draft.skipped ? `，另有 ${draft.skipped} 段看不出選項已略過` : ''}。
          {missing > 0 && <b className="text-[#A0584A]"> 有 {missing} 題沒找到答案，請點正確的選項。</b>}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="border border-line rounded-lg px-2 py-2 bg-paper">
            {QUIZ_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="border border-line rounded-lg px-2 py-2 bg-paper">
            {GRADES.map((g) => <option key={g} value={g}>{g} 年級</option>)}
          </select>
        </div>
        <ol className="space-y-3 max-h-[50vh] overflow-auto pr-1">
          {items.map((q, i) => (
            <li key={i} className={`border rounded-xl p-3 ${q.answer === null ? 'border-[#A0584A] bg-[#FBEFE3]' : 'border-line bg-paper'}`}>
              <div className="flex gap-2">
                <p className="font-bold flex-1">{i + 1}. {q.text}</p>
                <button className="text-ink/40 shrink-0" onClick={() => remove(i)} aria-label="不要這題">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                {q.options.map((o, k) => (
                  <button key={k} onClick={() => setAnswer(i, k)}
                    className={`text-left rounded-lg px-2 py-1 border ${q.answer === k ? 'bg-[#3E7D5E] text-ivory border-[#3E7D5E]' : 'bg-ivory border-line'}`}>
                    ({OPTION_LABEL[k]}) {o}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <Button className="w-full" disabled={busy || ready.length === 0}
          onClick={async () => {
            setBusy(true);
            await onImport(ready.map((q) => ({ subject, grade, text: q.text, options: q.options, answer: q.answer as number })));
            setBusy(false);
          }}>
          {busy ? '匯入中…' : `匯入 ${ready.length} 題到 ${subject}・${grade} 年級`}
        </Button>
        {missing > 0 && <p className="text-xs text-ink/50 text-center">沒選答案的 {missing} 題不會匯入。</p>}
      </div>
    </Modal>
  );
}
