import { useState } from 'react';
import { CHECK_LABEL } from '../../../constants';
import { toggleCheck } from '../../../services/checkService';
import type { CheckField, DailyCheck, Student } from '../../../types';
import SeatGrid from './SeatGrid';

interface Props {
  classId: string;
  students: Student[];
  check: DailyCheck;
  /** 打開時先看哪一項 */
  initialField: CheckField;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
}

const FIELDS: CheckField[] = ['homework', 'correction', 'exercise'];

/** 每日任務：作業／訂正／運動，各自打勾 = 當日健康 +1；格子顯示是誰勾的 */
export default function DailyTaskMode({ classId, students, check, initialField, run }: Props) {
  const [field, setField] = useState<CheckField>(initialField);
  const [optimistic, setOptimistic] = useState<Record<string, string | null>>({});

  const by = (seat: number): string | undefined => {
    const key = `${field}-${seat}`;
    return key in optimistic ? optimistic[key] ?? undefined : check[field][seat];
  };

  const tap = (s: Student) => {
    const key = `${field}-${s.seat}`;
    const next = !by(s.seat);
    setOptimistic((o) => ({ ...o, [key]: next ? '老師' : null }));
    run(() => toggleCheck(classId, field, s.seat, next, '老師')).finally(() =>
      setOptimistic((o) => {
        const c = { ...o };
        delete c[key];
        return c;
      }),
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        {FIELDS.map((f) => (
          <button key={f} onClick={() => setField(f)}
            className={`rounded-xl border-2 py-3 text-lg ${field === f ? 'bg-ink text-ivory border-ink' : 'bg-ivory border-line'}`}>
            {CHECK_LABEL[f]}
          </button>
        ))}
      </div>
      <SeatGrid students={students} onColor="bg-[#3E8B6B] border-[#3E8B6B]"
        isOn={(s) => !!by(s.seat)} label={(s) => (by(s.seat) ? `√ ${by(s.seat)}` : s.name)} onTap={tap} />
      <p className="text-sm text-ink/50">格子下方顯示是誰勾的；再點一次即可撤銷。</p>
    </div>
  );
}
