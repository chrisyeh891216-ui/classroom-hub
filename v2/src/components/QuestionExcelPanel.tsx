import { useEffect, useRef, useState } from 'react';
import { GRADES, MIN_QUIZ_QUESTIONS, QUIZ_SUBJECTS } from '../constants';
import { importQuestions, loadAllQuestions } from '../services/checkService';
import { downloadTemplate, parseExcel } from '../services/excelService';
import type { Question } from '../types';

interface Props {
  ownerUid: string;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
  show: (msg: string) => void;
  onChange?: (all: Question[]) => void;
}

/** 題庫：下載範本、上傳 Excel、科目×年級題數表 */
export default function QuestionExcelPanel({ ownerUid, run, show, onChange }: Props) {
  const [all, setAll] = useState<Question[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = async () => {
    const list = await loadAllQuestions(ownerUid);
    setAll(list);
    onChange?.(list);
  };
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerUid]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = '';
    try {
      const { items, skipped } = await parseExcel(file);
      if (!items.length) throw new Error('檔案裡沒有可匯入的題目，請對照範本格式');
      await importQuestions(ownerUid, items);
      await reload();
      show(`已匯入 ${items.length} 題${skipped ? `，略過 ${skipped} 列格式不符` : ''}`);
    } catch (e) {
      show(e instanceof Error ? e.message : '匯入失敗');
    }
  };

  const count = (s: string, g: number) => (all ?? []).filter((q) => q.subject === s && q.grade === g).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <button className="bg-ivory border border-line rounded-xl py-4 text-lg" onClick={() => run(downloadTemplate)}>
          下載 Excel 範本
        </button>
        <button className="bg-[#6E7B63] text-ivory rounded-xl py-4 text-lg" onClick={() => fileRef.current?.click()}>
          上傳題目
        </button>
        <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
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
                const n = all === null ? null : count(s, g);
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
