import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Trophy, Check } from 'lucide-react';
import { Reward, Rarity, StarType, RARITIES } from '../types';

interface DrawCelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reward?: Reward;
  rarity?: Rarity;
  targetType?: StarType;
  studentName?: string;
  result?: {
    reward: Reward;
    rarity: Rarity;
    targetType: StarType;
    studentName?: string;
  } | null;
}

export const DrawCelebrationModal: React.FC<DrawCelebrationModalProps> = ({
  isOpen,
  onClose,
  reward,
  rarity,
  targetType = 'personal',
  studentName,
  result,
}) => {
  const actualReward = result?.reward || reward;
  const actualRarity = result?.rarity || rarity || 'common';
  const actualTargetType = result?.targetType || targetType;
  const actualStudentName = result?.studentName || studentName;

  useEffect(() => {
    if (isOpen && actualReward) {
      try {
        const isHighTier = actualRarity === 'mythic' || actualRarity === 'legendary';
        confetti({
          particleCount: isHighTier ? 160 : 90,
          spread: isHighTier ? 100 : 70,
          origin: { y: 0.6 },
          colors: actualRarity === 'legendary'
            ? ['#fbbf24', '#f59e0b', '#d97706', '#ffffff', '#ec4899']
            : actualRarity === 'mythic'
            ? ['#ef4444', '#dc2626', '#f43f5e', '#fbbf24', '#ffffff']
            : ['#f59e0b', '#10b981', '#6366f1', '#ec4899', '#3b82f6'],
        });
      } catch (err) {
        console.error('Confetti error:', err);
      }
    }
  }, [isOpen, actualReward, actualRarity]);

  if (!isOpen || !actualReward) return null;

  const rarityInfo = RARITIES.find((r) => r.key === actualRarity) || RARITIES[0];
  const isClassStar = actualTargetType === 'class';
  const displayName = isClassStar ? '全班獎勵' : actualStudentName || '同學';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div
        className={`bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-8 text-center shadow-2xl border-2 ${rarityInfo.borderColor} relative overflow-hidden`}
      >
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-400 via-indigo-500 to-emerald-400" />

        <div className="my-2">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black tracking-widest uppercase bg-slate-100 dark:bg-slate-800 shadow-xs mb-2">
            <span className="text-base">{rarityInfo.emoji}</span>
            <span className={rarityInfo.colorClass}>{rarityInfo.label}</span>
            <span className="text-stone-500 dark:text-slate-500 font-mono text-[10px]">
              {rarityInfo.enLabel}
            </span>
          </div>
        </div>

        <div className="my-4">
          <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {isClassStar ? '🎉 恭喜全班獲得' : '🎉 恭喜學生'}
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {displayName}
          </div>
        </div>

        <div
          className={`my-6 p-6 rounded-2xl ${rarityInfo.badgeBg} border ${rarityInfo.borderColor}/40 shadow-inner`}
        >
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {actualReward.name}
          </div>

          {actualReward.description && (
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
              {actualReward.description}
            </p>
          )}

          {actualReward.effectType !== 'text' && (
            <div className="mt-3 pt-3 border-t border-slate-300/40 dark:border-slate-700/60 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Sparkles className="w-4 h-4" />
              <span>
                {actualReward.effectType === 'personal_points' &&
                  `已自動為 ${displayName} +${actualReward.personalPointsValue} 分！`}
                {actualReward.effectType === 'class_points' &&
                  `已自動為全班每人 +${actualReward.classPointsValue} 分！`}
                {actualReward.effectType === 'both_points' &&
                  `已自動為抽中者 +${actualReward.personalPointsValue} 分、全班每人 +${actualReward.classPointsValue} 分！`}
              </span>
            </div>
          )}
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="w-full py-3.5 px-6 text-sm font-black text-stone-800 bg-stone-50 hover:bg-stone-200 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-xl shadow-md active:scale-95 transition-transform cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
