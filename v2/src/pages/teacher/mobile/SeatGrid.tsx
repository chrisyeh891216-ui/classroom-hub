import type { Student } from '../../../types';

interface Props {
  students: Student[];
  isOn: (s: Student) => boolean;
  label: (s: Student) => string | undefined;
  onColor: string;
  disabled?: boolean;
  onTap: (s: Student) => void;
}

/** 5 欄座號方塊：大號碼＋下方小字 */
export default function SeatGrid({ students, isOn, label, onColor, disabled, onTap }: Props) {
  return (
    <div className={`grid grid-cols-5 gap-2.5 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      {students.map((s) => {
        const on = isOn(s);
        return (
          <button key={s.seat} onClick={() => onTap(s)}
            className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center active:scale-95 transition ${on ? `${onColor} text-ivory` : 'bg-ivory border-line text-ink'}`}>
            <span className="text-3xl font-bold leading-none">{s.seat}</span>
            <span className="text-xs truncate w-full text-center px-0.5 mt-1 opacity-80">{label(s)}</span>
          </button>
        );
      })}
    </div>
  );
}
