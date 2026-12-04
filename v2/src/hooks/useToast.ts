import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast() {
  const [msg, setMsg] = useState('');
  const timer = useRef<number>();
  const show = useCallback((m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(''), 2400);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const run = useCallback(
    async (fn: () => Promise<unknown>, ok?: string) => {
      try {
        await fn();
        if (ok) show(ok);
      } catch (e) {
        show(e instanceof Error ? e.message : '操作失敗');
      }
    },
    [show],
  );
  return { msg, show, run };
}
