import { useEffect, useState } from 'react';
import HoldButton from '../../components/HoldButton';
import Icon from '../../components/Icon';
import { adjustAll } from '../../services/studentService';

const REASONS: { label: string; points: number }[] = [
  { label: '第一名', points: 3 },
  { label: '第二名', points: 2 },
  { label: '第三名', points: 1 },
  { label: '表現優良', points: 1 },
];

/** 大白板的全班加分：選事由（第一名…）、調分數，再按一次確認，避免誤觸 */
export default function ClassBonus({ classId, seats }: { classId: string; seats: number[] }) {
  const [reason, setReason] = useState(REASONS[0].label);
  const [points, setPoints] = useState(REASONS[0].points);
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState('');

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(t);
  }, [armed]);

  const pick = (r: (typeof REASONS)[number]) => {
    setReason(r.label);
    setPoints(r.points);
    setArmed(false);
  };

  const fire = async () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    await adjustAll(classId, seats, { points }, 'classBonus', `全班 +${points}：${reason}`, 'teacher');
    setDone(`${reason}！全班 +${points}`);
    window.setTimeout(() => setDone(''), 4000);
  };

  return (
    <div className="space-y-2">
      <h2 className="font-bold text-lg flex items-center gap-2"><Icon name="trophy" />全班加分</h2>
      <div className="flex flex-wrap gap-1.5">
        {REASONS.map((r) => (
          <button key={r.label} onClick={() => pick(r)}
            className={`press text-sm px-2.5 py-1 rounded-full border ${reason === r.label ? 'bg-earth text-ivory border-earth' : 'bg-paper border-line'}`}>
            {r.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <HoldButton onStep={() => setPoints((p) => Math.max(1, p - 1))} title="減 1 分">−</HoldButton>
        <span className="w-10 text-center text-xl font-bold">+{points}</span>
        <HoldButton onStep={() => setPoints((p) => Math.min(20, p + 1))} title="加 1 分">＋</HoldButton>
        <button onClick={fire}
          className={`press flex-1 py-2 rounded-lg font-bold ${armed ? 'bg-[#A0584A] text-ivory' : 'bg-[#3E8B6B] text-ivory'}`}>
          {armed ? '再按一次確認' : `全班 +${points}`}
        </button>
      </div>
      {done && <p className="reveal-in text-center font-bold text-[#3E8B6B] flex items-center justify-center gap-2"><Icon name="confetti" />{done}</p>}
    </div>
  );
}
