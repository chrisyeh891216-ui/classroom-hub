import { useState } from 'react';
import { triggerFeed, updateClass } from '../../services/classService';
import { adjustAll, adjustMany } from '../../services/studentService';
import type { ClassInfo, Student } from '../../types';
import Sprite from '../../components/Sprite';

interface Props {
  classId: string;
  info: ClassInfo;
  students: Student[];
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
}

const tile = 'bg-ivory border border-line rounded-xl py-3 font-bold text-ink press';

/** ▶ 班務工具・餵魚、加分與公告 */
export default function MobileToolsPanel({ classId, info, students, run }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(info.announcement);
  const [lastFeed, setLastFeed] = useState('');
  const feed = () =>
    run(async () => {
      const ev = await triggerFeed(classId, students);
      setLastFeed(ev.seat === null ? '沒有魚來搶（魚卵不會吃，要孵化成魚苗以上）' : `${ev.seat} 號吃到點心 +1`);
    });

  return (
    <div className="mt-6 bg-paper border border-line rounded-xl">
      <button onClick={() => setOpen((v) => !v)} className="w-full text-left px-4 py-4 text-lg">
        {open ? '▼' : '▶'} 班務工具・餵魚、加分與公告
      </button>
      {open && (
        <div className="px-4 pb-5 space-y-5">
          <div>
            <p className="text-sm text-ink/60 mb-2">餵魚（按一下丟一顆點心進白板魚缸，魚越大、今天任務做越多越搶得到；吃到的魚直接拿到點心）</p>
            <button className={`${tile} w-full`} onClick={feed}>
              <span className="flex items-center justify-center gap-1.5"><Sprite src="items/snack.png" scale={2} />丟一顆點心</span>
            </button>
            {lastFeed && <p className="text-sm text-earth mt-2 text-center">{lastFeed}</p>}
          </div>

          <div>
            <p className="text-sm text-ink/60 mb-2">全班</p>
            <div className="grid grid-cols-1 gap-3">
              <button className={tile} onClick={() => run(() => adjustAll(classId, info.seats, { points: 1 }, 'classBonus', '全班 +1', 'teacher'), '全班 +1')}>
                全班加分
              </button>
            </div>
          </div>

          <div>
            <p className="text-sm text-ink/60 mb-2">分組 +1</p>
            <div className="grid grid-cols-6 gap-2">
              {info.groups.map((g, i) => (
                <button key={i} disabled={!g.seats.length} title={g.name}
                  className="bg-ivory border border-line rounded-lg py-3 text-lg press disabled:opacity-40"
                  onClick={() => run(() => adjustMany(classId, g.seats.map((seat) => ({ seat, points: 1 })), 'group', `${g.name} 小組 +1`, 'teacher'), `${g.name} +1`)}>
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-ink/60 mb-2">公告</p>
            <div className="flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="公告（顯示在白板）"
                className="flex-1 min-w-0 bg-ivory border border-line rounded-xl px-4 py-3" />
              <button className="shrink-0 bg-[#6E7B63] text-ivory rounded-xl px-4 font-bold"
                onClick={() => run(() => updateClass(classId, { announcement: note }), '公告已更新')}>
                發布
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
