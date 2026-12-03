import React, { useState } from 'react';
import { Award, Trophy, Sparkles, Check, Plus, ChevronRight } from 'lucide-react';
import { Student } from '../types';

interface ClassBonusSectionProps {
  students?: Student[];
  studentsCount?: number;
  onApplyBonus?: (amount: number, reason: string) => Promise<void>;
  onOpenClassBonusModal?: () => void;
  onOpenModal?: () => void;
}

const QUICK_ACTIONS = [
  { amount: 1, label: '+1 分', desc: '平常表現優良', icon: '🌟' },
  { amount: 2, label: '+2 分', desc: '秩序/整潔優良', icon: '✨' },
  { amount: 3, label: '+3 分', desc: '競賽第三名 🥉', icon: '🥉' },
  { amount: 6, label: '+6 分', desc: '競賽第二名 🥈', icon: '🥈' },
  { amount: 8, label: '+8 分', desc: '競賽第一名 🥇', icon: '🥇' },
];

export const ClassBonusSection: React.FC<ClassBonusSectionProps> = ({
  students = [],
  studentsCount,
  onApplyBonus,
  onOpenClassBonusModal,
  onOpenModal,
}) => {
  const [customAmount, setCustomAmount] = useState<number | ''>('');
  const [customReason, setCustomReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const actualStudents = students || [];
  const studentCount = studentsCount !== undefined ? studentsCount : actualStudents.length;
  const hasStudents = studentCount > 0;

  const handleOpenModal = onOpenClassBonusModal || onOpenModal;

  const showToast = (msg: string) => {
    setSuccessMessage(msg);
    setErrorMessage('');
    setTimeout(() => {
      setSuccessMessage('');
    }, 3500);
  };

  const handleQuickAdd = async (amount: number, reasonText: string) => {
    if (!hasStudents) {
      setErrorMessage('目前班級沒有學生，請先新增學生！');
      return;
    }
    if (isProcessing) return;

    try {
      setIsProcessing(true);
      setErrorMessage('');
      await onApplyBonus(amount, reasonText);
      showToast(`已成功為全班 ${studentCount} 位同學每人 +${amount} 班級積分（${reasonText}）！`);
    } catch (err: any) {
      setErrorMessage(err?.message || '全班加分失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasStudents) {
      setErrorMessage('目前班級沒有學生，請先新增學生！');
      return;
    }
    const amount = Number(customAmount);
    if (!amount || amount <= 0) {
      setErrorMessage('請輸入大於 0 的有效點數');
      return;
    }
    if (isProcessing) return;

    try {
      setIsProcessing(true);
      setErrorMessage('');
      const reason = customReason.trim() || `全班加分 +${amount}`;
      await onApplyBonus(amount, reason);
      setCustomAmount('');
      setCustomReason('');
      showToast(`已成功為全班 ${studentCount} 位同學每人 +${amount} 班級積分（${reason}）！`);
    } catch (err: any) {
      setErrorMessage(err?.message || '全班加分失敗');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mt-8 mb-6">
      <div className="bg-white dark:bg-slate-800/90 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700/80 transition-all">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  全班榮譽加分
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800/60">
                  全體同步
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                為全班 {studentCount} 位同學同時增加可用積分與累積總積分
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenClassBonusModal}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <span>更多加分選項</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status Messages */}
        {successMessage && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2 animate-in fade-in duration-200">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-800 dark:text-rose-200 text-xs font-medium flex items-center gap-2 animate-in fade-in duration-200">
            <span>⚠️ {errorMessage}</span>
          </div>
        )}

        {/* Quick Presets Grid */}
        <div className="mt-4">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>一鍵快捷加分</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {QUICK_ACTIONS.map((item) => (
              <button
                key={item.amount}
                type="button"
                disabled={!hasStudents || isProcessing}
                onClick={() => handleQuickAdd(item.amount, item.desc)}
                className="group p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50/80 dark:hover:bg-amber-950/30 hover:border-amber-300 dark:hover:border-amber-700/70 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed flex flex-col justify-between cursor-pointer active:scale-98 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">{item.icon}</span>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 font-mono">
                    {item.label}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-300 mt-2 truncate">
                  {item.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inline Custom Form */}
        <form onSubmit={handleCustomSubmit} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60">
          <div className="text-xs font-bold text-slate-600 dark:text-slate-400 mb-2.5 flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-indigo-500" />
            <span>自訂事由與點數加分</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="w-full sm:w-32 shrink-0">
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={customAmount}
                  onChange={(e) =>
                    setCustomAmount(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value) || 0))
                  }
                  placeholder="點數 (如: 5)"
                  disabled={!hasStudents || isProcessing}
                  className="w-full pl-3 pr-8 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                />
                <span className="absolute right-2.5 top-2 text-xs text-slate-400 font-semibold pointer-events-none">
                  分
                </span>
              </div>
            </div>

            <div className="flex-1">
              <input
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="輸入加記事由（例：校慶大隊接力冠軍、整潔特優、戶外教學表現佳）"
                disabled={!hasStudents || isProcessing}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              />
            </div>

            <button
              type="submit"
              disabled={!hasStudents || !customAmount || isProcessing}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
            >
              {isProcessing ? (
                <span>加分中...</span>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5" />
                  <span>全班加分</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
