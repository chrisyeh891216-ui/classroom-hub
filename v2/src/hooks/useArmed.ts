import { useEffect, useState } from 'react';

/** 「按一次變確認、3 秒內再按才執行」的防誤觸開關，大白板的全班加分與全班抽獎共用 */
export function useArmed(timeout = 3000) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), timeout);
    return () => window.clearTimeout(t);
  }, [armed, timeout]);
  return [armed, setArmed] as const;
}
