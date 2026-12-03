import { useState } from 'react';
import { FISH_MAX_SIZE, Student } from '../../types';
import { getTaipeiDateString } from '../../utils/date';
import { drawVirtual, VIRTUAL_DRAW_COST } from '../../services/fishService';
import PixelFish, { FISH_STAGES, stageOf } from './PixelFish';

/** 白板點魚跳出的個人卡：成長、吃飽、積分；抽獎前要輸入自己的密碼，避免別人代抽 */
export default function FishCard({ student: s, code, onClose }: { student: Student; code: string; onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const fed = s.fish?.fedDate === getTaipeiDateString();
  const virtual = () => {
    if (!s.pin || pin !== s.pin) return setMsg(s.pin ? '密碼錯誤' : '請先用平板掃 QR code 設定密碼');
    drawVirtual(s.id).then((n) => setMsg(`🎁 抽到 ${n} 份點心！`), (e) => setMsg(e.message));
  };
  const draw = () => {
    if (!s.pin) return setMsg('請先用平板掃 QR code 設定密碼');
    if (pin !== s.pin) return setMsg('密碼錯誤');
    location.href = `?view=student&class=${encodeURIComponent(code)}&seat=${s.seatNumber}`;
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50" onClick={onClose}>
      <div className="flex w-[28rem] flex-col items-center gap-4 border border-stone-300 bg-[#fbf8f1] p-8" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-3xl font-black">{s.seatNumber} 號 {s.name}{s.role ? `・${s.role}` : ''}</h2>
        <PixelFish seat={s.seatNumber} level={s.fish?.size} color={s.fish?.color} role={s.role} pixel={12} />
        <p className="text-xl">{FISH_STAGES[stageOf(s.fish?.size)].name}・等級 {s.fish?.size || 1} / {FISH_MAX_SIZE}</p>
        <p className="text-lg">{fed ? '🍚 今天吃飽了' : '今天還沒吃主食'}・點心 {s.fish?.snacks || 0} 份</p>
        <div className="flex gap-8 text-center">
          <div><div className="text-4xl font-black">{s.currentPoints}</div><div className="text-sm text-stone-500">目前積分</div></div>
          <div><div className="text-4xl font-black">{s.totalPoints}</div><div className="text-sm text-stone-500">累計積分</div></div>
        </div>
        <div className="flex gap-2">
          <input className="w-32 border border-stone-400 bg-white p-2 text-center text-2xl tracking-widest" type="password"
            inputMode="numeric" maxLength={4} placeholder="密碼" value={pin} onChange={(e) => { setPin(e.target.value); setMsg(''); }} />
          <button className="bg-indigo-600 px-4 text-xl text-[#fbf8f1]" onClick={draw}>實體獎品</button>
          <button className="bg-amber-500 px-4 text-xl text-[#fbf8f1]" onClick={virtual}>虛寶（{VIRTUAL_DRAW_COST} 分）</button>
        </div>
        {msg && <p className="text-xl">{msg}</p>}
        <button className="text-stone-500 underline" onClick={onClose}>關閉</button>
      </div>
    </div>
  );
}
