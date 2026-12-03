import React, { useState, useEffect } from 'react';
import { School, Sparkles, User, AlertCircle, Loader2, Calendar, Hash } from 'lucide-react';

interface CreateClassModalProps {
  isOpen: boolean;
  teacherEmail: string;
  defaultTeacherName?: string;
  onCreateClass: (
    teacherName: string,
    academicYear: string,
    classNumber: string,
    customClassName?: string
  ) => Promise<void>;
  onClose?: () => void;
  onLogout?: () => void;
  canCancel?: boolean;
}

export const CreateClassModal: React.FC<CreateClassModalProps> = ({
  isOpen,
  teacherEmail,
  defaultTeacherName = '',
  onCreateClass,
  onClose,
  onLogout,
  canCancel = false,
}) => {
  const [teacherName, setTeacherName] = useState(defaultTeacherName || '');
  const [academicYear, setAcademicYear] = useState('114');
  const [classNumber, setClassNumber] = useState('602');
  const [customClassName, setCustomClassName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (defaultTeacherName && !teacherName) {
      setTeacherName(defaultTeacherName);
    }
  }, [defaultTeacherName]);

  if (!isOpen) return null;

  const generatedCode = `${academicYear.trim()}${classNumber.trim()}`;
  const defaultDisplayName = `${academicYear.trim()}學年度 ${classNumber.trim()}班`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim()) {
      setError('請輸入教師稱呼（例如：葉展辰、葉老師）');
      return;
    }
    if (!academicYear.trim()) {
      setError('請輸入學年度或年份（例如：114）');
      return;
    }
    if (!classNumber.trim()) {
      setError('請輸入班級號（例如：602、503）');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onCreateClass(
        teacherName.trim(),
        academicYear.trim(),
        classNumber.trim(),
        customClassName.trim() || undefined
      );
    } catch (err: any) {
      setError(err?.message || '建立班級失敗，請稍後再試');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-2xl mx-auto shadow-inner">
            🏫
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            建立新班級
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            請輸入學年度與班級代號（例如 <strong className="text-indigo-500 font-mono">114602</strong>、<strong className="text-indigo-500 font-mono">115503</strong>），建立後系統將自動配置獨立的學生名冊與獎池。
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              教師稱呼 / 姓名 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="例如：葉展辰、葉老師"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                學年度／年份 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="例如：114"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder:text-slate-400 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                班級代號／名稱 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="例如：602、503"
                  value={classNumber}
                  onChange={(e) => setClassNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder:text-slate-400 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Code Preview Box */}
          <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/80 text-xs space-y-1">
            <div className="flex justify-between items-center text-indigo-900 dark:text-indigo-200 font-bold">
              <span>🏷️ 班級代碼預覽：</span>
              <span className="font-mono text-sm font-black px-2 py-0.5 bg-indigo-600 text-stone-800 rounded-lg">
                {generatedCode || '請輸入'}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              顯示名稱：{customClassName || defaultDisplayName}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              自訂班級顯示名稱 <span className="text-stone-500 text-[10px] font-normal">（選填，預設為 {defaultDisplayName}）</span>
            </label>
            <input
              type="text"
              placeholder={`預設：${defaultDisplayName}`}
              value={customClassName}
              onChange={(e) => setCustomClassName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder:text-slate-400"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <button
              type="submit"
              disabled={loading || !generatedCode}
              className="w-full py-3.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-stone-800 text-sm font-black shadow-lg shadow-indigo-500/20 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>正在初始化班級資料庫...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>立即建立班級（{generatedCode}）</span>
                </>
              )}
            </button>

            {canCancel && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
              >
                取消
              </button>
            )}

            {!canCancel && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
              >
                更換帳號登出
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
