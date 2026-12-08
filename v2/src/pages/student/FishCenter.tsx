import { useState } from 'react';
import { ADULT_STAGE, CARE_ACTIONS, MAX_GROWTH, SELECTION, SNACK_EXP, STAGES, adultName } from '../../constants';
import FishStatusCard from '../../components/FishStatusCard';
import PixelFish from '../../components/PixelFish';
import Sprite from '../../components/Sprite';
import { Button, Modal, Toast } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { canEvolve, nextThreshold } from '../../services/fishEngine';
import { care, evolve } from '../../services/studentService';
import type { Student } from '../../types';
import Icon from '../../components/Icon';

export default function FishCenter({ classId, s }: { classId: string; s: Student }) {
  const { msg, run } = useToast();
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<Student | null>(null);
  const [action, setAction] = useState(CARE_ACTIONS[0].id);
  const next = nextThreshold(s.fishStage);
  const inBranch = s.growth >= SELECTION.countsStartAtXp && s.growth < SELECTION.countsStopBeforeXp;

  const doCare = async (n: number) => {
    const name = CARE_ACTIONS.find((a) => a.id === action)?.name ?? '';
    setBusy(true);
    await run(() => care(classId, s.seat, action, n), `${name} ×${n}：成長 +${n * SNACK_EXP}`);
    setBusy(false);
  };

  const doEvolve = async () => {
    setBusy(true);
    await run(async () => {
      const after = await evolve(classId, s.seat);
      if (after.fishStage === ADULT_STAGE) setRevealed(after);
    }, `進化成功！成為${STAGES[s.fishStage + 1]}`);
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <FishStatusCard s={s} />

      <section className="bg-paper border border-line rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sprite src="items/snack.png" scale={2} alt="點心" />
          <h3 className="font-bold">照顧行動（1 份點心 = 成長 +1）・庫存 {s.snacks} 份</h3>
        </div>
        <p className="text-sm text-ink/70">
          {s.growth >= MAX_GROWTH
            ? '已是大魚，之後的點心會轉為榮譽值。'
            : `成長值 ${s.growth}，下一階段門檻 ${next ?? MAX_GROWTH}。`}
          {inBranch && ' 中魚時期的照顧方式，會影響長大後是哪一種魚喔！'}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CARE_ACTIONS.map((a) => (
            <Button key={a.id} variant={action === a.id ? 'primary' : 'secondary'} onClick={() => setAction(a.id)}>
              {a.name}
              {inBranch && <span className="text-xs ml-1 opacity-80">×{s.careCounts?.[a.id] ?? 0}</span>}
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button disabled={busy || s.snacks < 1} onClick={() => doCare(1)}>用 1 份</Button>
          <Button disabled={busy || s.snacks < 10} onClick={() => doCare(10)}>用 10 份</Button>
          <Button disabled={busy || s.snacks < 1} onClick={() => doCare(s.snacks)}>全部用完</Button>
        </div>
        {canEvolve(s) && (
          <div className="pt-2 space-y-1">
            <Button variant="danger" disabled={busy} className="w-full animate-pulse" onClick={doEvolve}>
              <span className="flex items-center justify-center gap-2"><Icon name="sparkle" />進化為{STAGES[s.fishStage + 1]}</span>
            </Button>
            <p className="text-xs text-earth">已達門檻！要不要進化由你決定，也可以先保持現在的樣子。</p>
          </div>
        )}
      </section>

      <Modal open={!!revealed} onClose={() => setRevealed(null)} title="大魚揭曉">
        {revealed && (
          <div className="text-center space-y-3">
            <div className="bg-water/50 rounded-xl py-6">
              <PixelFish species={revealed.fishSpecies} color={revealed.fishColor} stage={ADULT_STAGE} scale={6} />
            </div>
            <div className="text-xl font-bold flex items-center justify-center gap-2"><Icon name="confetti" />{adultName(revealed.fishSpecies, revealed.fishColor)}</div>
            <p className="text-sm text-ink/60">已收錄進圖鑑，這就是你的魚了！</p>
          </div>
        )}
      </Modal>
      <Toast msg={msg} />
    </div>
  );
}
