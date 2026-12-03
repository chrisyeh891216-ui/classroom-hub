import { useState } from 'react';
import { saveBoardState } from '../../services/boardService';
import { BoardListKey, EMPTY_BOARD_STATE } from '../../types';
import { useBoardClass } from './useBoardClass';

const TABS: { key: BoardListKey; label: string; color: string }[] = [
  { key: 'correction', label: '訂正', color: 'bg-rose-500' },
  { key: 'missing', label: '缺交', color: 'bg-amber-500' },
];

/** 老師手機遙控：按座號切換訂正／缺交，打字發布公告，即時同步到白板 */
export default function TeacherRemote({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const [tab, setTab] = useState<BoardListKey>('correction');
  const [draft, setDraft] = useState<string | null>(null);

  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls) return <p className="p-6 text-center text-slate-500">載入中…</p>;

  const state = { ...EMPTY_BOARD_STATE, ...cls.boardState };
  const save = (patch: Partial<typeof state>) => {
    const { updatedAt, ...rest } = { ...state, ...patch };
    saveBoardState(cls.id, rest);
  };
  const toggle = (seat: number) => {
    const list = state[tab];
    save({ [tab]: list.includes(seat) ? list.filter((s) => s !== seat) : [...list, seat].sort((a, b) => a - b) });
  };
  const active = TABS.find((t) => t.key === tab)!;

  return (
    <div className="min-h-screen bg-slate-100 p-3 max-w-md mx-auto">
      <h1 className="text-lg font-bold mb-2">{cls.className}・白板遙控</h1>
      <div className="flex gap-2 mb-3">
        <input
          className="flex-1 rounded-lg border px-3 py-2"
          placeholder="輸入公告，按發布顯示在白板"
          value={draft ?? state.announcement}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="rounded-lg bg-indigo-600 px-4 text-white" onClick={() => { save({ announcement: draft ?? '' }); setDraft(null); }}>發布</button>
      </div>
      <div className="flex gap-2 mb-3">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex-1 rounded-lg py-2 font-bold ${tab === t.key ? `${t.color} text-white` : 'bg-white'}`}>
            {t.label}（{state[t.key].length}）
          </button>
        ))}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {students.map((s) => {
          const on = state[tab].includes(s.seatNumber);
          return (
            <button key={s.id} onClick={() => toggle(s.seatNumber)}
              className={`aspect-square rounded-xl text-xl font-bold shadow ${on ? `${active.color} text-white` : 'bg-white'}`}>
              {s.seatNumber}
              <span className="block text-[10px] font-normal truncate px-1">{s.name}</span>
            </button>
          );
        })}
      </div>
      <button className="mt-4 w-full rounded-lg bg-slate-300 py-2" onClick={() => save({ [tab]: [] })}>清空{active.label}名單</button>
    </div>
  );
}
