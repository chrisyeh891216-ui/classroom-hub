import { useRef, type ReactNode } from 'react';

interface Props {
  onStep: () => void;
  children: ReactNode;
  className?: string;
  title?: string;
}

/** 點一下走一步；按住不放會連續增減（像 iPhone 的長按 ＋／－） */
export default function HoldButton({ onStep, children, className = '', title }: Props) {
  const timer = useRef<number>();
  const stop = () => {
    window.clearTimeout(timer.current);
    window.clearInterval(timer.current);
  };
  const start = () => {
    onStep();
    timer.current = window.setTimeout(() => {
      timer.current = window.setInterval(onStep, 110);
    }, 400);
  };
  return (
    <button type="button" title={title} onPointerDown={(e) => { e.stopPropagation(); start(); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      className={`select-none touch-none w-9 h-9 rounded-lg border border-line bg-soft text-lg font-bold active:scale-95 ${className}`}>
      {children}
    </button>
  );
}
