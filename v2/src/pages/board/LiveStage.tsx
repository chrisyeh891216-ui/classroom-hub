import { useEffect, useRef, useState } from 'react';
import type { LiveEvent, Student } from '../../types';
import PixelFish from '../../components/PixelFish';
import { shownTool } from '../../services/fishEngine';
import Sprite from '../../components/Sprite';
import { pelletLeftPct } from '../../services/swimEngine';
import Icon from '../../components/Icon';

const NET_BG = `url(${import.meta.env.BASE_URL}pixel/stage/net.png)`;

interface Props {
  event: LiveEvent | null;
  students: Student[];
  onHighlight: (seats: number[]) => void;
  onChase: (seats: number[]) => void;
}

type Phase = 'idle' | 'feed' | 'net' | 'result';

/** 餵魚搶食與捕魚抽問的大螢幕動畫層（只播放載入後的新事件） */
export default function LiveStage({ event, students, onHighlight, onChase }: Props) {
  const firstId = useRef<string | null | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('idle');
  const [current, setCurrent] = useState<LiveEvent | null>(null);

  useEffect(() => {
    if (firstId.current === undefined) {
      firstId.current = event?.id ?? null;
      return;
    }
    if (!event || event.id === firstId.current) return;
    firstId.current = event.id;
    setCurrent(event);
    const timers: number[] = [];
    if (event.type === 'feed') {
      setPhase('feed');
      timers.push(window.setTimeout(() => onChase(event.winners), 600));
      timers.push(window.setTimeout(() => onHighlight(event.winners), 2600));
      timers.push(window.setTimeout(() => { setPhase('idle'); onHighlight([]); onChase([]); }, 9000));
    } else {
      setPhase('net');
      onHighlight([event.seat]);
      timers.push(window.setTimeout(() => setPhase('result'), 2600));
      timers.push(window.setTimeout(() => { setPhase('idle'); onHighlight([]); }, 12000));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
    // 只在事件 id 改變時重跑，避免班級文件其他欄位更新時中斷動畫
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id]);

  if (phase === 'idle' || !current) return null;

  if (current.type === 'feed') {
    return (
      <div className="absolute inset-0 z-20 pointer-events-none">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="pellet absolute top-0"
            style={{ left: `${pelletLeftPct(i)}%`, animationDelay: `${(i % 8) * 0.15}s` }}>
            <Sprite src="items/pellet.png" w={8} h={8} scale={2} />
          </span>
        ))}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-ivory/95 border border-line rounded-2xl px-6 py-3 shadow-lg text-center">
          <div className="font-bold text-xl flex items-center justify-center gap-2"><Sprite src="items/snack.png" scale={2} />餵魚搶食！</div>
          {current.winners.length === 0 ? (
            <div className="text-sm text-ink/70 mt-1">目前沒有符合資格的魚（需幼魚以上且有健康值）</div>
          ) : (
            <div className="flex flex-wrap justify-center gap-2 mt-2 max-w-xl">
              {current.winners.map((seat, i) => (
                <span key={seat} className="bg-earth text-ivory rounded-full px-3 py-1 font-bold">
                  {i + 1}. {seat} 號
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const s = students.find((x) => x.seat === current.seat);
  return (
    <div className="absolute inset-0 z-20 bg-ink/40 flex items-center justify-center">
      <div className="relative bg-water/90 rounded-3xl border-4 border-ivory w-[520px] h-[360px] flex flex-col items-center justify-center overflow-hidden">
        {s && (
          <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage} scale={8}
            armor={s.equippedArmor} sword={s.equippedSword} roleId={shownTool(s)} />
        )}
        <div className={`absolute inset-0 ${phase === 'result' && current.escaped ? 'net-break' : 'net-drop'}`}
          style={{ backgroundImage: NET_BG, backgroundSize: '128px 128px', imageRendering: 'pixelated' }} />
        <div className="absolute bottom-4 bg-ivory rounded-xl px-5 py-2 text-center shadow">
          <div className="text-3xl font-bold">{current.seat} 號</div>
          <div className="text-sm text-ink/70">掙脫率 {current.rate}%</div>
        </div>
        {phase === 'result' && (
          <div className={`absolute top-5 px-5 py-2 rounded-full text-xl font-bold shadow ${current.escaped ? 'bg-[#6F9592] text-ivory' : 'bg-[#A0584A] text-ivory'}`}>
            <span className="flex items-center gap-2">
              {current.escaped ? <><Icon name="sparkle" />破網而出！免答</> : <><Sprite src="stage/net.png" w={64} h={64} scale={0.5} />被捕獲！請回答問題</>}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
