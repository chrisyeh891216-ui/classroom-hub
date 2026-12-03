import React, { useState } from 'react';
import {
  Award,
  CalendarCheck,
  PackageOpen,
  History,
  Share2,
  LogOut,
  LogIn,
  Settings,
  Monitor,
  ChevronDown,
  Plus,
  Layers,
  ArrowLeftRight,
  Eraser,
  Home,
  BookOpen,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { ClassDoc } from '../types';

interface NavbarProps {
  user: User | null;
  teacherName?: string | null;
  currentClass: ClassDoc | null;
  teacherClasses?: ClassDoc[];
  onSwitchClass?: (cls: ClassDoc) => void;
  onOpenCreateClass?: () => void;
  onGoToTeacherHub?: () => void;
  onOpenClassBonus: () => void;
  onOpenWeeklySettlement: () => void;
  onOpenRewardPool: () => void;
  onOpenDrawHistory: () => void;
  onOpenQuestionBank: () => void;
  onOpenClearData?: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onGoToHome: () => void;
  onGoToStudentDraw: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  teacherName,
  currentClass,
  teacherClasses = [],
  onSwitchClass,
  onOpenCreateClass,
  onGoToTeacherHub,
  onOpenClassBonus,
  onOpenWeeklySettlement,
  onOpenRewardPool,
  onOpenDrawHistory,
  onOpenQuestionBank,
  onOpenClearData,
  onOpenSettings,
  onOpenAuth,
  onLogout,
  onGoToHome,
  onGoToStudentDraw,
}) => {
  const [isClassMenuOpen, setIsClassMenuOpen] = useState(false);
  const currentDisplayName = currentClass?.teacherName || teacherName || user?.email;
  const classCode = currentClass?.code || currentClass?.id;
  const className = currentClass?.className || '我的班級';

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Zone 1: Brand title & Class Switcher Dropdown */}
          <div className="shrink-0 flex items-center gap-2 relative">
            <button
              type="button"
              onClick={onGoToHome}
              className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
              title="返回系統首頁"
            >
              <span className="text-amber-500 text-2xl">⭐</span>
              <span className="hidden sm:inline font-mono text-indigo-600 dark:text-indigo-400 font-extrabold text-base">
                [{classCode || '班級'}]
              </span>
              <span className="truncate max-w-[140px] sm:max-w-[200px]">{className}</span>
            </button>

            {/* Class Switcher Pill / Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsClassMenuOpen(!isClassMenuOpen)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors cursor-pointer"
                title="切換班級與班級中心"
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span className="hidden md:inline">切換/重選班級</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              {/* Dropdown Menu */}
              {isClassMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsClassMenuOpen(false)}
                  />
                  <div className="absolute top-full left-0 mt-2 z-50 w-72 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 space-y-1 animate-in fade-in zoom-in-95">
                    <div className="px-3 py-1.5 text-[11px] font-bold text-stone-500 uppercase tracking-wider flex items-center justify-between">
                      <span>我的所有班級</span>
                      <span className="font-mono text-indigo-500">{teacherClasses.length} 班</span>
                    </div>

                    {teacherClasses.length > 0 ? (
                      <div className="max-h-56 overflow-y-auto space-y-0.5 pr-0.5">
                        {teacherClasses.map((cls) => {
                          const isCurrent = cls.id === currentClass?.id;
                          return (
                            <button
                              key={cls.id}
                              type="button"
                              onClick={() => {
                                setIsClassMenuOpen(false);
                                if (onSwitchClass) onSwitchClass(cls);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-indigo-600 text-stone-800 font-black'
                                  : 'hover:bg-slate-100 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 font-semibold'
                              }`}
                            >
                              <div className="truncate pr-2">
                                <span className="font-mono mr-1.5 font-bold">
                                  #{cls.code || cls.id}
                                </span>
                                <span>{cls.className}</span>
                              </div>
                              {isCurrent && (
                                <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold shrink-0">
                                  目前
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-3 py-2 text-xs text-stone-500">目前尚無其他班級</div>
                    )}

                    <div className="border-t border-slate-200 dark:border-slate-700 my-1 pt-1 space-y-1">
                      {onGoToTeacherHub && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsClassMenuOpen(false);
                            onGoToTeacherHub();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 font-bold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>班級管理選擇中心 (Teacher Hub)</span>
                        </button>
                      )}

                      {onOpenCreateClass && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsClassMenuOpen(false);
                            onOpenCreateClass();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-300 font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-emerald-500" />
                          <span>建立新班級</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setIsClassMenuOpen(false);
                          onGoToHome();
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 font-medium flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Home className="w-3.5 h-3.5 text-amber-500" />
                        <span>返回系統首頁</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Zone 2: Navigation Links (4-6 links, single line) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <button
              type="button"
              onClick={onOpenClassBonus}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-500" />
              <span>全班加分</span>
            </button>

            <button
              type="button"
              onClick={onOpenWeeklySettlement}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-blue-500" />
              <span>週結算</span>
            </button>

            <button
              type="button"
              onClick={onOpenRewardPool}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <PackageOpen className="w-4 h-4 text-emerald-500" />
              <span>獎池管理</span>
            </button>

            <button
              type="button"
              onClick={onOpenDrawHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <History className="w-4 h-4 text-[#8a7a66]" />
              <span>抽獎紀錄</span>
            </button>

            <button
              type="button"
              onClick={onOpenQuestionBank}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-indigo-600" />
              <span>題庫</span>
            </button>

            <button
              type="button"
              onClick={onGoToStudentDraw}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Monitor className="w-4 h-4 text-[#8a7a66]" />
              <span>白板抽獎</span>
            </button>

            {onOpenClearData && (
              <button
                type="button"
                onClick={onOpenClearData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                title="一鍵清除與資料重置"
              >
                <Eraser className="w-4 h-4" />
                <span>一鍵清除</span>
              </button>
            )}
          </nav>

          {/* Zone 3: Primary Actions (Settings / Auth / Status) */}
          <div className="flex items-center gap-2 shrink-0">
            {currentDisplayName ? (
              <div className="flex items-center gap-2">
                {onGoToTeacherHub && (
                  <button
                    type="button"
                    onClick={onGoToTeacherHub}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 rounded-lg transition-colors cursor-pointer"
                    title="返回班級選擇中心"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">重選班級</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-stone-300 rounded-lg transition-colors cursor-pointer"
                  title="班級與網址設定"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline-block max-w-[110px] truncate">{currentDisplayName}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  title="登出系統"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>登出</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-stone-800 bg-stone-50 hover:bg-stone-200 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-lg transition-colors shadow-xs whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>教師登入</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
