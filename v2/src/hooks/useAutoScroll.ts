import { useEffect, useRef } from 'react';

/**
 * 內容超出高度時慢慢往下捲，捲到底停一下再回到最上面，循環播放。
 * 手指或滑鼠停在上面時暫停，方便按按鈕；系統設定「減少動態」時不自動捲，可自己捲。
 */
export function useAutoScroll<T extends HTMLElement>(speed = 18) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let last = performance.now();
    let holdUntil = last + 2000;
    let paused = false;
    let pos = el.scrollTop;
    const pause = () => { paused = true; };
    const resume = () => { paused = false; pos = el.scrollTop; holdUntil = performance.now() + 1500; };
    el.addEventListener('pointerenter', pause);
    el.addEventListener('pointerleave', resume);
    el.addEventListener('touchstart', pause, { passive: true });
    el.addEventListener('touchend', resume);
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const max = el.scrollHeight - el.clientHeight;
      if (!paused && max > 0 && now > holdUntil) {
        if (pos >= max) {
          pos = 0;
          el.scrollTo({ top: 0, behavior: 'smooth' });
          holdUntil = now + 2500;
        } else {
          pos = Math.min(max, pos + speed * dt);
          el.scrollTop = pos;
          if (pos >= max) holdUntil = now + 2000;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerenter', pause);
      el.removeEventListener('pointerleave', resume);
      el.removeEventListener('touchstart', pause);
      el.removeEventListener('touchend', resume);
    };
  }, [speed]);
  return ref;
}
