import React, { useState, useEffect } from 'react';
import {
  X,
  Trash2,
  Edit3,
  ShieldAlert,
  Gift,
  Plus,
  Minus,
  RotateCw,
  Sparkles,
  Package,
  Calendar,
  Check,
} from 'lucide-react';
import { Student, StudentGroup, Reward, Rarity, RARITIES, StudentWonReward } from '../types';
import {
  adjustStudentWonRewardCount,
  deleteStudentWonReward,
  addCustomWonRewardToStudent,
  syncStudentPastDrawHistory,
  useStudentWonReward,
} from '../services/dataService';

interface EditStudentModalProps {
  student: Student | null;
  groups?: StudentGroup[];
  rewards?: Reward[];
  classId?: string;
  isOpen: boolean;
  initialTab?: 'front' | 'back';
  onClose: () => void;
  onUpdate: (
    id: string,
    updates: Partial<Pick<Student, 'name' | 'seatNumber' | 'role' | 'groupId' | 'groupName'>>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const COMMON_ROLES = ['班長', '副班長', '學藝', '衛生', '圖書', '資訊', '午餐', '風紀', '體育'];

export const EditStudentModal: React.FC<EditStudentModalProps> = ({
  student,
  groups = [],
  rewards = [],
  classId,
  isOpen,
  initialTab = 'front',
  onClose,
  onUpdate,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<'front' | 'back'>('front');

  // Front side state
  const [name, setName] = useState('');
  const [seatNumber, setSeatNumber] = useState<number | ''>('');
  const [role, setRole] = useState('');
  const [groupId, setGroupId] = useState('');
  const [isDeletingConfirm, setIsDeletingConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Back side (Won rewards) state
  const [localWonRewards, setLocalWonRewards] = useState<StudentWonReward[]>([]);
  const [isAddRewardOpen, setIsAddRewardOpen] = useState(false);
  const [selectedRewardId, setSelectedRewardId] = useState<string>('custom');
  const [customRewardName, setCustomRewardName] = useState('');
  const [customRewardRarity, setCustomRewardRarity] = useState<Rarity>('rare');
  const [customRewardCount, setCustomRewardCount] = useState<number>(1);
  const [isRewardLoading, setIsRewardLoading] = useState(false);
  const [rewardActionMsg, setRewardActionMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (student && isOpen) {
      setName(student.name);
      setSeatNumber(student.seatNumber);
      setRole(student.role || '');
      setGroupId(student.groupId || '');
      setIsDeletingConfirm(false);
      setError('');
      setActiveTab(initialTab);
      setLocalWonRewards(student.wonRewards || []);
      setIsAddRewardOpen(false);
      setSelectedRewardId('custom');
      setCustomRewardName('');
      setCustomRewardRarity('rare');
      setCustomRewardCount(1);
      setRewardActionMsg(null);
    }
  }, [student?.id, isOpen, initialTab]);

  // Keep local won rewards synced if student prop updates externally
  useEffect(() => {
    if (student?.wonRewards) {
      setLocalWonRewards(student.wonRewards);
    }
  }, [student?.wonRewards]);

  if (!isOpen || !student) return null;

  const totalRewardsCount = localWonRewards.reduce((sum, item) => sum + (item.count || 1), 0);

  // Front side save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (seatNumber === '' || Number(seatNumber) <= 0) {
      setError('請輸入有效的座號');
      return;
    }
    if (!name.trim()) {
      setError('請輸入學生姓名');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      const selectedGroup = groups.find((g) => g.id === groupId);
      await onUpdate(student.id, {
        seatNumber: Number(seatNumber),
        name: name.trim(),
        role: role.trim(),
        groupId: groupId || '',
        groupName: selectedGroup ? selectedGroup.name : '',
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || '更新失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsSubmitting(true);
      await onDelete(student.id);
      onClose();
    } catch (err: any) {
      setError(err?.message || '刪除失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Back side: Adjust reward count (+1 / -1)
  const handleAdjustCount = async (rewardItemId: string, delta: number) => {
    if (!student) return;

    // 1. Optimistic UI update
    setLocalWonRewards((prev) =>
      prev.map((item) => {
        if (item.id === rewardItemId) {
          const newCount = Math.max(0, (item.count || 1) + delta);
          return { ...item, count: newCount };
        }
        return item;
      })
    );

    // 2. Background Firestore update
    try {
      await adjustStudentWonRewardCount(student.id, rewardItemId, delta);
    } catch (err: any) {
      console.error('Error adjusting reward count:', err);
      setRewardActionMsg({ text: '更新獎品數量失敗，請重新整理', type: 'error' });
    }
  };

  // Back side: Use reward item (使用則消失/減一)
  const handleUseRewardItem = async (rewardItemId: string, rewardName: string) => {
    if (!student) return;

    // Optimistic UI update: decrement, filter out if reaches 0
    setLocalWonRewards((prev) =>
      prev
        .map((item) =>
          item.id === rewardItemId ? { ...item, count: (item.count || 1) - 1 } : item
        )
        .filter((item) => (item.count || 0) > 0)
    );

    try {
      if (classId) {
        await useStudentWonReward(classId, student.id, rewardItemId);
      } else {
        await adjustStudentWonRewardCount(student.id, rewardItemId, -1);
      }
      setRewardActionMsg({
        text: `🎉 已使用【${rewardName}】（若數量為 0 已自動消失）`,
        type: 'success',
      });
      setTimeout(() => setRewardActionMsg(null), 3000);
    } catch (err: any) {
      console.error('Error using student reward item:', err);
      setRewardActionMsg({ text: '使用獎品失敗，請稍後重試', type: 'error' });
    }
  };

  // Back side: Delete reward item
  const handleDeleteRewardItem = async (rewardItemId: string, rewardName: string) => {
    if (!student) return;
    if (!window.confirm(`確定要從學生背包中刪除【${rewardName}】嗎？`)) return;

    // Optimistic UI update
    setLocalWonRewards((prev) => prev.filter((item) => item.id !== rewardItemId));

    try {
      await deleteStudentWonReward(student.id, rewardItemId);
      setRewardActionMsg({ text: `已成功刪除【${rewardName}】`, type: 'success' });
      setTimeout(() => setRewardActionMsg(null), 3000);
    } catch (err: any) {
      console.error('Error deleting reward item:', err);
      setRewardActionMsg({ text: '刪除獎品失敗，請稍後重試', type: 'error' });
    }
  };

  // Back side: Add custom or pool reward
  const handleAddRewardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    let rewardNameToAdd = customRewardName.trim();
    let rarityToAdd: Rarity = customRewardRarity;
    let descToAdd = '';
    let rewardIdToAdd = '';
    let starTypeToAdd: 'personal' | 'class' = 'personal';

    if (selectedRewardId !== 'custom') {
      const template = rewards.find((r) => r.id === selectedRewardId);
      if (template) {
        rewardNameToAdd = template.name;
        rarityToAdd = template.rarity;
        descToAdd = template.description || '';
        rewardIdToAdd = template.id;
        starTypeToAdd = template.starType;
      }
    }

    if (!rewardNameToAdd) {
      setRewardActionMsg({ text: '請輸入或選擇獎品名稱', type: 'error' });
      return;
    }

    try {
      setIsRewardLoading(true);
      const countToAdd = Math.max(1, Number(customRewardCount) || 1);

      // Optimistic update
      const now = Date.now();
      setLocalWonRewards((prev) => {
        const existingIdx = prev.findIndex(
          (item) =>
            (rewardIdToAdd && item.rewardId === rewardIdToAdd) ||
            (item.name === rewardNameToAdd && item.rarity === rarityToAdd)
        );
        if (existingIdx >= 0) {
          const copy = [...prev];
          copy[existingIdx] = {
            ...copy[existingIdx],
            count: (copy[existingIdx].count || 1) + countToAdd,
          };
          return copy;
        }
        return [
          {
            id: `rw_${now}`,
            rewardId: rewardIdToAdd,
            name: rewardNameToAdd,
            rarity: rarityToAdd,
            starType: starTypeToAdd,
            description: descToAdd,
            count: countToAdd,
            obtainedAt: now,
          },
          ...prev,
        ];
      });

      const updated = await addCustomWonRewardToStudent(student.id, {
        name: rewardNameToAdd,
        rarity: rarityToAdd,
        starType: starTypeToAdd,
        description: descToAdd,
        rewardId: rewardIdToAdd,
        count: countToAdd,
      });

      if (updated && updated.length > 0) {
        setLocalWonRewards(updated);
      }

      setIsAddRewardOpen(false);
      setCustomRewardName('');
      setCustomRewardCount(1);
      setSelectedRewardId('custom');
      setRewardActionMsg({ text: `🎉 已成功為學生存入【${rewardNameToAdd}】共 ${countToAdd} 件！`, type: 'success' });
      setTimeout(() => setRewardActionMsg(null), 3500);
    } catch (err: any) {
      console.error('Error adding reward:', err);
      setRewardActionMsg({ text: err?.message || '發放獎品失敗', type: 'error' });
    } finally {
      setIsRewardLoading(false);
    }
  };

  // Back side: Sync from past draw history
  const handleSyncHistory = async () => {
    if (!student || !classId) return;
    try {
      setIsRewardLoading(true);
      setRewardActionMsg(null);
      const res = await syncStudentPastDrawHistory(student.id, classId);
      if (res.updatedRewards) {
        setLocalWonRewards(res.updatedRewards);
      }
      if (res.syncedCount > 0) {
        setRewardActionMsg({
          text: `🎉 已從過去抽獎紀錄中同步匯入 ${res.syncedCount} 筆獎品！`,
          type: 'success',
        });
      } else {
        setRewardActionMsg({
          text: '過去抽獎紀錄已完全同步或無歷史紀錄',
          type: 'success',
        });
      }
      setTimeout(() => setRewardActionMsg(null), 3500);
    } catch (err: any) {
      console.error('Error syncing history:', err);
      setRewardActionMsg({ text: '同步歷史抽獎紀錄失敗：' + (err?.message || ''), type: 'error' });
    } finally {
      setIsRewardLoading(false);
    }
  };

  const getRarityConfig = (rKey?: Rarity) => {
    return RARITIES.find((r) => r.key === rKey) || RARITIES[0];
  };

  const formattedSeat = String(student.seatNumber).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-50/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-700 my-auto transition-all">
        {/* Header with Title & Close button */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-extrabold text-lg">
            <span className="bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-lg text-sm font-bold">
              {formattedSeat} 號
            </span>
            <span className="truncate">{student.name}</span>
            <span className="text-xs font-normal text-stone-500 dark:text-slate-500">
              個人檔案卡
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors cursor-pointer"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Front / Back Card Flip Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl my-4">
          <button
            type="button"
            onClick={() => setActiveTab('front')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'front'
                ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs border border-slate-200/60 dark:border-slate-700 font-extrabold'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            <span>📇 正面 (基本資料)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('back')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'back'
                ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs border border-slate-200/60 dark:border-slate-700 font-extrabold'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Gift className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>🎁 背面 (獎品存摺)</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                totalRewardsCount > 0
                  ? 'bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-200'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {totalRewardsCount}
            </span>
          </button>
        </div>

        {/* Action message banner */}
        {rewardActionMsg && (
          <div
            className={`p-2.5 mb-3 text-xs rounded-lg border flex items-center gap-2 ${
              rewardActionMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{rewardActionMsg.text}</span>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 1: 正面 (基本資料管理) */}
        {/* ================================================================= */}
        {activeTab === 'front' && (
          <>
            {isDeletingConfirm ? (
              <div className="space-y-4 py-2">
                <div className="p-4 bg-rose-50 dark:bg-rose-950/50 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                    <span>確定要刪除學生嗎？</span>
                  </div>
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    將刪除 <strong>{student.seatNumber} 號 {student.name}</strong> 的全部資料、積分與獲得獎品，此操作無法復原。
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsDeletingConfirm(false)}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSubmitting}
                    className="px-4 py-2 text-xs font-bold text-stone-800 bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    {isSubmitting ? '刪除中...' : '確認刪除'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-3.5">
                {error && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200 dark:border-rose-800">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      學生座號
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="99"
                      value={seatNumber}
                      onChange={(e) => setSeatNumber(e.target.value === '' ? '' : Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      學生姓名
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    班級職位（選填）
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="例如：班長、衛生、圖書、資訊"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                  {/* Quick role tags */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {COMMON_ROLES.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className="px-2 py-0.5 text-[11px] bg-slate-100 dark:bg-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-600 dark:text-slate-300 rounded-md transition-colors cursor-pointer"
                      >
                        {r}
                      </button>
                    ))}
                    {role && (
                      <button
                        type="button"
                        onClick={() => setRole('')}
                        className="px-2 py-0.5 text-[11px] bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 rounded-md cursor-pointer"
                      >
                        清除職位
                      </button>
                    )}
                  </div>
                </div>

                {/* Group Selection */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    所屬分組
                  </label>
                  <select
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white font-medium cursor-pointer"
                  >
                    <option value="">(無分組 / 未分組)</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Current points stats */}
                <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-900/30 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">目前累積點數</span>
                  <div className="flex items-center gap-3 font-bold">
                    <span className="text-amber-600 dark:text-amber-400">
                      可用積分: {student.currentPoints}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      累計總分: {student.totalPoints}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setIsDeletingConfirm(true)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>刪除學生</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={isSubmitting}
                      className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                    >
                      {isSubmitting ? '儲存中...' : '儲存變更'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* TAB 2: 背面 (抽到的獎品背包與存摺，可自由增減) */}
        {/* ================================================================= */}
        {activeTab === 'back' && (
          <div className="space-y-3.5">
            {/* Action Bar: Title + Add Button + Sync History */}
            <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>獎品存摺清單</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  保留學生所有抽到的獎勵，可隨時核銷或增減數量
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {classId && (
                  <button
                    type="button"
                    onClick={handleSyncHistory}
                    disabled={isRewardLoading}
                    title="從過去抽獎紀錄同步獎品至此背面"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-stone-300 transition-colors cursor-pointer"
                  >
                    <RotateCw className={`w-3.5 h-3.5 ${isRewardLoading ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">歷史</span>同步
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsAddRewardOpen(!isAddRewardOpen)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-stone-800 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isAddRewardOpen ? '收起表單' : '手動發放獎品'}</span>
                </button>
              </div>
            </div>

            {/* Quick Add / Grant Reward Form */}
            {isAddRewardOpen && (
              <form
                onSubmit={handleAddRewardSubmit}
                className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60 space-y-2.5 animate-in fade-in"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>新增獎品給此學生</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddRewardOpen(false)}
                    className="text-stone-500 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Source Selection: From Reward Pool vs Custom */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    選取現有獎池獎品 或 自訂獎品
                  </label>
                  <select
                    value={selectedRewardId}
                    onChange={(e) => setSelectedRewardId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:ring-1 focus:ring-emerald-500 font-medium cursor-pointer"
                  >
                    <option value="custom">✏️ 手動自訂獎品名稱</option>
                    {rewards.length > 0 && (
                      <optgroup label="── 班級獎池現有獎品 ──">
                        {rewards.map((r) => {
                          const rConf = getRarityConfig(r.rarity);
                          return (
                            <option key={r.id} value={r.id}>
                              {rConf.emoji} [{rConf.label}] {r.name}
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                  </select>
                </div>

                {/* Custom details if selected 'custom' */}
                {selectedRewardId === 'custom' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        獎品名稱
                      </label>
                      <input
                        type="text"
                        placeholder="例如：免寫作業一次、老師請喝奶茶"
                        value={customRewardName}
                        onChange={(e) => setCustomRewardName(e.target.value)}
                        required
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        稀有度階級
                      </label>
                      <select
                        value={customRewardRarity}
                        onChange={(e) => setCustomRewardRarity(e.target.value as Rarity)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-medium cursor-pointer"
                      >
                        {RARITIES.map((r) => (
                          <option key={r.key} value={r.key}>
                            {r.emoji} {r.label} ({r.enLabel})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Quantity */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      發放數量:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="99"
                      value={customRewardCount}
                      onChange={(e) => setCustomRewardCount(Math.max(1, Number(e.target.value)))}
                      className="w-16 px-2 py-1 text-xs text-center font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                    />
                    <span className="text-xs text-slate-500">件</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isRewardLoading}
                    className="px-3.5 py-1.5 text-xs font-bold text-stone-800 bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    {isRewardLoading ? '存入中...' : '確認發放存入'}
                  </button>
                </div>
              </form>
            )}

            {/* List of won rewards */}
            <div className="max-h-72 overflow-y-auto pr-1 space-y-2.5">
              {localWonRewards.length === 0 ? (
                <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-2">
                  <Package className="w-8 h-8 text-stone-500 mx-auto opacity-70" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    此學生背包目前尚無獎品
                  </p>
                  <p className="text-[11px] text-stone-500 max-w-xs mx-auto">
                    當學生進行「個人抽獎」或全班抽獎時，抽到的獎品會自動保留在此處；您也可以點擊上方「手動發放獎品」直接存入！
                  </p>
                </div>
              ) : (
                localWonRewards.map((item) => {
                  const rConf = getRarityConfig(item.rarity);
                  const isDepleted = (item.count || 0) <= 0;
                  const formattedDate = item.obtainedAt
                    ? new Date(item.obtainedAt).toLocaleDateString('zh-TW', {
                        month: 'numeric',
                        day: 'numeric',
                      })
                    : '';

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        isDepleted
                          ? 'bg-slate-100/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                          : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 shadow-2xs hover:border-emerald-300 dark:hover:border-emerald-700'
                      }`}
                    >
                      {/* Left: Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border ${rConf.badgeBg} ${rConf.badgeText} ${rConf.borderColor}`}
                          >
                            <span>{rConf.emoji}</span>
                            <span>{rConf.label}</span>
                          </span>

                          <h5
                            className={`text-sm font-bold truncate ${
                              isDepleted
                                ? 'line-through text-stone-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {item.name}
                          </h5>
                        </div>

                        {item.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mb-0.5">
                            {item.description}
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-[10px] text-stone-500 dark:text-slate-500">
                          {formattedDate && (
                            <span className="flex items-center gap-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>{formattedDate} 抽中</span>
                            </span>
                          )}
                          {isDepleted && (
                            <span className="text-amber-600 dark:text-amber-400 font-bold">
                              (已全數核銷兌換完畢)
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right: Quantity Adjustments (並可以增減) */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Minus button */}
                        <button
                          type="button"
                          onClick={() => handleAdjustCount(item.id, -1)}
                          disabled={isDepleted}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-90 font-bold text-sm cursor-pointer"
                          title="減少 1 件 (例如學生已兌換使用)"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>

                        {/* Quantity display */}
                        <span
                          className={`min-w-10 px-2 py-1 text-center rounded-md font-extrabold text-xs tabular-nums border ${
                            isDepleted
                              ? 'bg-slate-100 dark:bg-slate-800 text-stone-500 border-slate-200 dark:border-slate-700'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          {item.count || 0} 件
                        </span>

                        {/* Plus button */}
                        <button
                          type="button"
                          onClick={() => handleAdjustCount(item.id, 1)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-all active:scale-90 font-bold text-sm cursor-pointer"
                          title="增加 1 件 (補發獎品)"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>

                        {/* Use button (使用則消失) */}
                        <button
                          type="button"
                          onClick={() => handleUseRewardItem(item.id, item.name)}
                          disabled={isDepleted}
                          className="px-2 py-1 rounded-lg bg-[#8a7a66] hover:bg-purple-700 text-stone-800 font-bold text-xs shadow-xs active:scale-90 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="學生使用此獎品（扣除 1 份，若為 0 則消失）"
                        >
                          <Check className="w-3 h-3 text-emerald-700" />
                          <span>使用</span>
                        </button>

                        {/* Delete button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteRewardItem(item.id, item.name)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors ml-0.5 cursor-pointer"
                          title="從學生背包中刪除此獎品"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Info & Close */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {totalRewardsCount > 0 ? (
                  <>
                    目前保留 <strong className="text-emerald-600 dark:text-emerald-400">{localWonRewards.length}</strong> 種獎勵，合計 <strong className="text-emerald-600 dark:text-emerald-400">{totalRewardsCount}</strong> 件
                  </>
                ) : (
                  '尚未獲得獎品'
                )}
              </span>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                完成
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
