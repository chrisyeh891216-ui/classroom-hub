import { useState } from 'react';
import { ADULT_STAGE, PERSONAL_DRAW_COST, RARITY_COLOR, RARITY_LABEL, RARITY_ORDER, rarityRates, STAGES } from '../../constants';
import { Button, Toast } from '../../components/ui';
import Sprite from '../../components/Sprite';
import { useToast } from '../../hooks/useToast';
import { personalDraw } from '../../services/lotteryService';
import type { PrizeItem, PrizeKind, Student } from '../../types';
import Icon from '../../components/Icon';

const PRIZE_ICON: Partial<Record<PrizeKind, string>> = {
  armor: 'gear/armor.png', sword: 'gear/sword.png', card: 'items/card.png', ticket: 'items/ticket.png', snack: 'items/snack.png',
};

const TEN = 10;

/** 個人抽獎：單抽或十連抽（十連抽逐抽進行，背包滿了就停在那一抽，只扣已經抽的分數） */
export default function LotteryMachine({ classId, s }: { classId: string; s: Student }) {
  const { msg, run } = useToast();
  const [results, setResults] = useState<PrizeItem[]>([]);
  const [note, setNote] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [drawId, setDrawId] = useState(0);

  const spin = async (times: number) => {
    setSpinning(true);
    setResults([]);
    setNote('');
    await run(async () => {
      const got: PrizeItem[] = [];
      const draws = (async () => {
        for (let i = 0; i < times; i++) {
          try {
            got.push(await personalDraw(classId, s.seat));
          } catch (e) {
            if (got.length === 0) throw e;
            setNote(`第 ${got.length + 1} 抽停下：${e instanceof Error ? e.message : '抽獎失敗'}（只扣了 ${got.length * PERSONAL_DRAW_COST} 分）`);
            break;
          }
        }
      })();
      await Promise.all([draws, new Promise((r) => setTimeout(r, 1200))]);
      setResults(got);
      setDrawId((n) => n + 1);
    });
    setSpinning(false);
  };

  const rates = rarityRates(s.fishStage);
  const big = results.some((r) => r.rarity === 'mythic' || r.rarity === 'legendary');

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap gap-2 text-xs">
          {RARITY_ORDER.map((r, i) => (
            <span key={r} className={`px-2 py-1 rounded-full ${rates[r] > 0 ? 'text-ivory' : 'text-ink/50 bg-soft border border-line'}`}
              style={rates[r] > 0 ? { background: RARITY_COLOR[r] } : undefined}>
              {RARITY_LABEL[r]} {rates[r] > 0 ? `${Math.round(rates[r] * 10) / 10}%` : `${STAGES[i]}解鎖`}
            </span>
          ))}
        </div>
        {s.fishStage < ADULT_STAGE && <p className="text-xs text-ink/60">魚長大會解鎖更高的稀有度，長成大魚全部都抽得到。</p>}
      </div>

      <div className={`min-h-32 rounded-2xl border border-line flex items-center justify-center text-center p-3 ${spinning ? 'animate-pulse bg-soft' : 'bg-paper'} ${!spinning && big ? 'reveal-glow' : ''}`}>
        {spinning && <span className="text-xl flex items-center gap-2"><Icon name="slot-machine" />轉動中…</span>}
        {!spinning && results.length === 1 && (
          <div key={drawId} className="reveal-in flex flex-col items-center">
            {PRIZE_ICON[results[0].kind] && <Sprite src={PRIZE_ICON[results[0].kind] as string} scale={3} alt={results[0].name} />}
            <div className="text-sm font-bold" style={{ color: RARITY_COLOR[results[0].rarity] }}>【{RARITY_LABEL[results[0].rarity]}】</div>
            <div className="text-2xl font-bold">{results[0].name}</div>
          </div>
        )}
        {!spinning && results.length > 1 && (
          <div key={drawId} className="grid grid-cols-2 sm:grid-cols-5 gap-2 w-full">
            {results.map((r, i) => (
              <div key={i} className="reveal-in bg-ivory rounded-lg border-2 p-2 flex flex-col items-center gap-1"
                style={{ borderColor: RARITY_COLOR[r.rarity], animationDelay: `${i * 80}ms`, animationFillMode: 'backwards' }}>
                {PRIZE_ICON[r.kind] && <Sprite src={PRIZE_ICON[r.kind] as string} scale={2} alt={r.name} />}
                <div className="text-xs font-bold" style={{ color: RARITY_COLOR[r.rarity] }}>{RARITY_LABEL[r.rarity]}</div>
                <div className="text-sm font-bold leading-tight">{r.name}</div>
              </div>
            ))}
          </div>
        )}
        {!spinning && results.length === 0 && <span className="text-ink/50">選一個獎池開始抽獎</span>}
      </div>
      {note && <p className="text-sm text-[#A0584A]">{note}</p>}

      <section className="bg-paper border border-line rounded-xl p-4 space-y-2">
        <h3 className="font-bold flex items-center gap-2"><Icon name="sprout" />個人成長獎池（{PERSONAL_DRAW_COST} 分一抽）</h3>
        <p className="text-sm text-ink/70">目前可用積分 {s.currentPoints}。虛寶與使用卡會放進背包。</p>
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={spinning || s.currentPoints < PERSONAL_DRAW_COST} onClick={() => spin(1)}>
            抽一次（-{PERSONAL_DRAW_COST}）
          </Button>
          <Button variant="danger" disabled={spinning || s.currentPoints < PERSONAL_DRAW_COST * TEN} onClick={() => spin(TEN)}>
            十連抽（-{PERSONAL_DRAW_COST * TEN}）
          </Button>
        </div>
      </section>

      <Toast msg={msg} />
    </div>
  );
}
