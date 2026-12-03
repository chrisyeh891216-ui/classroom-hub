import React, { useMemo } from 'react';
import { Trophy, ArrowLeft, Sparkles, ShieldCheck } from 'lucide-react';
import { Student } from '../types';

interface ParentLeaderboardProps {
  students?: Student[];
  className?: string;
  classCode?: string;
  teacherName?: string;
  onBackToTeacherView?: () => void;
  onChangeClass?: () => void;
  isStandalone?: boolean;
}

export const ParentLeaderboard: React.FC<ParentLeaderboardProps> = React.memo(({
  students = [],
  className = '班級',
  classCode,
  teacherName,
  onBackToTeacherView,
  onChangeClass,
  isStandalone = false,
}) => {
  const sortedStudents = useMemo(() => {
    const safeStudents = students || [];
    return [...safeStudents].sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) {
        return b.totalPoints - a.totalPoints;
      }
      return a.seatNumber - b.seatNumber;
    });
  }, [students]);

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-black text-sm">
          🥇 1
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm">
          🥈 2
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-700/20 dark:bg-amber-900/40 text-amber-800 dark:text-amber-400 font-bold text-sm">
          🥉 3
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-slate-500 dark:text-slate-400 font-semibold text-sm">
        {rank}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-8 font-sans antialiased">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top bar / Back button */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⭐</span>
            <div className="flex items-center gap-2">
              {classCode && (
                <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-xs font-bold border border-indigo-200 dark:border-indigo-800">
                  #{classCode}
                </span>
              )}
              <span className="text-lg font-bold tracking-tight text-slate-800 dark:text-slate-200">
                {className} · 積分專區
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onChangeClass && (
              <button
                type="button"
                onClick={onChangeClass}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors cursor-pointer"
              >
                <span>更換班級</span>
              </button>
            )}

            {onBackToTeacherView && (
              <button
                onClick={onBackToTeacherView}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-stone-300 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>返回首頁</span>
              </button>
            )}
          </div>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 bg-gradient-to-br from-stone-100 via-stone-50 to-stone-200 text-stone-800">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-amber-400/20 text-amber-700 border border-amber-400/30">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  {teacherName ? `${teacherName} 的班級 · ` : ''}家長專區・唯讀公開榜
                </span>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-800">
                  🏆 {className} 累積總積分排行榜
                </h1>
              </div>
            </div>
            <p className="text-xs text-stone-600 mt-2">
              即時同步全班在各項正向學習與生活常規中獲得的累積總積分。
            </p>
          </div>

          {/* Table */}
          {sortedStudents.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              目前此班級尚無學生資料
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-700/60">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6 w-20 text-center">排名</th>
                    <th className="py-3.5 px-4 sm:px-6 w-28">學生座號</th>
                    <th className="py-3.5 px-4 sm:px-6">學生姓名</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">累積總積分</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sortedStudents.map((student, index) => {
                    const rank = index + 1;
                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-6 text-center font-bold">
                          {getRankBadge(rank)}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-600 dark:text-slate-300">
                          {String(student.seatNumber).padStart(2, '0')} 號
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900 dark:text-white">
                          {student.name}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <span className="inline-flex items-center gap-1 font-black text-base text-amber-600 dark:text-amber-400 tabular-nums">
                            ⭐ {student.totalPoints}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Mandatory Disclaimers (Section 28) */}
          <div className="p-6 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-2.5 leading-relaxed">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong>說明：</strong>班級積分並非學業成績排名。積分包含學生在作業與訂正、課堂參與、閱讀、學習進步、禮貌品行、責任服務、班級職務、合作表現、科任課程及班級共同活動等多元正向表現。
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p>
                <strong>抽獎機制：</strong>抽獎使用班級積分不影響累積總積分排行榜。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

ParentLeaderboard.displayName = 'ParentLeaderboard';
