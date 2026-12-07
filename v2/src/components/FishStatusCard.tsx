import { adultName, roleOf, STAGES } from '../constants';
import { equipBonus, shownTool, escapeRate, growthProgress, totalHealth } from '../services/fishEngine';
import type { Student } from '../types';
import PixelFish from './PixelFish';
import { Bar, Stat } from './ui';

/** 魚的個人狀態卡（純檢視） */
export default function FishStatusCard({ s }: { s: Student }) {
  const g = growthProgress(s);
  const role = roleOf(s.roleId);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="bg-water/50 rounded-xl p-3 flex items-center justify-center min-w-[110px] min-h-[80px]">
          <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage}
            armor={s.equippedArmor} sword={s.equippedSword} roleId={shownTool(s)} />
        </div>
        <div>
          <div className="text-lg font-bold">{s.seat} 號 {s.name}</div>
          <div className="text-sm text-ink/70">
            {STAGES[s.fishStage]}・{s.fishSpecies ? adultName(s.fishSpecies, s.fishColor) : '魚種尚未揭曉'}
          </div>
          {role.bonus > 0 && <div className="text-sm text-earth">{role.name}・法具「{role.tool}」+{role.bonus}</div>}
        </div>
      </div>
      <Bar pct={g.pct} label={`成長進度 ${g.current} / ${g.target}`} color="#6F9592" />
      <div className="grid grid-cols-2 gap-2">
        <Stat label="目前可用積分" value={s.currentPoints} />
        <Stat label="點心庫存" value={s.snacks} />
        <Stat label="搶食實力" value={s.fishStage === 0 ? '未破殼' : `${STAGES[s.fishStage]}・健康 ${totalHealth(s)}`} />
        <Stat label="捕魚掙脫率" value={`${escapeRate(s)}%`} />
        <Stat label="自主練習次數" value={s.quizCount} />
        <Stat label="榮譽值" value={s.honorPoints} />
      </div>
      <div className="bg-paper border border-line rounded-lg p-3 text-sm">
        <div className="font-semibold mb-1">總健康值 {totalHealth(s)}</div>
        <div className="text-ink/70">
          當日血條 {s.dailyHealth}＋幹部法具 {role.bonus}＋盔甲 {s.equippedArmor ? 1 : 0}＋寶劍 {s.equippedSword ? 1 : 0}
          <span className="ml-1">（裝備加成 {equipBonus(s)}）</span>
        </div>
      </div>
    </div>
  );
}
