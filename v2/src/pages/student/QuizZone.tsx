import { useState } from 'react';
import { MIN_QUIZ_QUESTIONS, QUIZ_SUBJECTS } from '../../constants';
import { Button, Toast } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { loadQuestions, pickRandom } from '../../services/checkService';
import { adjust, bumpQuizCount } from '../../services/studentService';
import type { Question, Student } from '../../types';

export default function QuizZone({ classId, ownerUid, s, grade }: { classId: string; ownerUid: string; s: Student; grade: number }) {
  const { msg, show, run } = useToast();
  const [subject, setSubject] = useState('');
  const [qs, setQs] = useState<Question[]>([]);
  const [ans, setAns] = useState<Record<string, number>>({});
  const [score, setScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const start = async (sub: string) => {
    setSubject(sub);
    setLoading(true);
    setScore(null);
    setAns({});
    const all = await loadQuestions(ownerUid, sub, grade);
    setLoading(false);
    if (all.length < MIN_QUIZ_QUESTIONS) {
      setQs([]);
      show(`${grade} 年級${sub}題目不足 ${MIN_QUIZ_QUESTIONS} 題，請老師補題`);
      return;
    }
    setQs(pickRandom(all, 5));
  };

  const submit = () =>
    run(async () => {
      const correct = qs.filter((q) => ans[q.id] === q.answer).length;
      setScore(correct);
      await adjust(classId, s.seat, { snacks: 1 }, 'quiz', `自主練習 ${subject} ${correct}/${qs.length}`, `seat-${s.seat}`);
      await bumpQuizCount(classId, s.seat);
    }, '完成練習，獲得 1 份點心 🍤');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {QUIZ_SUBJECTS.map((sub) => (
          <Button key={sub} variant={subject === sub ? 'primary' : 'secondary'} onClick={() => start(sub)}>
            {sub}
          </Button>
        ))}
      </div>
      <p className="text-sm text-ink/70">每次隨機 5 題，可重複練習；送出後獲得 1 份點心（不加健康值）。已練習 {s.quizCount} 次。</p>
      {loading && <p>題目載入中…</p>}
      {!loading && qs.map((q, i) => (
        <div key={q.id} className="bg-paper border border-line rounded-xl p-3">
          <div className="font-semibold mb-2">{i + 1}. {q.text}</div>
          <div className="grid gap-2">
            {q.options.map((op, k) => {
              const picked = ans[q.id] === k;
              const reveal = score !== null;
              const tone = reveal && k === q.answer ? 'border-[#6F9592] bg-[#6F9592]/15'
                : reveal && picked ? 'border-[#A0584A] bg-[#A0584A]/10'
                : picked ? 'border-earth bg-soft' : 'border-line bg-ivory';
              return (
                <button key={k} disabled={reveal} onClick={() => setAns((a) => ({ ...a, [q.id]: k }))}
                  className={`text-left border-2 rounded-lg px-3 py-2 ${tone}`}>
                  {'ABCDEF'[k]}. {op}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {qs.length > 0 && score === null && (
        <Button className="w-full" disabled={Object.keys(ans).length < qs.length} onClick={submit}>送出批改</Button>
      )}
      {score !== null && (
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold">答對 {score} / {qs.length}</div>
          <Button variant="secondary" onClick={() => start(subject)}>再練一次</Button>
        </div>
      )}
      <Toast msg={msg} />
    </div>
  );
}
