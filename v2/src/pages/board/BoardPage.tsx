import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useClassInfo, useDailyCheck, useLobbySync, useNamedStudents } from '../../hooks/useLive';
import ClassStatus from '../../components/ClassStatus';
import { Modal } from '../../components/ui';
import { updateClass } from '../../services/classService';
import type { BoardLayout, ClassInfo, DailyCheck, Student } from '../../types';
import ActiveCards from './ActiveCards';
import CatchMachine from './CatchMachine';
import ClassBonus from './ClassBonus';
import ClassDraw from './ClassDraw';
import ContactBook from './ContactBook';
import FullscreenButton from './FullscreenButton';
import Corrections from './Corrections';
import CountdownTimer from './CountdownTimer';
import FishPanel from './FishPanel';
import FishTank from './FishTank';
import LiveStage from './LiveStage';
import WidgetBoard, { type Widget } from './WidgetBoard';
import { resolveBoard, SIDE_MAX, SIDE_MIN } from './boardLayout';
import Icon from '../../components/Icon';

export default function BoardPage() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId, true);
  const students = useNamedStudents(classId);
  useLobbySync(classId, students);
  const check = useDailyCheck(classId);

  if (!info) return <ClassStatus missing={missing} />;
  return <Board classId={classId} info={info} students={students} check={check} />;
}

function Board({ classId, info, students, check }: { classId: string; info: ClassInfo; students: Student[]; check: DailyCheck }) {
  const [picked, setPicked] = useState<Student | null>(null);
  const [highlight, setHighlight] = useState<number[]>([]);
  const onHighlight = useCallback((s: number[]) => setHighlight(s), []);
  const [editing, setEditing] = useState(false);

  const studentUrl = `${window.location.origin}${window.location.pathname}#/student/${encodeURIComponent(classId)}`;
  const live = picked ? students.find((s) => s.seat === picked.seat) ?? picked : null;

  const subject = info.mode === 'subject';
  const widgets: Widget[] = [
    // 科任班沒有訂正名單、聯絡簿
    ...(subject ? [] : [{ id: 'corrections', title: '要訂正', w: 4, h: 5, node: <Corrections info={info} /> }]),
    { id: 'cards', title: '使用中的卡片', w: 4, h: 3, node: <ActiveCards classId={classId} cards={info.activeCards} /> },
    { id: 'bonus', title: '全班加分', w: 4, h: 5, node: <ClassBonus classId={classId} seats={info.seats} /> },
    { id: 'classDraw', title: '全班抽獎', w: 4, h: 6, node: <ClassDraw classId={classId} info={info} students={students} /> },
    { id: 'catch', title: '捕魚機', w: 2, h: 6, node: <CatchMachine classId={classId} students={students} /> },
    { id: 'timer', title: '倒數計時', w: 2, h: 6, node: <CountdownTimer /> },
    {
      id: 'qr',
      title: '診斷練習 QR',
      w: 4,
      h: 8,
      node: (
        <div className="text-center">
          <div className="bg-white inline-block p-3 rounded-lg border border-line">
            <QRCodeSVG value={studentUrl} size={150} fgColor="#3E3A35" />
          </div>
          <p className="mt-2 text-lg">診斷練習</p>
        </div>
      ),
    },
    ...(subject ? [] : [{ id: 'contactBook', title: '聯絡簿', w: 4, h: 10, node: <ContactBook classId={classId} book={info.contactBook} /> }]),
  ];

  // 版面存在班級資料裡：同一個班在哪台電腦打開都一樣
  const sizes = widgets.map((w) => `${w.id}:${w.w}:${w.h}`).join(',');
  const savedKey = JSON.stringify(info.board ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const board = useMemo(() => resolveBoard(info.board, widgets), [savedKey, sizes]);
  const save = (patch: Partial<BoardLayout>) => updateClass(classId, { board: { ...board, ...patch } }).catch(() => undefined);

  // 拖拉魚缸和模組區中間的把手，調整模組區寬度；放開時才存
  const rowRef = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState(board.side);
  useEffect(() => setSide(board.side), [board.side]);
  const dragSide = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = rowRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    const at = (x: number) => Math.round(Math.min(SIDE_MAX, Math.max(SIDE_MIN, ((rect.right - x) / rect.width) * 100)));
    let last = side;
    const move = (ev: PointerEvent) => setSide((last = at(ev.clientX)));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      save({ side: last });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  return (
    <div className="min-h-screen p-4 flex flex-col gap-4">
      <header className="no-print flex items-center gap-4 bg-ivory border border-line rounded-2xl px-5 py-3">
        <div className="font-bold text-xl whitespace-nowrap">{info.name}</div>
        <div className="flex-1 text-lg text-earth truncate flex items-center gap-2"><Icon name="announcement" />{info.announcement}</div>
        <FullscreenButton />
      </header>

      <div ref={rowRef} className="flex-1 grid gap-4" style={{ gridTemplateColumns: `minmax(0,1fr) minmax(320px,${side}%)` }}>
        <div className="relative no-print">
          <FishTank students={students} check={check} subject={subject} highlight={highlight} feed={info.liveEvent?.type === 'feed' ? info.liveEvent : null} onPick={setPicked} />
          <LiveStage event={info.liveEvent} students={students} onHighlight={onHighlight} />
        </div>
        <aside className="relative">
          {editing && (
            <div onPointerDown={dragSide} role="separator" aria-label="拖拉調整模組區寬度"
              className="no-print absolute -left-4 top-0 bottom-0 w-4 cursor-col-resize touch-none flex items-center justify-center z-10">
              <div className="w-1.5 h-24 rounded-full bg-earth/60" />
            </div>
          )}
          <WidgetBoard widgets={widgets} items={board.items} editing={editing} onEdit={setEditing} onSave={(items) => save({ items })} />
        </aside>
      </div>

      <Modal open={!!live} onClose={() => setPicked(null)} title="我的魚">
        {live && <FishPanel classId={classId} s={live} />}
      </Modal>
    </div>
  );
}
