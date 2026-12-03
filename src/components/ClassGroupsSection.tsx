import React, { useState } from 'react';
import { Users, Plus, Settings2, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Student, StudentGroup } from '../types';

interface ClassGroupsSectionProps {
  groups: StudentGroup[];
  students: Student[];
  onOpenGroupModal: (focusGroupId?: string) => void;
  onQuickCreateDefaultGroups: () => Promise<void>;
  onGroupBonus: (groupId: string, groupName: string) => Promise<{ success: boolean; studentCount: number; studentNames: string[] }>;
}

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; btn: string; badge: string }> = {
  indigo: {
    bg: 'bg-indigo-50/70 dark:bg-indigo-950/30',
    border: 'border-indigo-200 dark:border-indigo-900/60',
    text: 'text-indigo-900 dark:text-indigo-200',
    btn: 'bg-indigo-600 hover:bg-indigo-500 text-white',
    badge: 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300',
  },
  emerald: {
    bg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
    border: 'border-emerald-200 dark:border-emerald-900/60',
    text: 'text-emerald-900 dark:text-emerald-200',
    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    badge: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    bg: 'bg-amber-50/70 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-900/60',
    text: 'text-amber-900 dark:text-amber-200',
    btn: 'bg-amber-600 hover:bg-amber-500 text-white',
    badge: 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300',
  },
  rose: {
    bg: 'bg-rose-50/70 dark:bg-rose-950/30',
    border: 'border-rose-200 dark:border-rose-900/60',
    text: 'text-rose-900 dark:text-rose-200',
    btn: 'bg-rose-600 hover:bg-rose-500 text-white',
    badge: 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300',
  },
  purple: {
    bg: 'bg-purple-50/70 dark:bg-purple-950/30',
    border: 'border-purple-200 dark:border-purple-900/60',
    text: 'text-purple-900 dark:text-purple-200',
    btn: 'bg-purple-600 hover:bg-purple-500 text-white',
    badge: 'bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300',
  },
  cyan: {
    bg: 'bg-cyan-50/70 dark:bg-cyan-950/30',
    border: 'border-cyan-200 dark:border-cyan-900/60',
    text: 'text-cyan-900 dark:text-cyan-200',
    btn: 'bg-cyan-600 hover:bg-cyan-500 text-white',
    badge: 'bg-cyan-100 dark:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300',
  },
  teal: {
    bg: 'bg-teal-50/70 dark:bg-teal-950/30',
    border: 'border-teal-200 dark:border-teal-900/60',
    text: 'text-teal-900 dark:text-teal-200',
    btn: 'bg-teal-600 hover:bg-teal-500 text-white',
    badge: 'bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300',
  },
  blue: {
    bg: 'bg-blue-50/70 dark:bg-blue-950/30',
    border: 'border-blue-200 dark:border-blue-900/60',
    text: 'text-blue-900 dark:text-blue-200',
    btn: 'bg-blue-600 hover:bg-blue-500 text-white',
    badge: 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300',
  },
};

