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

export default function PixelFish({ seat, level = 1, pixel = 4 }: { seat: number; level?: number; pixel?: number }) {
  const { shape } = FISH_STAGES[stageOf(level)];
  const color = PALETTE[seat % PALETTE.length];
  const fill = { X: color, O: '#111', W: '#f8fafc', F: '#334155' } as Record<string, string>;
  const w = shape[0].length, h = shape.length;
  return (
    <svg width={w * pixel} height={h * pixel} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" style={{ transform: 'scaleX(-1)' }}>
      {shape.flatMap((row, y) => [...row].map((c, x) =>
        c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill[c]} />))}
    </svg>
  );
}
