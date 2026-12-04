import { useEffect, useState } from 'react';
import { saveBoardState, saveCheckers } from '../../services/boardService';
import BoardListEditor from './BoardListEditor';
import DailyCheckGrid from './DailyCheckGrid';
import QuestionBankPanel from './QuestionBankPanel';
import {
  addClassBonus, addGroupBonus, adjustStudentPoints, payoutWeeklySalary, subscribeGroups, updateStudent,
} from '../../services/dataService';
import { canGrab, GRAB_MIN_LEVEL, teacherFeed } from '../../services/fishService';
import { BoardListKey, boardSeats, DAILY_TASKS, DailyTaskKey, EMPTY_BOARD_STATE, Student, StudentGroup } from '../../types';
import { useBoardClass } from './useBoardClass';
import { useTeacherGuard } from './useTeacherGuard';
import { useToast } from './useToast';

type Mode = 'bank' | 'daily' | 'checker' | 'correction' | 'missing' | 'plus' | 'minus' | 'role' | 'pin';
const MODES: { key: Mode; label: string; color: string }[] = [
  { key: 'daily', label: '每日任務', color: 'bg-emerald-600' },
  { key: 'checker', label: '檢核員', color: 'bg-teal-700' },
  { key: 'correction', label: '訂正', color: 'bg-rose-500' },
  { key: 'missing', label: '缺交', color: 'bg-amber-500' },
  { key: 'plus', label: '個人 +1', color: 'bg-indigo-600' },
  { key: 'minus', label: '個人 −1', color: 'bg-stone-500' },
  { key: 'role', label: '幹部', color: 'bg-emerald-600' },
  { key: 'pin', label: '重設密碼', color: 'bg-stone-700' },
  { key: 'bank', label: '題庫', color: 'bg-indigo-600' },
];
const LIST_OF: Partial<Record<Mode, BoardListKey>> = { correction: 'corrections', missing: 'missings' };

/** 教師後台（手機）：上方功能表，下方座號按鈕，操作即時同步白板與資料 */
export default function TeacherRemote({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [mode, setMode] = useState<Mode>('daily');
  const [task, setTask] = useState<DailyTaskKey>('homework');
  const [draft, setDraft] = useState<string | null>(null);
  const { notify, view: toastView } = useToast();
  const guard = useTeacherGuard(cls);

  useEffect(() => (cls ? subscribeGroups(cls.id, setGroups) : undefined), [cls?.id]);

  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls || guard === 'loading') return <p className="p-6 text-center text-stone-500">載入中…</p>;
  if (guard === 'denied') return (
    <div className="p-8 text-center">
      <p className="mb-4">教師後台需要這個班級的老師登入。</p>
      <a className="underline" href="./" onClick={() => sessionStorage.setItem('entry', 'remote')}>回首頁登入</a>
    </div>
  );

  const state = { ...EMPTY_BOARD_STATE, ...cls.boardState };
  const save = (patch: Partial<typeof state>) => {
    const { corrections, missings, announcement } = { ...state, ...patch };
    saveBoardState(cls.id, { corrections, missings, announcement });
  };
  const listKey = LIST_OF[mode];

  const tapSeat = (s: Student) => {
    const n = s.seatNumber;
    if (mode === 'plus' || mode === 'minus') {
      const d = mode === 'plus' ? 1 : -1;
      adjustStudentPoints(cls.id, s.id, d);
      notify(`${n} 號 ${s.name} ${d > 0 ? '+1' : '−1'}`, () => adjustStudentPoints(cls.id, s.id, d > 0 ? -1 : 1));
    } else if (mode === 'checker') {
      const list = cls.checkers?.[task] || [];
      saveCheckers(cls.id, { ...cls.checkers, [task]: list.includes(s.id) ? list.filter((x) => x !== s.id) : [...list, s.id] });
      notify(`${n} 號 ${list.includes(s.id) ? '取消' : '擔任'}檢核員`);
    } else if (mode === 'role') {
      const role = prompt(`${n} 號 ${s.name} 的幹部職務（留空表示取消）`, s.role || '');
      if (role !== null) {
        updateStudent(cls.id, s.id, { role: role.trim() });
        notify(role.trim() ? `${n} 號擔任 ${role.trim()}` : `${n} 號取消幹部`, () => updateStudent(cls.id, s.id, { role: s.role || '' }));
      }
    } else if (s.pin && confirm(`重設 ${n} 號的密碼？學生下次登入可重新設定`)) {
      updateStudent(cls.id, s.id, { pin: '' });
      notify(`${n} 號密碼已重設`);
    }
  };

  const isOn = (s: Student) =>
    mode === 'checker' ? !!cls.checkers?.[task]?.includes(s.id)
      : mode === 'role' ? !!s.role : mode === 'pin' ? !!s.pin : false;
  const active = MODES.find((m) => m.key === mode)!;

  return (
    <div className="mx-auto min-h-screen max-w-md p-3">
      <header className="mb-3 flex items-baseline justify-between">
        <h1 className="text-lg font-bold">{cls.className}・教師後台</h1>
        <a className="text-sm text-stone-500 underline" href={`?view=teacher&class=${encodeURIComponent(code!)}`}>完整管理</a>
      </header>

      {/* 老師功能表 */}
      <h2 className="mb-1 text-xs tracking-widest text-stone-500">功能</h2>
      <nav className="mb-4 grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button key={m.key} onClick={() => setMode(m.key)}
            className={`h-11 rounded-md border border-stone-300 text-sm font-bold ${mode === m.key ? `${m.color} text-[#fbf8f1]` : 'bg-white'}`}>
            {m.label}{LIST_OF[m.key] ? `（${boardSeats(state[LIST_OF[m.key]!]).length}）` : ''}
          </button>
        ))}
      </nav>

<details className="my-3 rounded border border-stone-300 p-3"><summary>班務工具・餵魚、加分、週俸與公告</summary>      <h2 className="mb-1 text-xs tracking-widest text-stone-500">餵魚（點心丟進白板魚缸，魚越大、今天任務做越多越搶得到）</h2>
      {!students.some(canGrab) && <p className="mb-2 text-sm text-rose-600">魚缸裡的魚都還是蛋，要長到等級 {GRAB_MIN_LEVEL} 孵化後才會搶食。</p>}
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[1, 3, 5].map((n) => (
          <button key={n} disabled={!students.some(canGrab)} className="h-11 rounded-md border border-stone-300 bg-white text-sm font-bold disabled:opacity-40"
            onClick={() => teacherFeed(cls.id, students, n).then((w) => notify(`搶到：${w.map((x) => x.seatNumber).join('、')} 號`), (e) => notify(e.message))}>
            🍙 丟 {n} 個
          </button>
        ))}
      </div>

      <h2 className="mb-1 text-xs tracking-widest text-stone-500">全班</h2>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button className="h-11 rounded-md border border-stone-300 bg-white text-sm font-bold" onClick={async () => {
          if (!confirm('發放本週幹部俸祿？')) return;
          payoutWeeklySalary(cls.id).then((r) => notify(r.message), (e) => notify(e.message));
        }}>發週俸</button>
        <button className="h-11 rounded-md border border-stone-300 bg-white text-sm font-bold" onClick={() => {
          const n = Number(prompt('全班每人加幾分？', '1'));
          if (n > 0) addClassBonus(cls.id, n).then(() => notify(`全班 +${n}`, () => addClassBonus(cls.id, -n, `復原全班加分 −${n}`)));
        }}>全班加分</button>
      </div>

      {groups.length > 0 && (
        <>
        <h2 className="mb-1 text-xs tracking-widest text-stone-500">分組 +1</h2>
        <div className="mb-4 grid grid-cols-6 gap-2">
          {groups.map((g) => (
            <button key={g.id} className="h-10 truncate rounded-md border border-stone-300 bg-white text-sm"
              onClick={() => addGroupBonus(cls.id, g.id, g.name, 1).then(() => notify(`${g.name} +1`, () => addGroupBonus(cls.id, g.id, g.name, -1)))}>{g.name}</button>
          ))}
        </div>
        </>
      )}

      <h2 className="mb-1 text-xs tracking-widest text-stone-500">公告</h2>
      <div className="mb-4 flex gap-2">
        <input className="h-11 flex-1 rounded-md border border-stone-300 bg-white px-3" placeholder="公告（顯示在白板）"
          value={draft ?? state.announcement} onChange={(e) => setDraft(e.target.value)} />
        <button className="h-11 rounded-md bg-indigo-600 px-5 text-[#fbf8f1]" onClick={() => { save({ announcement: draft ?? '' }); setDraft(null); notify(draft ? '公告已發布到白板' : '公告已清除'); }}>發布</button>
      </div>

