import type React from 'react';
/** 像素魚：五個成長階段（蛋→成魚），顏色依座號決定 */
// X=身體色 O=眼睛 W=白 F=鰭（深色）
export const FISH_STAGES: { name: string; shape: string[] }[] = [
  { name: '魚蛋', shape: [
    '..WWW..',
    '.WXXXW.',
    'WXXOXXW',
    'WXXOXXW',
    '.WXXXW.',
    '..WWW..',
  ] },
  { name: '幼苗', shape: [
    '..XXX.......',
    '.XXXXX.X.F..',
    'XXOXXXXXFF..',
    'XXOXXXXXXF..',
    '.XXXXX.X.F..',
    '..XXX.......',
  ] },
  { name: '小魚', shape: [
    '...XXXX.......',
    '..XXXXXX...FF.',
    '.XXOXXXXX.FF..',
    'XXXOXXXXXXF...',
    'XXXXXXXXXXF...',
    '.XXXXXXXX.FF..',
    '..XXXXXX...FF.',
    '....FF........',
  ] },
  { name: '少年魚', shape: [
    '....FFFF.........',
    '...XXXXXX.....FF.',
    '..XXXXXXXX...FFF.',
    '.XXOXXWXXXX.FFF..',
    'XXXOXXWXXXXXFF...',
    'XXXXXXWXXXXXFF...',
    '.XXXXXWXXXX.FFF..',
    '..XXXXXXXX...FFF.',
    '...XXXXXX.....FF.',
    '.....FF..........',
  ] },
  { name: '成魚', shape: [
    '.....FFFFF..........',
    '....FXXXXXF......FF.',
    '...XXXXXXXXX....FFF.',
    '..XXXXXXXXXXX..FFFF.',
    '.XXOOXXWXXWXXXFFFF..',
    'XXXOOXXWXXWXXXXFF...',
    'XXXXXXXWXXWXXXXFF...',
    '.XXXXXXWXXWXXXFFFF..',
    '..XXXXXXXXXXX..FFFF.',
    '...XXXXXXXXX....FFF.',
    '....FXXXXXF......FF.',
    '......FFF...........',
  ] },
];

/** 學生可選的魚色 */
export const FISH_COLORS: { name: string; hex: string }[] = [
  { name: '金黃', hex: '#e8b83a' }, { name: '橘紅', hex: '#e0763a' }, { name: '珊瑚', hex: '#e06a6a' },
  { name: '櫻粉', hex: '#e48fb4' }, { name: '藤紫', hex: '#9b7fd1' }, { name: '海藍', hex: '#4f8fd6' },
  { name: '湖水', hex: '#3fb3b0' }, { name: '草綠', hex: '#6cb85a' }, { name: '銀白', hex: '#cfd6dc' },
];

/** 幹部配件：依職務名稱比對，畫在魚頭上方（Y金 R紅 O深 B木 W白 L藍） */
const ACCESSORIES: { match: RegExp; name: string; rows: string[] }[] = [
  { match: /副班長/, name: '小皇冠', rows: ['.....', '.Y.Y.', 'YYYYY', 'YYYYY'] },
  { match: /班長/, name: '皇冠', rows: ['Y.Y.Y', 'YYYYY', 'YRYRY', 'YYYYY'] },
  { match: /體育/, name: '運動頭帶', rows: ['.....', '.....', '.....R', 'RWRRRR'] },
  { match: /學藝/, name: '鉛筆', rows: ['..RR.', '..YY.', '..YY.', '..BO.'] },
  { match: /衛生/, name: '掃把', rows: ['..B..', '..B..', '.YYY.', 'YYYYY'] },
  { match: /午餐/, name: '廚師帽', rows: ['.WWW.', 'WWWWW', 'WWWWW', '.OOO.'] },
  { match: /值日/, name: '值日鴨舌帽', rows: ['.....', '.LLL.', 'LLLLL', 'LLLLLLL'] },
  { match: /.+/, name: '領結', rows: ['.....', '.....', '.R.R.', '..R..'] },
];
/** 等級 1~10 對應五個階段，每兩級一個階段 */
export const stageOf = (level = 1) => Math.min(4, Math.floor((Math.max(1, level) - 1) / 2));

/** 依座號色產生亮、暗兩層，做出明暗分層 */
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map((i) =>
  Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

export default function PixelFish({ seat, level = 1, pixel = 4, color, role }: {
  seat: number; level?: number; pixel?: number; color?: number; role?: string;
}) {
  const { shape } = FISH_STAGES[stageOf(level)];
  const base = FISH_COLORS[(color ?? seat) % FISH_COLORS.length].hex;
  const acc = role ? ACCESSORIES.find((a) => a.match.test(role))?.rows : undefined;
  const top = 4; // 上方留給配件的列數
  // 外圍補一格，空白但貼著身體的格子畫深色描邊
  const w = shape[0].length + 2, h = shape.length + 2 + top;
  const at = (x: number, y: number) => shape[y - 1 - top]?.[x - 1] ?? '.';
  const cells: React.ReactElement[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y);
    let fill: string | null = null;
    if (c === '.') {
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== '.')) fill = '#2b2118';
    } else if (c === 'X') {
      const t = (y - 1 - top) / shape.length;
      fill = t < 0.3 ? shade(base, 1.25) : t > 0.7 ? shade(base, 0.72) : base;
    } else fill = { O: '#1c1712', W: '#fbf8f1', F: shade(base, 0.8) }[c]!;
    if (fill) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />);
  }
  // 配件畫在頭頂（翻轉前的左側＝頭）
  // 配件貼齊頭頂：找配件所在欄位中身體最上緣
  const ax = 3;
  const headTop = acc ? Math.min(...[...acc[acc.length - 1]].map((_, rx) => {
    for (let y = 0; y < h; y++) if (at(ax + rx, y) !== '.') return y;
    return h;
  })) : 0;
  const ay = Math.max(0, headTop - (acc?.length ?? 0) + 1);
  acc?.forEach((row, ry) => [...row].forEach((c, rx) => {
    if (c === '.') return;
    cells.push(<rect key={`a${rx}-${ry}`} x={ax + rx} y={ay + ry} width={1} height={1}
      fill={{ Y: '#e8b83a', R: '#c0473a', O: '#2b2118', B: '#8a5a32', W: '#f4efe4', L: '#4f7fc0' }[c]} />);
  }));
  return (
    <svg width={w * pixel} height={h * pixel} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" style={{ transform: 'scaleX(-1)' }}>
      {cells}
    </svg>
  );
}
