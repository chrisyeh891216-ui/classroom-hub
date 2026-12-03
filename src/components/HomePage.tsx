import React, { useState } from 'react';
import {
  LogIn,
  LogOut,
  Sparkles,
  Trophy,
  ArrowRight,
  ShieldCheck,
  Monitor,
  Search,
  School,
  AlertCircle,
  Hash,
  UserPlus,
  Star,
  Presentation,
  Gift,
  Trophy,
  Lightbulb,
} from 'lucide-react';
import { ClassDoc } from '../types';

interface HomePageProps {
  onSelectRole: (role: 'teacher' | 'student_draw' | 'parent', targetClassId?: string) => void;
  isTeacherLoggedIn: boolean;
  teacherEmail?: string | null;
  teacherName?: string | null;
  classesList?: ClassDoc[];
  onSearchAndEnterClass: (codeOrName: string, role: 'student_draw' | 'parent') => Promise<boolean>;
  onOpenAuth?: (initialMode?: 'login' | 'register') => void;
  onLogout?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onSelectRole,
  isTeacherLoggedIn,
  teacherEmail,
  teacherName,
  classesList = [],
  onSearchAndEnterClass,
  onOpenAuth,
  onLogout,
}) => {
  const safeClassesList = classesList || [];
  // Modal for entering class code for Student Draw or Parent Leaderboard
  const [activeModalRole, setActiveModalRole] = useState<'student_draw' | 'parent' | null>(null);
  const [inputClassCode, setInputClassCode] = useState('');
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleOpenClassPicker = (role: 'student_draw' | 'parent') => {
    setActiveModalRole(role);
    setInputClassCode('');
    setSearchError('');
  };

  const handleConfirmClassEntry = async (codeToUse?: string) => {
    const code = (codeToUse || inputClassCode).trim();
    if (!code) {
      setSearchError('請輸入班級代碼或名稱（例如：114602、115503、602）');
      return;
    }
    if (!activeModalRole) return;

    try {
      setIsSearching(true);
      setSearchError('');
      const found = await onSearchAndEnterClass(code, activeModalRole);
      if (!found) {
        setSearchError(`找不到代碼為「${code}」的班級，請確認後再試！`);
      } else {
        setActiveModalRole(null);
      }
    } catch (err: any) {
      setSearchError(err?.message || '查尋班級失敗');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Background Subtle Accent Grids */}
      <div className="absolute inset-0 bg-[radial-gradient(#d6cfc0_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      {/* Top Brand Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-xl shadow-inner">
            <Star className="w-5 h-5 text-amber-600" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-extrabold text-base sm:text-lg text-stone-800 tracking-tight leading-none">
              班級積分 × 獎勵星系統
            </div>
            <div className="text-[11px] text-stone-500 font-medium mt-1">
              班級經營與電子白板抽獎
            </div>
          </div>
        </div>

        {isTeacherLoggedIn ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-200 border border-stone-300 text-xs text-stone-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="truncate max-w-[160px]">
                {teacherName ? `${teacherName} 老師` : teacherEmail || '導師已登入'}
              </span>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-stone-200 hover:bg-stone-200 border border-stone-300 text-rose-700 hover:text-rose-700 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shadow-xs"
                title="登出導師帳號"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>登出</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {onOpenAuth && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-200 hover:bg-stone-300 border border-stone-300 text-stone-700 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                  <span>導師登入</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-stone-800 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shadow-md"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  <span>創建教師帳號</span>
                </button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex-1 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-200/80 border border-stone-300 text-indigo-700 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>三合一入口 · 輸入班級代碼即可使用</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-stone-800 tracking-tight">
            請選擇進入身分
          </h1>
          <p className="text-sm sm:text-base text-stone-500 leading-relaxed">
            支援學生與家長輸入班級代號（如 <strong className="text-amber-400 font-mono">114602</strong>、<strong className="text-amber-400 font-mono">115503</strong>）直接進入抽獎或查榜；教師登入後可自由切換管理多個班級。
          </p>
        </div>

        {/* 3 Large Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {/* 1. 教師端 */}
          <div
            className="group relative text-left bg-stone-200/90 hover:bg-stone-200 border-2 border-stone-300 hover:border-indigo-500 rounded-3xl p-6 sm:p-7 transition-all duration-200 shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between"
          >
            <div>
              <div className="w-14 h-14 rounded-2xl bg-stone-200 text-indigo-400 border border-stone-300 flex items-center justify-center text-2xl shadow-inner mb-5 group-hover:scale-105 transition-transform">
                <Presentation className="w-8 h-8 text-stone-600" strokeWidth={1.25} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-stone-800 group-hover:text-indigo-400 transition-colors">
                  教師後台管理
                </h2>
                {isTeacherLoggedIn ? (
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-200 text-emerald-700 border border-stone-300">
                    已登入
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-300 text-stone-700">
                    需登入 / 註冊
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-500 mt-2.5 leading-relaxed">
                支援單一教師管理多個班級（例如 602 與 503 班），包含學生名冊、每日任務打勾、手動加減分、全班加分、小組加分與獎池管理。
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-300/60 space-y-2">
              {isTeacherLoggedIn ? (
                <button
                  type="button"
                  onClick={() => onSelectRole('teacher')}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-stone-800 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer shadow-xs"
                >
                  <span>進入教師班級中心</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenAuth) onOpenAuth('login');
                      else onSelectRole('teacher');
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-stone-800 text-xs font-bold flex items-center justify-between transition-colors cursor-pointer shadow-xs"
                  >
                    <span className="flex items-center gap-1.5">
                      <LogIn className="w-3.5 h-3.5" />
                      <span>導師登入</span>
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenAuth) onOpenAuth('register');
                      else onSelectRole('teacher');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-stone-300/70 hover:bg-stone-300 text-indigo-700 hover:text-indigo-700 border border-stone-300/70 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>創建新教師帳號</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 2. 學生抽獎端 (電子白板專用) */}
          <button
            type="button"
            onClick={() => handleOpenClassPicker('student_draw')}
            className="group relative text-left bg-gradient-to-b from-stone-100/90 to-stone-200/40 hover:to-purple-900/50 border-2 border-[#8a7a66]/50 hover:border-purple-400 rounded-3xl p-6 sm:p-7 transition-all duration-200 shadow-xl hover:shadow-purple-500/20 active:scale-98 flex flex-col justify-between cursor-pointer"
          >
            {/* Top highlight badge */}
            <div className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-[#8a7a66] text-stone-800 text-[10px] font-black uppercase tracking-wider shadow-md">
              教室電子白板專用
            </div>

            <div>
              <div className="w-14 h-14 rounded-2xl bg-stone-200 text-[#8a7a66] border border-stone-300 flex items-center justify-center text-2xl shadow-inner mb-5 group-hover:scale-105 transition-transform">
                <Gift className="w-8 h-8 text-stone-600" strokeWidth={1.25} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-stone-800 group-hover:text-purple-300 transition-colors">
                  學生抽獎專區
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-200 text-[#8a7a66] border border-stone-300">
                  填寫班級即用
                </span>
              </div>
              <p className="text-xs text-stone-700 mt-2.5 leading-relaxed">
                填寫班級代碼（如 <span className="font-mono text-purple-700 font-bold">114602</span>）即可直接開啟該班電子白板抽獎大螢幕，學生觸控座號姓名即可自主抽獎。
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-300 flex items-center justify-between text-xs font-black text-[#8a7a66] group-hover:text-purple-200">
              <span className="flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5" />
                <span>輸入班級進入抽獎</span>
              </span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* 3. 家長排行榜 */}
          <button
            type="button"
            onClick={() => handleOpenClassPicker('parent')}
            className="group relative text-left bg-stone-200/90 hover:bg-stone-200 border-2 border-stone-300 hover:border-cyan-500 rounded-3xl p-6 sm:p-7 transition-all duration-200 shadow-xl hover:shadow-cyan-500/10 active:scale-98 flex flex-col justify-between cursor-pointer"
          >
            <div>
              <div className="w-14 h-14 rounded-2xl bg-stone-200 text-cyan-400 border border-stone-300 flex items-center justify-center text-2xl shadow-inner mb-5 group-hover:scale-105 transition-transform">
                <Trophy className="w-8 h-8 text-stone-600" strokeWidth={1.25} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-stone-800 group-hover:text-cyan-400 transition-colors">
                  家長排行榜
                </h2>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-200 text-cyan-700 border border-stone-300">
                  公開唯讀
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-2.5 leading-relaxed">
                填寫班級代碼（如 <span className="font-mono text-cyan-700 font-bold">114602</span>）即可調閱該班累積總積分排行榜與座號名次，免登入公開唯讀。
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-300/60 flex items-center justify-between text-xs font-bold text-cyan-400 group-hover:text-cyan-300">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>輸入班級查閱榜單</span>
              </span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-stone-300 py-4 text-center text-xs text-slate-500">
        提示：學校網址可直接附帶班級代碼，例如 <code className="text-stone-500 font-mono">?class=114602</code> 便於各班書籤收藏。
      </footer>

      {/* =========================================================================
          CLASS CODE INPUT / PICKER MODAL
         ========================================================================= */}
      {activeModalRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-stone-50 border-2 border-stone-300 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl space-y-5">
            {/* Modal Header */}
            <div className="text-center space-y-1.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl mx-auto shadow-inner ${
                  activeModalRole === 'student_draw'
                    ? 'bg-stone-200 text-[#8a7a66] border border-stone-300'
                    : 'bg-stone-200 text-cyan-700 border border-stone-300'
                }`}
              >
                {activeModalRole === 'student_draw' ? <Gift className="w-8 h-8" strokeWidth={1.25} /> : <Trophy className="w-8 h-8" strokeWidth={1.25} />}
              </div>
              <h3 className="text-xl font-black text-stone-800">
                {activeModalRole === 'student_draw'
                  ? '進入學生抽獎專區'
                  : '查看家長排行榜'}
              </h3>
              <p className="text-xs text-stone-500">
                請輸入要調閱的班級代碼或名稱（例如：<strong className="text-amber-400 font-mono">114602</strong>、<strong className="text-amber-400 font-mono">115503</strong>、<strong className="text-amber-400 font-mono">602</strong>）
              </p>
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleConfirmClassEntry();
              }}
              className="space-y-4"
            >
              <div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    autoFocus
                    placeholder="輸入班級代碼（如 114602、602）"
                    value={inputClassCode}
                    onChange={(e) => setInputClassCode(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-stone-300 bg-stone-100 text-stone-800 font-mono text-sm font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none placeholder:font-sans placeholder:font-normal placeholder:text-slate-500"
                  />
                </div>
              </div>

              {/* Error notice */}
              {searchError && (
                <div className="p-3 bg-stone-200 border border-stone-300 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}

              {/* Quick Suggestions from existing classes */}
              {safeClassesList.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-stone-500">
                    或直接點選現有班級：
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
                    {safeClassesList.map((cls) => {
                      const code = cls.code || cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => handleConfirmClassEntry(code)}
                          className="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 hover:text-stone-900 border border-stone-300 text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <span className="text-amber-400">#{code}</span>
                          <span className="font-sans text-[11px] text-stone-500">
                            {cls.classNumber || cls.className}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModalRole(null)}
                  className="py-3 px-4 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                >
                  取消
                </button>

                <button
                  type="submit"
                  disabled={isSearching}
                  className={`py-3 px-4 rounded-xl text-stone-800 text-xs font-black shadow-md transition-transform active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeModalRole === 'student_draw'
                      ? 'bg-[#8a7a66] hover:bg-purple-500'
                      : 'bg-cyan-600 hover:bg-cyan-500'
                  }`}
                >
                  {isSearching ? (
                    <span>查詢中...</span>
                  ) : (
                    <>
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>進入班級</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
