import { useEffect, useState } from 'react';
import HoldButton from '../../components/HoldButton';
import Sprite from '../../components/Sprite';
import { adjustActiveCard } from '../../services/lotteryService';
import type { ActiveCard } from '../../types';
import { useAutoScroll } from '../../hooks/useAutoScroll';

const pad = (n: number) => String(n).padStart(2, '0');

/** 剩餘時間：超過一天顯示「6 天 23:59」，一天內顯示「時:分:秒」 */
function fmt(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d} 天 ${pad(h)}:${pad(m)}` : `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}

/** 長按 ＋／－ 的每步：剩一天以上調 1 小時，否則調 1 分鐘 */
const stepOf = (ms: number) => (ms > 86400000 ? 3600000 : 60000);

/** 狀態列：已核銷、使用中的實體卡（座號・項目・倒數，例如一週桌遊卡倒數 7 天），長按 ＋／－ 調整剩餘時間 */
export default function ActiveCards({ classId, cards }: { classId: string; cards: ActiveCard[] }) {
  const [now, setNow] = useState(Date.now());
  const listRef = useAutoScroll<HTMLUListElement>();
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const live = cards.filter((c) => c.endsAt > now).sort((a, b) => a.endsAt - b.endsAt);
  const nudge = (uid: string, ms: number) => adjustActiveCard(classId, uid, ms).catch(() => undefined);

  return (
    <div>
      <h2 className="font-bold text-lg mb-2 flex items-center gap-2">
        <Sprite src="items/card.png" scale={2} />使用中的卡片
        {live.length > 0 && <span className="ml-auto text-sm font-normal text-ink/60">{live.length} 張</span>}
      </h2>
      {live.length === 0 && <p className="text-sm text-ink/40">目前沒有</p>}
      {/* 固定高度約三張卡，超過就自動慢慢捲動 */}
      <ul ref={listRef} className={`space-y-2 max-h-[228px] overflow-y-auto overscroll-contain ${live.length > 3 ? 'scroll-fade' : ''} ${live.length === 0 ? 'hidden' : ''}`}>
          {live.map((c) => (
            <li key={c.uid} className="bg-paper border border-line rounded-lg px-2 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xl font-bold shrink-0">{c.seat} 號</span>
                <span className={`tabular-nums font-bold ${c.endsAt - now < 3600000 ? 'text-[#A0584A]' : ''}`}>{fmt(c.endsAt - now)}</span>
              </div>
              <div className="flex items-center justify-between gap-1 mt-1">
                <span className="text-sm truncate">{c.name}</span>
                <span className="flex gap-1 shrink-0">
                  <HoldButton onStep={() => nudge(c.uid, -stepOf(c.endsAt - Date.now()))} title="減少時間" className="w-7 h-7 text-base">−</HoldButton>
                  <HoldButton onStep={() => nudge(c.uid, stepOf(c.endsAt - Date.now()))} title="增加時間" className="w-7 h-7 text-base">＋</HoldButton>
                </span>
              </div>
            </li>
          ))}
      </ul>
    </div>
  );
}
