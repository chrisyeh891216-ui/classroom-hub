import { useEffect, useRef, useState } from 'react';
import HoldButton from '../../components/HoldButton';

const KEY = 'hub-timer-seconds';
const PRESETS = [10, 30, 60, 180];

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

function readTotal(): number {
  const v = Number(localStorage.getItem(KEY));
  return v > 0 ? v : 180;
}

/** 純前端倒數計時器：可自訂秒數（例如答不出來的懲罰），長按 ＋／－ 快速調整，不寫入 Firestore */
export default function CountdownTimer() {
  const [total, setTotal] = useState(readTotal);
  const [left, setLeft] = useState(total);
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

  const setSeconds = (n: number) => {
    const v = Math.max(5, Math.min(3600, n));
    setTotal(v);
    setLeft(v);
    localStorage.setItem(KEY, String(v));
  };

  const toggle = () => {
    if (left === 0) {
      setLeft(total);
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const tone =
    left <= 10 && left > 0 && running ? 'bg-[#A0584A] text-ivory blink'
    : left <= 30 && running ? 'bg-[#D4B45C] text-ink'
    : left === 0 ? 'bg-[#A0584A] text-ivory'
    : 'bg-ivory text-ink';
  const idle = !running && left === total;

  return (
    <div className="flex flex-col items-center gap-1.5 h-full justify-center">
      <button onClick={toggle} title={running ? '暫停' : '開始'}
        className={`w-full py-2 rounded-xl border border-line text-3xl font-bold tabular-nums ${tone}`}>
        {mm}:{ss}
      </button>
      {idle ? (
        <>
          <div className="flex items-center gap-1">
            <HoldButton onStep={() => setSeconds(readTotal() - 5)} title="減 5 秒">−</HoldButton>
            <span className="text-xs text-ink/60 w-12 text-center">±5 秒</span>
            <HoldButton onStep={() => setSeconds(readTotal() + 5)} title="加 5 秒">＋</HoldButton>
          </div>
          <div className="flex gap-1">
            {PRESETS.map((p) => (
              <button key={p} onClick={() => setSeconds(p)}
                className={`text-[11px] px-1.5 py-0.5 rounded border ${total === p ? 'bg-earth text-ivory border-earth' : 'bg-paper border-line'}`}>
                {p < 60 ? `${p}秒` : `${p / 60}分`}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2 text-sm text-ink/60">
          <span>{running ? '點一下暫停' : left === 0 ? '時間到！' : '已暫停'}</span>
          <button onClick={() => { setRunning(false); setLeft(total); }} title="重設"
            className="w-8 h-8 rounded-lg border border-line bg-soft text-lg">↺</button>
        </div>
      )}
    </div>
  );
}
