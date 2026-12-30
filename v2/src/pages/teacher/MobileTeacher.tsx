import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ROLES, roleOf } from '../../constants';
import ClassStatus from '../../components/ClassStatus';
import { dayLabel } from '../../components/ContactBookEditor';
import Icon, { type IconName } from '../../components/Icon';
import QuestionExcelPanel from '../../components/QuestionExcelPanel';
import { Button, Modal, Toast } from '../../components/ui';
import { useClassInfo, useDailyCheck, useLobbySync, useNamedStudents } from '../../hooks/useLive';
import { useToast } from '../../hooks/useToast';
import { pendingCount } from '../../services/checkService';
import { saveRoster, triggerCatch, updateClass } from '../../services/classService';
import { adjust, setRole } from '../../services/studentService';
import { todayStr } from '../../services/fishEngine';
import type { CheckField, ClassInfo, Student } from '../../types';
import MobileToolsPanel from './MobileToolsPanel';
import CorrectionMode from './mobile/CorrectionMode';
import DailyTaskMode from './mobile/DailyTaskMode';
import SeatGrid from './mobile/SeatGrid';
import TodayPage from './mobile/TodayPage';

type Mode = 'task' | 'perform' | 'checker' | 'correction' | 'plus' | 'minus' | 'role' | 'pin' | 'bank';

type Tab = 'today' | 'more';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: '今天', icon: 'school' },
  { id: 'more', label: '更多功能', icon: 'phone' },
];

const GRID: { id: Mode | 'catch'; label: string }[] = [
  { id: 'task', label: '每日任務' },
  { id: 'perform', label: '課堂表現' },
  { id: 'checker', label: '檢核員' },
  { id: 'correction', label: '訂正' },
  { id: 'catch', label: '捕魚抽問' },
  { id: 'plus', label: '個人 +1' },
  { id: 'minus', label: '個人 −1' },
  { id: 'role', label: '幹部' },
  { id: 'pin', label: '重設密碼' },
  { id: 'bank', label: '題庫' },
];

/** 科任班只留上課用的功能：沒有每日任務、檢核員、訂正、幹部 */
const HOMEROOM_ONLY: (Mode | 'catch')[] = ['task', 'checker', 'correction', 'role'];

/** 各模式選取色（沿用原版配色） */
const ACTIVE: Record<Mode, string> = {
  task: 'bg-[#3E8B6B] border-[#3E8B6B]',
  perform: 'bg-[#3E8B6B] border-[#3E8B6B]',
  checker: 'bg-earth border-earth',
  correction: 'bg-[#A0786A] border-[#A0786A]',
  plus: 'bg-[#6E7B63] border-[#6E7B63]',
  minus: 'bg-[#7A7570] border-[#7A7570]',
  role: 'bg-[#3E8B6B] border-[#3E8B6B]',
  pin: 'bg-earth border-earth',
  bank: 'bg-[#6E7B63] border-[#6E7B63]',
};

export default function MobileTeacher() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId, true);
  if (!info) return <ClassStatus missing={missing} />;
  return (
    <MobileBody classId={classId} info={info} />
  );
}

