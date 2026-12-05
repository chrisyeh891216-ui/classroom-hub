import type { CSSProperties } from 'react';
import PixelFish from '../../components/PixelFish';
import Sprite from '../../components/Sprite';
import { totalHealth } from '../../services/fishEngine';
import type { Student } from '../../types';

interface Props {
  students: Student[];
  highlight: number[];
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

/** 班級魚缸主舞台：魚卵沉在沙地上；孵化後的魚在整個魚缸來回游動，可以互相重疊 */
export default function FishTank({ students, highlight, onPick }: Props) {
  const eggs = students.filter((s) => s.fishStage === 0);
  const fish = students.filter((s) => s.fishStage > 0);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-line h-full min-h-[520px]"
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

      {fish.map((s) => {
        const goRight = rand(s.seat, 1) > 0.5;
        const a = 2 + rand(s.seat, 2) * 30;
        const b = 55 + rand(s.seat, 3) * 30;
        const duration = 14 + rand(s.seat, 4) * 16;
        const style = {
          '--x0': `${goRight ? a : b}%`,
          '--x1': `${goRight ? b : a}%`,
          '--f0': goRight ? 1 : -1,
          '--f1': goRight ? -1 : 1,
          top: `${6 + rand(s.seat, 5) * 62}%`,
          animationDuration: `${duration}s`,
          animationDelay: `-${rand(s.seat, 6) * duration}s`,
          zIndex: highlight.includes(s.seat) ? 15 : 5 + s.fishStage,
        } as CSSProperties;
        return (
          <button key={s.seat} onClick={() => onPick(s)} className="swim-x absolute flex flex-col items-center" style={style}>
            <div className={`face-x ${highlight.includes(s.seat) ? 'drop-shadow-[0_0_6px_#FDFBF7]' : ''}`}
              style={{ animationDuration: `${duration}s`, animationDelay: style.animationDelay }}>
              <div className="bob" style={{ animationDelay: `-${rand(s.seat, 7) * 3}s` }}>
                <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage}
                  armor={s.equippedArmor} sword={s.equippedSword} roleId={s.roleId} />
              </div>
            </div>
            <Tag s={s} />
            <HealthDots s={s} />
          </button>
        );
      })}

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