export const ClassGroupsSection: React.FC<ClassGroupsSectionProps> = ({
  groups,
  students,
  onOpenGroupModal,
  onQuickCreateDefaultGroups,
  onGroupBonus,
}) => {
  const [rewardingGroupId, setRewardingGroupId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<{ groupId: string; message: string } | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  const safeGroups = groups || [];
  const safeStudents = students || [];

  // Group members map
  const groupStudentsMap: Record<string, Student[]> = {};
  safeGroups.forEach((g) => {
    groupStudentsMap[g.id] = [];
  });
  let unassignedCount = 0;
  safeStudents.forEach((s) => {
    if (s.groupId && groupStudentsMap[s.groupId]) {
      groupStudentsMap[s.groupId].push(s);
    } else {
      unassignedCount++;
    }
  });

  // Sort students inside each group by seatNumber
  Object.keys(groupStudentsMap).forEach((gId) => {
    groupStudentsMap[gId].sort((a, b) => a.seatNumber - b.seatNumber);
  });

  const handleApplyGroupBonus = async (group: StudentGroup) => {
    const members = groupStudentsMap[group.id] || [];
    if (members.length === 0) {
      alert(`「${group.name}」目前尚未分配任何組員，請先指派學生加入本組！`);
      onOpenGroupModal(group.id);
      return;
    }

    try {
      setRewardingGroupId(group.id);
      const res = await onGroupBonus(group.id, group.name);
      if (res.success) {
        setSuccessToast({
          groupId: group.id,
          message: `✨ 已成功為 ${group.name} 全體 ${res.studentCount} 位學生各 +1 班級積分！`,
        });
        setTimeout(() => {
          setSuccessToast((prev) => (prev?.groupId === group.id ? null : prev));
        }, 3000);
      }
    } catch (err: any) {
      alert(err?.message || '加分失敗');
    } finally {
      setRewardingGroupId(null);
    }
  };

  const handleInitDefault = async () => {
    try {
      setIsInitializing(true);
      await onQuickCreateDefaultGroups();
    } catch (err: any) {
      alert(err?.message || '建立小組失敗');
    } finally {
      setIsInitializing(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700/80 p-4 sm:p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700/60">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
              👥 班級小組快速加分
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300">
              {safeGroups.length} 組
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            課堂搶答或競賽時，一鍵對所屬組別全體學生同時發放「⭐ 班級積分」
            {unassignedCount > 0 && safeGroups.length > 0 && (
              <span className="ml-2 text-amber-600 dark:text-amber-400 font-semibold">
                (尚有 {unassignedCount} 位未分組)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {safeGroups.length === 0 ? (
            <button
              type="button"
              onClick={handleInitDefault}
              disabled={isInitializing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-transform active:scale-95 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isInitializing ? '建立中...' : '一鍵建立 1~6 組'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onOpenGroupModal()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            title="調整小組名稱與指派組員"
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>小組與組員管理</span>
          </button>
        </div>
      </div>

      {/* Group Cards Grid or Empty State */}
      {safeGroups.length === 0 ? (
        <div className="p-6 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            目前班級尚未建立學生小組。建立小組後可一鍵替整組學生加分！
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleInitDefault}
              disabled={isInitializing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>一鍵建立 1~6 組</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenGroupModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>自訂新增小組</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {safeGroups.map((group) => {
            const members = groupStudentsMap[group.id] || [];
            const colorTheme = COLOR_MAP[group.color || 'indigo'] || COLOR_MAP.indigo;
            const isRewarding = rewardingGroupId === group.id;
            const hasToast = successToast?.groupId === group.id;

            return (
              <div
                key={group.id}
                className={`flex flex-col justify-between rounded-xl p-3 border transition-all duration-200 ${colorTheme.bg} ${colorTheme.border} relative overflow-hidden`}
              >
                {/* Group Top Info */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className={`font-black text-sm truncate ${colorTheme.text}`}>
                      {group.name}
                    </h3>
                    <span
                      className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${colorTheme.badge} shrink-0`}
                    >
                      {members.length} 人
                    </span>
                  </div>

                  {/* Members Pill List */}
                  <div className="min-h-[48px] max-h-[80px] overflow-y-auto pr-0.5">
                    {members.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onOpenGroupModal(group.id)}
                        className="text-[11px] text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium py-1.5 flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>指派學生加入本組</span>
                      </button>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {members.map((m) => (
                          <span
                            key={m.id}
                            className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700/60"
                            title={`${m.seatNumber}號 ${m.name} (目前 ${m.currentPoints || 0} 分)`}
                          >
                            <span className="font-mono text-slate-400">{m.seatNumber}</span>
                            <span className="truncate max-w-[50px]">{m.name}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Group Action Button */}
                <div className="pt-2.5 mt-2 border-t border-slate-200/50 dark:border-slate-700/50">
                  {hasToast ? (
                    <div className="w-full py-2 rounded-lg bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1 animate-in fade-in zoom-in-95">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>全體 +1 成功！</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApplyGroupBonus(group)}
                      disabled={isRewarding || members.length === 0}
                      className={`w-full py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${colorTheme.btn}`}
                      title={
                        members.length === 0
                          ? '請先指派學生加入本組'
                          : `為 ${group.name} 全體 ${members.length} 名學生各 +1 班級積分`
                      }
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isRewarding ? '加分中...' : '全體組員 +1'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
