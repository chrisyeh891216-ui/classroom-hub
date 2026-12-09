import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useClassInfo, useDailyCheck, useLobbySync, useNamedStudents } from '../../hooks/useLive';
import ClassStatus from '../../components/ClassStatus';
import { Modal } from '../../components/ui';
import type { Student } from '../../types';
import ActiveCards from './ActiveCards';
import CatchMachine from './CatchMachine';
import ClassBonus from './ClassBonus';
import ClassDraw from './ClassDraw';
import FullscreenButton from './FullscreenButton';
import Corrections from './Corrections';
import CountdownTimer from './CountdownTimer';
import FishPanel from './FishPanel';
import FishTank from './FishTank';
import LiveStage from './LiveStage';
import WidgetBoard, { type Widget } from './WidgetBoard';
import Icon from '../../components/Icon';

export default function BoardPage() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId, true);
  const students = useNamedStudents(classId);
  useLobbySync(classId, students);
  const check = useDailyCheck(classId);
  const [picked, setPicked] = useState<Student | null>(null);
  const [highlight, setHighlight] = useState<number[]>([]);
  const onHighlight = useCallback((s: number[]) => setHighlight(s), []);

  if (!info) return <ClassStatus missing={missing} />;

  const studentUrl = `${window.location.origin}${window.location.pathname}#/student/${encodeURIComponent(classId)}`;
  const live = picked ? students.find((s) => s.seat === picked.seat) ?? picked : null;

  const subject = info.mode === 'subject';
  const widgets: Widget[] = [
    // 科任班沒有訂正名單
    ...(subject ? [] : [{ id: 'corrections', title: '要訂正', node: <Corrections info={info} /> }]),
    { id: 'cards', title: '使用中的卡片', node: <ActiveCards classId={classId} cards={info.activeCards} /> },
    { id: 'bonus', title: '全班加分', node: <ClassBonus classId={classId} seats={info.seats} /> },
    { id: 'classDraw', title: '全班抽獎', node: <ClassDraw classId={classId} info={info} students={students} /> },
    { id: 'catch', title: '捕魚機', half: true, node: <CatchMachine classId={classId} students={students} /> },
    { id: 'timer', title: '倒數計時', half: true, node: <CountdownTimer /> },
    {
      id: 'qr',
      title: '診斷練習 QR',
      node: (
        <div className="text-center">
          <div className="bg-white inline-block p-3 rounded-lg border border-line">
            <QRCodeSVG value={studentUrl} size={150} fgColor="#3E3A35" />
          </div>
          <p className="mt-2 text-lg">診斷練習</p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen p-4 flex flex-col gap-4">
      <header className="no-print flex items-center gap-4 bg-ivory border border-line rounded-2xl px-5 py-3">
        <div className="font-bold text-xl whitespace-nowrap">{info.name}</div>
        <div className="flex-1 text-lg text-earth truncate flex items-center gap-2"><Icon name="announcement" />{info.announcement}</div>
        <FullscreenButton />
      </header>

      <div className="flex-1 grid grid-cols-[minmax(0,1fr)_minmax(320px,30%)] gap-4">
        <div className="relative no-print">
          <FishTank students={students} check={check} subject={subject} highlight={highlight} feed={info.liveEvent?.type === 'feed' ? info.liveEvent : null} onPick={setPicked} />
          <LiveStage event={info.liveEvent} students={students} onHighlight={onHighlight} />
        </div>
        <aside>
          <WidgetBoard widgets={widgets} />
        </aside>
      </div>

      <Modal open={!!live} onClose={() => setPicked(null)} title="我的魚">
        {live && <FishPanel classId={classId} s={live} />}
      </Modal>
    </div>
  );
}
