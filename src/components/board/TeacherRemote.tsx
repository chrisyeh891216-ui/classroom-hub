import { useEffect, useState } from 'react';
import { saveBoardState } from '../../services/boardService';
import {
  addClassBonus, addGroupBonus, adjustStudentPoints, payoutWeeklySalary, subscribeGroups, updateStudent,
} from '../../services/dataService';
import { EMPTY_BOARD_STATE, Student, StudentGroup } from '../../types';
import { useBoardClass } from './useBoardClass';

type Mode = 'correction' | 'missing' | 'plus' | 'minus' | 'role' | 'pin';
const MODES: { key: Mode; label: string; color: string }[] = [
  { key: 'correction', label: '訂正', color: 'bg-rose-500' },
  { key: 'missing', label: '缺交', color: 'bg-amber-500' },
  { key: 'plus', label: '個人 +1', color: 'bg-indigo-600' },
  { key: 'minus', label: '個人 −1', color: 'bg-stone-500' },
  { key: 'role', label: '幹部', color: 'bg-emerald-600' },
  { key: 'pin', label: '重設密碼', color: 'bg-stone-700' },
];

/** 教師後台（手機）：上方功能表，下方座號按鈕，操作即時同步白板與資料 */
export default function TeacherRemote({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [mode, setMode] = useState<Mode>('correction');
  const [draft, setDraft] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => (cls ? subscribeGroups(cls.id, setGroups) : undefined), [cls?.id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2500); return () => clearTimeout(t); } }, [toast]);

  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls) return <p className="p-6 text-center text-stone-500">載入中…</p>;

  const state = { ...EMPTY_BOARD_STATE, ...cls.boardState };
  const save = (patch: Partial<typeof state>) => {
    const { updatedAt, ...rest } = { ...state, ...patch };
    saveBoardState(cls.id, rest);
  };

  const tapSeat = (s: Student) => {
    const n = s.seatNumber;
    if (mode === 'correction' || mode === 'missing') {
      const list = state[mode];
      save({ [mode]: list.includes(n) ? list.filter((x) => x !== n) : [...list, n].sort((a, b) => a - b) });
    } else if (mode === 'plus' || mode === 'minus') {
      adjustStudentPoints(cls.id, s.id, mode === 'plus' ? 1 : -1);
      setToast(`${n} 號 ${s.name} ${mode === 'plus' ? '+1' : '−1'}`);
    } else if (mode === 'role') {
      const role = prompt(`${n} 號 ${s.name} 的幹部職務（留空表示取消）`, s.role || '');
      if (role !== null) updateStudent(cls.id, s.id, { role: role.trim() });
    } else if (s.pin && confirm(`重設 ${n} 號的密碼？學生下次登入可重新設定`)) {
      updateStudent(cls.id, s.id, { pin: '' });
    }
  };

  const isOn = (s: Student) =>
    mode === 'correction' || mode === 'missing' ? state[mode].includes(s.seatNumber)
      : mode === 'role' ? !!s.role : mode === 'pin' ? !!s.pin : false;
  const active = MODES.find((m) => m.key === mode)!;

  return (
    <div className="mx-auto min-h-screen max-w-md p-3">
      <header className="mb-3 flex items-baseline justify-between">
        <h1 className="text-lg font-bold">{cls.className}・教師後台</h1>
        <a className="text-sm text-stone-500 underline" href={`?view=teacher&class=${encodeURIComponent(code!)}`}>完整管理</a>
      </header>

      {/* 老師功能表 */}
      <nav className="mb-3 grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button key={m.key} onClick={() => setMode(m.key)}
            className={`rounded-lg border border-stone-300 py-2 text-sm font-bold ${mode === m.key ? `${m.color} text-[#fbf8f1]` : 'bg-white'}`}>
            {m.label}{m.key === 'correction' || m.key === 'missing' ? `（${state[m.key].length}）` : ''}
          </button>
        ))}
        <button className="rounded-lg border border-stone-300 bg-white py-2 text-sm font-bold" onClick={async () => {
          if (!confirm('發放本週幹部俸祿？')) return;
          setToast((await payoutWeeklySalary(cls.id)).message);
        }}>發週俸</button>
        <button className="rounded-lg border border-stone-300 bg-white py-2 text-sm font-bold" onClick={() => {
          const n = Number(prompt('全班每人加幾分？', '1'));
          if (n > 0) addClassBonus(cls.id, n).then(() => setToast(`全班 +${n}`));
        }}>全班加分</button>
      </nav>

      {groups.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <span className="self-center text-sm text-stone-500">分組 +1：</span>
          {groups.map((g) => (
            <button key={g.id} className="rounded-full border border-stone-300 bg-white px-3 py-1 text-sm"
              onClick={() => addGroupBonus(cls.id, g.id, g.name, 1).then(() => setToast(`${g.name} +1`))}>{g.name}</button>
          ))}
        </div>
      )}

      <div className="mb-3 flex gap-2">
        <input className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2" placeholder="公告（顯示在白板）"
          value={draft ?? state.announcement} onChange={(e) => setDraft(e.target.value)} />
        <button className="rounded-lg bg-indigo-600 px-4 text-[#fbf8f1]" onClick={() => { save({ announcement: draft ?? '' }); setDraft(null); }}>發布</button>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {students.map((s) => (
          <button key={s.id} onClick={() => tapSeat(s)}
            className={`aspect-square rounded-lg border border-stone-300 text-xl font-bold ${isOn(s) ? `${active.color} text-[#fbf8f1]` : 'bg-white'}`}>
            {s.seatNumber}
            <span className="block truncate px-1 text-[10px] font-normal">{mode === 'role' && s.role ? s.role : s.name}</span>
          </button>
        ))}
      </div>
      {(mode === 'correction' || mode === 'missing') && (
        <button className="mt-4 w-full rounded-lg bg-stone-200 py-2" onClick={() => save({ [mode]: [] })}>清空{active.label}名單</button>
      )}
      {toast && <div className="fixed inset-x-4 bottom-6 rounded-lg bg-stone-800 p-3 text-center text-[#fbf8f1]">{toast}</div>}
    </div>
  );
}
