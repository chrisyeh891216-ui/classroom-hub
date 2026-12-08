import { useState } from 'react';
import { CLASS_DRAW_COST, PERSONAL_DRAW_COST, RARITY_COLOR, RARITY_LABEL, RARITY_ORDER, RARITY_RATE } from '../../constants';
import { Button, Toast } from '../../components/ui';
import Sprite from '../../components/Sprite';
import { useStudents } from '../../hooks/useLive';
import { useToast } from '../../hooks/useToast';
import { classDraw, personalDraw } from '../../services/lotteryService';
import type { ClassInfo, PrizeItem, PrizeKind, Student } from '../../types';
import Icon from '../../components/Icon';

const PRIZE_ICON: Partial<Record<PrizeKind, string>> = {
  armor: 'gear/armor.png', sword: 'gear/sword.png', card: 'items/card.png', ticket: 'items/ticket.png', snack: 'items/snack.png',
};

export default function LotteryMachine({ classId, s, info }: { classId: string; s: Student; info: ClassInfo }) {
  const students = useStudents(classId);
  const { msg, run } = useToast();
  const [result, setResult] = useState<PrizeItem | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [drawId, setDrawId] = useState(0);

  const total = info.seats.length;
  const shortCount = students.length === total ? students.filter((x) => x.currentPoints < CLASS_DRAW_COST).length : total;
  const classLocked = shortCount > 0;

  const spin = async (fn: () => Promise<PrizeItem>) => {
    setSpinning(true);
    setResult(null);
    await run(async () => {
      const [prize] = await Promise.all([fn(), new Promise((r) => setTimeout(r, 1200))]);
      setResult(prize);
      setDrawId((n) => n + 1);
    });
    setSpinning(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2 text-xs">
        {RARITY_ORDER.map((r) => (
          <span key={r} className="px-2 py-1 rounded-full text-ivory" style={{ background: RARITY_COLOR[r] }}>
            {RARITY_LABEL[r]} {RARITY_RATE[r]}%
          </span>
        ))}
      </div>

      <div className={`h-32 rounded-2xl border border-line flex items-center justify-center text-center ${spinning ? 'animate-pulse bg-soft' : 'bg-paper'} ${!spinning && result && (result.rarity === 'mythic' || result.rarity === 'legendary') ? 'reveal-glow' : ''}`}>
        {spinning && <span className="text-xl flex items-center gap-2"><Icon name="slot-machine" />轉動中…</span>}
        {!spinning && result && (
          <div key={drawId} className="reveal-in flex flex-col items-center">
            {PRIZE_ICON[result.kind] && <Sprite src={PRIZE_ICON[result.kind] as string} scale={3} alt={result.name} />}
            <div className="text-sm font-bold" style={{ color: RARITY_COLOR[result.rarity] }}>【{RARITY_LABEL[result.rarity]}】</div>
            <div className="text-2xl font-bold">{result.name}</div>
          </div>
        )}
        {!spinning && !result && <span className="text-ink/50">選一個獎池開始抽獎</span>}
      </div>

      <section className="bg-paper border border-line rounded-xl p-4 space-y-2">
        <h3 className="font-bold flex items-center gap-2"><Icon name="sprout" />個人成長獎池（{PERSONAL_DRAW_COST} 分一抽）</h3>
        <p className="text-sm text-ink/70">目前可用積分 {s.currentPoints}。虛寶與使用卡會放進背包。</p>
        <Button disabled={spinning || s.currentPoints < PERSONAL_DRAW_COST} onClick={() => spin(() => personalDraw(classId, s.seat))}>
          抽一次（-{PERSONAL_DRAW_COST}）
        </Button>
      </section>

      <section className="bg-paper border border-line rounded-xl p-4 space-y-2">
        <h3 className="font-bold flex items-center gap-2"><Icon name="tent" />班級活動券獎池（全班皆滿 {CLASS_DRAW_COST} 分解鎖）</h3>
        <p className="text-sm text-ink/70">抽一次全班每人各扣 {CLASS_DRAW_COST} 分，活動券存入班級大獎庫。</p>
        <Button variant="danger" disabled={spinning || classLocked} onClick={() => spin(() => classDraw(classId, s.seat))}>
          {classLocked ? <span className="flex items-center gap-1.5"><Icon name="lock" />尚差 {shortCount} 人達 {CLASS_DRAW_COST} 分</span> : '全班抽一次'}
        </Button>
        {info.classPrizes.filter((t) => !t.redeemed).length > 0 && (
          <div className="text-sm pt-2">
            班級大獎庫：{info.classPrizes.filter((t) => !t.redeemed).map((t) => t.name).join('、')}
          </div>
        )}
      </section>
      <Toast msg={msg} />
    </div>
  );
}
