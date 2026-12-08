import { useState } from 'react';
import { CARD_DURATIONS, cardMinutes, defaultCardMinutes, DEFAULT_CLASS_POOL, durationLabel, DEFAULT_PERSONAL_POOL, RARITY_COLOR, RARITY_LABEL, RARITY_ORDER } from '../../constants';
import { Button, Card } from '../../components/ui';
import { updateClass } from '../../services/classService';
import { grantCard, redeemCard, redeemTicket } from '../../services/lotteryService';
import { uid } from '../../services/refs';
import type { BackpackItem, PrizeItem, PrizeKind, Rarity } from '../../types';
import type { AdminProps } from './adminTypes';
import Icon, { type IconName } from '../../components/Icon';
import Sprite from '../../components/Sprite';

const KIND_LABEL: Record<PrizeKind, string> = {
  armor: '盔甲', sword: '寶劍', snack: '點心', points: '個人加分', classPoints: '全班加分', combo: '個人＋全班', card: '文字獎勵卡', ticket: '活動券',
};

function PoolEditor({ icon, title, pool, kinds, onSave, onReset }: {
  icon: IconName; title: string; pool: PrizeItem[]; kinds: PrizeKind[]; onSave: (p: PrizeItem[]) => void; onReset: () => void;
}) {
  const [name, setName] = useState('');
  const [rarity, setRarity] = useState<Rarity>('rare');
  const [kind, setKind] = useState<PrizeKind>(kinds[0]);
  const [amount, setAmount] = useState(1);
  const [classAmount, setClassAmount] = useState(1);
  const [duration, setDuration] = useState(1440);
  return (
    <Card className="p-5 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg flex items-center gap-2"><Icon name={icon} />{title}</h2>
        <Button variant="secondary" onClick={onReset}>一鍵還原預設</Button>
      </div>
      {RARITY_ORDER.slice().reverse().map((r) => (
        <div key={r}>
          <div className="text-sm font-bold" style={{ color: RARITY_COLOR[r] }}>{RARITY_LABEL[r]}</div>
          <div className="flex flex-wrap gap-2 mt-1">
            {pool.filter((p) => p.rarity === r).map((p) => (
              <span key={p.id} className="bg-paper border border-line rounded-full pl-3 pr-1 py-0.5 text-sm flex items-center gap-1">
                {p.name}<span className="text-ink/50 text-xs">({KIND_LABEL[p.kind]}{p.kind === 'card' ? `・${durationLabel(cardMinutes(p))}` : ''})</span>
                <button className="px-1.5 text-ink/60" onClick={() => onSave(pool.filter((x) => x.id !== p.id))}>×</button>
              </span>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="獎品名稱" className="border border-line rounded-lg px-2 py-1 bg-paper flex-1 min-w-[120px]" />
        <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)} className="border border-line rounded-lg px-2 bg-paper">
          {RARITY_ORDER.map((r) => <option key={r} value={r}>{RARITY_LABEL[r]}</option>)}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as PrizeKind)} className="border border-line rounded-lg px-2 bg-paper">
          {kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
        </select>
        <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value) || 1)} title="數量／分數" className="w-16 border border-line rounded-lg px-2 bg-paper" />
        {kind === 'card' && (
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} title="核銷後有效時間" className="border border-line rounded-lg px-2 bg-paper">
            {CARD_DURATIONS.map((d) => <option key={d.minutes} value={d.minutes}>{d.label}</option>)}
          </select>
        )}
        {kind === 'combo' && (
          <input type="number" value={classAmount} onChange={(e) => setClassAmount(Number(e.target.value) || 1)} title="全班每人" className="w-16 border border-line rounded-lg px-2 bg-paper" />
        )}
        <Button disabled={!name.trim()} onClick={() => {
          onSave([...pool, { id: uid(), name: name.trim(), rarity, kind, amount, ...(kind === 'combo' ? { classAmount } : {}), ...(kind === 'card' ? { duration } : {}) }]);
          setName('');
        }}>新增</Button>
      </div>
    </Card>
  );
}

