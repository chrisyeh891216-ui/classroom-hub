import { useState } from 'react';
import { CHECK_LABEL } from '../../constants';
import { Toast } from '../../components/ui';
import { useDailyCheck, useStudents } from '../../hooks/useLive';
import { useToast } from '../../hooks/useToast';
import { toggleCheck } from '../../services/checkService';
import type { CheckField } from '../../types';

/** 幹部可以幫忙勾的項目：學藝勾作業、體育勾運動（跑步） */
export const ROLE_DUTY: Record<string, CheckField> = { academic: 'homework', sports: 'exercise' };

/** 幹部工作台：跟老師一樣的座號表，但只能勾自己職務負責的那一項 */
export default function RoleDesk({ classId, seat, roleId }: { classId: string; seat: number; roleId: string }) {
  const field = ROLE_DUTY[roleId];
  const students = useStudents(classId);
  const check = useDailyCheck(classId);
  const { msg, run } = useToast();
  const [optimistic, setOptimistic] = useState<Record<number, string | null>>({});
  const me = `${seat}號`;

  const by = (n: number): string | undefined => (n in optimistic ? optimistic[n] ?? undefined : check[field][n]);
  const done = students.filter((s) => by(s.seat)).length;

  const tap = (n: number) => {
    const next = !by(n);
    setOptimistic((o) => ({ ...o, [n]: next ? me : null }));
    run(() => toggleCheck(classId, field, n, next, me)).finally(() =>
      setOptimistic((o) => {
        const c = { ...o };
        delete c[n];
        return c;
      }),
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-baseline">
        <h3 className="font-bold text-lg">今日{CHECK_LABEL[field]}檢核</h3>
        <span className="text-sm text-ink/60">已完成 {done} / {students.length}</span>
      </div>
      <div className="grid grid-cols-5 gap-2.5">
        {students.map((s) => {
          const on = !!by(s.seat);
          return (
            <button key={s.seat} onClick={() => tap(s.seat)}
              className={`press aspect-square rounded-xl border-2 flex flex-col items-center justify-center ${on ? 'bg-[#3E8B6B] border-[#3E8B6B] text-ivory' : 'bg-ivory border-line text-ink'}`}>
              <span className="text-2xl font-bold leading-none">{s.seat}</span>
              <span className="text-[10px] mt-1 opacity-80">{on ? `√ ${by(s.seat)}` : '未完成'}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-ink/50">點一下打勾（積分 +1、健康 +1），再點一次撤銷。</p>
      <Toast msg={msg} />
    </div>
  );
}