function MobileBody({ classId, info }: { classId: string; info: ClassInfo }) {
  const students = useNamedStudents(classId);
  useLobbySync(classId, students);
  const check = useDailyCheck(classId);
  const { msg, show, run } = useToast();
  const subject = info.mode === 'subject';
  const grid = GRID.filter((g) => (subject ? !HOMEROOM_ONLY.includes(g.id) : g.id !== 'perform'));
  const [mode, setMode] = useState<Mode>(subject ? 'perform' : 'task');
  // 科任班沒有作業、訂正、聯絡簿，所以沒有「今天」
  const [tab, setTab] = useState<Tab>(subject ? 'more' : 'today');
  const [taskField, setTaskField] = useState<CheckField>('homework');
  const [undo, setUndo] = useState<{ seat: number; delta: number; health?: number } | null>(null);
  const [editing, setEditing] = useState<Student | null>(null);
  const [newPin, setNewPin] = useState('');

  const tapGrid = (id: Mode | 'catch') => {
    if (id === 'catch') return run(() => triggerCatch(classId, students), '已在大白板降下漁網');
    setMode(id);
    setTaskField('homework');
    setUndo(null);
  };

  const checkCorrections = () => {
    setMode('task');
    setTaskField('correction');
    setTab('more');
    window.scrollTo(0, 0);
  };

  const tapSeat = (s: Student) => {
    if (mode === 'checker') {
      const has = info.checkers.includes(s.seat);
      if (!has && info.checkers.length >= 2) return show('檢核員最多 2 位');
      const checkers = has ? info.checkers.filter((x) => x !== s.seat) : [...info.checkers, s.seat];
      return run(() => updateClass(classId, { checkers }));
    }
    if (mode === 'perform') {
      setUndo({ seat: s.seat, delta: 1, health: 1 });
      return run(() => adjust(classId, s.seat, { points: 1, health: 1 }, 'perform', '課堂表現 +1', 'teacher'), `${s.seat} 號表現 +1`);
    }
    if (mode === 'plus' || mode === 'minus') {
      const d = mode === 'plus' ? 1 : -1;
      setUndo({ seat: s.seat, delta: d });
      return run(() => adjust(classId, s.seat, { points: d }, 'manual', `個人 ${d > 0 ? '+1' : '-1'}`, 'teacher'), `${s.seat} 號 ${d > 0 ? '+1' : '-1'}`);
    }
    setEditing(s);
    setNewPin('');
  };

  const doUndo = () => {
    if (!undo) return;
    const u = undo;
    setUndo(null);
    run(() => adjust(classId, u.seat, { points: -u.delta, health: -(u.health ?? 0) }, 'undo', '復原上一筆', 'teacher'), `已復原 ${u.seat} 號`);
  };

  const isOn = (s: Student) => (mode === 'checker' ? info.checkers.includes(s.seat) : mode === 'role' ? roleOf(s.roleId).bonus > 0 : false);
  const label = (s: Student) =>
    mode === 'role' && roleOf(s.roleId).bonus > 0 ? roleOf(s.roleId).name
    : mode === 'checker' && info.checkers.includes(s.seat) ? '檢核員'
    : mode === 'plus' || mode === 'minus' ? `${s.name}・${s.currentPoints}`
    : mode === 'perform' ? `${s.name}・表現 ${s.dailyHealth}`
    : s.name;

  return (
    <div className="min-h-screen p-4 max-w-md mx-auto safe-bottom">
      {/* 切到「更多功能」時只是藏起來，寫到一半的聯絡簿不會不見 */}
      {!subject && (
        <div hidden={tab !== 'today'}>
          <header className="flex items-center justify-between mb-3">
            <h1 className="font-bold text-2xl text-ink/90">{info.name}・今天</h1>
            <span className="text-ink/50 shrink-0">{dayLabel(todayStr())}</span>
          </header>
          <TodayPage classId={classId} info={info} students={students} check={check} run={run} onCheckCorrections={checkCorrections} />
        </div>
      )}
      {tab === 'more' && (
        <>
          <header className="flex items-center justify-between mb-3">
            <h1 className="font-bold text-2xl text-ink/90">{info.name}・教師後台</h1>
            <Link to={`/teacher/admin/${encodeURIComponent(classId)}`} className="text-ink/50 underline shrink-0">完整管理</Link>
          </header>

          <p className="text-ink/50 mb-2">功能</p>
          <div className="grid grid-cols-3 gap-3">
            {grid.map((g) => (
              <button key={g.id} onClick={() => tapGrid(g.id)}
                className={`rounded-xl border-2 py-4 text-lg font-bold press ${mode === g.id ? `${ACTIVE[g.id as Mode]} text-ivory` : 'bg-ivory border-line text-ink'}`}>
                {g.label}{g.id === 'correction' && `（${pendingCount(info.corrections)}）`}
              </button>
            ))}
          </div>

          <MobileToolsPanel classId={classId} info={info} students={students} run={run} />

          <div className="mt-4">
            {mode === 'task' && <DailyTaskMode classId={classId} students={students} check={check} initialField={taskField} run={run} />}
            {mode === 'correction' && <CorrectionMode classId={classId} info={info} students={students} run={run} />}
            {mode === 'bank' && <QuestionExcelPanel ownerUid={info.ownerUid} run={run} show={show} />}
            {!['task', 'correction', 'bank'].includes(mode) && (
              <>
                {mode === 'perform' && <p className="text-sm text-ink/60 mb-2">點座號＝這節課表現好：積分 +1、今天的健康 +1（每天午夜歸零）。</p>}
                {undo && (mode === 'plus' || mode === 'minus' || mode === 'perform') && (
                  <div className="flex justify-end mb-3">
                    <Button variant="secondary" onClick={doUndo}>↩ 復原上一筆</Button>
                  </div>
                )}
                {mode === 'checker' && <p className="text-sm text-ink/60 mb-2">點座號指派檢核員（{info.checkers.length}/2）</p>}
                <SeatGrid students={students} isOn={isOn} label={label} onColor={ACTIVE[mode]} onTap={tapSeat} />
              </>
            )}
          </div>
        </>
      )}

      {!subject && (
        <nav className="fixed inset-x-0 bottom-0 z-40 bg-ivory border-t border-line pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-md mx-auto grid grid-cols-2">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`py-2 flex flex-col items-center gap-0.5 press ${tab === t.id ? 'text-earth font-bold' : 'text-ink/60'}`}>
                <Icon name={t.icon} scale={2} />{t.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`${editing?.seat ?? ''} 號 ${editing?.name ?? ''}`}>
        {editing && mode === 'role' && (
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map((r) => (
              <Button key={r.id} variant={editing.roleId === r.id ? 'primary' : 'secondary'}
                onClick={() => run(() => setRole(classId, editing.seat, r.id), `已設為${r.name}，法具已放進背包`).then(() => setEditing(null))}>
                {r.name}{r.bonus ? ` +${r.bonus}` : ''}
              </Button>
            ))}
          </div>
        )}
        {editing && mode === 'pin' && (
          <div className="space-y-3">
            <input value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric" placeholder="新的 4 位數 PIN"
              className="w-full border border-line rounded-lg px-3 py-2 bg-paper text-center text-xl tracking-widest" />
            <Button className="w-full" disabled={newPin.length !== 4}
              onClick={() => run(() => saveRoster(classId, {}, { [editing.seat]: newPin }), 'PIN 已重設').then(() => setEditing(null))}>
              確認重設
            </Button>
          </div>
        )}
      </Modal>
      <Toast msg={msg} />
    </div>
  );
}
