import {getStudentAttempts} from '../../services/quizService';
import type {Attempt} from '../../types';
import { useState, useEffect } from 'react';
import { updateStudent } from '../../services/dataService';
import { drawVirtual, feedSnack, setFishColor, VIRTUAL_DRAW_COST } from '../../services/fishService';
import { FISH_MAX_SIZE, Student, Subject, SUBJECTS } from '../../types';
import { classGrade } from '../../services/quizService';
import QuizView from './QuizView';
import FishProgress from '../board/FishProgress';
import { getTaipeiDateString } from '../../utils/date';
import PixelFish, { FISH_COLORS, FISH_STAGES, stageOf } from '../board/PixelFish';
import { useBoardClass } from '../board/useBoardClass';

/** 學生端（掃白板 QR 進入）：點自己的魚 → 輸入四位數密碼（第一次登入即設定）→ 看自己的魚 */
export default function StudentTablet({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const [picked, setPicked] = useState<Student | null>(null);
  const [pin, setPin] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [msg, setMsg] = useState('');
  const [growing, setGrowing] = useState(false);
  const [quiz, setQuiz] = useState<{ subject: Subject; grade: number } | null>(null);

  const [records,setRecords]=useState<Attempt[]>([]);
  useEffect(()=>{let active=true; setRecords([]); if(loggedIn && picked && !quiz) getStudentAttempts(picked.id).then(rows=>{if(active)setRecords(rows)}).catch(()=>{if(active)setMsg('讀取試卷紀錄失敗')}); return ()=>{active=false}},[picked?.id,loggedIn,quiz]);
  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls) return <p className="p-6 text-center">載入中…</p>;
  const me = picked && students.find((s) => s.id === picked.id);

  if (me && loggedIn && quiz) return <QuizView cls={cls} me={me} {...quiz} onExit={() => setQuiz(null)} />;

  if (me && loggedIn) {
    const grade = classGrade(cls);
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-stone-100 p-6" style={{ fontFamily: 'monospace' }}>
        <h1 className="text-3xl font-bold">{me.seatNumber} 號 {me.name}</h1>
        <style>{`@keyframes grow{0%{transform:scale(1)}40%{transform:scale(1.4) rotate(-8deg)}70%{transform:scale(.9)}100%{transform:scale(1)}}`}</style>
        <div style={growing ? { animation: 'grow 1.2s ease-out' } : undefined} onAnimationEnd={() => setGrowing(false)}>
          <PixelFish seat={me.seatNumber} level={me.fish?.size} color={me.fish?.color} role={me.role} pixel={16} />
        </div>
        {growing && <p className="text-4xl font-black text-yellow-500">長大了！</p>}
        <p className="text-2xl">{FISH_STAGES[stageOf(me.fish?.size)].name}・等級 {me.fish?.size || 1} / {FISH_MAX_SIZE}　</p>
        <p className="text-xl">{me.fish?.fedDate === getTaipeiDateString() ? '🍚 今天吃飽了' : '😵 今天還沒吃主食（完成作業、訂正、運動）'}</p>
        <FishProgress s={me} /><section><h2 className="text-xl font-bold">試卷與點心紀錄</h2>{records.map(r=><p key={r.id}>{r.date}・{r.grade}年級{r.subject}・{r.items.filter(i=>i.correct).length}/5 題・{r.rewarded?"點心 +1":"未獲點心"}</p>)}{!records.length && <p>尚無試卷紀錄</p>}</section>
        <button className="bg-orange-500 px-6 py-3 text-2xl text-[#fbf8f1]"
          onClick={() => feedSnack(me.id).then(() => { setGrowing(true); setMsg(''); }, (e) => setMsg(e.message))}>
          餵點心升級（剩 {me.fish?.snacks || 0} 份）
        </button>
        <section className="w-full max-w-xl border border-stone-300 bg-white p-4">
          <h2 className="mb-3 text-xl font-bold">診斷練習（5 題全對得 1 份點心）</h2>
          <div className="grid grid-cols-5 gap-2">
            {SUBJECTS.map((sub) => (
              <button key={sub} className="bg-indigo-600 py-3 text-xl text-[#fbf8f1]" onClick={() => setQuiz({ subject: sub, grade })}>{sub}</button>
            ))}
          </div>
          {grade > 1 && (
            <div className="mt-2 grid grid-cols-5 gap-2">
              {SUBJECTS.map((sub) => (
                <button key={sub} className="border border-stone-300 py-2 text-sm" onClick={() => setQuiz({ subject: sub, grade: grade - 1 })}>{grade - 1}年級{sub}</button>
              ))}
            </div>
          )}
        </section>
        {msg && <p className="text-rose-600">{msg}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {FISH_COLORS.map((c, i) => (
            <button key={c.name} title={c.name} onClick={() => setFishColor(me, i)}
              className={`h-10 w-10 border-4 ${(me.fish?.color ?? me.seatNumber % FISH_COLORS.length) === i ? 'border-stone-900' : 'border-transparent'}`}
              style={{ background: c.hex }} />
          ))}
        </div>
        <p className="text-xl">目前積分 {me.currentPoints}　累計積分 {me.totalPoints}</p>
        <a className="bg-indigo-600 px-6 py-3 text-2xl text-[#fbf8f1]" href={`?view=student&class=${encodeURIComponent(code!)}&seat=${me.seatNumber}`}>實體獎品抽獎</a>
        <button className="bg-amber-500 px-6 py-3 text-2xl text-[#fbf8f1]"
          onClick={() => drawVirtual(me.id).then((n) => setMsg(`🎁 抽到 ${n} 份點心！`), (e) => setMsg(e.message))}>
          虛寶抽獎（{VIRTUAL_DRAW_COST} 分）
        </button>
        <button className="bg-stone-700 px-6 py-3 text-[#fbf8f1]" onClick={() => { setLoggedIn(false); setPicked(null); setPin(''); }}>登出</button>
      </div>
    );
  }

  if (me) {
    const submit = async () => {
      if (!/^\d{4}$/.test(pin)) return setMsg('請輸入四位數字');
      if (!me.pin) { await updateStudent(cls.id, me.id, { pin }); setLoggedIn(true); return; }
      if (me.pin === pin) setLoggedIn(true); else setMsg('密碼錯誤');
    };
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-stone-100 p-6">
        <h1 className="text-2xl font-bold">{me.seatNumber} 號 {me.name}</h1>
        <p>{me.pin ? '輸入你的四位數密碼' : '第一次登入，請設定四位數密碼'}</p>
        <input className="w-48 border-4 border-stone-500 p-3 text-center text-3xl tracking-widest" inputMode="numeric"
          maxLength={4} type="password" value={pin} onChange={(e) => { setPin(e.target.value); setMsg(''); }} />
        {msg && <p className="text-rose-600">{msg}</p>}
        <div className="flex gap-3">
          <button className="bg-slate-300 px-6 py-3" onClick={() => { setPicked(null); setPin(''); }}>返回</button>
          <button className="bg-indigo-600 px-6 py-3 text-white" onClick={submit}>登入</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4" style={{ background: 'linear-gradient(#7dd3fc 0 15%,#38bdf8 15% 40%,#0284c7 40% 70%,#075985 70%)' }}>
      <h1 className="mb-4 text-2xl font-bold text-[#fbf8f1]">{cls.className}・點你的魚</h1>
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
        {students.map((s) => (
          <button key={s.id} onClick={() => setPicked(s)} className="flex flex-col items-center gap-1">
            <PixelFish seat={s.seatNumber} level={s.fish?.size} color={s.fish?.color} role={s.role} pixel={5} />
            <span className="bg-stone-900/80 px-2 text-sm text-[#fbf8f1]">{s.seatNumber} {s.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
