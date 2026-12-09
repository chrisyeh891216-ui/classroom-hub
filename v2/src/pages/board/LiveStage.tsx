import { useEffect, useRef, useState } from 'react';
import type { CatchEvent, LiveEvent, Student } from '../../types';
import PixelFish from '../../components/PixelFish';
import { shownTool } from '../../services/fishEngine';
import Sprite from '../../components/Sprite';
import Icon from '../../components/Icon';

const NET_BG = `url(${import.meta.env.BASE_URL}pixel/stage/net.png)`;

interface Props {
  event: LiveEvent | null;
  students: Student[];
  onHighlight: (seats: number[]) => void;
}

/** 漁網落下的時間，以及結果（被捕獲／掙脫）停留 2 秒後消失 */
export const NET_MS = 2600;
export const CATCH_TOTAL_MS = NET_MS + 2000;

type Phase = 'idle' | 'net' | 'result';

/** 捕魚抽問的大螢幕動畫層（只播放載入後的新事件） */
export default function LiveStage({ event, students, onHighlight }: Props) {
  const firstId = useRef<string | null | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('idle');
  const [current, setCurrent] = useState<CatchEvent | null>(null);

  useEffect(() => {
    if (firstId.current === undefined) {
      firstId.current = event?.id ?? null;
      return;
    }
    if (!event || event.id === firstId.current) return;
    firstId.current = event.id;
    // 丟點心由魚缸自己播放，這裡只處理捕魚抽問
    if (event.type !== 'catch') return;
    setCurrent(event);
    const timers: number[] = [];
    setPhase('net');
    onHighlight([event.seat]);
    timers.push(window.setTimeout(() => setPhase('result'), NET_MS));
    timers.push(window.setTimeout(() => { setPhase('idle'); onHighlight([]); }, CATCH_TOTAL_MS));
    return () => timers.forEach((t) => window.clearTimeout(t));
    // 只在事件 id 改變時重跑，避免班級文件其他欄位更新時中斷動畫
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id]);

  if (phase === 'idle' || !current) return null;

  const s = students.find((x) => x.seat === current.seat);
  return (
    <div className="absolute inset-0 z-20 bg-ink/40 flex items-center justify-center">
      <div className="relative bg-water/90 rounded-3xl border-4 border-ivory w-[520px] h-[360px] flex flex-col items-center justify-center overflow-hidden">
        {s && (
          <div className="gold-glow-hold">
            <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage} scale={8}
              armor={s.equippedArmor} sword={s.equippedSword} roleId={shownTool(s)} />
          </div>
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
