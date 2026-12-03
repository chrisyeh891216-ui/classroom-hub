import { useState } from 'react';
import { DAILY_TASKS, Student } from '../../types';
import DailyCheckGrid from '../board/DailyCheckGrid';
import { useBoardClass } from '../board/useBoardClass';

/** 白板「每日檢核」：檢核員輸入密碼後，只能勾自己負責的項目，且不能勾自己 */
export default function CheckerView({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const [me, setMe] = useState<Student | null>(null);
  const [pin, setPin] = useState('');
  const [ok, setOk] = useState(false);
  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls) return <p className="p-6 text-center">載入中…</p>;

  const tasksOf = (s: Student) => DAILY_TASKS.filter((t) => cls.checkers?.[t.key]?.includes(s.id));
  const checkers = students.filter((s) => tasksOf(s).length > 0);
  const back = <a className="text-stone-500 underline" href={`?view=board&class=${encodeURIComponent(code!)}`}>回白板</a>;

  if (me && ok) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <header className="mb-4 flex justify-between"><h1 className="text-2xl font-bold">檢核員 {me.seatNumber} 號 {me.name}</h1>
          <button className="underline" onClick={() => { setMe(null); setOk(false); setPin(''); }}>完成</button></header>
        {tasksOf(me).map((t) => (
          <section key={t.key} className="mb-6">
            <h2 className="mb-2 text-xl font-bold">{t.label}</h2>
            <DailyCheckGrid classId={cls.id} students={students} task={t.key} by={`${me.seatNumber}號${me.name}`} excludeId={me.id} />
          </section>
        ))}
      </div>
    );
  }
  if (me) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold">{me.seatNumber} 號 {me.name}，請輸入密碼</h1>
        <input className="w-48 border border-stone-400 bg-white p-3 text-center text-3xl tracking-widest" type="password"
          inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value)} />
        <div className="flex gap-3">
          <button className="bg-stone-200 px-6 py-3" onClick={() => setMe(null)}>返回</button>
          <button className="bg-indigo-600 px-6 py-3 text-[#fbf8f1]"
            onClick={() => (me.pin && me.pin === pin ? setOk(true) : alert(me.pin ? '密碼錯誤' : '請先在學生端設定密碼'))}>進入</button>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-4 flex justify-between"><h1 className="text-2xl font-bold">每日檢核・選擇檢核員</h1>{back}</header>
      {checkers.length === 0 && <p className="text-stone-500">老師還沒有指定檢核員。</p>}
      <div className="grid grid-cols-3 gap-3">
        {checkers.map((s) => (
          <button key={s.id} onClick={() => setMe(s)} className="border border-stone-300 bg-white p-4 text-left">
            <span className="text-2xl font-bold">{s.seatNumber} {s.name}</span>
            <span className="block text-sm text-stone-500">{tasksOf(s).map((t) => t.label).join('、')}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
