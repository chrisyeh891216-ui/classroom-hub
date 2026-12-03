import React, { useState } from 'react';
import { X, Award, Sparkles, Trophy } from 'lucide-react';

interface ClassBonusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyBonus: (amount: number, reason: string) => Promise<void>;
  studentCount: number;
}

const QUICK_BONUSES = [1, 2, 3, 6, 8, 10];

export const ClassBonusModal: React.FC<ClassBonusModalProps> = ({
  isOpen,
  onClose,
  onApplyBonus,
  studentCount,
}) => {
  const [customAmount, setCustomAmount] = useState<number | ''>('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleQuickAdd = async (amount: number, desc: string) => {
    if (studentCount === 0) {
      setError('目前班級沒有學生可加分');
      return;
    }
    try {
      setIsSubmitting(true);
      setError('');
      await onApplyBonus(amount, desc);
      onClose();
    } catch (err: any) {
      setError(err?.message || '加分失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(customAmount);
    if (!amount || amount <= 0) {
      setError('請輸入大於 0 的有效點數');
      return;
    }
    if (studentCount === 0) {
      setError('目前班級沒有學生可加分');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await onApplyBonus(amount, reason.trim() || `全班加分 +${amount}`);
      onClose();
    } catch (err: any) {
      setError(err?.message || '加分失敗');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
            <Award className="w-5 h-5 text-amber-500" />
            <span>全班加分</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200 dark:border-rose-800">
              {error}
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">
            將為全班所有學生（共 {studentCount} 位）同時增加班級可用積分與累積總積分。
          </p>

          {/* Section 1: Competition shortcuts */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>競賽名次快捷加分</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isSubmitting || studentCount === 0}
                onClick={() => handleQuickAdd(10, '全班競賽 🥇 第一名獎勵 +10')}
                className="p-2.5 text-xs font-bold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-300 dark:border-amber-700 rounded-xl transition-all active:scale-95 disabled:opacity-50 text-center"
              >
                <div className="text-base">🥇</div>
                <div>第一名 +10</div>
              </button>
              <button
                type="button"
                disabled={isSubmitting || studentCount === 0}
                onClick={() => handleQuickAdd(8, '全班競賽 🥈 第二名獎勵 +8')}
                className="p-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 dark:hover:bg-stone-300 border border-slate-300 dark:border-slate-600 rounded-xl transition-all active:scale-95 disabled:opacity-50 text-center"
              >
                <div className="text-base">🥈</div>
                <div>第二名 +8</div>
              </button>
              <button
                type="button"
                disabled={isSubmitting || studentCount === 0}
                onClick={() => handleQuickAdd(6, '全班競賽 🥉 第三名獎勵 +6')}
                className="p-2.5 text-xs font-bold text-amber-950 dark:text-amber-300 bg-amber-100/60 dark:bg-amber-950/40 hover:bg-amber-200/60 dark:hover:bg-amber-900/50 border border-amber-400 dark:border-amber-800 rounded-xl transition-all active:scale-95 disabled:opacity-50 text-center"
              >
                <div className="text-base">🥉</div>
                <div>第三名 +6</div>
              </button>
            </div>
          </div>

          {/* Section 2: Quick Point values */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              快速加分快捷鍵
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_BONUSES.map((pts) => (
                <button
                  key={pts}
                  type="button"
                  disabled={isSubmitting || studentCount === 0}
                  onClick={() => handleQuickAdd(pts, `全班快速加分 +${pts}`)}
                  className="py-2 px-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-all active:scale-95 disabled:opacity-50 text-center"
                >
                  +{pts}
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: Custom Input */}
          <form onSubmit={handleCustomSubmit} className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              自訂全班加分點數
            </label>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-1">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="點數"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="加分說明（選填）"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !customAmount}
                className="px-5 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
              >
                {isSubmitting ? '加分中...' : '確認加分'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
