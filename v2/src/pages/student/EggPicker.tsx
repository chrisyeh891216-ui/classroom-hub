import { useMemo, useState } from 'react';
import { FISH_COLORS } from '../../constants';
import Sprite from '../../components/Sprite';
import { Button } from '../../components/ui';
import { pickRandom } from '../../services/checkService';
import { updateStudent } from '../../services/studentService';
import type { Student } from '../../types';

/** 第一次進來：從隨機的 3 種顏色挑一顆魚卵；魚種之後看怎麼養 */
export default function EggPicker({ classId, s }: { classId: string; s: Student }) {
  const options = useMemo(() => pickRandom(FISH_COLORS, 3), []);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const name = FISH_COLORS.find((c) => c.id === picked)?.name;

  const confirm = async () => {
    if (!picked) return;
    setBusy(true);
    await updateStudent(classId, s.seat, { fishColor: picked });
  };

  return (
    <div className="text-center space-y-5 py-4">
      <h2 className="text-2xl font-bold">挑一顆你的魚卵</h2>
      <p className="text-ink/60">顏色會一直跟著你的魚。至於會長成哪一種魚，要看你之後怎麼照顧牠！</p>
      <div className="grid grid-cols-3 gap-3">
        {options.map((c) => (
          <button key={c.id} onClick={() => setPicked(c.id)}
            className={`rounded-2xl border-4 py-5 flex flex-col items-center gap-2 bg-water/30 ${picked === c.id ? 'border-earth' : 'border-transparent'}`}>
            <Sprite src={`fish/egg-${c.id}.png`} scale={5} alt={c.name} />
            <span className="font-semibold">{c.name}</span>
          </button>
        ))}
      </div>
      <Button className="w-full text-lg py-3" disabled={!picked || busy} onClick={confirm}>
        {picked ? `就決定是${name}了！` : '先點一顆魚卵'}
      </Button>
    </div>
  );
}
