import React, { useState, useEffect } from 'react';
import {
  X,
  CalendarCheck,
  Coins,
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { Student, SubjectItem, SubjectWeeklyEvaluation, SalaryPayout } from '../types';
import { getTaipeiYearWeek, formatTaipeiDateTime } from '../utils/date';
import { getSalaryPayoutStatusForCurrentWeek } from '../services/dataService';

interface WeeklySettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId?: string;
  students?: Student[];
  subjects?: SubjectItem[];
  weeklyEvaluations?: Record<string, SubjectWeeklyEvaluation>;
  onPayoutSalary: () => Promise<{ success?: boolean; studentCount?: number; message?: string } | void>;
  onAddSubject: (name: string) => Promise<void>;
  onDeleteSubject: (subjectId: string) => Promise<void>;
  onSubmitSubjectEval?: (
    subjectId: string,
    subjectName: string,
    yearWeek: string,
    politeness: boolean,
    enthusiasm: boolean,
    attitude: boolean
  ) => Promise<{ passed?: boolean; message?: string } | void>;
  onSubmitEvaluation?: (
    subjectId: string,
    subjectName: string,
    politeness: boolean,
    enthusiasm: boolean,
    attitude: boolean
  ) => Promise<{ passed?: boolean; message?: string } | void>;
  checkSalaryStatus?: () => Promise<SalaryPayout | null>;
}

const EVAL_CRITERIA: { key: 'politeness' | 'enthusiasm' | 'attitude'; label: string }[] = [
  { key: 'politeness', label: '禮貌度' },
  { key: 'enthusiasm', label: '踴躍度' },
  { key: 'attitude', label: '讀書態度' },
];

