import type React from 'react';
/** 像素魚：五個成長階段（蛋→成魚），顏色依座號決定 */
// X=身體色 O=眼睛 W=白 F=鰭（深色）
export const FISH_STAGES: { name: string; shape: string[] }[] = [
  { name: '蛋', shape: [
    '..WWW..',
    '.WXXXW.',
    'WXXOXXW',
    'WXXXXXW',
    '.WXXXW.',
    '..WWW..',
  ] },
  { name: '孵化', shape: [
    '..WW.W..',
    '.WXXXXW.',
    'WXOXXXXW',
    'WXXXXXFF',
    '.WWXXW..',
  ] },
  { name: '小魚苗', shape: [
    '..XXX....',
    '.XXOXX.F.',
    'XXXXXXXF.',
    '.XXXXX.F.',
    '..XXX....',
  ] },
  { name: '少年魚', shape: [
    '...FFF......',
    '..XXXXX...F.',
    '.XXOXXXX.FF.',
    'XXXXXXXXXFF.',
    '.XXXXXXX.FF.',
    '..XXXXX...F.',
  ] },
  { name: '成魚', shape: [
    '....FFFF.......',
    '...XXXXXX....F.',
    '..XXOXXXXX..FF.',
    '.XXXXWXXXXXXFF.',
    'XXXXXWXXXXXXFF.',
    '.XXXXWXXXXXXFF.',
    '..XXXXXXXX..FF.',
    '...XXXXXX....F.',
    '.....FF........',
  ] },
];
const PALETTE = ['#f97316', '#ef4444', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];

/** 等級 1~10 對應五個階段，每兩級一個階段 */
export const stageOf = (level = 1) => Math.min(4, Math.floor((Math.max(1, level) - 1) / 2));

/** 依座號色產生亮、暗兩層，做出明暗分層 */
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map((i) =>
  Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

export default function PixelFish({ seat, level = 1, pixel = 4 }: { seat: number; level?: number; pixel?: number }) {
  const { shape } = FISH_STAGES[stageOf(level)];
  const base = PALETTE[seat % PALETTE.length];
  // 外圍補一格，空白但貼著身體的格子畫深色描邊
  const w = shape[0].length + 2, h = shape.length + 2;
  const at = (x: number, y: number) => shape[y - 1]?.[x - 1] ?? '.';
  const cells: React.ReactElement[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y);
    let fill: string | null = null;
    if (c === '.') {
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== '.')) fill = '#0f172a';
    } else if (c === 'X') {
      const t = (y - 1) / shape.length;
      fill = t < 0.3 ? shade(base, 1.35) : t > 0.7 ? shade(base, 0.7) : base;
    } else fill = { O: '#0f172a', W: '#f8fafc', F: shade(base, 0.5) }[c]!;
    if (fill) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />);
  }
  return (
    <svg width={w * pixel} height={h * pixel} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" style={{ transform: 'scaleX(-1)' }}>
      {cells}
    </svg>
  );
}
