import { useState } from 'react';
import { BoardItem, Student } from '../../types';

/** 手機端編輯訂正／缺交名單：先輸入或選擇項目，再點座號加入或移除 */
export default function BoardListEditor({ label, items, students, color, onChange }: {
  label: string;
  items: BoardItem[];
  students: Student[];
  color: string;
  onChange: (items: BoardItem[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const current = items.find((i) => i.title === picked) ?? items[items.length - 1];

  const add = () => {
    const title = draft.trim();
    if (!title) return;
    if (!items.some((i) => i.title === title)) onChange([...items, { title, seats: [] }]);
    setPicked(title);
    setDraft('');
  };
  const toggle = (n: number) => {
    if (!current) return;
    const seats = current.seats.includes(n) ? current.seats.filter((x) => x !== n) : [...current.seats, n].sort((a, b) => a - b);
    onChange(items.map((i) => (i === current ? { ...i, seats } : i)));
  };
  const remove = (item: BoardItem) => {
    if (confirm(`刪除「${item.title}」？`)) onChange(items.filter((i) => i !== item));
  };

  return (
    <div>
      <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input className="h-11 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3"
          placeholder={`${label}項目，例如：數習 P.12`} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className={`h-11 shrink-0 rounded-md px-5 text-[#fbf8f1] ${color}`}>新增</button>
      </form>

      {items.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {items.map((i) => (
            <span key={i.title} className={`flex items-center rounded-full border border-stone-300 text-sm ${i === current ? `${color} text-[#fbf8f1]` : 'bg-white'}`}>
              <button className="py-1.5 pl-3 pr-2" onClick={() => setPicked(i.title)}>{i.title}（{i.seats.length}）</button>
              <button className="py-1.5 pr-3 opacity-70" aria-label={`刪除${i.title}`} onClick={() => remove(i)}>✕</button>
            </span>
          ))}
        </div>
      )}

      {current ? (
        <p className="mb-2 text-sm text-stone-500">點座號加入或移除「{current.title}」</p>
      ) : (
        <p className="mb-2 text-sm text-stone-500">先在上方輸入{label}的項目，再點座號。</p>
      )}
      <div className="grid grid-cols-5 gap-2">
        {students.map((s) => (
          <button key={s.id} disabled={!current} onClick={() => toggle(s.seatNumber)}
            className={`aspect-square rounded-md border border-stone-300 text-xl font-bold disabled:opacity-40 ${current?.seats.includes(s.seatNumber) ? `${color} text-[#fbf8f1]` : 'bg-white'}`}>
            {s.seatNumber}
            <span className="block truncate px-1 text-[10px] font-normal">{s.name}</span>
          </button>
        ))}
      </div>

      {items.length > 0 && (
        <button className="mt-4 w-full rounded-lg bg-stone-200 py-2" onClick={() => confirm(`清空全部${label}項目？`) && onChange([])}>清空{label}名單</button>
      )}
    </div>
  );
}
