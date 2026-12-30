import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-ivory border border-line rounded-xl shadow-sm ${className}`}>{children}</div>;
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-earth text-ivory hover:brightness-110',
  secondary: 'bg-soft text-ink hover:bg-line',
  ghost: 'bg-transparent text-earth hover:bg-soft',
  danger: 'bg-[#A0584A] text-ivory hover:brightness-110',
};

export function Button({
  variant = 'primary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={`press px-3 py-2 rounded-lg font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${VARIANT[variant]} ${className}`}
    />
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="backdrop-in fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="panel-in bg-ivory border border-line rounded-2xl w-full max-w-md max-h-[90vh] overflow-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-5 py-3 border-b border-line">
          <h3 className="font-bold text-lg text-ink">{title}</h3>
          <button className="text-earth text-xl leading-none" onClick={onClose} aria-label="關閉">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Bar({ pct, color = '#8C7355', label }: { pct: number; color?: string; label?: string }) {
  return (
    <div>
      {label && <div className="text-xs text-ink/70 mb-1">{label}</div>}
      <div className="h-2.5 bg-soft rounded-full overflow-hidden">
        <div className="h-full w-full rounded-full origin-left"
          style={{ transform: `scaleX(${Math.max(0, Math.min(100, pct)) / 100})`, background: color, transition: 'transform 300ms var(--ease-out)' }} />
      </div>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="bg-paper border border-line rounded-lg px-3 py-2">
      <div className="text-xs text-ink/60">{label}</div>
      <div className="text-lg font-bold text-ink">{value}</div>
    </div>
  );
}

export function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div key={msg} className="toast-in pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-6 z-50 bg-ink text-ivory px-4 py-2 rounded-full shadow-lg text-sm"
      role="status">
      {msg}
    </div>
  );
}
