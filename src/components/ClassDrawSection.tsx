import React, { useState } from 'react';
import { Sparkles, Users, Gift, CheckCircle2, AlertCircle, RefreshCw, Plus, X } from 'lucide-react';
import { Student, StudentWonReward, Reward, Rarity, RARITIES, getRarityConfig } from '../types';

interface ClassDrawSectionProps {
  classId?: string;
  students?: Student[];
  classWonRewards?: StudentWonReward[];
  rewards?: Reward[];
  onOpenClassDrawConfirm?: () => void;
  onOpenClassDraw?: () => void;
  onUseClassReward?: (rewardItemId: string) => Promise<void>;
  onSyncClassHistory?: () => Promise<{ syncedCount: number }>;
  onAddClassWonReward?: (reward: { name: string; rarity?: Rarity; count?: number; description?: string }) => Promise<void>;
}

export const ClassDrawSection: React.FC<ClassDrawSectionProps> = ({
  classId,
  students = [],
  classWonRewards = [],
  rewards = [],
  onOpenClassDrawConfirm,
  onOpenClassDraw,
  onUseClassReward,
  onSyncClassHistory,
  onAddClassWonReward,
}) => {
  const actualStudents = students || [];
  const hasStudents = actualStudents.length > 0;
  const allEligible = hasStudents && actualStudents.every((s) => s.currentPoints >= 20);
  const handleOpen = onOpenClassDrawConfirm || onOpenClassDraw;

  const [useTarget, setUseTarget] = useState<StudentWonReward | null>(null);
  const [isUsing, setIsUsing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Manual class reward grant modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedRewardId, setSelectedRewardId] = useState<string>('custom');
  const [customName, setCustomName] = useState('');
  const [customCount, setCustomCount] = useState<number>(1);
  const [customRarity, setCustomRarity] = useState<Rarity>('epic');
  const [customDesc, setCustomDesc] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const activeClassRewards = (classWonRewards || []).filter((item) => (item.count || 0) > 0);
  const classRewardsPool = (rewards || []).filter((r) => r.starType === 'class');

  const handleConfirmClassUse = async () => {
    if (!useTarget || isUsing || !onUseClassReward) return;
    try {
      setIsUsing(true);
      await onUseClassReward(useTarget.id);
      setSuccessMsg(`🎉 全班已成功使用【${useTarget.name}】！該大獎已扣除消失。`);
      setUseTarget(null);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      console.error('Error using class reward:', err);
      setSuccessMsg(`使用獎品失敗：${err?.message || ''}`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } finally {
      setIsUsing(false);
    }
  };

  const handleSyncClassDraws = async () => {
    if (!onSyncClassHistory || isSyncing) return;
    try {
      setIsSyncing(true);
      const res = await onSyncClassHistory();
      if (res.syncedCount > 0) {
        setSuccessMsg(`🎉 成功同步！已從歷史抽獎紀錄中匯入 ${res.syncedCount} 筆全班大獎！`);
      } else {
        setSuccessMsg(`ℹ️ 全班歷史大獎紀錄已完全同步或尚無紀錄。`);
      }
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      console.error('Error syncing class draw history:', err);
      setSuccessMsg(`同步失敗：${err?.message || ''}`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddClassRewardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddClassWonReward || isAdding) return;

    let name = customName.trim();
    let rarity = customRarity;
    let desc = customDesc.trim();

    if (selectedRewardId !== 'custom') {
      const found = classRewardsPool.find((r) => r.id === selectedRewardId);
      if (found) {
        name = found.name;
        rarity = found.rarity;
        desc = found.description || '';
      }
    }

    if (!name) {
      alert('請填寫獎品名稱');
      return;
    }

    try {
      setIsAdding(true);
      await onAddClassWonReward({
        name,
        rarity,
        count: Math.max(1, customCount),
        description: desc,
      });
      setSuccessMsg(`🎉 已成功為全班大獎庫存入【${name}】共 ${customCount} 件！`);
      setIsAddOpen(false);
      setCustomName('');
      setCustomDesc('');
      setCustomCount(1);
      setSelectedRewardId('custom');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      console.error('Error adding class reward:', err);
      alert('發放失敗：' + (err?.message || ''));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="my-8 space-y-4">
      {/* Success banner */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in">
          <span>{successMsg}</span>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Draw Trigger Box */}
      <div className="bg-gradient-to-r from-stone-100 via-stone-100 to-stone-200 text-stone-800 rounded-2xl p-6 sm:p-8 shadow-md border border-stone-300/50 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1.5 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-700 border border-amber-500/30 rounded-full text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>全班同心協力</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-stone-800 flex items-center gap-2 justify-center md:justify-start">
            <span>🎁 全班抽獎 (班級星)</span>
          </h2>
          <p className="text-sm text-stone-700">
            每位學生消耗 20 班級積分，抽取全班共享之「班級星」大獎！
          </p>
        </div>

        <div className="shrink-0 w-full md:w-auto text-center">
          <button
            type="button"
            disabled={!allEligible}
            onClick={handleOpen}
            className={`w-full md:w-auto px-8 py-4 text-base font-bold rounded-xl transition-all flex items-center justify-center gap-3 ${
              allEligible
                ? 'bg-emerald-500 hover:bg-emerald-600 text-stone-800 shadow-lg hover:shadow-emerald-500/25 active:scale-95 cursor-pointer ring-4 ring-emerald-500/20'
                : 'bg-stone-300 text-stone-500 border border-stone-300 cursor-not-allowed'
            }`}
          >
            <span className="text-xl">🎁</span>
            <span>全班抽獎 (每人 20 分)</span>
          </button>
          {!allEligible && (
            <p className="text-xs text-stone-500 mt-2">
              {!hasStudents
                ? '請先新增學生'
                : '目前全班尚未全員達到 20 班級積分'}
            </p>
          )}
        </div>
      </div>

      {/* 🏆 全班已保留的班級星獎品庫 (班級使用按鈕 使用則消失) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xl">🏆</span>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>全班班級星大獎庫</span>
                <span className="text-xs font-normal text-stone-500">(全班共享)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                全班已抽中並保留的大獎，點選「班級使用」後該項目將會扣除並消失
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold">
              共保留 {activeClassRewards.reduce((s, i) => s + (i.count || 1), 0)} 件
            </span>

            {/* 同步全班歷史抽獎紀錄 */}
            {onSyncClassHistory && (
              <button
                type="button"
                onClick={handleSyncClassDraws}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                title="從過去全班抽獎紀錄中比對匯入尚未歸戶的班級大獎"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-500' : ''}`} />
                <span>{isSyncing ? '同步中...' : '同步歷史紀錄'}</span>
              </button>
            )}

            {/* 手動發放班級大獎 */}
            {onAddClassWonReward && (
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-stone-800 text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>教師發放大獎</span>
              </button>
            )}
          </div>
        </div>

        {activeClassRewards.length === 0 ? (
          <div className="py-8 text-center rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 text-stone-500 text-xs space-y-2">
            <p>目前全班尚未有已保留的班級星大獎。</p>
            <p className="text-[11px] text-slate-500">
              抽中班級星或點選上方「同步歷史紀錄」即可將過去抽到的班級獎勵歸戶至此！
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeClassRewards.map((item) => {
              const rConf = getRarityConfig(item.rarity);
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 flex flex-col justify-between gap-3 shadow-2xs hover:shadow-xs transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border ${rConf.badgeBg} ${rConf.badgeText} ${rConf.borderColor}`}
                      >
                        <span>{rConf.emoji}</span>
                        <span>{rConf.label}</span>
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/60">
                        擁有 {item.count || 1} 份
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                      {item.name}
                    </h4>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-stone-500 dark:text-slate-500">
                      全班共同持有
                    </span>
                    {/* 班級使用按鈕：使用則消失 */}
                    <button
                      type="button"
                      onClick={() => setUseTarget(item)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-stone-800 font-bold text-xs shadow-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>班級使用</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 班級使用確認彈窗 */}
      {useTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-xl">
              <Gift className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                確認使用此班級大獎？
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                確定全班要使用【{useTarget.name}】嗎？
              </p>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>使用後該獎品將扣除 1 份，若數量歸零將立即從班級大獎庫中消失！</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUseTarget(null)}
                disabled={isUsing}
                className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmClassUse}
                disabled={isUsing}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-stone-800 text-xs font-black shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isUsing ? (
                  <span>處理中...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>確認使用 (消失)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 教師發放全班大獎彈窗 */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Gift className="w-4 h-4 text-indigo-500" />
                <span>手動發放全班大獎</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddClassRewardSubmit} className="space-y-3">
              {classRewardsPool.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    快速從班級星獎品庫選取
                  </label>
                  <select
                    value={selectedRewardId}
                    onChange={(e) => {
                      setSelectedRewardId(e.target.value);
                      if (e.target.value !== 'custom') {
                        const target = classRewardsPool.find((r) => r.id === e.target.value);
                        if (target) {
                          setCustomName(target.name);
                          setCustomRarity(target.rarity);
                          setCustomDesc(target.description || '');
                        }
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    <option value="custom">自訂獎品內容...</option>
                    {classRewardsPool.map((r) => (
                      <option key={r.id} value={r.id}>
                        {getRarityConfig(r.rarity).emoji} {r.name} ({getRarityConfig(r.rarity).label})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  獎品名稱 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="例如：同樂會點心派對、全班看電影一次"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    稀有度等級
                  </label>
                  <select
                    value={customRarity}
                    onChange={(e) => setCustomRarity(e.target.value as Rarity)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  >
                    {RARITIES.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.emoji} {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    發放數量
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={customCount}
                    onChange={(e) => setCustomCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  獎品說明備註 (選填)
                </label>
                <input
                  type="text"
                  placeholder="補充兌換規則或注意事項..."
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  disabled={isAdding}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isAdding}
                  className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-stone-800 text-xs font-bold shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isAdding ? <span>存入中...</span> : <span>確認發放存入</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
