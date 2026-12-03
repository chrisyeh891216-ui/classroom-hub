import React, { useMemo } from 'react';
import { Trophy, Medal } from 'lucide-react';
import { Student } from '../types';

interface LeaderboardProps {
  students?: Student[];
}

export const Leaderboard: React.FC<LeaderboardProps> = React.memo(({ students = [] }) => {
  // Sort by totalPoints descending, then by seatNumber ascending with useMemo
  const sortedStudents = useMemo(() => {
    const actualStudents = students || [];
    return [...actualStudents].sort((a, b) => {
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
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden my-8">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              🏆 班級總積分排行榜
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              依學生累積總積分（totalPoints）排序・抽獎消耗不影響總積分
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      {sortedStudents.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-sm">
          尚無學生資料
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4 sm:px-6 w-20 text-center">排名</th>
                <th className="py-3.5 px-4 sm:px-6 w-24">座號</th>
                <th className="py-3.5 px-4 sm:px-6">姓名</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">累積總積分</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedStudents.map((student, index) => {
                const rank = index + 1;
                return (
                  <tr
                    key={student.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="py-3 px-4 sm:px-6 text-center font-bold">
                      {getRankBadge(rank)}
                    </td>
                    <td className="py-3 px-4 sm:px-6 font-medium text-slate-600 dark:text-slate-300">
                      {String(student.seatNumber).padStart(2, '0')} 號
                    </td>
                    <td className="py-3 px-4 sm:px-6 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span>{student.name}</span>
                        {student.role && (
                          <span className="text-xs font-normal text-slate-400">
                            ({student.role})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 sm:px-6 text-right">
                      <span className="inline-flex items-center gap-1 font-extrabold text-base text-amber-600 dark:text-amber-400 tabular-nums">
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
    </div>
  );
});

Leaderboard.displayName = 'Leaderboard';
