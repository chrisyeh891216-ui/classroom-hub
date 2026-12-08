import { useRef, useState, type ReactNode } from 'react';
import { Card } from '../../components/ui';

export interface Widget {
  id: string;
  title: string;
  half?: boolean;
  node: ReactNode;
}

const KEY = 'hub-board-widgets';
const KNOWN_KEY = 'hub-board-widgets-known';

/** 讀取這台電腦的模組設定；之後新推出的模組（這台沒看過的）自動加在最後面 */
function load(all: Widget[]): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as string[] | null;
    const known = JSON.parse(localStorage.getItem(KNOWN_KEY) ?? '[]') as string[];
    if (Array.isArray(v)) {
      const added = all.filter((w) => !known.includes(w.id) && !v.includes(w.id)).map((w) => w.id);
      return [...v.filter((id) => all.some((w) => w.id === id)), ...added];
    }
  } catch {
    /* 讀不到就用預設 */
  }
  return all.map((w) => w.id);
}

/** 大白板右側模組：長按任一模組進入編輯（像 iPhone），可用 − 移除、＋ 加回；設定存在這台電腦 */
export default function WidgetBoard({ widgets }: { widgets: Widget[] }) {
  const [shown, setShown] = useState<string[]>(() => load(widgets));
  const [editing, setEditing] = useState(false);
  const press = useRef<number>();

  const save = (ids: string[]) => {
    setShown(ids);
    try {
      localStorage.setItem(KEY, JSON.stringify(ids));
      localStorage.setItem(KNOWN_KEY, JSON.stringify(widgets.map((w) => w.id)));
    } catch {
      /* 存不了就只在這次生效 */
    }
  };
  const startPress = () => {
    press.current = window.setTimeout(() => setEditing(true), 650);
  };
  const endPress = () => window.clearTimeout(press.current);
  const hidden = widgets.filter((w) => !shown.includes(w.id));

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        {shown.map((id) => {
          const w = widgets.find((x) => x.id === id);
          if (!w) return null;
          return (
            <div key={id} className={`relative ${w.half ? '' : 'col-span-2'} ${editing ? 'wiggle' : ''}`}
              onPointerDown={startPress} onPointerUp={endPress} onPointerLeave={endPress} onContextMenu={(e) => e.preventDefault()}>
              <Card className={`p-3 h-full ${editing ? 'pointer-events-none' : ''}`}>{w.node}</Card>
              {editing && (
                <button onClick={() => save(shown.filter((x) => x !== id))} aria-label={`移除${w.title}`}
                  className="absolute -top-2 -left-2 w-7 h-7 rounded-full bg-[#7A7570] text-ivory text-lg leading-none shadow">−</button>
              )}
            </div>
          );
        })}
      </div>
      {editing && (
        <Card className="p-3 no-print">
          <div className="flex justify-between items-center mb-2">
            <span className="font-bold">編輯模組</span>
            <button className="px-3 py-1 rounded-lg bg-earth text-ivory" onClick={() => setEditing(false)}>完成</button>
          </div>
          {hidden.length === 0 ? (
            <p className="text-sm text-ink/50">所有模組都已顯示</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {hidden.map((w) => (
                <button key={w.id} onClick={() => save([...shown, w.id])}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-line bg-paper">
                  <span className="w-5 h-5 rounded-full bg-[#3E8B6B] text-ivory leading-5 text-center">＋</span>{w.title}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
      {!editing && <p className="text-[11px] text-ink/30 text-center no-print">長按任一模組可編輯</p>}
    </div>
  );
}
