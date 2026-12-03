import { useState } from 'react';
import { FISH_MAX_SIZE, Student } from '../../types';
import { getTaipeiDateString } from '../../utils/date';
import { drawVirtual, unlockedRarities, VIRTUAL_DRAW_COST } from '../../services/fishService';
import { RARITIES } from '../../types';
import PixelFish, { FISH_STAGES, stageOf } from './PixelFish';

/** 白板點魚跳出的個人卡：成長、吃飽、積分；兩個獎池（實體獎品、虛寶點心），不需密碼 */
export default function FishCard({ student: s, code, onClose }: { student: Student; code: string; onClose: () => void }) {
  const [msg, setMsg] = useState('');
  const fed = s.fish?.fedDate === getTaipeiDateString();
  const virtual = () => {
    drawVirtual(s.id).then((n) => setMsg(`🎁 抽到 ${n} 份點心！`), (e) => setMsg(e.message));
  };
  const draw = () => {
    location.href = `?view=student&class=${encodeURIComponent(code)}&seat=${s.seatNumber}`;
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50" onClick={onClose}>
      <div className="flex w-[28rem] flex-col items-center gap-4 border border-stone-300 bg-[#fbf8f1] p-8" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-3xl font-black">{s.seatNumber} 號 {s.name}{s.role ? `・${s.role}` : ''}</h2>
        <PixelFish seat={s.seatNumber} level={s.fish?.size} color={s.fish?.color} role={s.role} pixel={12} />
        <p className="text-xl">{FISH_STAGES[stageOf(s.fish?.size)].name}・等級 {s.fish?.size || 1} / {FISH_MAX_SIZE}</p>
        <p className="text-lg">{fed ? '🍚 今天吃飽了' : '今天還沒吃主食'}・點心 {s.fish?.snacks || 0} 份</p>
        <div className="text-center">
          <p>能抽到：{unlockedRarities(s.fish?.size).map((k) => RARITIES.find((r) => r.key === k)!.label).join('、')}</p>
          {stageOf(s.fish?.size) < 4 && (
            <p className="text-sm text-stone-500">長成「{FISH_STAGES[stageOf(s.fish?.size) + 1].name}」可解鎖「{RARITIES[stageOf(s.fish?.size) + 1].label}」</p>
          )}
        </div>
        <div className="flex gap-8 text-center">
          <div><div className="text-4xl font-black">{s.currentPoints}</div><div className="text-sm text-stone-500">目前積分</div></div>
          <div><div className="text-4xl font-black">{s.totalPoints}</div><div className="text-sm text-stone-500">累計積分</div></div>
        </div>
        <div className="flex gap-2">
          <button className="bg-indigo-600 px-4 text-xl text-[#fbf8f1]" onClick={draw}>實體獎品</button>
          <button className="bg-amber-500 px-4 text-xl text-[#fbf8f1]" onClick={virtual}>虛寶（{VIRTUAL_DRAW_COST} 分）</button>
        </div>
        {msg && <p className="text-xl">{msg}</p>}
        <button className="text-stone-500 underline" onClick={onClose}>關閉</button>
      </div>
    </div>
  );
}
