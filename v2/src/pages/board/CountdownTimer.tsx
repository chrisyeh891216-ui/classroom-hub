import { useEffect, useRef, useState } from 'react';

const TOTAL = 180;

function beep() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  [0, 0.35, 0.7].forEach((t) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.25, ctx.currentTime + t);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
    osc.start(ctx.currentTime + t);
    osc.stop(ctx.currentTime + t + 0.3);
  });
  window.setTimeout(() => ctx.close(), 1500);
}

/** 純前端 3 分鐘計時器（不寫入 Firestore） */
export default function CountdownTimer() {
  const [left, setLeft] = useState(TOTAL);
  const [running, setRunning] = useState(false);
  const tick = useRef<number>();

  useEffect(() => {
    if (!running) return;
    tick.current = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setRunning(false);
          beep();
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(tick.current);
  }, [running]);

  const toggle = () => {
    if (left === 0) {
      setLeft(TOTAL);
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const tone =
    left <= 10 && left > 0 && running
      ? 'bg-[#A0584A] text-ivory blink'
      : left <= 30 && running
        ? 'bg-[#D4B45C] text-ink'
        : left === 0
          ? 'bg-[#A0584A] text-ivory'
          : 'bg-ivory text-ink';

  return (
    <div className="flex flex-col items-center gap-2 h-full justify-center">
      <button onClick={toggle} title={running ? '暫停' : '開始'}
        className={`w-full py-3 rounded-xl border border-line text-3xl font-bold tabular-nums ${tone}`}>
        {mm}:{ss}
      </button>
      <div className="flex items-center gap-2 text-sm text-ink/60">
        <span>{running ? '點一下暫停' : left === 0 ? '時間到！' : '點一下開始'}</span>
        <button onClick={() => { setRunning(false); setLeft(TOTAL); }} title="重設"
          className="w-8 h-8 rounded-lg border border-line bg-soft text-lg">↺</button>
      </div>
    </div>
  );
}