</details>      {(mode === 'daily' || mode === 'checker') && (
        <div className="mb-3 flex gap-2">
          {DAILY_TASKS.map((t) => (
            <button key={t.key} onClick={() => setTask(t.key)}
              className={`h-10 flex-1 rounded-md border border-stone-300 ${task === t.key ? 'bg-stone-700 text-[#fbf8f1]' : 'bg-white'}`}>{t.label}</button>
          ))}
        </div>
      )}
      {mode === 'checker' && <p className="mb-2 text-sm text-stone-500">點座號指定或取消「{DAILY_TASKS.find((t) => t.key === task)!.label}」檢核員。</p>}
      {listKey ? (
        <BoardListEditor label={active.label} items={state[listKey]} students={students} color={active.color}
          onChange={(items) => save({ [listKey]: items })} />
      ) : mode === 'bank' ? <QuestionBankPanel teacherUid={cls.teacherUid} /> : mode === 'daily' ? <DailyCheckGrid classId={cls.id} students={students} task={task} by="老師"
        onToggled={(s, done) => notify(`${s.seatNumber} 號 ${DAILY_TASKS.find((t) => t.key === task)!.label}${done ? ' ✓' : ' 取消'}`)} /> : (
      <div className="grid grid-cols-5 gap-2">
        {students.map((s) => (
          <button key={s.id} onClick={() => tapSeat(s)}
            className={`aspect-square rounded-md border border-stone-300 text-xl font-bold ${isOn(s) ? `${active.color} text-[#fbf8f1]` : 'bg-white'}`}>
            {s.seatNumber}
            <span className="block truncate px-1 text-[10px] font-normal">{mode === 'role' && s.role ? s.role : s.name}</span>
          </button>
        ))}
      </div>
      )}
      {mode === 'daily' && <p className="mt-2 text-xs text-stone-500">格子下方顯示是誰勾的；再點一次即可撤銷。</p>}
      {toastView}
    </div>
  );
}
