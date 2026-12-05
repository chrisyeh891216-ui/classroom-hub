import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useClassInfo, useStudents } from '../../hooks/useLive';
import ClassStatus from '../../components/ClassStatus';
import FishStatusCard from '../../components/FishStatusCard';
import { Button, Card, Modal } from '../../components/ui';
import { todayStr } from '../../services/fishEngine';
import type { Student } from '../../types';
import CountdownTimer from './CountdownTimer';
import CatchMachine from './CatchMachine';
import LotteryMachine from '../student/LotteryMachine';
import FishTank from './FishTank';
import LiveStage from './LiveStage';

export default function BoardPage() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId);
  const students = useStudents(classId);
  const [picked, setPicked] = useState<Student | null>(null);
  const [highlight, setHighlight] = useState<number[]>([]);
  const onHighlight = useCallback((s: number[]) => setHighlight(s), []);
  const [chase, setChase] = useState<number[]>([]);
  const onChase = useCallback((s: number[]) => setChase(s), []);

  if (!info) return <ClassStatus missing={missing} />;

  const items = info.corrections ?? [];
  const studentUrl = `${window.location.origin}${window.location.pathname}#/student/${encodeURIComponent(classId)}`;
  const nameOf = (seat: number) => students.find((s) => s.seat === seat)?.name ?? '';
  const live = picked ? students.find((s) => s.seat === picked.seat) ?? picked : null;

  return (
    <div className="min-h-screen p-4 flex flex-col gap-4">
      <header className="no-print flex items-center gap-4 bg-ivory border border-line rounded-2xl px-5 py-3">
        <div className="font-bold text-xl whitespace-nowrap">{info.name}</div>
        <div className="flex-1 text-lg text-earth truncate">📜 {info.announcement}</div>
      </header>

      <div className="flex-1 grid grid-cols-[1fr_300px] gap-4">
        <div className="relative no-print">
          <FishTank students={students} highlight={highlight} chase={chase} onPick={setPicked} />
          <LiveStage event={info.liveEvent} students={students} onHighlight={onHighlight} onChase={onChase} />
        </div>

        <aside className="flex flex-col gap-4">
          <Card className="p-5 print-area">
            <div className="print-only text-lg font-bold mb-2">{info.name}・{todayStr()} 要訂正名單</div>
            <div className="flex justify-between items-start">
              <h2 className="text-3xl font-bold text-[#8C6A5B]">要訂正</h2>
              <Button variant="secondary" className="no-print text-xs px-2 py-1" onClick={() => window.print()}>列印</Button>
            </div>
            {items.length === 0 ? (
              <p className="text-2xl text-ink/40 mt-3">全部完成 🎉</p>
            ) : (
              <div className="space-y-3 mt-3 max-h-[40vh] overflow-auto">
                {items.map((x) => (
                  <div key={x.id}>
                    <div className="font-bold text-[#8C6A5B]">{x.title}</div>
                    <ul className="grid grid-cols-4 gap-1.5 mt-1">
                      {x.pending.map((seat) => (
                        <li key={seat} className="bg-paper border border-line rounded-lg text-center py-1">
                          <div className="text-xl font-bold leading-none">{seat}</div>
                          <div className="text-[10px] text-ink/60 truncate">{nameOf(seat)}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-2 gap-3 no-print">
            <Card className="p-2"><CatchMachine classId={classId} students={students} /></Card>
            <Card className="p-2"><CountdownTimer /></Card>
          </div>

          <Card className="p-4 no-print text-center">
            <div className="bg-white inline-block p-3 rounded-lg border border-line">
              <QRCodeSVG value={studentUrl} size={170} fgColor="#3E3A35" />
            </div>
            <p className="mt-2 text-lg">診斷練習</p>
          </Card>
        </aside>
      </div>

      <Modal open={!!live} onClose={() => setPicked(null)} title="我的魚・狀態與抽卡">
        {live && (
          <div className="space-y-5">
            <FishStatusCard s={live} />
            <LotteryMachine classId={classId} s={live} info={info} />
          </div>
        )}
      </Modal>
    </div>
  );
}
