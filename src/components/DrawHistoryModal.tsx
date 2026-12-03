import React, { useState } from 'react';
import { X, History, Sparkles, RefreshCw, CheckCircle2 } from 'lucide-react';
import { DrawHistoryItem, RARITIES } from '../types';
import { formatTaipeiDateTime } from '../utils/date';

interface DrawHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history?: DrawHistoryItem[];
  classId?: string;
  onSyncAllHistory?: () => Promise<{ totalSynced: number; studentsAffected: number; classRewardsSynced: number }>;
}

export const DrawHistoryModal: React.FC<DrawHistoryModalProps> = ({
  isOpen,
  onClose,
  history = [],
  classId,
  onSyncAllHistory,
}) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const safeHistory = history || [];

  const handleSyncAll = async () => {
    if (!onSyncAllHistory || isSyncing) return;
    try {
      setIsSyncing(true);
      setSyncFeedback(null);
      const res = await onSyncAllHistory();
      if (res.totalSynced > 0) {
        setSyncFeedback(`🎉 同步完成！共為 ${res.studentsAffected} 位同學與全班大獎庫補回 ${res.totalSynced} 筆獎品！`);
      } else {
        setSyncFeedback(`ℹ️ 全班歷史抽獎紀錄皆已完全同步至學生存摺與大獎庫。`);
      }
      setTimeout(() => setSyncFeedback(null), 4000);
    } catch (err: any) {
      console.error('Error syncing all history:', err);
      setSyncFeedback(`同步失敗：${err?.message || ''}`);
      setTimeout(() => setSyncFeedback(null), 4000);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0 gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              抽獎歷史紀錄
            </h2>
            <span className="text-xs text-slate-400">({safeHistory.length} 筆)</span>
          </div>

          <div className="flex items-center gap-2">
            {onSyncAllHistory && (
              <button
                type="button"
                onClick={handleSyncAll}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                title="將歷史所有抽獎紀錄全數比對並同步回學生背包與全班大獎庫"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-purple-600' : ''}`} />
                <span>{isSyncing ? '全面同步中...' : '一鍵同步歷史至存摺'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {syncFeedback && (
          <div className="mt-3 p-2.5 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 rounded-xl text-purple-800 dark:text-purple-200 text-xs font-bold flex items-center justify-between animate-in fade-in">
            <span>{syncFeedback}</span>
            <button
              type="button"
              onClick={() => setSyncFeedback(null)}
              className="text-purple-600 hover:text-purple-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Content */}
        <div className="overflow-y-auto py-3 flex-1">
          {safeHistory.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              尚無抽獎紀錄
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">時間</th>
                    <th className="py-2.5 px-3">對象</th>
                    <th className="py-2.5 px-3">星別</th>
                    <th className="py-2.5 px-3">稀有度</th>
                    <th className="py-2.5 px-3">抽中獎品</th>
                    <th className="py-2.5 px-3 text-right">消耗積分</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {safeHistory.map((item) => {
                    const rarityInfo = RARITIES.find((r) => r.key === item.rarity);
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                          {formatTaipeiDateTime(item.timestamp)}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {item.targetType === 'class'
                            ? '👥 全班獎勵'
                            : `👤 ${item.studentNameSnapshot || '學生'}`}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md font-medium text-[10px] ${
                              item.starType === 'class'
                                ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {item.starType === 'class' ? '班級星' : '個人星'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 font-bold ${
                              rarityInfo?.colorClass || 'text-slate-600'
                            }`}
                          >
                            <span>{rarityInfo?.emoji}</span>
                            <span>{rarityInfo?.label || item.rarity}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                          <div className="font-semibold">{item.rewardNameSnapshot}</div>
                          {item.rewardEffectText && item.rewardEffectText !== '純文字獎勵' && (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400">
                              ⚡ {item.rewardEffectText}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-rose-600 dark:text-rose-400 font-bold whitespace-nowrap">
                          -{item.pointsCost}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            關閉
          </button>
        </div>
      </div>
    </div>
  );
};
