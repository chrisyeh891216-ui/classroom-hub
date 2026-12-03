import React from 'react';
import { X, Sparkles, AlertCircle } from 'lucide-react';
import { Student } from '../types';

interface PersonalDrawConfirmModalProps {
  student: Student | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isDrawing: boolean;
  error?: string;
  drawError?: string;
}

export const PersonalDrawConfirmModal: React.FC<PersonalDrawConfirmModalProps> = ({
  student,
  isOpen,
  onClose,
  onConfirm,
  isDrawing,
  error,
  drawError,
}) => {
  if (!isOpen || !student) return null;
  const actualError = drawError || error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700 text-center">
        <div className="flex justify-end">
          <button
            onClick={onClose}
            disabled={isDrawing}
            className="p-1 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-3xl mb-2">🎁</div>

        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          {student.name}
        </h3>

        <p className="text-sm text-slate-600 dark:text-slate-300 my-4 leading-relaxed">
          本次抽獎將消耗 <strong className="text-rose-600 dark:text-rose-400">10 班級積分</strong>。
        </p>

        {actualError && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200 text-left flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actualError}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            disabled={isDrawing}
            onClick={onClose}
            className="py-2.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={isDrawing}
            onClick={onConfirm}
            className="py-2.5 px-4 text-xs font-bold text-stone-800 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-xs transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isDrawing ? (
              <span>抽獎中...</span>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>開始抽獎</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ClassDrawConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isDrawing: boolean;
  students?: Student[];
  error?: string;
  drawError?: string;
}

export const ClassDrawConfirmModal: React.FC<ClassDrawConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isDrawing,
  error,
  drawError,
}) => {
  if (!isOpen) return null;
  const actualError = drawError || error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700 text-center">
        <div className="flex justify-end">
          <button
            onClick={onClose}
            disabled={isDrawing}
            className="p-1 text-stone-500 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-3xl mb-2">🎉</div>

        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          全班大抽獎
        </h3>

        <p className="text-sm text-slate-600 dark:text-slate-300 my-4 leading-relaxed">
          本次抽獎將從全班每位學生扣除 <strong className="text-rose-600 dark:text-rose-400">20 班級積分</strong>。
        </p>

        {actualError && (
          <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200 text-left flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actualError}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-700">
          <button
            type="button"
            disabled={isDrawing}
            onClick={onClose}
            className="py-2.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded-xl cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={isDrawing}
            onClick={onConfirm}
            className="py-2.5 px-4 text-xs font-bold text-stone-800 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-xs transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isDrawing ? (
              <span>抽獎中...</span>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>開始抽獎</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
