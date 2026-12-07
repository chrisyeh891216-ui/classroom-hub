import { useState } from 'react';
import { CHECK_LABEL, DEFAULT_CARD_MINUTES, RARITY_COLOR } from '../../constants';
import HoldButton from '../../components/HoldButton';
import { Button, Toast } from '../../components/ui';
import Sprite from '../../components/Sprite';
import { useDailyCheck, useStudents } from '../../hooks/useLive';
import { useToast } from '../../hooks/useToast';
import { toggleCheck } from '../../services/checkService';
import { redeemCard } from '../../services/lotteryService';
import type { BackpackItem, CheckField } from '../../types';

/** 檢核員（小老師）快捷工作台 */
export default function CheckerDesk({ classId, seat }: { classId: string; seat: number }) {
  const students = useStudents(classId);
  const check = useDailyCheck(classId);
  const { msg, run } = useToast();
  const [mode, setMode] = useState<CheckField>('homework');
  const [optimistic, setOptimistic] = useState<Record<string, boolean>>({});
  const me = `${seat}號`;
  const [target, setTarget] = useState<number | null>(null);
  const [minutes, setMinutes] = useState(DEFAULT_CARD_MINUTES);
  const operator = `checker-${seat}`;

  const isOn = (s: number) => optimistic[`${mode}-${s}`] ?? !!check[mode][s];
  const by = (s: number) => check[mode][s];

  const tap = (s: number) => {
    const next = !isOn(s);
    const key = `${mode}-${s}`;
    setOptimistic((o) => ({ ...o, [key]: next }));
    run(() => toggleCheck(classId, mode, s, next, me, operator)).finally(() =>
      setOptimistic((o) => {
        const c = { ...o };
        delete c[key];
        return c;
      }),
    );
  };

  const owner = students.find((s) => s.seat === target);
  const cards = (owner?.backpack ?? []).filter((b): b is BackpackItem => !!b && b.kind === 'card');

  return (
    <div className="space-y-5">
      <section>
        <div className="flex gap-2 mb-3">
          {(['homework', 'correction', 'exercise'] as CheckField[]).map((f) => (
            <Button key={f} variant={mode === f ? 'primary' : 'secondary'} onClick={() => setMode(f)}>{CHECK_LABEL[f]}</Button>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {students.map((s) => (
            <button key={s.seat} onClick={() => tap(s.seat)}
              className={`rounded-lg border py-2 font-bold flex flex-col items-center ${isOn(s.seat) ? 'bg-[#3E8B6B] text-ivory border-[#3E8B6B]' : 'bg-paper border-line'}`}>
              {s.seat}
              <span className="text-[10px] font-normal opacity-80">{isOn(s.seat) ? `√ ${by(s.seat) ?? me}` : ''}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-paper border border-line rounded-xl p-4 space-y-3">
        <h3 className="font-bold">🎫 協助核銷實體使用卡</h3>
        <select value={target ?? ''} onChange={(e) => setTarget(e.target.value ? Number(e.target.value) : null)}
          className="border border-line rounded-lg px-3 py-2 bg-ivory w-full">
          <option value="">選擇同學座號</option>
          {students.filter((s) => s.seat !== seat).map((s) => (
            <option key={s.seat} value={s.seat}>{s.seat} 號 {s.name}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-sm">
          使用時間
          <HoldButton onStep={() => setMinutes((m) => Math.max(1, m - 1))}>−</HoldButton>
          <span className="w-14 text-center text-lg font-bold">{minutes} 分</span>
          <HoldButton onStep={() => setMinutes((m) => Math.min(240, m + 1))}>＋</HoldButton>
        </div>
        {target !== null && cards.length === 0 && <p className="text-sm text-ink/60">這位同學沒有可核銷的卡片</p>}
        {cards.map((c) => (
          <div key={c.uid} className="flex items-center justify-between bg-ivory border rounded-lg px-3 py-2"
            style={{ borderColor: RARITY_COLOR[c.rarity] }}>
            <span className="flex items-center gap-2"><Sprite src="items/card.png" scale={2} />{c.name}</span>
            <Button className="text-sm" onClick={() => target !== null && run(() => redeemCard(classId, target, c.uid, operator, minutes), `核銷完成，大白板開始倒數 ${minutes} 分鐘`)}>
              核銷
            </Button>
          </div>
        ))}
      </section>
      <Toast msg={msg} />
    </div>
  );
}
