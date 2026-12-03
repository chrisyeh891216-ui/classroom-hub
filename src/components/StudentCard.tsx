import React from 'react';
import { MoreHorizontal, Check, Circle, Gift } from 'lucide-react';
import { Student, DailyTask } from '../types';

interface StudentCardProps {
  student: Student;
  dailyTask?: DailyTask;
  onToggleTask?: (taskKey: 'homework' | 'correction' | 'lap', studentId?: string) => Promise<void> | void;
  onAdjustPoints?: (delta: 1 | -1, studentId?: string) => Promise<void> | void;
  onOpenDrawConfirm?: (student: Student) => void;
  onTriggerPersonalDraw?: (student: Student) => void;
  onOpenEditStudent?: (student: Student) => void;
  onEditStudent?: (student: Student) => void;
  onOpenBack?: (student: Student) => void;
}

export const StudentCard: React.FC<StudentCardProps> = React.memo(({
  student,
  dailyTask,
  onToggleTask,
  onAdjustPoints,
  onOpenDrawConfirm,
  onTriggerPersonalDraw,
  onOpenEditStudent,
  onEditStudent,
  onOpenBack,
}) => {
  const homework = !!dailyTask?.homework;
  const correction = !!dailyTask?.correction;
  const lap = !!dailyTask?.lap;

  // Calculate task score display (0/4, 1/4, 2/4, 4/4; never 3/4)
  const completedCount = (homework ? 1 : 0) + (correction ? 1 : 0) + (lap ? 1 : 0);
  const displayScore = completedCount === 3 ? 4 : completedCount;

  const canDraw = student.currentPoints >= 10;
  const formattedSeat = String(student.seatNumber).padStart(2, '0');
  const wonCount = student.wonRewards
    ? student.wonRewards.reduce((sum, item) => sum + (item.count || 1), 0)
    : 0;

  const handleEditClick = () => {
    if (onEditStudent) {
      onEditStudent(student);
    } else if (onOpenEditStudent) {
      onOpenEditStudent(student);
    }
  };

  const handleOpenBackClick = () => {
    if (onOpenBack) {
      onOpenBack(student);
    } else {
      handleEditClick();
    }
  };

  const handleDrawClick = () => {
    if (onTriggerPersonalDraw) {
      onTriggerPersonalDraw(student);
    } else if (onOpenDrawConfirm) {
      onOpenDrawConfirm(student);
    }
  };

  const handleTaskClick = (taskKey: 'homework' | 'correction' | 'lap') => {
    if (!onToggleTask) return;
    // Trigger immediately without UI freeze
    onToggleTask(taskKey, student.id);
  };

  const handlePointChange = (delta: 1 | -1) => {
    if (!onAdjustPoints) return;
    if (delta === -1 && student.currentPoints <= 0) return;
    onAdjustPoints(delta, student.id);
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-4 flex flex-col justify-between hover:shadow-md transition-shadow select-none">
      {/* Top row: Seat + Name + Menu */}
      <div>
        <div className="flex items-center justify-between gap-1 mb-1">
          <button
            type="button"
            onClick={handleEditClick}
            className="text-left group cursor-pointer truncate flex-1 flex items-center gap-1.5"
            title="點擊查看學生檔案與背面獎品存摺"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {formattedSeat} {student.name}
            </h3>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            {/* Direct access to 背面 (獎品存摺) */}
            <button
              type="button"
              onClick={handleOpenBackClick}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                wonCount > 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 shadow-2xs'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              title={`點進去背面：獎品存摺（目前保留 ${wonCount} 件獎品，可增減）`}
            >
              <Gift className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{wonCount}</span>
            </button>

            <button
              type="button"
              onClick={handleEditClick}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors shrink-0 cursor-pointer"
              title="學生管理選單"
              aria-label="學生管理選單"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Role & Group Badges */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          {student.groupName && student.groupName.trim().length > 0 && (
            <span className="inline-block px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800/60 rounded-md">
              👥 {student.groupName.trim()}
            </span>
          )}
          {student.role && student.role.trim().length > 0 && (
            <span className="inline-block px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 rounded-md">
              【{student.role.trim()}】
            </span>
          )}
        </div>

        {/* Points Display */}
        <div className="text-center py-2 bg-amber-50/50 dark:bg-amber-950/20 rounded-lg border border-amber-100 dark:border-amber-900/30 my-2">
          <div className="flex items-center justify-center gap-1.5 text-amber-500 font-extrabold text-2xl tracking-tight">
            <span>⭐</span>
            <span className="text-slate-900 dark:text-amber-300 tabular-nums">
              {student.currentPoints}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            班級積分
          </p>
        </div>

        {/* Daily Tasks Divider */}
        <div className="relative my-3 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-700"></div>
          </div>
          <span className="relative bg-white dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-400 dark:text-slate-500">
            今日任務
          </span>
        </div>

        {/* Daily Task 3 items - Ultra fast click with instant response */}
        <div className="grid grid-cols-3 gap-1.5 text-center mb-1.5">
          {/* Homework */}
          <button
            type="button"
            onClick={() => handleTaskClick('homework')}
            className={`p-1.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-75 active:scale-90 cursor-pointer ${
              homework
                ? 'bg-emerald-500 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500 shadow-xs font-bold'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:border-slate-300'
            }`}
          >
            <span className="text-xs font-semibold mb-0.5">作業</span>
            <span className="flex items-center justify-center h-4">
              {homework ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : (
                <Circle className="w-3.5 h-3.5 opacity-40" />
              )}
            </span>
          </button>

          {/* Correction */}
          <button
            type="button"
            onClick={() => handleTaskClick('correction')}
            className={`p-1.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-75 active:scale-90 cursor-pointer ${
              correction
                ? 'bg-emerald-500 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500 shadow-xs font-bold'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:border-slate-300'
            }`}
          >
            <span className="text-xs font-semibold mb-0.5">訂正</span>
            <span className="flex items-center justify-center h-4">
              {correction ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : (
                <Circle className="w-3.5 h-3.5 opacity-40" />
              )}
            </span>
          </button>

          {/* Lap */}
          <button
            type="button"
            onClick={() => handleTaskClick('lap')}
            className={`p-1.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-75 active:scale-90 cursor-pointer ${
              lap
                ? 'bg-emerald-500 text-white border-emerald-600 dark:bg-emerald-600 dark:border-emerald-500 shadow-xs font-bold'
                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700/60 hover:border-slate-300'
            }`}
          >
            <span className="text-xs font-semibold mb-0.5">操場</span>
            <span className="flex items-center justify-center h-4">
              {lap ? (
                <Check className="w-4 h-4 stroke-[3]" />
              ) : (
                <Circle className="w-3.5 h-3.5 opacity-40" />
              )}
            </span>
          </button>
        </div>

        {/* Task Counter */}
        <div className="text-center mb-3">
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full transition-colors ${
              displayScore === 4
                ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold'
                : 'text-slate-500 dark:text-slate-400 bg-slate-100/60 dark:bg-slate-800/60'
            }`}
          >
            今日 {displayScore} / 4
          </span>
        </div>
      </div>

      {/* Bottom controls: [ - ] and [ +1 ], followed by [ 🎁 個人抽獎 ] */}
      <div className="space-y-2 pt-1">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={student.currentPoints <= 0}
            onClick={() => handlePointChange(-1)}
            className="py-1.5 px-3 text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg transition-all active:scale-90 text-center cursor-pointer"
            title="減 1 分"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => handlePointChange(1)}
            className="py-1.5 px-3 text-sm font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 rounded-lg transition-all active:scale-90 text-center cursor-pointer"
            title="加 1 分"
          >
            ＋1
          </button>
        </div>

        <button
          type="button"
          disabled={!canDraw}
          onClick={handleDrawClick}
          className={`w-full py-2 px-3 text-xs font-bold rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
            canDraw
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs hover:shadow-sm active:scale-95 cursor-pointer'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-700 cursor-not-allowed'
          }`}
        >
          <span>🎁</span>
          <span>個人抽獎</span>
          <span className="text-[10px] opacity-80">(10分)</span>
        </button>
      </div>
    </div>
  );
});

StudentCard.displayName = 'StudentCard';
