import React, { useState } from 'react';
import {
  School,
  Plus,
  ArrowRight,
  Monitor,
  Trophy,
  Users,
  Settings,
  LogOut,
  Sparkles,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  X,
  Home,
  Smartphone,
  BookOpen,
} from 'lucide-react';
import { ClassDoc } from '../types';
import { boardUrl } from './EntryHome';

interface TeacherClassHubProps {
  teacherName?: string;
  teacherEmail?: string;
  classes?: ClassDoc[];
  onSelectClass: (classDoc: ClassDoc) => void;
  onOpenCreateClass: () => void;
  onOpenQuestionBank: (classDoc: ClassDoc) => void;
  onDeleteClass?: (classDoc: ClassDoc) => Promise<void>;
  onGoToHome?: () => void;
  onLogout: () => void;
}

export const TeacherClassHub: React.FC<TeacherClassHubProps> = ({
  teacherName = '導師',
  teacherEmail = '',
  classes = [],
  onSelectClass,
  onOpenCreateClass,
  onOpenQuestionBank,
  onDeleteClass,
  onGoToHome,
  onLogout,
}) => {
  const safeClasses = classes || [];
  const [classToDelete, setClassToDelete] = useState<ClassDoc | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const targetConfirmCode = classToDelete?.code || classToDelete?.id || '';

  const handleDeleteConfirm = async () => {
    if (!classToDelete || !onDeleteClass || isDeleting) return;

    if (confirmInput.trim() !== targetConfirmCode.trim()) {
      setDeleteError(`請正確輸入班級代碼「${targetConfirmCode}」以確認刪除。`);
      return;
    }

    try {
      setIsDeleting(true);
      setDeleteError('');
      await onDeleteClass(classToDelete);
      setClassToDelete(null);
      setConfirmInput('');
    } catch (err: any) {
      console.error('Error deleting class:', err);
      setDeleteError(err?.message || '刪除班級時發生錯誤，請稍後再試。');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Background Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#d6cfc0_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      {/* Top Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-2 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-xl shadow-inner">
            👨‍🏫
          </div>
          <div className="min-w-0">
            <div className="font-black text-base sm:text-lg text-stone-800 tracking-tight leading-none">
              {teacherName || '教師'} 的班級管理中心
            </div>
            <div className="truncate text-xs text-stone-500 font-medium mt-1">
              帳號：{teacherEmail}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onGoToHome && (
            <button
              type="button"
              onClick={onGoToHome}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-200 hover:bg-slate-750 text-stone-700 hover:text-stone-900 border border-stone-300 text-xs font-semibold transition-colors cursor-pointer"
              title="返回入口首頁"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">系統首頁</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCreateClass}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-stone-800 text-xs font-bold shadow-md shadow-indigo-600/30 transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            title="建立新班級"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">建立新班級</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-stone-200 hover:bg-slate-750 text-stone-700 hover:text-rose-400 border border-stone-300 text-xs font-semibold transition-colors cursor-pointer"
            title="登出系統"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">登出</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto mb-8 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-bold bg-stone-200/80 border border-stone-300 text-indigo-700">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>請選擇要進入管理的班級</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-stone-800 tracking-tight">
            歡迎，{teacherName} 老師！
          </h1>
          <p className="text-sm text-stone-500">
            您目前擁有 <span className="font-bold text-amber-400 font-mono text-base">{safeClasses.length}</span> 個班級。點選班級卡片即可進入班級管理，或開啟電子大白板、手機遙控。
          </p>
        </div>

        {/* Classes Grid */}
        {safeClasses.length === 0 ? (
          <div className="max-w-md mx-auto p-8 rounded-3xl bg-stone-200/80 border-2 border-dashed border-stone-300 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-stone-200 text-indigo-400 border border-stone-300 flex items-center justify-center text-2xl mx-auto">
              🏫
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-800">尚未建立任何班級</h3>
              <p className="text-xs text-stone-500 mt-1">
                請點擊下方按鈕建立您的第一個班級（例如 114602）。
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="py-3 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-stone-800 text-sm font-bold shadow-lg shadow-indigo-600/30 cursor-pointer"
            >
              ➕ 立即建立班級
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {safeClasses.map((cls) => {
              const displayCode = cls.code || cls.id;
              const displayTitle = cls.className || `${cls.academicYear || ''}學年度 ${cls.classNumber || ''}班`;

              return (
                <div
                  key={cls.id}
                  className="group relative bg-stone-200/90 hover:bg-stone-200 border-2 border-stone-300 hover:border-indigo-500 rounded-3xl p-6 sm:p-7 transition-all duration-200 shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between"
                >
                  {/* Top Code Badge & Teacher & Delete Button */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-stone-200 text-indigo-700 border border-stone-300 font-mono text-xs font-black">
                        <span>代碼：</span>
                        <span className="text-amber-400">{displayCode}</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-stone-500 font-medium">
                          導師：{cls.teacherName}
                        </span>

                        {onDeleteClass && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setClassToDelete(cls);
                              setConfirmInput('');
                              setDeleteError('');
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-stone-200 border border-transparent hover:border-stone-300 transition-colors cursor-pointer"
                            title="刪除此班級"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h2 className="text-2xl font-black text-stone-800 group-hover:text-indigo-300 transition-colors tracking-tight">
                      {displayTitle}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1">
                      班級代號：<strong className="text-stone-700 font-mono">{cls.classNumber || '未設定'}</strong>
                      {cls.academicYear && ` · ${cls.academicYear} 學年度`}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-6 pt-5 border-t border-stone-300/80 space-y-2.5">
                    {/* Primary Button: Enter Teacher Backend */}
                    <button
                      type="button"
                      onClick={() => onSelectClass(cls)}
                      className="w-full py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-stone-800 font-black text-sm shadow-md shadow-indigo-600/30 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>進入 {cls.classNumber || displayCode} 班級管理後台</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Secondary Row: Whiteboard, Phone Remote, Question Bank */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <a href={boardUrl(cls)} className="py-2 px-3 rounded-xl bg-stone-200/60 hover:bg-stone-200 border border-stone-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-[#8a7a66]">
                        <Monitor className="w-3.5 h-3.5" />
                        <span>電子大白板</span>
                      </a>
                      <a href={`?view=remote&class=${encodeURIComponent(cls.code || cls.id)}`} className="py-2 px-3 rounded-xl bg-stone-200/60 hover:bg-stone-200 border border-stone-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-stone-700">
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>手機遙控</span>
                      </a>
                      <button type="button" onClick={() => onOpenQuestionBank(cls)} className="py-2 px-3 rounded-xl bg-stone-200/60 hover:bg-stone-200 border border-stone-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-cyan-700">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>題庫</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create another class button card */}
        {classes.length > 0 && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={onOpenCreateClass}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-stone-200 hover:bg-slate-750 text-stone-700 hover:text-stone-900 border border-stone-300 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>建立另一個新班級（例如：115503、六年三班）</span>
            </button>
          </div>
        )}
      </main>

      {/* Delete Class Confirmation Modal */}
      {classToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-stone-50 border-2 border-rose-600/70 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5 text-stone-700">
            <div className="flex items-center justify-between pb-3 border-b border-stone-300">
              <div className="flex items-center gap-2.5 text-rose-400 font-black text-lg">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <span>危險操作：刪除整個班級</span>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setClassToDelete(null);
                  setConfirmInput('');
                  setDeleteError('');
                }}
                className="p-1 text-stone-500 hover:text-stone-900 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-stone-700">
              <p>
                您確定要刪除班級 <strong className="text-stone-800 text-sm font-bold underline decoration-rose-500">{classToDelete.className || classToDelete.code}</strong> 嗎？
              </p>
              <div className="p-3.5 rounded-xl bg-stone-200 border border-stone-300 text-rose-700 space-y-1.5">
                <div className="font-bold text-rose-700">⚠️ 此動作為不可逆之毀滅性操作：</div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-rose-700/90 pl-1">
                  <li>班級資料與專屬代碼將被徹底銷毀</li>
                  <li>全體學生名冊、累積點數、每日任務記錄全數刪除</li>
                  <li>班級獎勵星抽獎池、歷史抽獎紀錄全數清除</li>
                  <li>科任評分、職務記錄與薪資發放資料將一併清除</li>
                </ul>
              </div>

              <div>
                <label className="block text-stone-700 font-bold mb-1.5">
                  請在下方輸入此班代碼 <span className="font-mono text-amber-400 bg-stone-100 px-1.5 py-0.5 rounded border border-stone-300">{targetConfirmCode}</span> 以確認刪除：
                </label>
                <input
                  type="text"
                  value={confirmInput}
                  disabled={isDeleting}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={`輸入 ${targetConfirmCode}`}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-mono text-sm focus:border-rose-500 focus:outline-none placeholder:text-slate-600"
                />
              </div>

              {deleteError && (
                <div className="p-2.5 bg-stone-200 border border-stone-300 rounded-lg text-rose-700 text-xs">
                  {deleteError}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setClassToDelete(null);
                  setConfirmInput('');
                  setDeleteError('');
                }}
                className="py-3 px-4 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
              >
                取消保留
              </button>
              <button
                type="button"
                disabled={isDeleting || confirmInput.trim() !== targetConfirmCode.trim()}
                onClick={handleDeleteConfirm}
                className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-stone-800 text-xs font-black shadow-lg shadow-rose-600/30 transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? '刪除中...' : '確認刪除班級'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom info */}
      <footer className="relative z-10 border-t border-stone-300 py-3 text-center text-xs text-slate-500">
        💡 提示：在任一班級管理後台頂部導覽列，均可隨時一鍵切換不同班級。
      </footer>
    </div>
  );
};

