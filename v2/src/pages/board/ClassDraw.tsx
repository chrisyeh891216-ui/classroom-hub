import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { CLASS_DRAW_COST, RARITY_COLOR, RARITY_LABEL } from '../../constants';
import { classDraw } from '../../services/lotteryService';
import type { ClassInfo, PrizeItem, Student } from '../../types';

/** 大白板的全班抽獎：全班都滿 20 分才解鎖，每人扣 20 分；按一次變確認，再按才抽 */
export default function ClassDraw({ classId, info, students }: { classId: string; info: ClassInfo; students: Student[] }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PrizeItem | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(t);
  }, [armed]);

  const short = students.length === info.seats.length
    ? students.filter((s) => s.currentPoints < CLASS_DRAW_COST).length
    : info.seats.length;
  const pending = (info.classPrizes ?? []).filter((t) => !t.redeemed);

  const press = async () => {
    if (!armed) return setArmed(true);
    setArmed(false);
    setBusy(true);
    setErr('');
    setResult(null);
    try {
      const [prize] = await Promise.all([classDraw(classId), new Promise((r) => setTimeout(r, 1200))]);
      setResult(prize);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '抽獎失敗');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="font-bold flex items-center gap-2"><Icon name="tent" />全班抽獎</div>
      <div className="min-h-[52px] rounded-xl bg-paper border border-line flex items-center justify-center text-center px-2">
        {busy && <span className="animate-pulse flex items-center gap-2"><Icon name="slot-machine" />轉動中…</span>}
        {!busy && result && (
          <div className="reveal-in">
            <div className="text-xs font-bold" style={{ color: RARITY_COLOR[result.rarity] }}>【{RARITY_LABEL[result.rarity]}】</div>
            <div className="text-lg font-bold">{result.name}</div>
          </div>
        )}
        {!busy && !result && <span className="text-sm text-ink/60">全班每人扣 {CLASS_DRAW_COST} 分抽一次</span>}
      </div>
      {err && <p className="text-sm text-[#A0584A]">{err}</p>}
      <button onClick={press} disabled={busy || short > 0}
        className={`w-full rounded-xl py-2.5 font-bold text-ivory press disabled:opacity-50 ${armed ? 'bg-[#A0584A]' : 'bg-earth'}`}>
        {short > 0 ? `還差 ${short} 人滿 ${CLASS_DRAW_COST} 分` : armed ? '再按一次確認（全班扣分）' : '全班抽一次'}
      </button>
      {pending.length > 0 && <p className="text-xs text-ink/70">班級大獎庫：{pending.map((t) => t.name).join('、')}</p>}
    </div>
  );
}
