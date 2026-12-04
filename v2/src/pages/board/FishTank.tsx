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

/** 班級魚缸主舞台：6 欄網格配置，各魚錯開游動 */
export default function FishTank({ students, highlight, onPick }: Props) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-line h-full min-h-[520px]"
      style={{ background: 'linear-gradient(180deg,#C7D8D4 0%,#A9C4C2 45%,#8FAFAC 100%)' }}>
      {BUBBLES.map((x, i) => (
        <span key={x} className="bubble absolute bottom-0" style={{ left: `${x}%`, animationDelay: `${i * 1.3}s` }}>
          <Sprite src="stage/bubble.png" w={8} h={8} scale={2} />
        </span>
      ))}
      <div className="absolute bottom-0 inset-x-0 h-8" style={{ background: 'repeating-linear-gradient(90deg,#D8CBB0 0 12px,#CDBE9F 12px 24px)' }} />
      {[3, 18, 47, 71, 90].map((x, i) => (
        <span key={x} className="absolute bottom-6" style={{ left: `${x}%` }}>
          <Sprite src={i % 2 ? 'stage/rock.png' : 'stage/seaweed.png'} w={i % 2 ? 24 : 16} h={i % 2 ? 12 : 32} scale={3} />
        </span>
      ))}
      <div className="relative grid grid-cols-6 gap-y-3 gap-x-2 p-5 pb-12">
        {students.map((s, i) => {
          const hp = totalHealth(s);
          const hl = highlight.includes(s.seat);
          return (
            <button key={s.seat} onClick={() => onPick(s)}
              className={`flex flex-col items-center rounded-lg py-1 transition ${hl ? 'bg-ivory/70 ring-2 ring-earth scale-110' : 'hover:bg-white/20'}`}>
              <div className="swim h-[66px] flex items-end" style={{ animationDelay: `${(i % 7) * 0.9}s` }}>
                <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage}
                  armor={s.equippedArmor} sword={s.equippedSword} roleId={s.roleId} flip={i % 2 === 1} />
              </div>
              <div className="text-xs font-bold text-ink bg-ivory/80 rounded px-1.5 mt-0.5">
                {s.seat} {s.name}
              </div>
              <div className="flex gap-[2px] mt-1">
                {Array.from({ length: Math.max(5, hp) }, (_, k) => (
                  <span key={k} className="w-1.5 h-1.5" style={{ background: k < hp ? '#B5735F' : '#ffffff66' }} />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
