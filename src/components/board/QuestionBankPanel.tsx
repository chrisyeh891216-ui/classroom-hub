import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { countQuestions, EXCEL_HEADERS, importQuestionRows } from '../../services/quizService';
import { SUBJECTS } from '../../types';

/** 教師後台「題庫」：下載 Excel 範本、上傳匯入、查看各科各年級題數 */
export default function QuestionBankPanel({ teacherUid }: { teacherUid: string }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState('');
  const refresh = () => countQuestions(teacherUid).then(setCounts);
  useEffect(() => { refresh(); }, [teacherUid]);

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS, ['數學', 5, '分數的乘法', '分數乘整數', '2/3 × 3 = ?', '1', '2', '3', '6', 'B']]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '題目');
    XLSX.writeFile(wb, '題庫範本.xlsx');
  };
  const upload = async (file: File) => {
    setMsg('匯入中…');
    const wb = XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
    const { added, errors } = await importQuestionRows(teacherUid, rows);
    setMsg(`已匯入 ${added} 題${errors.length ? `，第 ${errors.join('、')} 列格式不對已略過` : ''}`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button className="flex-1 rounded-lg border border-stone-300 bg-white py-3" onClick={downloadTemplate}>下載 Excel 範本</button>
        <label className="flex-1 cursor-pointer rounded-lg bg-indigo-600 py-3 text-center text-[#fbf8f1]">
          上傳題目
          <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
      </div>
      {msg && <p className="text-sm">{msg}</p>}
      <table className="w-full border-collapse text-center text-sm">
        <thead><tr><th />{[1, 2, 3, 4, 5, 6].map((g) => <th key={g} className="border border-stone-300 p-1">{g}年</th>)}</tr></thead>
        <tbody>
          {SUBJECTS.map((s) => (
            <tr key={s}><th className="border border-stone-300 p-1">{s}</th>
              {[1, 2, 3, 4, 5, 6].map((g) => <td key={g} className="border border-stone-300 p-1">{counts[`${s}-${g}`] || ''}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-stone-500">每科每年級至少要 5 題，學生才能練習。題目綁在你的帳號，換班級也帶得走。</p>
    </div>
  );
}
