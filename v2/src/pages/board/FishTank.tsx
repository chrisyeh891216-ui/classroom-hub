import { useEffect, useRef } from 'react';
import PixelFish from '../../components/PixelFish';
import Sprite from '../../components/Sprite';
import { totalHealth } from '../../services/fishEngine';
import { pelletLeftPct, spawn, step, type Bounds, type Swimmer } from '../../services/swimEngine';
import type { Student } from '../../types';

interface Props {
  students: Student[];
  highlight: number[];
  /** 搶食中的座號（依搶到順序），會游向對應的飼料 */
  chase: number[];
  onPick: (s: Student) => void;
}

const BUBBLES = [8, 22, 37, 51, 66, 80, 93];

/** 依座號產生固定的偽隨機數，讓每條魚的路線穩定但彼此錯開 */
function rand(seat: number, salt: number): number {
  const x = Math.sin(seat * 97.13 + salt * 13.7) * 10000;
  return x - Math.floor(x);
}

function HealthDots({ s }: { s: Student }) {
  const hp = totalHealth(s);
  return (
    <div className="flex gap-[2px] mt-0.5">
      {Array.from({ length: Math.max(5, hp) }, (_, k) => (
        <span key={k} className="w-1.5 h-1.5" style={{ background: k < hp ? '#B5735F' : '#ffffff66' }} />
      ))}
    </div>
  );
}

function Tag({ s }: { s: Student }) {
  const label = s.name === `${s.seat} 號` ? s.name : `${s.seat} ${s.name}`;
  return <div className="text-xs font-bold text-ink bg-ivory/80 rounded px-1.5 whitespace-nowrap">{label}</div>;
}

/** 班級魚缸主舞台：魚卵沉在沙地上；孵化後的魚自由漫游、可互相重疊，搶食時衝向飼料 */
export default function FishTank({ students, highlight, chase, onPick }: Props) {
  const eggs = students.filter((s) => s.fishStage === 0);
  const fish = students.filter((s) => s.fishStage > 0);
  const boxRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<number, { body: HTMLElement; face: HTMLElement }>());
  const state = useRef(new Map<number, Swimmer>());
  const chaseRef = useRef(chase);
  chaseRef.current = chase;
  const stageKey = fish.map((s) => `${s.seat}:${s.fishStage}`).join(',');

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const stages = new Map(fish.map((s) => [s.seat, s.fishStage]));
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const box = boxRef.current;
      if (box) {
        const b: Bounds = { width: box.clientWidth, top: box.clientHeight * 0.06, bottom: box.clientHeight - 150 };
        stages.forEach((stage, seat) => {
          const prev = state.current.get(seat) ?? spawn(seat, stage, b);
          const k = chaseRef.current.indexOf(seat);
          const target = k >= 0 ? { x: (pelletLeftPct(k) / 100) * b.width, y: b.top + 40 } : undefined;
          const next = step(prev, dt, b, target);
          state.current.set(seat, next);
          const n = nodes.current.get(seat);
          if (n) {
            n.body.style.transform = `translate(${next.x}px, ${next.y}px)`;
            n.face.style.transform = `scaleX(${next.face})`;
          }
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // 只在魚的組成或階段改變時重建迴圈
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageKey]);

  const bind = (seat: number) => (el: HTMLButtonElement | null) => {
    const face = el?.querySelector<HTMLElement>('[data-face]');
    if (el && face) nodes.current.set(seat, { body: el, face });
    else nodes.current.delete(seat);
  };

  return (
    <div ref={boxRef} className="relative rounded-2xl overflow-hidden border border-line h-full min-h-[520px]"
      style={{ background: 'linear-gradient(180deg,#C7D8D4 0%,#A9C4C2 45%,#8FAFAC 100%)' }}>
      {BUBBLES.map((x, i) => (
        <span key={x} className="bubble absolute bottom-0" style={{ left: `${x}%`, animationDelay: `${i * 1.3}s` }}>
          <Sprite src="stage/bubble.png" w={8} h={8} scale={2} />
        </span>
      ))}
      {[3, 18, 47, 71, 90].map((x, i) => (
        <span key={x} className="absolute bottom-6" style={{ left: `${x}%` }}>
          <Sprite src={i % 2 ? 'stage/rock.png' : 'stage/seaweed.png'} w={i % 2 ? 24 : 16} h={i % 2 ? 12 : 32} scale={3} />
        </span>
      ))}
      <div className="absolute bottom-0 inset-x-0 h-8" style={{ background: 'repeating-linear-gradient(90deg,#D8CBB0 0 12px,#CDBE9F 12px 24px)' }} />

      {fish.map((s) => (
        <button key={s.seat} ref={bind(s.seat)} onClick={() => onPick(s)}
          className="absolute left-0 top-0 flex flex-col items-center will-change-transform"
          style={{ zIndex: highlight.includes(s.seat) || chase.includes(s.seat) ? 15 : 5 + s.fishStage }}>
          <div data-face className={highlight.includes(s.seat) ? 'drop-shadow-[0_0_6px_#FDFBF7]' : ''}>
            <div className="bob" style={{ animationDelay: `-${rand(s.seat, 7) * 3}s` }}>
              <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage}
                armor={s.equippedArmor} sword={s.equippedSword} roleId={s.roleId} />
            </div>
          </div>
          <Tag s={s} />
          <HealthDots s={s} />
        </button>
      ))}

      {eggs.map((s, i) => (
        <button key={s.seat} onClick={() => onPick(s)}
          className={`absolute flex flex-col items-center ${highlight.includes(s.seat) ? 'z-20' : 'z-10'}`}
          style={{ bottom: i % 2 ? 4 : 18, left: `${1 + (i * 94) / Math.max(1, eggs.length)}%` }}>
          <div className="egg-rock" style={{ animationDelay: `-${rand(s.seat, 8) * 4}s` }}>
            <PixelFish species="" color={s.fishColor} stage={0} />
          </div>
          <Tag s={s} />
        </button>
      ))}
    </div>
  );
}
