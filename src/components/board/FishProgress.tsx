import { FISH_MAX_SIZE, RARITIES, Student } from '../../types';
import { FISH_STAGES, stageOf } from './PixelFish';

/** 成長進度：擁有點心、離下一階段還差幾級（1 份點心升 1 級），以及下一階段解鎖的稀有度 */
export default function FishProgress({ s }: { s: Student }) {
  const level = s.fish?.size || 1;
  const snacks = s.fish?.snacks || 0;
  const stage = stageOf(level);
  const nextStageLevel = stage < 4 ? (stage + 1) * 2 + 1 : FISH_MAX_SIZE;
  const need = Math.max(0, nextStageLevel - level);
  const pct = stage < 4 ? ((level - (stage * 2 + 1)) / 2) * 100 : 100;
  return (
    <div className="w-full max-w-sm space-y-1 text-center">
      <p className="text-lg">🍙 點心 {snacks} 份・等級 {level} / {FISH_MAX_SIZE}</p>
      <div className="h-4 w-full border border-stone-400 bg-white">
        <div className="h-full bg-amber-500" style={{ width: `${pct}%` }} />
      </div>
      {stage < 4 ? (
        <p className="text-sm text-stone-600">
          再升 {need} 級（{need} 份點心）長成「{FISH_STAGES[stage + 1].name}」，解鎖「{RARITIES[stage + 1].label}」
          {snacks >= need ? '・點心已經夠了！' : `・還差 ${need - snacks} 份`}
        </p>
      ) : <p className="text-sm text-stone-600">已經是成魚，五種稀有度全開！</p>}
    </div>
  );
}
