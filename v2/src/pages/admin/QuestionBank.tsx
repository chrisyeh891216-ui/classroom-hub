import { useState } from 'react';
import { GRADES, QUIZ_SUBJECTS } from '../../constants';
import QuestionExcelPanel from '../../components/QuestionExcelPanel';
import { Button, Card } from '../../components/ui';
import { addQuestion, deleteQuestion } from '../../services/checkService';
import type { Question } from '../../types';
import type { AdminProps } from './adminTypes';

export default function QuestionBank({ info, run, show }: AdminProps) {
  const owner = info.ownerUid;
  const [all, setAll] = useState<Question[]>([]);
  const [panelKey, setPanelKey] = useState(0);
  const [subject, setSubject] = useState(QUIZ_SUBJECTS[0]);
  const [grade, setGrade] = useState(info.grade);
  const [text, setText] = useState('');
  const [opts, setOpts] = useState(['', '', '', '']);
  const [answer, setAnswer] = useState(0);

  const refresh = () => setPanelKey((k) => k + 1);
  // 老師自己的題目排前面，內建題庫接在後面
  const list = all.filter((q) => q.subject === subject && q.grade === grade).sort((a, b) => Number(!!a.builtin) - Number(!!b.builtin));

  const addOne = () =>
    run(async () => {
      const options = opts.map((o) => o.trim()).filter(Boolean);
      if (!text.trim() || options.length < 2) throw new Error('請填題目與至少 2 個選項');
      if (answer >= options.length) throw new Error('正解超出選項範圍');
      await addQuestion(owner, { subject, grade, text: text.trim(), options, answer });
      setText('');
      setOpts(['', '', '', '']);
      setAnswer(0);
      refresh();
    }, '已新增題目');

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="space-y-5">
        <Card className="p-5">
          <QuestionExcelPanel key={panelKey} ownerUid={owner} run={run} show={show} onChange={setAll} />
        </Card>
        <Card className="p-5 space-y-3">
          <h2 className="font-bold text-lg">新增單題</h2>
          <div className="flex gap-2">
            <select value={subject} onChange={(e) => setSubject(e.target.value)} className="border border-line rounded-lg px-2 py-1.5 bg-paper">
              {QUIZ_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="border border-line rounded-lg px-2 py-1.5 bg-paper">
              {GRADES.map((g) => <option key={g} value={g}>{g} 年級</option>)}
            </select>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="題目"
            className="w-full border border-line rounded-lg px-3 py-2 bg-paper" />
          {opts.map((o, i) => (
            <label key={i} className="flex items-center gap-2">
              <input type="radio" checked={answer === i} onChange={() => setAnswer(i)} />
              <span className="w-5">{'ABCD'[i]}</span>
              <input value={o} onChange={(e) => setOpts((arr) => arr.map((x, k) => (k === i ? e.target.value : x)))}
                className="flex-1 border border-line rounded-lg px-3 py-1.5 bg-paper" placeholder={`選項 ${'ABCD'[i]}`} />
            </label>
          ))}
          <Button onClick={addOne}>新增到【{grade}年・{subject}】</Button>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-bold text-lg mb-3">【{grade}年・{subject}】題庫（{list.length}）</h2>
        <ol className="space-y-2 max-h-[720px] overflow-auto">
          {list.map((q, i) => (
            <li key={q.id} className="bg-paper border border-line rounded-lg p-3 text-sm">
              <div className="flex justify-between gap-2">
                <b>{i + 1}. {q.text}</b>
                {q.builtin ? (
                  <span className="text-ink/40 shrink-0">內建</span>
                ) : (
                  <button className="text-[#A0584A] shrink-0"
                    onClick={() => run(async () => { await deleteQuestion(owner, q.id); refresh(); }, '已刪除')}>刪除</button>
                )}
              </div>
              <div className="text-ink/70 mt-1">
                {q.options.map((o, k) => (
                  <span key={k} className={`mr-3 ${k === q.answer ? 'text-[#6F9592] font-bold' : ''}`}>{'ABCD'[k]}. {o}</span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
