import { useEffect, useState } from 'react';
import { Student } from '../../types';
import FishCard from './FishCard';
import PixelFish from './PixelFish';

/** 像素魚缸座號區：每位學生一條魚，魚依養成尺寸顯示，剛長大的魚會發光；點魚打開個人卡 */
export default function FishTank({ students, code }: { students: Student[]; code: string }) {
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState<Student | null>(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 2000); return () => clearInterval(t); }, []);
  return (
    <section className="relative flex-[2] overflow-hidden rounded-none border-8 border-slate-800 p-4"
      style={{ background: 'linear-gradient(#7dd3fc 0 15%,#38bdf8 15% 40%,#0284c7 40% 70%,#075985 70%)', imageRendering: 'pixelated', fontFamily: 'monospace' }}>
      <style>{`@keyframes swim{0%,100%{transform:translateX(0)}50%{transform:translateX(24px)}}`}</style>
      <div className="relative z-10 grid grid-cols-6 gap-3">
        {students.map((s, i) => (
          <button key={s.id} onClick={() => setOpen(s)}
            className="flex flex-col items-center"
            style={{ animation: `swim ${3 + (i % 4)}s ease-in-out infinite` }}>
            <div className={now - (s.fish?.grewAt || 0) < 15000 ? 'animate-pulse drop-shadow-[0_0_12px_#fde047]' : ''}>
              <PixelFish seat={s.seatNumber} level={s.fish?.size} color={s.fish?.color} role={s.role} pixel={4 + (s.fish?.size || 1) / 3} />
            </div>
            <span className="bg-slate-900 px-2 text-2xl font-bold text-white">{s.seatNumber}</span>
          </button>
        ))}
      </div>
      {/* 原創像素造景：水草、岩石、分層沙地 */}
      {[8, 30, 62, 85].map((left, i) => (
        <div key={left} className="absolute bottom-6 w-3 border-2 border-slate-900 bg-green-600"
          style={{ left: `${left}%`, height: 40 + (i % 2) * 30 }} />
      ))}
      <div className="absolute bottom-6 left-[45%] h-8 w-16 border-4 border-slate-900 bg-stone-500" />
      <div className="absolute inset-x-0 bottom-0 h-6 border-t-4 border-slate-900"
        style={{ background: 'linear-gradient(#fcd34d 0 50%,#d97706 50%)' }} />
      {open && <FishCard student={students.find((x) => x.id === open.id) || open} code={code} onClose={() => setOpen(null)} />}
    </section>
  );
}
