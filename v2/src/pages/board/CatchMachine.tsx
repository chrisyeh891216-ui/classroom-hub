import { useState } from 'react';
import { CATCH_TOTAL_MS } from './LiveStage';
import Sprite from '../../components/Sprite';
import { triggerCatch } from '../../services/classService';
import type { Student } from '../../types';

/** 白板上的捕魚機：降下漁網隨機抽一位學生 */
export default function CatchMachine({ classId, students }: { classId: string; students: Student[] }) {
  const [busy, setBusy] = useState(false);
  const fire = async () => {
    if (busy || students.length === 0) return;
    setBusy(true);
    try {
      await triggerCatch(classId, students);
    } finally {
      window.setTimeout(() => setBusy(false), CATCH_TOTAL_MS);
    }
  };
  return (
    <button onClick={fire} disabled={busy}
      className="w-full h-full flex flex-col items-center justify-center gap-2 rounded-xl bg-water/40 border border-line py-3 disabled:opacity-50 press">
      <Sprite src="stage/net.png" w={64} h={64} scale={1} alt="漁網" />
      <span className="font-bold">{busy ? '捕撈中…' : '捕魚抽問'}</span>
    </button>
  );
}
