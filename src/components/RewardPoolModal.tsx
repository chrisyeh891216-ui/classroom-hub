import React, { useState } from 'react';
import {
  X,
  PackageOpen,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Gift,
  HelpCircle,
} from 'lucide-react';
import { Reward, StarType, Rarity, RewardEffectType, RARITIES } from '../types';

interface RewardPoolModalProps {
  isOpen: boolean;
  onClose: () => void;
  rewards?: Reward[];
  onAddReward: (reward: Omit<Reward, 'id'>) => Promise<void>;
  onUpdateReward: (id: string, updates: Partial<Omit<Reward, 'id'>>) => Promise<void>;
  onDeleteReward: (id: string) => Promise<void>;
  onResetDefaultRewards?: () => Promise<number | void>;
}

export const RewardPoolModal: React.FC<RewardPoolModalProps> = ({
  isOpen,
  onClose,
  rewards = [],
  onAddReward,
  onUpdateReward,
  onDeleteReward,
  onResetDefaultRewards,
}) => {
  const [activeTab, setActiveTab] = useState<StarType>('personal');

  // Add/Edit modal state
  const [targetStarType, setTargetStarType] = useState<StarType>('personal');
  const [targetRarity, setTargetRarity] = useState<Rarity>('rare');
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [effectType, setEffectType] = useState<RewardEffectType>('text');
  const [personalPointsValue, setPersonalPointsValue] = useState<number | ''>('');
  const [classPointsValue, setClassPointsValue] = useState<number | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Reset defaults status
  const [isResetting, setIsResetting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  if (!isOpen) return null;

  const safeRewards = rewards || [];
  const currentTabRewards = safeRewards.filter((r) => r.starType === activeTab);

  const openAddForm = (starType: StarType, rarity: Rarity) => {
    setTargetStarType(starType);
    setTargetRarity(rarity);
    setEditingReward(null);
    setName('');
    setDescription('');
    setEffectType('text');
    setPersonalPointsValue('');
    setClassPointsValue('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (reward: Reward) => {
    setTargetStarType(reward.starType);
    setTargetRarity(reward.rarity);
    setEditingReward(reward);
    setName(reward.name);
    setDescription(reward.description || '');
    setEffectType(reward.effectType || 'text');
    setPersonalPointsValue(reward.personalPointsValue !== undefined ? reward.personalPointsValue : '');
    setClassPointsValue(reward.classPointsValue !== undefined ? reward.classPointsValue : '');
    setFormError('');
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('請填寫獎品名稱');
      return;
    }

    // Validation for points
    if (effectType === 'personal_points' || effectType === 'both_points') {
      const pVal = Number(personalPointsValue);
      if (isNaN(pVal) || pVal < 0) {
        setFormError('請填寫有效的個人加分點數（大於等於 0）');
        return;
      }
    }

    if (effectType === 'class_points' || effectType === 'both_points') {
      const cVal = Number(classPointsValue);
      if (isNaN(cVal) || cVal < 0) {
        setFormError('請填寫有效的全班加分點數（大於等於 0）');
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setFormError('');

      const rewardData: Omit<Reward, 'id'> = {
        starType: targetStarType,
        rarity: targetRarity,
        name: name.trim(),
        effectType,
      };

      if (description.trim()) {
        rewardData.description = description.trim();
      }

      if (effectType === 'personal_points' || effectType === 'both_points') {
        rewardData.personalPointsValue = Number(personalPointsValue) || 0;
      }

      if (effectType === 'class_points' || effectType === 'both_points') {
        rewardData.classPointsValue = Number(classPointsValue) || 0;
      }

      if (editingReward) {
        await onUpdateReward(editingReward.id, rewardData);
      } else {
        await onAddReward(rewardData);
      }

      setIsFormOpen(false);
      setSuccessMessage(editingReward ? '獎品修改成功！' : '獎品新增成功！');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      console.error('Error saving reward:', err);
      setFormError(err?.message || '儲存失敗，請檢查網路連線或稍後再試');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, rewardName: string) => {
    if (window.confirm(`確定要刪除獎品「${rewardName}」嗎？`)) {
      try {
        await onDeleteReward(id);
        setSuccessMessage('獎品已刪除');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err: any) {
        console.error('Error deleting reward:', err);
        alert(err?.message || '刪除失敗，請稍後再試');
      }
    }
  };

  const handleResetDefaults = async () => {
    if (!onResetDefaultRewards) return;
    if (
      window.confirm(
        '⚠️ 確定要將本班的「個人星」與「班級星」獎池重置為系統標準預設獎池嗎？\n\n這將會補齊 5 個階層的所有標準獎勵（稀有 50%、超稀有 28%、史詩 15%、神話 5%、傳奇 2%）。'
      )
    ) {
      try {
        setIsResetting(true);
        await onResetDefaultRewards();
        setSuccessMessage('已成功恢復系統預設標準獎池！');
        setTimeout(() => setSuccessMessage(''), 4000);
      } catch (err: any) {
        console.error('Error resetting default rewards:', err);
        alert(err?.message || '重置獎池失敗');
      } finally {
        setIsResetting(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
        {/* Modal Top */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <PackageOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              獎池管理
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {onResetDefaultRewards && (
              <button
                type="button"
                onClick={handleResetDefaults}
                disabled={isResetting}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                title="若獎池有缺失或想重設，點此恢復標準獎池"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                <span>{isResetting ? '恢復中...' : '恢復預設獎池'}</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Alert */}
        {successMessage && (
          <div className="mt-3 p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 shrink-0 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Tab Selection & Top Action */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700 py-3 shrink-0">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('personal')}
              className={`flex items-center gap-2 px-4 sm:px-5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'personal'
                  ? 'bg-indigo-600 text-stone-800 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300'
              }`}
            >
              <span>👤 個人星獎池</span>
              <span className="text-[10px] opacity-80 font-mono">
                ({rewards.filter((r) => r.starType === 'personal').length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('class')}
              className={`flex items-center gap-2 px-4 sm:px-5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'class'
                  ? 'bg-indigo-600 text-stone-800 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300'
              }`}
            >
              <span>👥 班級星獎池</span>
              <span className="text-[10px] opacity-80 font-mono">
                ({rewards.filter((r) => r.starType === 'class').length})
              </span>
            </button>
          </div>

          {/* Quick Add Button */}
          <button
            type="button"
            onClick={() => openAddForm(activeTab, 'rare')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">新增自訂獎品</span>
            <span className="sm:hidden">新增</span>
          </button>
        </div>

        {/* Pool Content List: 5 rarities */}
        <div className="overflow-y-auto py-3 space-y-4 flex-1 pr-1">
          {RARITIES.map((rarity) => {
            const tierRewards = currentTabRewards.filter((r) => r.rarity === rarity.key);
            const isEmpty = tierRewards.length === 0;

            return (
              <div
                key={rarity.key}
                className={`rounded-xl border p-3.5 sm:p-4 transition-all ${
                  isEmpty
                    ? 'border-rose-300 dark:border-rose-800/80 bg-rose-50/20'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30'
                }`}
              >
                {/* Tier Header */}
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200/70 dark:border-slate-700/60">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-base">{rarity.emoji}</span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {rarity.label}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono">
                      機率 {rarity.rate}%
                    </span>
                    <span className="text-xs text-stone-500">
                      ({tierRewards.length} 項)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddForm(activeTab, rarity.key)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>新增</span>
                  </button>
                </div>

                {/* Empty alert */}
                {isEmpty ? (
                  <div className="flex items-center justify-between gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-lg text-xs font-medium border border-rose-200/60 dark:border-rose-900/40">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                      <span>
                        此層獎池目前沒有任何獎品！抽獎前必須至少有一項獎品。
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddForm(activeTab, rarity.key)}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-stone-800 rounded text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      立刻新增
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {tierRewards.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex items-start justify-between gap-2 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </h4>
                          {item.description && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                              {item.description}
                            </p>
                          )}
                          <div className="mt-1">
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded">
                              {item.effectType === 'text' && '純文字獎勵'}
                              {item.effectType === 'personal_points' && `個人 +${item.personalPointsValue || 0}`}
                              {item.effectType === 'class_points' && `全班每人 +${item.classPointsValue || 0}`}
                              {item.effectType === 'both_points' &&
                                `個人 +${item.personalPointsValue || 0} / 全班 +${item.classPointsValue || 0}`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            className="p-1.5 text-stone-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-md cursor-pointer transition-colors"
                            title="修改獎品"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id, item.name)}
                            className="p-1.5 text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md cursor-pointer transition-colors"
                            title="刪除獎品"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between shrink-0">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            獎池支援個人加分、全班加分或自訂文字獎勵
          </div>
          <div className="flex items-center gap-2">
            {onResetDefaultRewards && (
              <button
                type="button"
                onClick={handleResetDefaults}
                disabled={isResetting}
                className="sm:hidden px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-lg border border-slate-200"
              >
                恢復預設
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg cursor-pointer"
            >
              完成關閉
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-stone-50/75 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Gift className="w-4 h-4 text-indigo-600" />
                <span>{editingReward ? '修改獎品' : '新增獎品'}</span>
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-stone-500 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-3.5">
              {formError && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200">
                  {formError}
                </div>
              )}

              {/* Target StarType & Rarity Selectors */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    所屬獎池
                  </label>
                  <select
                    value={targetStarType}
                    onChange={(e) => setTargetStarType(e.target.value as StarType)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white font-bold"
                  >
                    <option value="personal">👤 個人星獎池</option>
                    <option value="class">👥 班級星獎池</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    稀有度階層
                  </label>
                  <select
                    value={targetRarity}
                    onChange={(e) => setTargetRarity(e.target.value as Rarity)}
                    className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white font-bold"
                  >
                    {RARITIES.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.emoji} {r.label} ({r.rate}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  獎品名稱 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：老師請喝飲料、個人 +5、全班每人 +2"
                  required
                  autoFocus
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  獎品說明（選填）
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="例如：由老師代訂外送飲料、下週自由選座位"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  獎品效果類型
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      effectType === 'text'
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 font-bold text-indigo-900 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="effectType"
                      value="text"
                      checked={effectType === 'text'}
                      onChange={() => setEffectType('text')}
                      className="text-indigo-600"
                    />
                    <span>純文字獎勵</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      effectType === 'personal_points'
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 font-bold text-indigo-900 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="effectType"
                      value="personal_points"
                      checked={effectType === 'personal_points'}
                      onChange={() => setEffectType('personal_points')}
                      className="text-indigo-600"
                    />
                    <span>個人加分</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      effectType === 'class_points'
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 font-bold text-indigo-900 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="effectType"
                      value="class_points"
                      checked={effectType === 'class_points'}
                      onChange={() => setEffectType('class_points')}
                      className="text-indigo-600"
                    />
                    <span>全班加分</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                      effectType === 'both_points'
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/60 font-bold text-indigo-900 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="effectType"
                      value="both_points"
                      checked={effectType === 'both_points'}
                      onChange={() => setEffectType('both_points')}
                      className="text-indigo-600"
                    />
                    <span>個人＋全班加分</span>
                  </label>
                </div>
              </div>

              {/* Dynamic inputs based on effect */}
              {effectType === 'personal_points' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    個人加分：+ X 分 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={personalPointsValue}
                    onChange={(e) =>
                      setPersonalPointsValue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    placeholder="點數 (例如：5)"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                  />
                </div>
              )}

              {effectType === 'class_points' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    全班加分：全班每人 + X 分 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={classPointsValue}
                    onChange={(e) =>
                      setClassPointsValue(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    placeholder="點數 (例如：2)"
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                  />
                </div>
              )}

              {effectType === 'both_points' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      抽中者 + X <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={personalPointsValue}
                      onChange={(e) =>
                        setPersonalPointsValue(e.target.value === '' ? '' : Number(e.target.value))
                      }
                      placeholder="抽中者點數"
                      required
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      全班每人 + Y <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={classPointsValue}
                      onChange={(e) =>
                        setClassPointsValue(e.target.value === '' ? '' : Number(e.target.value))
                      }
                      placeholder="全班每人點數"
                      required
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? '儲存中...' : '儲存獎品'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
