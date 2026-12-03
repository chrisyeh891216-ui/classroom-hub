import React, { useState } from 'react';
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  X,
  Sparkles,
  Eraser,
  ListRestart,
  History,
  Users,
  Coins,
} from 'lucide-react';
import { ClassDoc } from '../types';

interface ClearDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  classDoc: ClassDoc | null;
  studentsCount: number;
  onClearTodayTasks: () => Promise<{ affectedStudents: number }>;
  onResetCurrentPoints: () => Promise<{ affectedStudents: number }>;
  onResetAllPoints: () => Promise<{ affectedStudents: number }>;
  onClearDrawHistory: () => Promise<{ count: number }>;
  onClearAllStudents: () => Promise<{ count: number }>;
}

export const ClearDataModal: React.FC<ClearDataModalProps> = ({
  isOpen,
  onClose,
  classDoc,
  studentsCount,
  onClearTodayTasks,
  onResetCurrentPoints,
  onResetAllPoints,
  onClearDrawHistory,
  onClearAllStudents,
}) => {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [showDangerZone, setShowDangerZone] = useState(false);

  if (!isOpen) return null;

  const className = classDoc?.className || '目前班級';
  const classCode = classDoc?.code || classDoc?.id || '';

  const handleAction = async (
    actionKey: string,
    actionFn: () => Promise<any>,
    successMsg: (res: any) => string
  ) => {
    try {
      setLoadingAction(actionKey);
      setFeedback(null);
      const res = await actionFn();
      setFeedback({ type: 'success', message: successMsg(res) });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || '操作執行失敗' });
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-xl shadow-xs">
              <Eraser className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  #{classCode}
                </span>
                <h2 className="text-lg font-black text-slate-900 dark:text-white">
                  一鍵清除與資料重置中心
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {className} · 共有 {studentsCount} 位學生
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback message */}
        {feedback && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Action List */}
        <div className="overflow-y-auto py-4 space-y-4 flex-1 pr-1">
          {/* Card 1: Clear Today Tasks */}
          <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Eraser className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  一鍵清除「今日任務打勾」
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                清空全班今日的所有作業、訂正、跑步打勾，並自動扣回今日因此增加之點數。
              </p>
            </div>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() =>
                handleAction(
                  'clearTodayTasks',
                  onClearTodayTasks,
                  (res) => `已成功清除今日 ${res.affectedStudents} 位學生的任務打勾狀態！`
                )
              }
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-800 text-xs font-black shadow-xs transition-all whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {loadingAction === 'clearTodayTasks' ? '清除中...' : '清除今日打勾'}
            </button>
          </div>

          {/* Card 2: Reset Current Available Points */}
          <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/80 dark:border-blue-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  一鍵歸零「目前可用抽獎點數」
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                將全班每位同學目前手上的可用點數全數歸零（0 分），<strong className="text-blue-600 dark:text-blue-400 font-bold">保留歷年累積總積分</strong>。
              </p>
            </div>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => {
                if (window.confirm('確定要將全班所有學生的「目前可用抽獎點數」全數歸零嗎？（歷年累積總分不會受影響）')) {
                  handleAction(
                    'resetCurrentPoints',
                    onResetCurrentPoints,
                    (res) => `已成功將全班 ${res.affectedStudents} 位學生的可用點數歸零！`
                  );
                }
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-stone-800 text-xs font-black shadow-xs transition-all whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {loadingAction === 'resetCurrentPoints' ? '重置中...' : '可用點數歸零'}
            </button>
          </div>

          {/* Card 3: Clear Draw History */}
          <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#8a7a66] dark:text-purple-400" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  一鍵清空「抽獎歷史紀錄」
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                清空本班級所有的個人星與全班星抽獎歷史紀錄清單。
              </p>
            </div>
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => {
                if (window.confirm('確定要清空此班級的所有抽獎歷史紀錄嗎？')) {
                  handleAction(
                    'clearDrawHistory',
                    onClearDrawHistory,
                    (res) => `已成功清空 ${res.count} 筆抽獎歷史紀錄！`
                  );
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#8a7a66] hover:bg-purple-500 active:scale-95 text-stone-800 text-xs font-black shadow-xs transition-all whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              {loadingAction === 'clearDrawHistory' ? '清空中...' : '清空抽獎紀錄'}
            </button>
          </div>

          {/* Danger Zone Accordion */}
          <div className="border border-rose-200 dark:border-rose-900/60 rounded-2xl overflow-hidden bg-rose-50/20 dark:bg-rose-950/10">
            <button
              type="button"
              onClick={() => setShowDangerZone(!showDangerZone)}
              className="w-full p-3.5 flex items-center justify-between text-left text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-100/40 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span>進階重置項目 (新學期全部歸零／清空學生名單)</span>
              </div>
              <span className="text-[11px] underline">
                {showDangerZone ? '收合' : '展開檢視'}
              </span>
            </button>

            {showDangerZone && (
              <div className="p-4 pt-1 space-y-4 border-t border-rose-200 dark:border-rose-900/60 animate-in fade-in">
                {/* Reset All Points */}
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-black text-rose-600 dark:text-rose-400">
                      一鍵全數點數歸零 (可用點數＋總積分皆歸零)
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      用於全新學期開始，將每位同學的目前點數與累積總積分全數歸零重算。
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingAction !== null}
                    onClick={() => {
                      if (window.confirm('【警告】這將清空全班每位同學的所有歷年累積總積分與可用點數，確定要全部歸零嗎？')) {
                        handleAction(
                          'resetAllPoints',
                          onResetAllPoints,
                          (res) => `已成功將全班 ${res.affectedStudents} 位學生的全部積分歸零！`
                        );
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-stone-800 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    {loadingAction === 'resetAllPoints' ? '歸零中...' : '全部點數歸零'}
                  </button>
                </div>

                {/* Delete all students */}
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-800 space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-rose-600 dark:text-rose-400">
                      一鍵清空全班學生名冊 (刪除所有學生資料)
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      刪除此班級的所有學生名冊（班級設定與獎池依然保留）。
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="text"
                      placeholder="請輸入「確認清除」"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                    />
                    <button
                      type="button"
                      disabled={deleteConfirmText !== '確認清除' || loadingAction !== null}
                      onClick={() => {
                        handleAction(
                          'clearAllStudents',
                          onClearAllStudents,
                          (res) => {
                            setDeleteConfirmText('');
                            return `已成功清空此班級全數 ${res.count} 位學生資料！`;
                          }
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-700 hover:bg-stone-200 text-stone-800 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {loadingAction === 'clearAllStudents' ? '刪除中...' : '確認清空所有學生'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-stone-300 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            關閉視窗
          </button>
        </div>
      </div>
    </div>
  );
};
