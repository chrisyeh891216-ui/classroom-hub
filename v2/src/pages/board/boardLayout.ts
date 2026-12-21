import type { BoardItem, BoardLayout } from '../../types';

/** 右側模組區的格線：4 欄寬，一列 24px、間距 12px */
export const BOARD_COLS = 4;
export const BOARD_ROW = 24;
export const BOARD_GAP = 12;
/** 右側模組區寬度（佔畫面百分比）的預設與可拖拉範圍 */
export const SIDE_DEFAULT = 30;
export const SIDE_MIN = 20;
export const SIDE_MAX = 65;

export interface WidgetSize {
  id: string;
  /** 預設寬度（1～4 欄） */
  w: number;
  /** 預設高度（列數） */
  h: number;
}

/** 依模組順序由左到右、由上到下排出預設版面 */
function packDefault(widgets: WidgetSize[]): BoardItem[] {
  const items: BoardItem[] = [];
  let x = 0;
  let y = 0;
  let rowH = 0;
  for (const w of widgets) {
    if (x + w.w > BOARD_COLS) {
      x = 0;
      y += rowH;
      rowH = 0;
    }
    items.push({ i: w.id, x, y, w: w.w, h: w.h });
    x += w.w;
    rowH = Math.max(rowH, w.h);
  }
  return items;
}

/** 新加入的模組放到最下面（格線會自動往上補齊） */
export function appendItem(items: BoardItem[], w: WidgetSize): BoardItem[] {
  const bottom = items.reduce((m, it) => Math.max(m, it.y + it.h), 0);
  return [...items, { i: w.id, x: 0, y: bottom, w: w.w, h: w.h }];
}

/** 把存下來的版面套到這個班現有的模組：拿掉已不存在的，補上之後新推出的 */
export function resolveBoard(saved: BoardLayout | undefined, widgets: WidgetSize[]): BoardLayout {
  const ids = widgets.map((w) => w.id);
  if (!saved) return { items: packDefault(widgets), known: ids, side: SIDE_DEFAULT };
  let items = saved.items.filter((it) => ids.includes(it.i));
  for (const w of widgets) {
    if (!saved.known.includes(w.id) && !items.some((it) => it.i === w.id)) items = appendItem(items, w);
  }
  const side = Math.min(SIDE_MAX, Math.max(SIDE_MIN, saved.side || SIDE_DEFAULT));
  return { items, known: ids, side };
}

/** 只留下要存進資料庫的欄位（格線套件會在版面物件上加其他欄位） */
export function cleanItems(items: readonly BoardItem[]): BoardItem[] {
  return items.map(({ i, x, y, w, h }) => ({ i, x, y, w, h }));
}
