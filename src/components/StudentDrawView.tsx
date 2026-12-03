import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Sparkles,
  AlertCircle,
  User,
  Users,
  Lock,
  Unlock,
  ShieldCheck,
  CheckCircle2,
  Gift,
  Package,
} from 'lucide-react';
import { Student, Reward, Rarity, StarType, StudentWonReward, ClassDoc, getRarityConfig } from '../types';
import { DrawCelebrationModal } from './DrawCelebrationModal';
import { PersonalDrawConfirmModal, ClassDrawConfirmModal } from './DrawConfirmModals';
import { formatFirestoreError } from '../services/dataService';

interface StudentDrawViewProps {
  students?: Student[];
  rewards?: Reward[];
  currentClass?: ClassDoc | null;
  className?: string;
  classCode?: string;
  onExecuteDraw: (studentId: string) => Promise<{
    drawnReward: Reward;
    rarity: Rarity;
    studentName: string;
  }>;
  onExecuteClassDraw?: () => Promise<{
    drawnReward: Reward;
    rarity: Rarity;
  }>;
  onUseStudentReward?: (studentId: string, rewardItemId: string) => Promise<void>;
  onUseClassReward?: (rewardItemId: string) => Promise<void>;
  onBackToHome: () => void;
}

export const StudentDrawView: React.FC<StudentDrawViewProps> = React.memo(({
  students = [],
  rewards = [],
  currentClass,
  className = '班級',
  classCode,
  onExecuteDraw,
  onExecuteClassDraw,
  onUseStudentReward,
  onUseClassReward,
  onBackToHome,
}) => {
  const safeStudents = students || [];
  const [activeTab, setActiveTab] = useState<StarType>('personal');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isClassConfirmOpen, setIsClassConfirmOpen] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawError, setDrawError] = useState('');

  // Use reward confirmation state
  const [useTarget, setUseTarget] = useState<{
    type: 'personal' | 'class';
    studentId?: string;
    studentName?: string;
    reward: StudentWonReward;
  } | null>(null);
  const [isUsing, setIsUsing] = useState(false);
  const [useSuccessMsg, setUseSuccessMsg] = useState<string | null>(null);

  const [celebrationResult, setCelebrationResult] = useState<{
    reward: Reward;
    rarity: Rarity;
    targetType: 'personal' | 'class';
    studentName?: string;
  } | null>(null);

  const sortedStudents = useMemo(
    () => [...safeStudents].sort((a, b) => a.seatNumber - b.seatNumber),
    [safeStudents]
  );
  // 從白板魚缸點魚進來時，網址帶 seat=座號，直接選到該生
  useEffect(() => {
    const seat = Number(new URLSearchParams(window.location.search).get('seat'));
    const hit = seat ? safeStudents.find((s) => s.seatNumber === seat) : undefined;
    if (hit && !selectedStudentId) setSelectedStudentId(hit.id);
  }, [safeStudents]);

  const currentStudent = selectedStudentId
    ? safeStudents.find((s) => s.id === selectedStudentId) || null
    : null;

  const isClassEligible = safeStudents.length > 0 && safeStudents.every((s) => s.currentPoints >= 20);

  const classWonRewards = useMemo(() => {
    return (currentClass?.wonRewards || []).filter((item) => (item.count || 0) > 0);
  }, [currentClass?.wonRewards]);

  const studentWonRewards = useMemo(() => {
    if (!currentStudent) return [];
    return (currentStudent.wonRewards || []).filter((item) => (item.count || 0) > 0);
  }, [currentStudent]);

  const handleConfirmUse = async () => {
    if (!useTarget || isUsing) return;
    try {
      setIsUsing(true);
      if (useTarget.type === 'personal' && useTarget.studentId && onUseStudentReward) {
        await onUseStudentReward(useTarget.studentId, useTarget.reward.id);
        setUseSuccessMsg(`🎉 成功使用【${useTarget.reward.name}】！該獎品已從背包中消失。`);
      } else if (useTarget.type === 'class' && onUseClassReward) {
        await onUseClassReward(useTarget.reward.id);
        setUseSuccessMsg(`🎉 全班成功使用【${useTarget.reward.name}】！該大獎已從班級庫中消失。`);
      }
      setUseTarget(null);
      setTimeout(() => setUseSuccessMsg(null), 3500);
    } catch (err: any) {
      console.error('Error using reward:', err);
      setDrawError(formatFirestoreError(err, '使用獎品失敗，請稍後重試'));
    } finally {
      setIsUsing(false);
    }
  };

  const handleConfirmPersonalDraw = async () => {
    if (!currentStudent || isDrawing) return;
    if (currentStudent.currentPoints < 10) {
      setDrawError('目前班級積分不足 10 分，無法抽獎！');
      return;
    }

    try {
      setIsDrawing(true);
      setDrawError('');
      const res = await onExecuteDraw(currentStudent.id);
      setIsConfirmOpen(false);
      setCelebrationResult({
        reward: res.drawnReward,
        rarity: res.rarity,
        targetType: 'personal',
        studentName: res.studentName,
      });
    } catch (err: any) {
      setDrawError(formatFirestoreError(err, '抽獎失敗，請再試一次'));
    } finally {
      setIsDrawing(false);
    }
  };

  const handleConfirmClassDraw = async () => {
    if (!onExecuteClassDraw || isDrawing) return;
    if (!isClassEligible) {
      setDrawError('全班每一位同學目前積分皆須 ≥ 20 分才可抽班級星！');
      return;
    }

    try {
      setIsDrawing(true);
      setDrawError('');
      const res = await onExecuteClassDraw();
      setIsClassConfirmOpen(false);
      setCelebrationResult({
        reward: res.drawnReward,
        rarity: res.rarity,
        targetType: 'class',
      });
    } catch (err: any) {
      setDrawError(formatFirestoreError(err, '全班抽獎失敗，請再試一次'));
    } finally {
      setIsDrawing(false);
    }
  };

  const handleFinishCelebration = () => {
    setCelebrationResult(null);
    setSelectedStudentId(null);
    setIsConfirmOpen(false);
    setIsClassConfirmOpen(false);
    setDrawError('');
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-700 flex flex-col justify-between selection:bg-purple-500 selection:text-white relative select-none font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-stone-50/95 backdrop-blur-sm border-b border-stone-300 px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              // 從白板魚卡（驗過密碼）進來的，返回直接回白板，不能切換成別人
              const params = new URLSearchParams(window.location.search);
              if (params.get('seat')) {
                window.location.href = `?view=board&class=${params.get('class')}`;
                return;
              }
              if (selectedStudentId) {
                setSelectedStudentId(null);
                setIsConfirmOpen(false);
                setDrawError('');
              } else {
                onBackToHome();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 hover:text-stone-900 text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{selectedStudentId ? '返回名冊' : '返回首頁'}</span>
          </button>

          <div className="h-4 w-px bg-stone-200" />

          <div className="flex items-center gap-2">
            <span className="text-xl">⭐</span>
            <div className="flex items-center gap-2">
              {classCode && (
                <span className="px-2 py-0.5 rounded-lg bg-stone-200 text-[#8a7a66] border border-stone-300 font-mono text-xs font-black">
                  #{classCode}
                </span>
              )}
              <h1 className="text-base sm:text-lg font-black text-stone-800 tracking-tight">
                {className} · 獎勵星抽選專區
              </h1>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        {!selectedStudentId && !celebrationResult && (
          <div className="flex items-center p-1 bg-stone-50 border border-stone-300 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setActiveTab('personal');
                setDrawError('');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'personal'
                  ? 'bg-[#8a7a66] text-stone-800 shadow-md'
                  : 'text-stone-500 hover:text-slate-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>👤 個人星 (10分)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('class');
                setDrawError('');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'class'
                  ? 'bg-emerald-600 text-stone-800 shadow-md'
                  : 'text-stone-500 hover:text-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>👥 班級星 (全班每人20分)</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs text-stone-500 hover:text-slate-200 px-2.5 py-1 rounded-lg hover:bg-stone-200 transition-colors cursor-pointer"
          >
            離開
          </button>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col justify-center">
        {/* TAB 1: 👤 個人星 (SELECT STUDENT SCREEN) */}
        {activeTab === 'personal' && !currentStudent && !celebrationResult && (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-stone-200/80 border border-stone-300 text-[#8a7a66] text-xs font-black tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>個人星抽獎 · 消耗 10 點個人可用積分</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-black text-stone-800 tracking-tight">
                請點選你的名字
              </h2>
              <p className="text-xs sm:text-sm text-stone-500">
                點擊自己的名字即可查看目前積分並進行個人星抽獎（學生可自行決定是否抽獎）
              </p>
            </div>

            {sortedStudents.length === 0 ? (
              <div className="p-12 text-center text-slate-500 bg-stone-50/60 rounded-3xl border border-dashed border-stone-300">
                目前班級尚未建立學生資料，請由教師端新增學生。
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                {sortedStudents.map((student) => {
                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setDrawError('');
                      }}
                      className="group relative p-4 sm:p-5 rounded-2xl bg-stone-50/80 hover:bg-slate-850 border-2 border-stone-300 hover:border-purple-500/60 hover:shadow-lg hover:shadow-purple-500/10 transition-all duration-150 text-left flex flex-col justify-between min-h-[105px] sm:min-h-[115px] cursor-pointer active:scale-95 shadow-md"
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="font-mono text-xs font-extrabold text-stone-500 group-hover:text-purple-300">
                          #{String(student.seatNumber).padStart(2, '0')}
                        </span>
                        {student.role && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-200 text-amber-700 border border-stone-300 truncate max-w-[80px]">
                            {student.role}
                          </span>
                        )}
                      </div>

                      <div className="text-lg sm:text-xl font-black text-stone-800 group-hover:text-purple-200 tracking-tight my-1 truncate">
                        {student.name}
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1.5 border-t border-stone-300/80 w-full text-stone-500 group-hover:text-purple-300 transition-colors">
                        <span className="text-[11px] font-medium">點擊進入</span>
                        <span className="font-bold text-xs">➜</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: SELECTED STUDENT DETAIL */}
        {activeTab === 'personal' && currentStudent && !celebrationResult && (
          <div className="max-w-md w-full mx-auto space-y-6 animate-in zoom-in-95 duration-200">
            <div className="bg-stone-50 border-2 border-stone-300 rounded-3xl p-6 sm:p-8 text-center shadow-2xl space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 border border-stone-300 text-stone-500 text-xs font-mono font-bold mb-2">
                  <span>座號 #{String(currentStudent.seatNumber).padStart(2, '0')}</span>
                  {currentStudent.role && (
                    <span className="text-amber-400 font-sans">【{currentStudent.role}】</span>
                  )}
                </div>
                <h2 className="text-3xl sm:text-4xl font-black text-stone-800 tracking-tight">
                  {currentStudent.name}
                </h2>
              </div>

              <div className="p-6 rounded-2xl bg-stone-100/90 border border-stone-300 shadow-inner space-y-1">
                <div className="text-xs font-bold text-stone-500 tracking-wide">
                  ⭐ 目前可用班級積分
                </div>
                <div className="text-5xl sm:text-6xl font-black text-amber-400 font-mono tracking-tight py-1">
                  {currentStudent.currentPoints}
                  <span className="text-lg font-bold text-stone-500 ml-1">分</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  累積總積分：{currentStudent.totalPoints} 分（抽獎不扣除總積分）
                </div>
              </div>

              {currentStudent.currentPoints < 10 ? (
                <div className="space-y-4">
                  <div className="p-3.5 bg-stone-200 border border-stone-300 rounded-xl text-rose-700 text-xs font-bold flex items-center justify-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>目前還需要累積班級積分才能抽獎（每次需 10 分）</span>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full py-4 px-6 rounded-2xl bg-stone-200/50 text-slate-500 font-bold text-base cursor-not-allowed border border-stone-300"
                  >
                    🎁 積分未達 10 分
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(null);
                      setDrawError('');
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    返回學生名冊
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 bg-stone-200/60 border border-stone-300 rounded-xl text-[#8a7a66] text-xs font-semibold">
                    每次個人抽獎消耗 <strong className="text-amber-400">10 班級積分</strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawError('');
                      setIsConfirmOpen(true);
                    }}
                    className="w-full py-4.5 px-6 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 text-stone-800 font-black text-lg sm:text-xl shadow-lg shadow-purple-600/30 hover:shadow-purple-600/40 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5 text-amber-700" />
                    <span>🎁 我要抽個人星</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(null);
                      setDrawError('');
                    }}
                    className="w-full py-2.5 px-4 text-xs font-bold text-stone-500 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    返回學生名冊
                  </button>
                </div>
              )}

              {/* 🎒 我的獎品背包 (使用則消失) */}
              <div className="pt-5 border-t border-stone-300/80 text-left space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
                    <Gift className="w-4 h-4 text-[#8a7a66]" />
                    <span>我的獎品背包</span>
                    <span className="text-[11px] font-normal text-stone-500">
                      (共 {studentWonRewards.reduce((sum, item) => sum + (item.count || 1), 0)} 件)
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-400/90 font-medium bg-stone-200 px-2 py-0.5 rounded-md border border-stone-300">
                    使用則扣除消失
                  </span>
                </div>

                {studentWonRewards.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-stone-100/70 border border-dashed border-stone-300 text-center text-xs text-slate-500">
                    🎒 目前背包尚無保留的獎品。抽中獎勵後將自動存於此處！
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {studentWonRewards.map((item) => {
                      const rConf = getRarityConfig(item.rarity);
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-2xl bg-stone-100/90 border border-stone-300 hover:border-purple-500/50 flex items-center justify-between gap-3 shadow-md transition-all"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                              <span
                                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border ${rConf.badgeBg} ${rConf.badgeText} ${rConf.borderColor}`}
                              >
                                <span>{rConf.emoji}</span>
                                <span>{rConf.label}</span>
                              </span>
                              <span className="text-sm font-black text-stone-800 truncate">
                                {item.name}
                              </span>
                            </div>
                            {item.description && (
                              <p className="text-[11px] text-stone-500 line-clamp-1">
                                {item.description}
                              </p>
                            )}
                            <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                              <span>
                                擁有：<strong className="text-amber-400">{item.count || 1}</strong> 件
                              </span>
                              {item.obtainedAt && (
                                <span>
                                  · {new Date(item.obtainedAt).toLocaleDateString('zh-TW', {
                                    month: 'numeric',
                                    day: 'numeric',
                                  })}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* 學生畫面使用按鈕：使用則消失 */}
                          <button
                            type="button"
                            onClick={() =>
                              setUseTarget({
                                type: 'personal',
                                studentId: currentStudent.id,
                                studentName: currentStudent.name,
                                reward: item,
                              })
                            }
                            className="shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-stone-800 font-bold text-xs shadow-md shadow-purple-600/20 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>使用</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 👥 班級星 */}
        {activeTab === 'class' && !celebrationResult && (
          <div className="max-w-2xl w-full mx-auto space-y-6 animate-in zoom-in-95 duration-200 text-center">
            <div className="bg-stone-50 border-2 border-stone-300 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-stone-200 text-emerald-700 border border-stone-300 text-xs font-black">
                  <Users className="w-3.5 h-3.5" />
                  <span>全班共同獎勵 · 班級星</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-stone-800 tracking-tight">
                  👥 班級星大獎專區
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 max-w-lg mx-auto leading-relaxed">
                  班級星定位為低頻率、高價值、全班共同體驗，只有好獎、大獎、超級大獎，沒有失敗獎！
                </p>
              </div>

              {!isClassEligible ? (
                <div className="p-8 rounded-3xl bg-stone-100/80 border border-stone-300 space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-stone-50 text-stone-500 border border-stone-300 flex items-center justify-center text-3xl mx-auto shadow-inner">
                    <Lock className="w-8 h-8 text-amber-500/80" />
                  </div>

                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-stone-800">
                      🔒 班級星尚未解鎖
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-500 mt-2 leading-relaxed max-w-md mx-auto">
                      <strong>解鎖條件：</strong>全班每一位學生目前積分皆 ≥ 20 分。
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-stone-200/30 border border-stone-300 text-indigo-700 text-xs leading-relaxed max-w-md mx-auto text-left space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-700">
                      <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                      <span>班級星核心原則</span>
                    </div>
                    <p className="text-stone-700 text-[11px]">
                      「個人星是選擇，班級星是驚喜，不是責任。」學生可以自由抽個人星，不需因班級星而有同儕壓力。
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-8 rounded-3xl bg-stone-200 border border-stone-300 space-y-6">
                  <div className="w-16 h-16 rounded-3xl bg-stone-200 text-emerald-700 border border-stone-300 flex items-center justify-center text-3xl mx-auto shadow-inner animate-bounce">
                    <Unlock className="w-8 h-8 text-emerald-700" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl sm:text-3xl font-black text-stone-800">
                      ✨ 班級星已成功解鎖！
                    </h3>
                    <p className="text-xs sm:text-sm text-emerald-700">
                      全班每位同學目前班級積分皆已達標（≥ 20 分）！
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-stone-50/90 border border-stone-300 text-xs text-stone-700 max-w-md mx-auto text-left space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>抽獎規則：</span>
                      <span className="text-rose-400">全班每位學生 -20 班級積分</span>
                    </div>
                    <div className="flex justify-between font-bold">
                      <span>獎勵對象：</span>
                      <span className="text-emerald-400">全班共同享有 1 個大獎</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawError('');
                      setIsClassConfirmOpen(true);
                    }}
                    className="w-full max-w-md py-4.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-stone-800 font-black text-lg sm:text-xl shadow-xl shadow-emerald-600/30 hover:shadow-emerald-600/40 active:scale-95 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5 text-amber-700" />
                    <span>🎁 抽取全班班級星大獎</span>
                  </button>
                </div>
              )}

              {/* 🏆 全班班級星大獎庫 (全班共享 · 班級使用按鈕 使用則消失) */}
              <div className="pt-8 border-t border-stone-300 text-left space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">🏆</span>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-stone-800 flex items-center gap-2">
                        <span>全班班級星大獎庫</span>
                        <span className="text-xs font-normal text-stone-500">(全班共享)</span>
                      </h3>
                      <p className="text-xs text-stone-500">
                        保留全班抽到的大獎，點選「班級使用」後該獎品將會扣除並消失
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-stone-200 text-emerald-700 border border-stone-300 text-xs font-bold">
                    已保留 {classWonRewards.reduce((acc, i) => acc + (i.count || 1), 0)} 件
                  </span>
                </div>

                {classWonRewards.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-stone-100/60 border border-dashed border-stone-300 text-slate-500 text-xs">
                    全班目前尚未有保留的班級星獎品。全班積分達標抽獎後將會在此永久保留！
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {classWonRewards.map((item) => {
                      const rConf = getRarityConfig(item.rarity);
                      return (
                        <div
                          key={item.id}
                          className="p-4 rounded-2xl bg-stone-100/90 border border-stone-300 hover:border-emerald-500/50 flex flex-col justify-between gap-3 shadow-md transition-all"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${rConf.badgeBg} ${rConf.badgeText} ${rConf.borderColor}`}
                              >
                                <span>{rConf.emoji}</span>
                                <span>{rConf.label}</span>
                              </span>
                              <span className="text-xs font-mono font-bold text-amber-400 bg-stone-200 px-2 py-0.5 rounded-md border border-stone-300">
                                全班擁有 {item.count || 1} 份
                              </span>
                            </div>
                            <h4 className="text-base font-black text-stone-800 mb-1">
                              {item.name}
                            </h4>
                            {item.description && (
                              <p className="text-xs text-stone-500 line-clamp-2">
                                {item.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-2.5 border-t border-stone-300/80 flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-500">
                              全班共同享有
                            </span>
                            {/* 班級使用按鈕：使用則消失 */}
                            <button
                              type="button"
                              onClick={() =>
                                setUseTarget({
                                  type: 'class',
                                  reward: item,
                                })
                              }
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-stone-800 font-black text-xs shadow-md shadow-emerald-600/20 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>班級使用</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-stone-300 py-3 px-4 text-center text-xs text-slate-500">
        💡 提示：抽獎完成後系統將自動返回學生名冊，供下一位同學進行操作。
      </footer>

      {/* 獎品使用確認 Modal (學生使用 / 班級使用，使用則消失) */}
      {useTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-stone-50 border-2 border-stone-300 rounded-3xl max-w-md w-full p-6 text-center shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-stone-200/80 border border-stone-300 flex items-center justify-center text-[#8a7a66] shadow-inner">
              <Gift className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-stone-800">
                {useTarget.type === 'personal' ? '確認使用學生獎品' : '確認全班使用班級大獎'}
              </h3>
              <p className="text-xs text-stone-500">
                {useTarget.type === 'personal'
                  ? `學生【${useTarget.studentName}】確定要使用此獎品嗎？`
                  : `確定全班要使用此【班級星】大獎嗎？`}
              </p>
            </div>

            {/* Prize detail box */}
            <div className="p-4 rounded-2xl bg-stone-100 border border-stone-300 text-left space-y-2">
              <div className="flex items-center justify-between">
                {(() => {
                  const rConf = getRarityConfig(useTarget.reward.rarity);
                  return (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${rConf.badgeBg} ${rConf.badgeText} ${rConf.borderColor}`}
                    >
                      <span>{rConf.emoji}</span>
                      <span>{rConf.label}</span>
                    </span>
                  );
                })()}
                <span className="text-xs font-mono font-bold text-amber-400">
                  目前持有 {useTarget.reward.count || 1} 份
                </span>
              </div>
              <div className="text-lg font-black text-stone-800">
                {useTarget.reward.name}
              </div>
              {useTarget.reward.description && (
                <p className="text-xs text-stone-500">
                  {useTarget.reward.description}
                </p>
              )}
            </div>

            {/* Notice */}
            <div className="p-3 bg-stone-200 border border-stone-300 rounded-xl text-amber-700 text-xs font-semibold flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>使用後將扣除 1 份，若數量為 0 該獎品將會立即消失！</span>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUseTarget(null)}
                disabled={isUsing}
                className="py-3 px-4 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmUse}
                disabled={isUsing}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-stone-800 text-xs font-black shadow-lg shadow-emerald-600/30 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isUsing ? (
                  <span>處理中...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>確認使用 (消失)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Success Toast */}
      {useSuccessMsg && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-stone-800 px-5 py-3 rounded-2xl shadow-2xl font-bold text-sm flex items-center gap-2 border border-emerald-400 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <Sparkles className="w-5 h-5 text-amber-700" />
          <span>{useSuccessMsg}</span>
        </div>
      )}

      {/* Reusable Modals */}
      {isConfirmOpen && currentStudent && (
        <PersonalDrawConfirmModal
          isOpen={true}
          onClose={() => setIsConfirmOpen(false)}
          student={currentStudent}
          onConfirm={handleConfirmPersonalDraw}
          isDrawing={isDrawing}
          drawError={drawError}
        />
      )}

      {isClassConfirmOpen && (
        <ClassDrawConfirmModal
          isOpen={true}
          onClose={() => setIsClassConfirmOpen(false)}
          students={safeStudents}
          onConfirm={handleConfirmClassDraw}
          isDrawing={isDrawing}
          drawError={drawError}
        />
      )}

      {celebrationResult && (
        <DrawCelebrationModal
          isOpen={true}
          onClose={handleFinishCelebration}
          reward={celebrationResult.reward}
          rarity={celebrationResult.rarity}
          targetType={celebrationResult.targetType}
          studentName={celebrationResult.studentName}
        />
      )}
    </div>
  );
});

StudentDrawView.displayName = 'StudentDrawView';
