import { useEffect, useState } from 'react';
import { GRADES, MIN_QUIZ_QUESTIONS, QUIZ_REWARD, QUIZ_REWARD_LOWER, QUIZ_SUBJECTS, quizReward } from '../../constants';
import { Button, Toast } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { countOwnQuestions, loadOwnQuestions, pickRandom } from '../../services/checkService';
import { builtinCount, builtinQuestions } from '../../services/builtinQuestions';
import { adjust, bumpQuizCount } from '../../services/studentService';
import { recordAttempt } from '../../services/itemAnalysis';
import type { Question, Student } from '../../types';
import Icon from '../../components/Icon';

interface Props {
  classId: string;
  ownerUid: string;
  s: Student;
  grade: number;
}

type Step =
  | { at: 'subject' }
  | { at: 'grade'; subject: string }
  | { at: 'quiz'; subject: string; grade: number; pool: Question[]; qs: Question[]; chosen: number[] }
  | { at: 'result'; subject: string; grade: number; pool: Question[]; qs: Question[]; chosen: number[] };

/**
 * 自主練習：選科目 → 選年級 → 一題一題作答（點選即送出、不能改）→ 看結果、可再挑戰新題目。
 * 老師自己的題目：選科目時只查各年級題數，選了年級才讀那一科那一年級的題目；
 * 內建題目選了年級才下載那一科那一年級的小檔。
 */
// 這台平板開著網頁期間，同一份題數、題目只向資料庫讀一次：換分頁、再挑戰、換年級回來都不重讀
const ownCache = new Map<string, Promise<Question[]>>();
const countCache = new Map<string, Promise<number>>();
function cached<T>(map: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
  let p = map.get(key);
  if (!p) {
    p = load();
    map.set(key, p);
    p.catch(() => map.delete(key));
  }
  return p;
}
const ownOf = (ownerUid: string, subject: string, grade: number) =>
  cached(ownCache, `${ownerUid}|${subject}|${grade}`, () => loadOwnQuestions(ownerUid, subject, grade));
const ownCountOf = (ownerUid: string, subject: string, grade: number) =>
  cached(countCache, `${ownerUid}|${subject}|${grade}`, () => countOwnQuestions(ownerUid, subject, grade));

