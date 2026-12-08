import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import { useClassInfo, useStudent } from '../../hooks/useLive';
import { ensureStudentAuth, signOutUser, useAuth } from '../../hooks/useAuth';
import ClassStatus from '../../components/ClassStatus';
import Sprite from '../../components/Sprite';
import { Button, Card } from '../../components/ui';
import { sessionRef } from '../../services/refs';
import type { StudentSession } from '../../types';
import FishCenter from './FishCenter';
import LotteryMachine from './LotteryMachine';
import Backpack from './Backpack';
import QuizZone from './QuizZone';
import CheckerDesk from './CheckerDesk';
import EggPicker from './EggPicker';
import RoleDesk, { ROLE_DUTY } from './RoleDesk';
import { roleOf } from '../../constants';
import Icon, { type IconName } from '../../components/Icon';

type Tab = 'fish' | 'lottery' | 'backpack' | 'quiz' | 'checker' | 'duty';

/**
 * 學生掃 QR 進來：不需 Google 帳號。選座號＋輸入 PIN 後建立登入紀錄，
 * 由資料庫規則比對老師私有名冊裡的 PIN；通過才讀得到班級與自己的魚。
 */
export default function StudentPage() {
  const { classId = '' } = useParams();
  const { user, ready } = useAuth();
  const [seat, setSeat] = useState<number | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [choosing, setChoosing] = useState<number | null>(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<Tab>('fish');

  // 重新整理時：同一台平板若已通過驗證，沿用原本的座號
  useEffect(() => {
    if (!ready) return;
    if (!user) return setRestoring(false);
    getDoc(sessionRef(user.uid))
      .then((snap) => {
        const sess = snap.data() as StudentSession | undefined;
        if (sess?.classId === classId) setSeat(Number(sess.seat));
      })
      .catch(() => undefined)
      .finally(() => setRestoring(false));
  }, [ready, user, classId]);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    if (choosing === null) return;
    try {
      const u = await ensureStudentAuth();
      const sess: StudentSession = { classId, seat: String(choosing), pin: pin.trim() };
      await setDoc(sessionRef(u.uid), sess);
      setSeat(choosing);
      setChoosing(null);
      setPin('');
    } catch {
      setErr('座號或密碼錯誤');
      setPin('');
    }
  };

  const logout = async () => {
    if (user) await deleteDoc(sessionRef(user.uid)).catch(() => undefined);
    if (user?.isAnonymous) await signOutUser();
    setSeat(null);
    setTab('fish');
  };

  if (!ready || restoring) return <div className="min-h-screen flex items-center justify-center text-ink/60">連線中…</div>;

  if (seat === null) {
    return (
      <div className="min-h-screen p-4 flex items-start justify-center">
        <Card className="w-full max-w-sm p-6 mt-10 space-y-4 text-center">
          <Sprite src="fish/fry.png" w={16} h={12} scale={5} />
          <h1 className="text-2xl font-bold">進入我的魚缸</h1>
          <form onSubmit={login} className="space-y-3">
            <input value={choosing ?? ''} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 2); setChoosing(v ? Number(v) : null); setErr(''); }}
              inputMode="numeric" placeholder="座號" autoFocus
              className="w-full border border-line rounded-lg px-3 py-3 text-center text-2xl bg-paper" />
            <input value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr(''); }}
              inputMode="numeric" type="password" placeholder="4 位數 PIN"
              className="w-full border border-line rounded-lg px-3 py-3 text-center text-2xl tracking-[0.5em] bg-paper" />
            {err && <p className="text-sm text-[#A0584A] font-semibold">{err}</p>}
            <Button type="submit" className="w-full" disabled={!choosing || pin.length !== 4}>進入</Button>
          </form>
        </Card>
      </div>
    );
  }

  return <StudentHome classId={classId} seat={seat} tab={tab} setTab={setTab} logout={logout} />;
}

function StudentHome({ classId, seat, tab, setTab, logout }: {
  classId: string; seat: number; tab: Tab; setTab: (t: Tab) => void; logout: () => void;
}) {
  const { info, missing } = useClassInfo(classId);
  const student = useStudent(classId, seat);
  if (!info || !student) return <ClassStatus missing={missing} />;

  if (!student.fishColor) {
    return (
      <div className="min-h-screen p-4 max-w-3xl mx-auto">
        <header className="flex items-center justify-between mb-3">
          <div className="font-bold text-lg">{student.seat} 號</div>
          <Button variant="secondary" onClick={logout}>登出</Button>
        </header>
        <Card className="p-4"><EggPicker classId={classId} s={student} /></Card>
      </div>
    );
  }

  const isChecker = info.checkers.includes(seat);
  const tabs: { id: Tab; label: string; icon: IconName | 'fish' }[] = [
    { id: 'fish', label: '養成', icon: 'fish' },
    { id: 'lottery', label: '抽獎', icon: 'slot-machine' },
    { id: 'backpack', label: '背包', icon: 'backpack' },
    { id: 'quiz', label: '練習', icon: 'practice' },
    ...(isChecker ? [{ id: 'checker' as Tab, label: '檢核員', icon: 'check' as IconName }] : []),
    ...(ROLE_DUTY[student.roleId] ? [{ id: 'duty' as Tab, label: roleOf(student.roleId).name, icon: (student.roleId === 'sports' ? 'trophy' : 'gradebook') as IconName }] : []),
  ];

  return (
    <div className="min-h-screen p-4 max-w-3xl mx-auto safe-bottom">
      <header className="flex items-center justify-between mb-3">
        <div className="font-bold text-lg">{student.seat} 號</div>
        <Button variant="secondary" onClick={logout}>登出</Button>
      </header>
      <nav className="flex gap-2 mb-4 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full border whitespace-nowrap flex items-center gap-1.5 ${tab === t.id ? 'bg-earth text-ivory border-earth' : 'bg-ivory border-line'}`}>
            {t.icon === 'fish' ? <Sprite src="fish/fry.png" w={16} h={12} scale={2} /> : <Icon name={t.icon} />}{t.label}
          </button>
        ))}
      </nav>
      <Card className="p-4">
        {tab === 'fish' && <FishCenter classId={classId} s={student} />}
        {tab === 'lottery' && <LotteryMachine classId={classId} s={student} info={info} />}
        {tab === 'backpack' && <Backpack classId={classId} s={student} />}
        {tab === 'quiz' && <QuizZone classId={classId} ownerUid={info.ownerUid} s={student} grade={info.grade ?? 5} />}
        {tab === 'checker' && isChecker && <CheckerDesk classId={classId} seat={seat} />}
        {tab === 'duty' && ROLE_DUTY[student.roleId] && <RoleDesk classId={classId} seat={seat} roleId={student.roleId} />}
      </Card>
    </div>
  );
}
