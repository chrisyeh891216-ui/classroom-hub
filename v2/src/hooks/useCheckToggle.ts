import { useState } from 'react';
import { toggleCheck } from '../services/checkService';
import type { CheckField, DailyCheck } from '../types';

/**
 * 老師點座號打勾／撤銷。點下去先記在畫面上、不等資料庫回來，
 * 連點兩下才會是「勾、撤銷」，不會變成重複加兩次分。
 */
export function useCheckToggle(classId: string, field: CheckField, check: DailyCheck, run: (fn: () => Promise<unknown>) => Promise<void>) {
  const [optimistic, setOptimistic] = useState<Record<string, string | null>>({});

  /** 這個座號是誰勾的；沒勾就是 undefined */
  const by = (seat: number): string | undefined => {
    const key = `${field}-${seat}`;
    return key in optimistic ? optimistic[key] ?? undefined : check[field][seat];
  };

  const toggle = (seat: number) => {
    const key = `${field}-${seat}`;
    const next = !by(seat);
    setOptimistic((o) => ({ ...o, [key]: next ? '老師' : null }));
    run(() => toggleCheck(classId, field, seat, next, '老師')).finally(() =>
      setOptimistic((o) => {
        const c = { ...o };
        delete c[key];
        return c;
      }),
    );
  };

  return { by, toggle };
}