export default function QuizZone({ classId, ownerUid, s, grade: classGrade }: Props) {
  const { msg, show, run } = useToast();
  const [step, setStep] = useState<Step>({ at: 'subject' });
  const [loading, setLoading] = useState(false);
  /** 目前選的科目各年級，老師自己出的題數；null＝查詢中 */
  const [ownCounts, setOwnCounts] = useState<Record<number, number> | null>(null);
  const countSubject = step.at === 'grade' ? step.subject : null;

  useEffect(() => {
    if (!countSubject) return;
    let live = true;
    setOwnCounts(null);
    Promise.all(GRADES.map((g) => ownCountOf(ownerUid, countSubject, g))).then(
      (ns) => live && setOwnCounts(Object.fromEntries(GRADES.map((g, k) => [g, ns[k]]))),
      () => {
        if (!live) return;
        setOwnCounts({});
        show('讀不到老師自己出的題目，先用內建題目練習');
      },
    );
    return () => {
      live = false;
    };
  }, [ownerUid, countSubject, show]);

  const start = async (subject: string, grade: number) => {
    setLoading(true);
    try {
      const [builtin, own] = await Promise.all([
        builtinQuestions(subject, grade),
        ownOf(ownerUid, subject, grade).catch(() => [] as Question[]),
      ]);
      const pool = [...builtin, ...own];
      if (pool.length < MIN_QUIZ_QUESTIONS) return show(`${grade} 年級${subject}題目不足 ${MIN_QUIZ_QUESTIONS} 題，請老師補題`);
      setStep({ at: 'quiz', subject, grade, pool, qs: pickRandom(pool, MIN_QUIZ_QUESTIONS), chosen: [] });
    } catch {
      show('題目下載失敗，請檢查網路再試一次');
    } finally {
      setLoading(false);
    }
  };

  const again = (subject: string, grade: number, pool: Question[]) =>
    setStep({ at: 'quiz', subject, grade, pool, qs: pickRandom(pool, MIN_QUIZ_QUESTIONS), chosen: [] });

  const answer = (i: number) => {
    if (step.at !== 'quiz') return;
    const chosen = [...step.chosen, i];
    if (chosen.length < step.qs.length) return setStep({ ...step, chosen });
    const correct = step.qs.filter((q, k) => chosen[k] === q.answer).length;
    setStep({ ...step, at: 'result', chosen });
    const perfect = correct === step.qs.length;
    const reward = quizReward(step.grade, classGrade);
    void recordAttempt(classId, s.seat, step.subject, step.grade, step.qs, chosen);
    run(async () => {
      if (perfect) {
        await adjust(classId, s.seat, { snacks: reward }, 'quiz', `自主練習 ${step.grade}年級${step.subject} 全對`, `seat-${s.seat}`);
      }
      await bumpQuizCount(classId, s.seat);
    }, perfect ? `全對！獲得 ${reward} 份點心` : undefined);
  };

  if (loading) return <p>題目載入中…</p>;

  if (step.at === 'subject') {
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink/70">選一個科目，再選年級。每次 5 題，全對可得 {QUIZ_REWARD} 份點心（比 {classGrade} 年級低的年級得 {QUIZ_REWARD_LOWER} 份），可以一直重新挑戰。已練習 {s.quizCount} 次。</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {QUIZ_SUBJECTS.map((sub) => (
            <button key={sub} onClick={() => setStep({ at: 'grade', subject: sub })} className="bg-earth text-ivory rounded-xl py-4 text-xl font-bold">{sub}</button>
          ))}
        </div>
        <Toast msg={msg} />
      </div>
    );
  }

  if (step.at === 'grade') {
    if (ownCounts === null) return <p>題目載入中…</p>;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold">{step.subject}・選年級</h3>
          <button className="underline text-earth" onClick={() => setStep({ at: 'subject' })}>換科目</button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {GRADES.map((g) => {
            const n = builtinCount(step.subject, g) + (ownCounts[g] ?? 0);
            return (
              <button key={g} disabled={n < MIN_QUIZ_QUESTIONS} onClick={() => start(step.subject, g)}
                className={`rounded-xl border-2 py-4 disabled:opacity-40 ${g === classGrade ? 'bg-earth text-ivory border-earth' : 'bg-ivory border-line'}`}>
                <div className="text-xl font-bold">{g} 年級</div>
                <div className="text-xs opacity-80">{n} 題・全對 {quizReward(g, classGrade)} 份點心</div>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-ink/50">題目不到 {MIN_QUIZ_QUESTIONS} 題的年級暫時不能選。</p>
        <Toast msg={msg} />
      </div>
    );
  }

  if (step.at === 'result') {
    const correct = step.qs.filter((q, k) => step.chosen[k] === q.answer).length;
    return (
      <div className="space-y-4">
        <h3 className="text-3xl font-bold flex items-center gap-2">{correct === step.qs.length ? <>全對！<Icon name="confetti" scale={3} /></> : `答對 ${correct} / ${step.qs.length}`}</h3>
        <p className="text-lg">{correct === step.qs.length ? `拿到 ${quizReward(step.grade, classGrade)} 份點心，可以去餵魚了！` : `要 5 題全對才有點心，再挑戰一次吧。`}</p>
        <ol className="space-y-2">
          {step.qs.map((q, k) => {
            const ok = step.chosen[k] === q.answer;
            return (
              <li key={q.id} className={`rounded-lg border p-3 ${ok ? 'border-[#3E8B6B] bg-[#3E8B6B]/10' : 'border-[#A0584A] bg-[#A0584A]/10'}`}>
                <div className="font-semibold">{k + 1}. {q.text}</div>
                <div className="text-sm mt-1">你選：{q.options[step.chosen[k]]}{!ok && `　正解：${q.options[q.answer]}`}</div>
              </li>
            );
          })}
        </ol>
        <div className="flex gap-3">
          <Button onClick={() => again(step.subject, step.grade, step.pool)}>再挑戰（新題目）</Button>
          <Button variant="secondary" onClick={() => setStep({ at: 'subject' })}>返回</Button>
        </div>
        <Toast msg={msg} />
      </div>
    );
  }

  const k = step.chosen.length;
  const q = step.qs[k];
  return (
    <div className="space-y-5">
      <p className="text-ink/60">{step.subject}・{step.grade} 年級・第 {k + 1} / {step.qs.length} 題（選了就不能改）</p>
      <h3 className="text-2xl font-bold leading-relaxed">{q.text}</h3>
      <div className="grid gap-3">
        {q.options.map((o, i) => (
          <button key={i} onClick={() => answer(i)} className="text-left bg-ivory border-2 border-line rounded-xl p-4 text-xl active:bg-soft">
            {'ABCD'[i]}. {o}
          </button>
        ))}
      </div>
      <Toast msg={msg} />
    </div>
  );
}
