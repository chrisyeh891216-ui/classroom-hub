import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import ReactGridLayout, { useContainerWidth, type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Card } from '../../components/ui';
import type { BoardItem } from '../../types';
import { appendItem, BOARD_COLS, BOARD_GAP, BOARD_ROW, cleanItems, type WidgetSize } from './boardLayout';

export interface Widget extends WidgetSize {
  title: string;
  node: ReactNode;
}

/**
 * 大白板右側模組：長按任一模組進入編輯（像 iPhone）。
 * 編輯時可拖拉移動、拉右下角調整大小、用 − 收起、＋ 加回；版面存在這個班級的資料裡。
 */
export default function WidgetBoard({ widgets, items, editing, onEdit, onSave }: {
  widgets: Widget[];
  items: BoardItem[];
  editing: boolean;
  onEdit: (on: boolean) => void;
  onSave: (items: BoardItem[]) => void;
}) {
  const { width, containerRef, mounted } = useContainerWidth();
  // 拖拉中的版面先放在畫面上，放開時才存
  const [layout, setLayout] = useState<BoardItem[]>(items);
  useEffect(() => setLayout(items), [items]);
  const press = useRef<number>();

  const startPress = () => {
    if (!editing) press.current = window.setTimeout(() => onEdit(true), 650);
  };
  const endPress = () => window.clearTimeout(press.current);
  const commit = (next: Layout) => {
    const clean = cleanItems(next);
    setLayout(clean);
    onSave(clean);
  };
  const shown = layout.filter((it) => widgets.some((w) => w.id === it.i));
  const hidden = widgets.filter((w) => !shown.some((it) => it.i === w.id));

  return (
    <div className="flex flex-col gap-3">
      <div ref={containerRef as RefObject<HTMLDivElement>} className={editing ? 'board-editing' : ''}>
        {mounted && (
          <ReactGridLayout
            width={width}
            layout={shown.map((it) => ({ ...it, minW: 1, minH: 2 }))}
            gridConfig={{ cols: BOARD_COLS, rowHeight: BOARD_ROW, margin: [BOARD_GAP, BOARD_GAP], containerPadding: [0, 0] }}
            dragConfig={{ enabled: editing, cancel: '.no-drag' }}
            resizeConfig={{ enabled: editing, handles: ['se'] }}
            onLayoutChange={(l) => setLayout(cleanItems(l))}
            onDragStop={commit}
            onResizeStop={commit}
          >
            {shown.map((it) => {
              const w = widgets.find((x) => x.id === it.i)!;
              return (
                <div key={it.i} onPointerDown={startPress} onPointerUp={endPress} onPointerLeave={endPress}
                  onContextMenu={(e) => e.preventDefault()}>
                  <Card className={`p-3 h-full overflow-auto ${editing ? 'wiggle pointer-events-none select-none' : ''}`}>{w.node}</Card>
                  {editing && (
                    <button onClick={() => commit(shown.filter((x) => x.i !== it.i))} aria-label={`移除${w.title}`}
                      className="no-drag absolute -top-2 -left-2 w-8 h-8 rounded-full bg-[#7A7570] text-ivory text-lg leading-none shadow">−</button>
                  )}
                </div>
              );
            })}
          </ReactGridLayout>
        )}
      </div>
      {editing && (
        <Card className="p-3 no-print">
          <div className="flex justify-between items-center mb-2">
            <span className="font-bold">編輯模組</span>
            <button className="px-3 py-1 rounded-lg bg-earth text-ivory" onClick={() => onEdit(false)}>完成</button>
          </div>
          <p className="text-sm text-ink/60 mb-2">拖拉模組可換位置，拉右下角可調大小；拖拉魚缸和模組中間的把手可調整模組區寬度。</p>
          {hidden.length === 0 ? (
            <p className="text-sm text-ink/50">所有模組都已顯示</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {hidden.map((w) => (
                <button key={w.id} onClick={() => commit(appendItem(shown, w))}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-line bg-paper">
                  <span className="w-5 h-5 rounded-full bg-[#3E8B6B] text-ivory leading-5 text-center">＋</span>{w.title}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
      {!editing && <p className="text-[11px] text-ink/30 text-center no-print">長按任一模組可編輯、調整大小</p>}
    </div>
  );
}
