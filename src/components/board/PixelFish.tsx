/** 像素魚：用格子點陣畫，顏色依座號決定，大小由呼叫端給 */
const SHAPE = [
  '...XXXX.....',
  '..XXXXXX..X.',
  '.XXOXXXXXXX.',
  'XXXXXXXXXXX.',
  '.XXXXXXXXXX.',
  '..XXXXXX..X.',
  '...XXXX.....',
];
const PALETTE = ['#f97316', '#ef4444', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];

export default function PixelFish({ seat, size }: { seat: number; size: number }) {
  const color = PALETTE[seat % PALETTE.length];
  return (
    <svg width={size} height={(size * SHAPE.length) / SHAPE[0].length} viewBox={`0 0 ${SHAPE[0].length} ${SHAPE.length}`}
      shapeRendering="crispEdges" style={{ transform: 'scaleX(-1)' }}>
      {SHAPE.flatMap((row, y) => [...row].map((c, x) =>
        c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={c === 'O' ? '#111' : color} />))}
    </svg>
  );
}
