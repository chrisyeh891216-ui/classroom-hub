import { useState } from 'react';
import { CARE_ACTIONS, roleOf } from '../../constants';
import FishStatusCard from '../../components/FishStatusCard';
import Backpack from '../student/Backpack';
import FishCenter from '../student/FishCenter';
import LotteryMachine from '../student/LotteryMachine';
import type { ClassInfo, Student } from '../../types';

type Tab = 'card' | 'lottery' | 'backpack' | 'grow';

const TABS: { id: Tab; label: string }[] = [
  { id: 'card', label: '狀態卡' },
  { id: 'lottery', label: '抽卡' },
  { id: 'backpack', label: '背包' },
  { id: 'grow', label: '升級' },
];

function CardBack({ s }: { s: Student }) {
  const gear = [
    s.equippedTool && roleOf(s.roleId).bonus > 0 ? `${roleOf(s.roleId).name}・${roleOf(s.roleId).tool}` : '',
    s.equippedArmor ? '勇者盔甲' : '',
    s.equippedSword ? '聖光寶劍' : '',
  ].filter(Boolean);
  return (
    <div className="space-y-3 text-sm">
      <div className="text-lg font-bold">{s.seat} 號 {s.name}・背面</div>
      <div className="bg-paper border border-line rounded-lg p-3">
        <div className="font-semibold mb-1">裝備中</div>
        <div>{gear.length ? gear.join('、') : '沒有裝備'}</div>
      </div>
      <div className="bg-paper border border-line rounded-lg p-3">
        <div className="font-semibold mb-1">中魚時期照顧紀錄（影響長大後的魚種）</div>
        <div className="grid grid-cols-2 gap-1">
          {CARE_ACTIONS.map((a) => <span key={a.id}>{a.name} × {s.careCounts?.[a.id] ?? 0}</span>)}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-paper border border-line rounded-lg p-2">背包<br /><b>{s.backpack.filter(Boolean).length} / 25</b></div>
        <div className="bg-paper border border-line rounded-lg p-2">榮譽值<br /><b>{s.honorPoints}</b></div>
        <div className="bg-paper border border-line rounded-lg p-2">練習<br /><b>{s.quizCount} 次</b></div>
      </div>
    </div>
  );
}

/** 大白板點魚後的面板：狀態卡（點一下翻到背面）、抽卡、背包、升級 */
export default function FishPanel({ classId, info, s }: { classId: string; info: ClassInfo; s: Student }) {
  const [tab, setTab] = useState<Tab>('card');
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="space-y-4">
      <nav className="grid grid-cols-4 gap-1.5">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`py-2 rounded-lg border text-sm ${tab === t.id ? 'bg-earth text-ivory border-earth' : 'bg-paper border-line'}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'card' && (
        <button className="flip-card w-full text-left" onClick={() => setFlipped((f) => !f)} aria-label="翻面">
          <div className={`flip-inner ${flipped ? 'flipped' : ''}`}>
            <div className="flip-face"><FishStatusCard s={s} /></div>
            <div className="flip-face flip-back"><CardBack s={s} /></div>
          </div>
          <p className="text-xs text-ink/40 text-center mt-2">點卡片翻面</p>
        </button>
      )}
      {tab === 'lottery' && <LotteryMachine classId={classId} s={s} info={info} />}
      {tab === 'backpack' && <Backpack classId={classId} s={s} />}
      {tab === 'grow' && <FishCenter classId={classId} s={s} />}
    </div>
  );
}
