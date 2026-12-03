import { useEffect, useRef, useState } from 'react';
import { Student } from '../../types';
import FishCard from './FishCard';
import PixelFish, { stageOf } from './PixelFish';

/** 每條魚的游動狀態（百分比座標），蛋沉在缸底不游 */
interface Swim { x: number; y: number; vx: number; vy: number }
const seed = (i: number): Swim => ({
  x: 5 + ((i * 37) % 85), y: 8 + ((i * 53) % 62),
  vx: (0.04 + ((i * 7) % 5) * 0.012) * (i % 2 ? 1 : -1), vy: ((i % 3) - 1) * 0.01,
});

/** 像素魚缸：每位學生一條魚在缸內持續游動，剛長大的魚會發光；點魚打開個人卡 */
export default function FishTank({ students, code, feedEvent }: { students: Student[]; code: string; feedEvent?: { at: number; seats: number[] } }) {
  const [now, setNow] = useState(Date.now());
  const [open, setOpen] = useState<Student | null>(null);
  const swims = useRef<Record<string, Swim>>({});
  const els = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  // 以 requestAnimationFrame 直接更新位置，不觸發 React 重繪
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const eggs = students.filter((s) => stageOf(s.fish?.size) === 0);
      students.forEach((s, i) => {
        const el = els.current[s.id];
        if (!el) return;
        if (stageOf(s.fish?.size) === 0) { // 蛋：沉底
          el.style.left = `${2 + (eggs.indexOf(s) * 92) / Math.max(1, eggs.length)}%`; el.style.top = ''; el.style.bottom = '4%';
          return;
        }
        const m = (swims.current[s.id] ||= seed(i));
        if (Math.random() < 0.005) m.vy = (Math.random() - 0.5) * 0.04;
        m.x += m.vx; m.y += m.vy;
        if (m.x < 1 || m.x > 90) m.vx *= -1;
        if (m.y < 3 || m.y > 72) m.vy *= -1;
        el.style.left = `${m.x}%`; el.style.top = `${m.y}%`; el.style.bottom = '';
        (el.firstElementChild as HTMLElement).style.transform = m.vx < 0 ? 'scaleX(-1)' : '';
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [students]);

  return (
    <section className="relative flex-1 overflow-hidden border-8 border-stone-800"
      style={{ background: 'linear-gradient(#7dd3fc 0 15%,#38bdf8 15% 40%,#0284c7 40% 70%,#075985 70%)', imageRendering: 'pixelated', fontFamily: 'monospace' }}>
      {students.map((s) => (
        <button key={s.id} ref={(el) => { els.current[s.id] = el; }} onClick={() => setOpen(s)}
          className="absolute z-10 flex flex-col items-center">
          <div className={now - (s.fish?.grewAt || 0) < 15000 ? 'animate-pulse drop-shadow-[0_0_12px_#fde047]' : ''}>
            <PixelFish seat={s.seatNumber} level={s.fish?.size} color={s.fish?.color} role={s.role} pixel={4} />
          </div>
          <span className="bg-stone-900/80 px-1 text-base font-bold text-[#fbf8f1]">{s.seatNumber}</span>
        </button>
      ))}
      {/* 原創像素造景：水草、岩石、分層沙地 */}
      {[8, 30, 62, 85].map((left, i) => (
        <div key={left} className="absolute bottom-6 w-3 border-2 border-stone-900 bg-green-600"
          style={{ left: `${left}%`, height: 40 + (i % 2) * 30 }} />
      ))}
      <div className="absolute bottom-6 left-[45%] h-8 w-16 border-4 border-stone-900 bg-stone-500" />
      <div className="absolute inset-x-0 bottom-0 h-6 border-t-4 border-slate-900"
        style={{ background: 'linear-gradient(#fcd34d 0 50%,#d97706 50%)' }} />
      {feedEvent && now - feedEvent.at < 12000 && (
        <>
          <style>{`@keyframes drop{from{top:-5%}to{top:60%;opacity:0}}`}</style>
          {feedEvent.seats.map((seat, i) => (
            <div key={`${feedEvent.at}-${i}`} className="absolute z-20 h-4 w-4 border-2 border-stone-900 bg-amber-200"
              style={{ left: `${15 + ((i * 37) % 70)}%`, animation: `drop 3s ${i * 0.3}s ease-in forwards`, top: '-5%' }} />
          ))}
          <div className="absolute inset-x-0 top-6 z-30 text-center">
            <span className="bg-stone-900/80 px-6 py-2 text-4xl font-black text-amber-200">
              {[...new Set(feedEvent.seats)].map((n) => `${n} 號`).join('、')} 搶到了！
            </span>
          </div>
        </>
      )}
      {open && <FishCard student={students.find((x) => x.id === open.id) || open} code={code} onClose={() => setOpen(null)} />}
    </section>
  );
}