export const WeeklySettlementModal: React.FC<WeeklySettlementModalProps> = ({
  isOpen,
  onClose,
  classId,
  students = [],
  subjects = [],
  weeklyEvaluations = {},
  onPayoutSalary,
  onAddSubject,
  onDeleteSubject,
  onSubmitSubjectEval,
  onSubmitEvaluation,
  checkSalaryStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'salary' | 'subject'>('salary');
  const [currentWeek, setCurrentWeek] = useState(getTaipeiYearWeek());
  const [salaryPayout, setSalaryPayout] = useState<SalaryPayout | null>(null);
  const [isPayingSalary, setIsPayingSalary] = useState(false);

  // Subject management state
  const [newSubjectName, setNewSubjectName] = useState('');
  const [isAddingSubject, setIsAddingSubject] = useState(false);

  // Subject evaluation form per subject
  const [evalStates, setEvalStates] = useState<
    Record<string, { politeness: boolean; enthusiasm: boolean; attitude: boolean }>
  >({});
  const [evalSubmittingMap, setEvalSubmittingMap] = useState<Record<string, boolean>>({});

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const safeStudents = students || [];
  const safeSubjects = subjects || [];

  const fetchSalaryStatus = async () => {
    if (checkSalaryStatus) return await checkSalaryStatus();
    if (classId) return await getSalaryPayoutStatusForCurrentWeek(classId);
    return null;
  };

  useEffect(() => {
    if (isOpen) {
      setCurrentWeek(getTaipeiYearWeek());
      setMessage(null);
      fetchSalaryStatus().then(setSalaryPayout);
    }
  }, [isOpen, classId]);

  useEffect(() => {
    if (isOpen && safeSubjects.length > 0) {
      setEvalStates((prev) => {
        const next = { ...prev };
        safeSubjects.forEach((s) => {
          if (!next[s.id]) {
            next[s.id] = { politeness: true, enthusiasm: true, attitude: true };
          }
        });
        return next;
      });
    }
  }, [isOpen, subjects]);

  if (!isOpen) return null;

  const roleStudents = safeStudents.filter((s) => s.role && s.role.trim().length > 0);

  const handleSalaryPayoutClick = async () => {
    try {
      setIsPayingSalary(true);
      setMessage(null);
      const res: any = await onPayoutSalary();
      setMessage({ type: 'success', text: res?.message || '班級幹部／職日生週俸發放成功！' });
      const updated = await fetchSalaryStatus();
      setSalaryPayout(updated);
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || '發放俸祿失敗' });
    } finally {
      setIsPayingSalary(false);
    }
  };

  const handleAddSubjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    try {
      setIsAddingSubject(true);
      await onAddSubject(newSubjectName.trim());
      setNewSubjectName('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || '新增科目失敗' });
    } finally {
      setIsAddingSubject(false);
    }
  };

  const handleToggleEvalItem = (
    subjectId: string,
    key: 'politeness' | 'enthusiasm' | 'attitude'
  ) => {
    setEvalStates((prev) => {
      const current = prev[subjectId] || { politeness: true, enthusiasm: true, attitude: true };
      return {
        ...prev,
        [subjectId]: {
          ...current,
          [key]: !current[key],
        },
      };
    });
  };

  const handleSubmitEvaluation = async (subject: SubjectItem) => {
    try {
      setEvalSubmittingMap((prev) => ({ ...prev, [subject.id]: true }));
      setMessage(null);
      const state = evalStates[subject.id] || { politeness: true, enthusiasm: true, attitude: true };
      let res: any = null;
      if (onSubmitSubjectEval) {
        res = await onSubmitSubjectEval(
          subject.id,
          subject.name,
          currentWeek,
          state.politeness,
          state.enthusiasm,
          state.attitude
        );
      } else if (onSubmitEvaluation) {
        res = await onSubmitEvaluation(
          subject.id,
          subject.name,
          state.politeness,
          state.enthusiasm,
          state.attitude
        );
      }
      setMessage({ type: 'success', text: res?.message || `已成功完成「${subject.name}」本週課堂結算！` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || '結算失敗' });
    } finally {
      setEvalSubmittingMap((prev) => ({ ...prev, [subject.id]: false }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              週結算專區
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
              第 {currentWeek} 週
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 py-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('salary');
              setMessage(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'salary'
                ? 'bg-indigo-600 text-stone-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>班級職務俸祿 (+3)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('subject');
              setMessage(null);
            }}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'subject'
                ? 'bg-indigo-600 text-stone-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>科任課每週評分 (+1)</span>
          </button>
        </div>

        {/* Global Notification */}
        {message && (
          <div
            className={`my-3 p-3 rounded-lg text-xs font-medium border shrink-0 ${
              message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Tab Content Body */}
        <div className="overflow-y-auto py-3 space-y-4 flex-1">
          {activeTab === 'salary' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>每週幹部俸祿發放機制</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  有設定職位的學生每週可獲得 <strong>+3 班級積分</strong>（同時計入總積分）。同一週僅限發放一次，以資鼓勵負責幹部的辛勞。
                </p>
              </div>

              {/* Status Banner */}
              {salaryPayout ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      本週（{currentWeek}）職務俸祿已於 {formatTaipeiDateTime(salaryPayout.paidAt)} 發放完成
                    </h4>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                      共發放給 {salaryPayout.studentCount} 位幹部學生。本週已鎖定，不可重複發放。
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <div>
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200 block">
                      本週尚未發放職務俸祿
                    </span>
                    <span className="text-xs text-amber-700 dark:text-amber-300">
                      目前共有 {roleStudents.length} 位幹部名單
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isPayingSalary || roleStudents.length === 0}
                    onClick={handleSalaryPayoutClick}
                    className="px-4 py-2 text-xs font-bold text-stone-800 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    {isPayingSalary ? '發放中...' : '發放本週俸祿 (+3分)'}
                  </button>
                </div>
              )}

              {/* List of role students */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  目前幹部名單（共 {roleStudents.length} 位）：
                </h4>
                {roleStudents.length === 0 ? (
                  <p className="text-xs text-stone-500 italic py-2">
                    目前沒有學生設定職位。可在學生卡右上角「⋯」設定職位。
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {roleStudents.map((s) => (
                      <div
                        key={s.id}
                        className="p-2.5 bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-lg flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {String(s.seatNumber).padStart(2, '0')} {s.name}
                        </span>
                        <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-medium rounded-md">
                          【{s.role}】
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'subject' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <p>
                  <strong>科任課每週評分說明：</strong>
                  每個科目每週可評定一次。若「禮貌度」、「踴躍度」、「讀書態度」<strong>三項全部達標</strong>，則<strong>全班每人 +1 分</strong>；若任一項未達標則 +0。
                </p>
              </div>

              {/* Add Subject Bar */}
              <form onSubmit={handleAddSubjectSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="新增科任科目名稱（例如：生活、健康）"
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg dark:text-white"
                />
                <button
                  type="submit"
                  disabled={isAddingSubject || !newSubjectName.trim()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-stone-800 bg-stone-50 dark:bg-slate-100 dark:text-slate-900 rounded-lg hover:bg-stone-200 disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增科目</span>
                </button>
              </form>

              {/* Subjects List */}
              <div className="space-y-3">
                {subjects.map((subject) => {
                  const evalRecord = weeklyEvaluations[subject.id];
                  const isEvaluated = !!evalRecord;
                  const currentFormState = evalStates[subject.id] || {
                    politeness: true,
                    enthusiasm: true,
                    attitude: true,
                  };
                  const isSubmittingThis = !!evalSubmittingMap[subject.id];

                  return (
                    <div
                      key={subject.id}
                      className="p-4 bg-white dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            📖 {subject.name}
                          </span>
                          {isEvaluated && (
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                evalRecord.passed
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {evalRecord.passed ? '✓ 本週已達標 (+1分)' : '○ 本週未達標 (+0分)'}
                            </span>
                          )}
                        </div>

                        {!isEvaluated && (
                          <button
                            type="button"
                            onClick={() => onDeleteSubject(subject.id)}
                            className="p-1 text-stone-500 hover:text-rose-500 rounded-md cursor-pointer"
                            title="刪除此科目"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {isEvaluated ? (
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg">
                          <span>禮貌度: {evalRecord.politeness ? '✓ 達標' : '✗ 未達標'}</span>
                          <span>踴躍度: {evalRecord.enthusiasm ? '✓ 達標' : '✗ 未達標'}</span>
                          <span>讀書態度: {evalRecord.attitude ? '✓ 達標' : '✗ 未達標'}</span>
                          <span className="ml-auto text-[10px] text-stone-500">
                            {formatTaipeiDateTime(evalRecord.awardedAt || 0)}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            {EVAL_CRITERIA.map((crit) => (
                              <label
                                key={crit.key}
                                className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg text-xs font-medium cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={currentFormState[crit.key]}
                                  onChange={() => handleToggleEvalItem(subject.id, crit.key)}
                                  className="w-4 h-4 text-indigo-600 rounded-md"
                                />
                                <span>{crit.label}</span>
                              </label>
                            ))}
                          </div>

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              disabled={isSubmittingThis}
                              onClick={() => handleSubmitEvaluation(subject)}
                              className="px-4 py-1.5 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors cursor-pointer"
                            >
                              {isSubmittingThis ? '結算中...' : '提交本週評分'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg cursor-pointer"
          >
            關閉
          </button>
        </div>
      </div>
    </div>
  );
};
