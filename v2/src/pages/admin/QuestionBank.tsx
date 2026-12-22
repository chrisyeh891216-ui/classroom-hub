import { useEffect, useState } from 'react';
import { GRADES, QUIZ_SUBJECTS } from '../../constants';
import QuestionExcelPanel from '../../components/QuestionExcelPanel';
import { Button, Card } from '../../components/ui';
import { addQuestion, deleteQuestion, loadOwnQuestions } from '../../services/checkService';
import { builtinQuestions } from '../../services/builtinQuestions';
import { analyzeItems, loadAttempts, type ItemStat } from '../../services/itemAnalysis';
import type { Question, QuizAttempt } from '../../types';
import type { AdminProps } from './adminTypes';

export default function QuestionBank({ classId, info, run, show }: AdminProps) {
  const owner = info.ownerUid;
  const [own, setOwn] = useState<Question[]>([]);
  const [builtin, setBuiltin] = useState<Question[]>([]);
  const [panelKey, setPanelKey] = useState(0);
  const [subject, setSubject] = useState(QUIZ_SUBJECTS[0]);
  const [grade, setGrade] = useState(info.grade);
  const [text, setText] = useState('');
  const [opts, setOpts] = useState(['', '', '', '']);
  const [answer, setAnswer] = useState(0);
  /** 0 = 還沒按「看作答分析」；之後每按一次加 1 重新讀 */
  const [statsReq, setStatsReq] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttempt[] | null>(null);

  const refresh = () => setPanelKey((k) => k + 1);
  // 只下載目前選的科目×年級的內建題目
  useEffect(() => {
    let live = true;
    setBuiltin([]);
    builtinQuestions(subject, grade).then((l) => live && setBuiltin(l), () => live && show('內建題目下載失敗，請重新整理'));
    return () => {
      live = false;
    };
  }, [subject, grade, show]);
  // 老師自己的題目也只讀目前選的科目×年級；新增、刪除、匯入後重讀
  useEffect(() => {
    let live = true;
    setOwn([]);
    loadOwnQuestions(owner, subject, grade).then((l) => live && setOwn(l), () => live && show('讀取自己的題目失敗'));
    return () => {
      live = false;
    };
  }, [owner, subject, grade, panelKey, show]);
  // 作答分析只讀目前選的科目×年級；開著分析時換科目或年級會自動重讀
  useEffect(() => {
    if (!statsReq) return;
    let live = true;
    setAttempts(null);
    loadAttempts(classId, subject, grade).then((l) => live && setAttempts(l), () => live && show('讀取作答紀錄失敗'));
    return () => {
      live = false;
    };
  }, [statsReq, classId, subject, grade, show]);
  // 老師自己的題目排前面，內建題庫接在後面
  const list = [...own, ...builtin];

  const stats: Map<string, ItemStat> = new Map((attempts ? analyzeItems(attempts, subject, grade) : []).map((x) => [x.id, x]));
  const loadStats = () => setStatsReq((n) => n + 1);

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
          <QuestionExcelPanel key={panelKey} ownerUid={owner} run={run} show={show} onChange={refresh} />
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
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-bold text-lg">【{grade}年・{subject}】題庫（{list.length}）</h2>
          <Button variant="secondary" onClick={loadStats}>{statsReq ? '重新整理作答分析' : '看作答分析'}</Button>
        </div>
        {statsReq > 0 && (
          <p className="text-xs text-ink/60 mb-2">
            依學生練習紀錄計算：答對率太低（&lt;20%）或太高（&gt;95%）、鑑別度低於 0.2 的題目以紅字標示，可以考慮修改。鑑別度要至少 10 人次作答才會顯示。
          </p>
        )}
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
              {q.level && <div className="text-xs text-ink/50 mt-1">{['基礎', '學力檢測', '挑戰'][q.level - 1]}・{q.unit}・{q.code}</div>}
              <StatLine st={stats.get(q.id)} shown={!!attempts} />
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}

function StatLine({ st, shown }: { st?: ItemStat; shown: boolean }) {
  if (!shown) return null;
  if (!st) return <div className="text-xs text-ink/40 mt-1">還沒有學生作答</div>;
  const weak = st.p < 0.2 || st.p > 0.95 || (st.r !== null && st.r < 0.2);
  return (
    <div className={`text-xs mt-1 ${weak ? 'text-[#A0584A]' : 'text-ink/60'}`}>
      作答 {st.n} 次・答對率 {Math.round(st.p * 100)}%・鑑別度 {st.r === null ? '—' : st.r.toFixed(2)}・各選項 {st.picks.map((n, k) => `${'ABCD'[k]}${n}`).join(' ')}
    </div>
  );
}