function GrantCard({ classId, info, students, run }: AdminProps) {
  const cards = info.personalPool.filter((p) => p.kind === 'card');
  const [seat, setSeat] = useState(1);
  const [prizeId, setPrizeId] = useState(cards[0]?.id ?? '');
  const [custom, setCustom] = useState('');
  const picked = cards.find((c) => c.id === prizeId);
  const name = custom.trim() || picked?.name || '';
  const [duration, setDuration] = useState<number | null>(null);
  const minutes = duration ?? (picked && !custom.trim() ? cardMinutes(picked) : defaultCardMinutes(name));
  return (
    <div className="flex flex-wrap gap-2 pt-3 border-t border-line">
      <select value={seat} onChange={(e) => setSeat(Number(e.target.value))} className="border border-line rounded-lg px-2 bg-paper">
        {students.map((s) => <option key={s.seat} value={s.seat}>{s.seat} {s.name}</option>)}
      </select>
      <select value={prizeId} onChange={(e) => setPrizeId(e.target.value)} className="border border-line rounded-lg px-2 bg-paper flex-1 min-w-[140px]">
        {cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="或自訂獎勵文字" className="border border-line rounded-lg px-2 py-1 bg-paper flex-1 min-w-[140px]" />
      <select value={minutes} onChange={(e) => setDuration(Number(e.target.value))} title="核銷後有效時間" className="border border-line rounded-lg px-2 bg-paper">
        {CARD_DURATIONS.map((d) => <option key={d.minutes} value={d.minutes}>{d.label}</option>)}
      </select>
      <Button disabled={!name} onClick={() => run(() => grantCard(classId, seat, name, picked && !custom.trim() ? picked.rarity : 'rare', minutes), `已發放給 ${seat} 號`)}>
        手動發放
      </Button>
    </div>
  );
}

export default function PrizePoolAdmin(props: AdminProps) {
  const { classId, info, students, run } = props;
  const cards = students.flatMap((s) =>
    s.backpack.filter((b): b is BackpackItem => !!b && b.kind === 'card').map((c) => ({ seat: s.seat, name: s.name, card: c })),
  );
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <PoolEditor icon="sprout" title="個人成長獎池" pool={info.personalPool}
        kinds={['points', 'classPoints', 'combo', 'card', 'snack', 'armor', 'sword']}
        onSave={(p) => run(() => updateClass(classId, { personalPool: p }), '已更新')}
        onReset={() => run(() => updateClass(classId, { personalPool: DEFAULT_PERSONAL_POOL }), '已還原個人獎池')} />
      <PoolEditor icon="tent" title="班級活動獎池" pool={info.classPool} kinds={['ticket', 'classPoints']}
        onSave={(p) => run(() => updateClass(classId, { classPool: p }), '已更新')}
        onReset={() => run(() => updateClass(classId, { classPool: DEFAULT_CLASS_POOL }), '已還原班級獎池')} />

      <Card className="p-5">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Sprite src="items/card.png" scale={2} />學生實體使用卡（{cards.length}）</h2>
        <p className="text-xs text-ink/60 mb-2">按「核銷」＝使用，卡片即從學生背包消失。</p>
        {cards.length === 0 && <p className="text-sm text-ink/60">目前沒有待核銷的卡片</p>}
        <div className="space-y-2">
          {cards.map(({ seat, name, card }) => (
            <div key={card.uid} className="flex items-center justify-between bg-paper border border-line rounded-lg px-3 py-2">
              <span><b>{seat}</b> {name}・{card.name}</span>
              <Button className="text-sm" onClick={() => run(() => redeemCard(classId, seat, card.uid, 'teacher'), '已核銷')}>核銷</Button>
            </div>
          ))}
        </div>
        <GrantCard {...props} />
      </Card>

      <Card className="p-5">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Icon name="trophy" />班級大獎庫</h2>
        {info.classPrizes.length === 0 && <p className="text-sm text-ink/60">尚未抽出班級活動券</p>}
        <div className="space-y-2">
          {[...info.classPrizes].reverse().map((t) => (
            <div key={t.uid} className="flex items-center justify-between bg-paper border border-line rounded-lg px-3 py-2">
              <span className={t.redeemed ? 'line-through text-ink/40' : ''}>
                {t.name}<span className="text-xs text-ink/50 ml-2">{t.drawnBy} 號抽出・{new Date(t.at).toLocaleDateString('zh-TW')}</span>
              </span>
              {!t.redeemed && <Button className="text-sm" onClick={() => run(() => redeemTicket(classId, t.uid), '已核銷')}>核銷</Button>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
