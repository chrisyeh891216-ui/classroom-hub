import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { getDoc } from 'firebase/firestore';
import { useClassInfo, useStudent } from '../../hooks/useLive';
import ClassStatus from '../../components/ClassStatus';
import Sprite from '../../components/Sprite';
import { Button, Card, Modal } from '../../components/ui';
import { studentRef } from '../../services/refs';
import type { Student } from '../../types';
import FishCenter from './FishCenter';
import LotteryMachine from './LotteryMachine';
import Backpack from './Backpack';
import QuizZone from './QuizZone';
import CheckerDesk from './CheckerDesk';
import EggPicker from './EggPicker';

const sessKey = (c: string) => `hub-student-${c}`;

type Tab = 'fish' | 'lottery' | 'backpack' | 'quiz' | 'checker';

export default function StudentPage() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId);
  const [seat, setSeat] = useState<number | null>(() => {
    const v = sessionStorage.getItem(sessKey(classId));
    return v ? Number(v) : null;
  });
  const student = useStudent(classId, seat);
  const [choosing, setChoosing] = useState<number | null>(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<Tab>('fish');

  if (!info) return <ClassStatus missing={missing} />;

  const login = async (e: FormEvent) => {
    e.preventDefault();
    if (choosing === null) return;
    const input = pin.trim();
    const snap = await getDoc(studentRef(classId, choosing));
    const s = snap.data() as Student | undefined;
    if (!input || !s || s.pin !== input) {
      setErr('密碼錯誤');
      setPin('');
      return;
    }
    sessionStorage.setItem(sessKey(classId), String(choosing));
    setSeat(choosing);
    setChoosing(null);
    setPin('');
  };

  const logout = () => {
    sessionStorage.removeItem(sessKey(classId));
    setSeat(null);
    setTab('fish');
  };

  if (seat === null || !student) {
    return (
      <div className="min-h-screen p-4">
        <h1 className="text-2xl font-bold text-center mt-4">{info.name}・選擇你的座號</h1>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 max-w-3xl mx-auto mt-6">
          {info.roster.map((r) => (
            <button key={r.seat} onClick={() => { setChoosing(r.seat); setErr(''); }}
              className="bg-ivory border border-line rounded-xl p-2 flex flex-col items-center hover:border-earth">
              <Sprite src="fish/fry.png" w={16} h={12} scale={3} />
              <span className="font-bold mt-1">{r.seat}</span>
              <span className="text-xs text-ink/60 truncate w-full text-center">{r.name}</span>
            </button>
          ))}
        </div>
        <Modal open={choosing !== null} onClose={() => setChoosing(null)} title={`${choosing ?? ''} 號・輸入 PIN 碼`}>
          <form onSubmit={login} className="space-y-3">
            <input value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(''); }}
              inputMode="numeric" type="password" autoFocus placeholder="4 位數 PIN"
              className="w-full border border-line rounded-lg px-3 py-3 text-center text-2xl tracking-[0.5em] bg-paper" />
            {err && <p className="text-sm text-[#A0584A] font-semibold">{err}</p>}
            <Button type="submit" className="w-full" disabled={pin.length !== 4}>進入我的魚缸</Button>
          </form>
        </Modal>
      </div>
    );
  }

  if (!student.fishColor) {
    return (
      <div className="min-h-screen p-4 max-w-3xl mx-auto">
        <header className="flex items-center justify-between mb-3">
          <div className="font-bold text-lg">{student.seat} 號 {student.name}</div>
          <Button variant="secondary" onClick={logout}>登出</Button>
        </header>
        <Card className="p-4"><EggPicker classId={classId} s={student} /></Card>
      </div>
    );
  }

  const isChecker = info.checkers.includes(seat);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'fish', label: '🐟 養成' },
    { id: 'lottery', label: '🎰 抽獎' },
    { id: 'backpack', label: '🎒 背包' },
    { id: 'quiz', label: '📝 練習' },
    ...(isChecker ? [{ id: 'checker' as Tab, label: '✅ 檢核員' }] : []),
  ];

  return (
    <div className="min-h-screen p-4 max-w-3xl mx-auto safe-bottom">
      <header className="flex items-center justify-between mb-3">
        <div className="font-bold text-lg">{student.seat} 號 {student.name}</div>
        <Button variant="secondary" onClick={logout}>登出</Button>
      </header>
      <nav className="flex gap-2 mb-4 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full border whitespace-nowrap ${tab === t.id ? 'bg-earth text-ivory border-earth' : 'bg-ivory border-line'}`}>
            {t.label}
          </button>
        ))}
      </nav>
      <Card className="p-4">
        {tab === 'fish' && <FishCenter classId={classId} s={student} />}
        {tab === 'lottery' && <LotteryMachine classId={classId} s={student} info={info} />}
        {tab === 'backpack' && <Backpack classId={classId} s={student} />}
        {tab === 'quiz' && <QuizZone classId={classId} ownerUid={info.ownerUid} s={student} grade={info.grade ?? 5} />}
        {tab === 'checker' && isChecker && <CheckerDesk classId={classId} seat={seat} />}
      </Card>
    </div>
  );
}
