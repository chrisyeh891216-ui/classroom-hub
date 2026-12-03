import { QRCodeSVG } from 'qrcode.react';
import { EMPTY_BOARD_STATE } from '../../types';
import { useEffect, useRef } from 'react';
import { settleFish } from '../../services/fishService';
import FishTank from './FishTank';
import { useBoardClass } from './useBoardClass';

/** 教室大白板：大字顯示訂正、缺交座號與公告，並提供老師遙控 QR code */
export default function BoardDisplay({ code }: { code: string | null }) {
  const { cls, students, error } = useBoardClass(code);
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current || students.length === 0) return;
    settled.current = true;
    settleFish(students);
  }, [students]);
  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls) return <p className="p-6 text-center text-slate-500">載入中…</p>;
  const state = { ...EMPTY_BOARD_STATE, ...cls.boardState };
  const remoteUrl = `${location.origin}${location.pathname}?view=remote&class=${encodeURIComponent(code!)}`;

  const Panel = ({ title, seats, color }: { title: string; seats: number[]; color: string }) => (
    <section className="flex-1 rounded-3xl bg-white p-6 shadow">
      <h2 className={`text-4xl font-black mb-4 ${color}`}>{title}</h2>
      <div className="flex flex-wrap gap-4">
        {seats.length === 0 ? <span className="text-3xl text-stone-400">全部完成 🎉</span> :
          seats.map((n) => <span key={n} className={`text-7xl font-black ${color}`}>{n}</span>)}
      </div>
    </section>
  );

  return (
    <div className="min-h-screen p-6 flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <h1 className="text-4xl font-black">{cls.className}</h1>
        <a href={`?view=check&class=${encodeURIComponent(code!)}`} className="rounded-2xl border border-stone-400 px-6 py-3 text-2xl">每日檢核</a>
      </header>
      {state.announcement && <div className="rounded-3xl bg-yellow-200 p-6 text-5xl font-bold">📢 {state.announcement}</div>}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-h-96 lg:col-span-2 flex"><FishTank students={students} code={code!} feedEvent={cls.feedEvent} /></div>
        <div className="flex flex-col gap-6">
          <Panel title="要訂正" seats={state.correction} color="text-rose-600" />
          <Panel title="缺交" seats={state.missing} color="text-amber-600" />
          <div className="flex h-56 gap-4">
            <div className="flex flex-1 flex-col items-center justify-center gap-2 border border-stone-300 bg-white">
              <QRCodeSVG value={remoteUrl.replace('view=remote', 'view=tablet')} size={150} />
              <span className="text-lg">診斷練習</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
