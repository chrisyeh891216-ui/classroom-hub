import { useEffect, useState } from 'react';
import { subscribeTodayDailyTasks, toggleDailyTask } from '../../services/dataService';
import { DailyTask, DailyTaskKey, Student } from '../../types';

/** 每日任務勾選格：顯示誰完成、誰勾的；可排除自己（檢核員不能勾自己） */
export default function DailyCheckGrid({ classId, students, task, by, excludeId, onToggled }: {
  classId: string; students: Student[]; task: DailyTaskKey; by: string; excludeId?: string;
  /** 勾選後的回饋（done 為勾選後的狀態）；再點一次就是復原 */
  onToggled?: (s: Student, done: boolean) => void;
}) {
  const [tasks, setTasks] = useState<Record<string, DailyTask>>({});
  useEffect(() => subscribeTodayDailyTasks(classId, setTasks), [classId]);
  return (
    <div className="grid grid-cols-5 gap-2">
      {students.map((s) => {
        const t = tasks[s.id];
        const done = !!t?.[task];
        const self = s.id === excludeId;
        return (
          <button key={s.id} disabled={self} onClick={() => { toggleDailyTask(classId, s.id, task, by); onToggled?.(s, !done); }}
            className={`aspect-square rounded-md border border-stone-300 text-xl font-bold disabled:opacity-30 ${done ? 'bg-emerald-600 text-[#fbf8f1]' : 'bg-white'}`}>
            {s.seatNumber}
            <span className="block truncate px-1 text-[10px] font-normal">{done ? `✓ ${t?.checkedBy?.[task] || ''}` : s.name}</span>
          </button>
        );
      })}
    </div>
  );
}
