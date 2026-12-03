import { useEffect, useState } from 'react';
import { Student } from '../../types';
import PixelFish from './PixelFish';

/** 魚的尺寸 1~10 對應像素寬度 */
export const fishPx = (size = 1) => 32 + size * 10;

/** 像素魚缸座號區：每位學生一條魚，魚依養成尺寸顯示，剛長大的魚會發光；點魚進入該生抽獎 */
export default function FishTank({ students, code }: { students: Student[]; code: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 2000); return () => clearInterval(t); }, []);
  return (
    <section className="relative flex-[2] overflow-hidden rounded-none border-8 border-slate-800 p-4"
      style={{ background: 'linear-gradient(#38bdf8,#0369a1)', imageRendering: 'pixelated', fontFamily: 'monospace' }}>
      <style>{`@keyframes swim{0%,100%{transform:translateX(0)}50%{transform:translateX(24px)}}`}</style>
      <div className="grid grid-cols-6 gap-3">
        {students.map((s, i) => (
          <a key={s.id} href={`?view=student&class=${encodeURIComponent(code)}&seat=${s.seatNumber}`}
            className="flex flex-col items-center"
            style={{ animation: `swim ${3 + (i % 4)}s ease-in-out infinite` }}>
            <div className={now - (s.fish?.grewAt || 0) < 15000 ? 'animate-pulse drop-shadow-[0_0_12px_#fde047]' : ''}>
              <PixelFish seat={s.seatNumber} size={fishPx(s.fish?.size)} />
            </div>
            <span className="bg-slate-900 px-2 text-2xl font-bold text-white">{s.seatNumber}</span>
          </a>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-6 bg-amber-300" />
    </section>
  );
}
