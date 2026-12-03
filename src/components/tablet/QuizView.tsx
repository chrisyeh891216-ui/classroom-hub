import { useEffect, useState } from 'react';
import { classGrade, drawQuiz, submitAttempt } from '../../services/quizService';
import { ClassDoc, Question, QUIZ_SIZE, Student, Subject } from '../../types';

/** 一份 5 題：每題點選即送出、不能修改；全對拿點心，可重新挑戰（重抽新題） */
export default function QuizView({ cls, me, subject, grade: gradeOverride, onExit }: {
  cls: ClassDoc; me: Student; subject: Subject; grade?: number; onExit: () => void;
}) {
  const grade = gradeOverride ?? classGrade(cls);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<{ perfect: boolean; rewarded: boolean } | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    setQs(null); setChosen([]); setResult(null);
    drawQuiz(cls.teacherUid, subject, grade).then(setQs);
  }, [round]);

  const answer = async (i: number) => {
    if (!qs) return;
    const next = [...chosen, i];
    setChosen(next);
    if (next.length < qs.length) return;
    const items = qs.map((q, k) => ({ questionId: q.id, concept: q.concept, chosen: next[k], correct: next[k] === q.answer }));
    const perfect = items.every((x) => x.correct);
    const rewarded = await submitAttempt({ classId: cls.id, studentId: me.id, subject, grade, items, perfect });
    setResult({ perfect, rewarded });
  };

  const box = 'mx-auto flex min-h-screen max-w-2xl flex-col gap-6 p-6';
  if (!qs) return <div className={box}><p>出題中…</p></div>;
  if (qs.length < QUIZ_SIZE) return (
    <div className={box}>
      <p className="text-xl">{grade} 年級{subject}的題目還不夠（目前 {qs.length} 題，需要 {QUIZ_SIZE} 題），請老師先上架題目。</p>
      <button className="self-start underline" onClick={onExit}>返回</button>
    </div>
  );
  if (result) return (
    <div className={box}>
      <h2 className="text-3xl font-black">{result.perfect ? '全對！' : `答對 ${chosen.filter((c, k) => c === qs[k].answer).length} / ${QUIZ_SIZE}`}</h2>
      <p className="text-xl">{result.rewarded ? '🍙 拿到一份點心，可以去餵魚了！' : result.perfect ? '今天的點心已經拿滿了，明天再來。' : '要 5 題全對才有點心，再挑戰一次吧。'}</p>
      <ol className="list-decimal space-y-2 pl-6">
        {qs.map((q, k) => (
          <li key={q.id} className={chosen[k] === q.answer ? 'text-emerald-700' : 'text-rose-700'}>
            {q.text}　你選：{q.options[chosen[k]]}{chosen[k] !== q.answer && `　正解：${q.options[q.answer]}`}
          </li>
        ))}
      </ol>
      <div className="flex gap-3">
        <button className="bg-indigo-600 px-6 py-3 text-xl text-[#fbf8f1]" onClick={() => setRound((r) => r + 1)}>再挑戰（新題目）</button>
        <button className="border border-stone-400 px-6 py-3 text-xl" onClick={onExit}>返回</button>
      </div>
    </div>
  );
  const k = chosen.length;
  if(k >= qs.length) return <p role='status'>正在批改試卷…</p>;
  const q = qs[k];
  return (
    <div className={box}>
      <p className="text-stone-500">{subject}・{grade} 年級・第 {k + 1} / {QUIZ_SIZE} 題（選了就不能改）</p>
      <h2 className="text-3xl font-bold leading-relaxed">{q.text}</h2>
      <div className="grid gap-3">
        {q.options.map((o, i) => (
          <button key={i} onClick={() => answer(i)} className="border border-stone-300 bg-white p-4 text-left text-2xl">
            {'ABCD'[i]}. {o}
          </button>
        ))}
      </div>
    </div>
  );
}
