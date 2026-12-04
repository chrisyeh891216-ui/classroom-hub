import { useEffect, useRef, useState } from 'react';
import { Student } from '../../types';
import FishCard from './FishCard';
import PixelFish, { stageOf } from './PixelFish';

/** 每條魚的游動狀態（百分比座標），蛋沉在缸底不游 */
interface Swim { x: number; y: number; vx: number; vy: number }
/** 老師丟進魚缸的飼料：沉下去，指定的魚（搶到的）游過去吃掉，其他孵化的魚也會追 */
interface Pellet { x: number; y: number; winner?: string; eaten: boolean }
const FEED_SHOW_MS = 60000; // 太舊的餵食事件（例如重新整理白板）不重播
const FEED_MAX_MS = 15000; // 一次搶食最多持續多久
/** 加上一個受限大小的轉向力 */
const steer = (m: Swim, fx: number, fy: number, maxForce: number) => {
  const f = Math.hypot(fx, fy);
  const k = f > maxForce ? maxForce / f : 1;
  m.vx += fx * k; m.vy += fy * k;
};
const limit = (m: Swim, max: number) => {
  const v = Math.hypot(m.vx, m.vy);
  if (v > max) { m.vx *= max / v; m.vy *= max / v; }
};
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
  const pellets = useRef<Pellet[]>([]);
  const pelletEls = useRef<(HTMLDivElement | null)[]>([]);
  const feedStart = useRef(0);
  const [feeding, setFeeding] = useState<{ at: number; count: number; seats: number[]; done: boolean } | null>(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  // 收到新的餵食事件：依搶到的座號放飼料（用白板自己的時鐘計時，避免手機和白板時間不同步）
  useEffect(() => {
    if (!feedEvent || Date.now() - feedEvent.at > FEED_SHOW_MS) return;
    pellets.current = feedEvent.seats.map((seat, i) => ({
      x: 10 + ((i * 37 + seat * 13) % 75), y: -5 - i * 6, eaten: false,
      winner: students.find((s) => s.seatNumber === seat)?.id,
    }));
    feedStart.current = Date.now();
    setFeeding({ at: feedEvent.at, count: feedEvent.seats.length, seats: feedEvent.seats, done: false });
  }, [feedEvent?.at]);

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
        const left = pellets.current.filter((p) => !p.eaten && p.y > 8); // 飼料入水後魚才發現
        // 搶食：自己搶到的飼料優先，否則追最近的飼料；只有搶到的魚吃得到
        const mine = left.find((p) => p.winner === s.id);
        const target = mine || left.reduce<Pellet | undefined>((a, p) =>
          !a || Math.hypot(p.x - m.x, p.y - m.y) < Math.hypot(a.x - m.x, a.y - m.y) ? p : a, undefined);
        if (target) {
          // 轉向行為（Reynolds seek）：慢慢轉向飼料，不會瞬間掉頭；搶到的魚游得比較快
          const dx = target.x - m.x, dy = target.y - m.y, d = Math.hypot(dx, dy) || 1;
          const max = mine ? 0.4 : 0.28;
          steer(m, (dx / d) * max - m.vx, (dy / d) * max - m.vy, 0.02);
          // 分離：彼此保持距離，搶食時才不會疊成一團
          students.forEach((o) => {
            const q = swims.current[o.id];
            if (!q || q === m) return;
            const ox = m.x - q.x, oy = m.y - q.y, od = Math.hypot(ox, oy);
            if (od > 0 && od < 5) steer(m, (ox / od) * 0.05, (oy / od) * 0.05, 0.01);
          });
          limit(m, max);
          if (mine && d < 3) mine.eaten = true;
        } else {
          // 平常悠游；剛搶完食會慢慢減速回到平常速度
          if (Math.hypot(m.vx, m.vy) > 0.08) { m.vx *= 0.97; m.vy *= 0.97; }
          if (Math.abs(m.vx) < 0.03) m.vx = m.vx < 0 ? -0.05 : 0.05;
          if (Math.random() < 0.005) m.vy = (Math.random() - 0.5) * 0.04;
        }
        m.x += m.vx; m.y += m.vy;
        if (m.x < 1 || m.x > 90) { m.vx *= -1; m.x = Math.min(90, Math.max(1, m.x)); }
        if (m.y < 3 || m.y > 72) { m.vy *= -1; m.y = Math.min(72, Math.max(3, m.y)); }
        el.style.left = `${m.x}%`; el.style.top = `${m.y}%`; el.style.bottom = '';
        (el.firstElementChild as HTMLElement).style.transform = m.vx < 0 ? 'scaleX(-1)' : '';
      });
      // 飼料下沉到缸底附近停住；被吃掉就消失
      pellets.current.forEach((p, i) => {
        if (!p.eaten && p.y < 70) p.y += 0.12;
        const el = pelletEls.current[i];
        if (el) { el.style.left = `${p.x}%`; el.style.top = `${p.y}%`; el.style.display = p.eaten ? 'none' : ''; }
      });
      if (pellets.current.length && (pellets.current.every((p) => p.eaten) || Date.now() - feedStart.current > FEED_MAX_MS)) {
        pellets.current = [];
        // 吃完各自散開
        Object.values(swims.current).forEach((m: Swim) => { m.vx = (Math.random() - 0.5) * 0.2; m.vy = (Math.random() - 0.5) * 0.08; });
        setFeeding((f) => f && { ...f, done: true });
      }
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
      {feeding && !feeding.done && Array.from({ length: feeding.count }, (_, i) => (
        <div key={`${feeding.at}-${i}`} ref={(el) => { pelletEls.current[i] = el; }}
          className="absolute z-20 h-4 w-4 border-2 border-stone-900 bg-amber-200" style={{ top: '-5%' }} />
      ))}
      {feeding && (feeding.done ? now - feedStart.current < FEED_MAX_MS + 8000 : true) && (
        <div className="absolute inset-x-0 top-6 z-30 text-center">
          <span className="bg-stone-900/80 px-6 py-2 text-4xl font-black text-amber-200">
            {feeding.done ? `${[...new Set(feeding.seats)].map((n) => `${n} 號`).join('、')} 搶到了！` : '🍙 老師丟飼料了！'}
          </span>
        </div>
      )}
      {open && <FishCard student={students.find((x) => x.id === open.id) || open} code={code} onClose={() => setOpen(null)} />}
    </section>
  );
}
