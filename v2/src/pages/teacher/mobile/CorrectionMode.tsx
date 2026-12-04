import { useState } from 'react';
import { addCorrection, removeCorrection, togglePending } from '../../../services/checkService';
import type { ClassInfo, Student } from '../../../types';
import SeatGrid from './SeatGrid';

interface Props {
  classId: string;
  info: ClassInfo;
  students: Student[];
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
}

/** 訂正：先新增訂正項目，再點座號標記要訂正的人（大白板唯讀顯示） */
export default function CorrectionMode({ classId, info, students, run }: Props) {
  const items = info.corrections ?? [];
  const [title, setTitle] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = items.find((x) => x.id === activeId) ?? items[items.length - 1] ?? null;

  const add = () => {
    const t = title.trim();
    if (!t) return;
    run(async () => {
      const id = await addCorrection(classId, t);
      setActiveId(id);
      setTitle('');
    }, `已新增「${t}」`);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="訂正項目，例如：數習 P.12" className="flex-1 min-w-0 bg-ivory border-2 border-line rounded-xl px-4 py-3 text-lg" />
        <button onClick={add} className="shrink-0 bg-[#A0786A] text-ivory rounded-xl px-6 text-lg">新增</button>
      </div>
      {items.length === 0 ? (
        <p className="text-ink/60">先在上方輸入訂正的項目，再點座號。</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map((x) => (
            <span key={x.id} className={`flex items-center rounded-full border-2 ${active?.id === x.id ? 'bg-[#A0786A] text-ivory border-[#A0786A]' : 'bg-ivory border-line'}`}>
              <button className="pl-3 pr-1 py-1" onClick={() => setActiveId(x.id)}>{x.title}（{x.pending.length}）</button>
              <button className="px-2 py-1 opacity-70" aria-label="刪除項目"
                onClick={() => window.confirm(`刪除「${x.title}」？`) && run(() => removeCorrection(classId, x.id))}>×</button>
            </span>
          ))}
        </div>
      )}
      <SeatGrid students={students} disabled={!active} onColor="bg-[#A0786A] border-[#A0786A]"
        isOn={(s) => !!active?.pending.includes(s.seat)} label={(s) => s.name}
        onTap={(s) => active && run(() => togglePending(classId, active.id, s.seat))} />
      <p className="text-sm text-ink/50">學生交回訂正後，在「每日任務 → 訂正」打勾，就會自動從名單移除。</p>
    </div>
  );
}
