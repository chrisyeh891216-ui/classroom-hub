import React, { useState, useEffect } from 'react';
import { Clock, ShieldCheck, Sparkles, HelpCircle, CheckCircle2 } from 'lucide-react';
import { getTimeUntilTaipeiMidnight } from '../utils/date';

export const DailyTaskCountdownBanner: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState(getTimeUntilTaipeiMidnight());
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    // Update every second
    const timer = setInterval(() => {
      setTimeLeft(getTimeUntilTaipeiMidnight());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="rounded-2xl bg-linear-to-r from-amber-500/10 via-indigo-500/10 to-emerald-500/10 dark:from-amber-950/30 dark:via-indigo-950/30 dark:to-emerald-950/30 border border-amber-200/80 dark:border-amber-700/40 p-4 transition-all shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Headline & Mechanism summary */}
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>每日日常任務</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                  每日 24:00 自動重置
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                <ShieldCheck className="w-3 h-3" />
                <span>已得加分永久保留</span>
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              每日 24:00（午夜 00:00）自動重置打勾狀態；學生因打勾獲得的班級積分已即時寫入，<strong>重置時永久保留、絕不扣回</strong>。
            </p>
          </div>
        </div>

        {/* Right: Live Real-Time Countdown */}
        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              距離重置倒數
            </span>
            <div className="font-mono text-sm sm:text-base font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
              <span className="bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60">
                {String(timeLeft.hours).padStart(2, '0')}
              </span>
              <span className="px-0.5 text-slate-400">:</span>
              <span className="bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60">
                {String(timeLeft.minutes).padStart(2, '0')}
              </span>
              <span className="px-0.5 text-slate-400">:</span>
              <span className="bg-indigo-50 dark:bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-200/60 dark:border-indigo-800/60 text-amber-600 dark:text-amber-400">
                {String(timeLeft.seconds).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDetail(!showDetail)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
            title="查看加分保留與重置機制說明"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expandable Explanation Details */}
      {showDetail && (
        <div className="mt-3 pt-3 border-t border-amber-200/60 dark:border-amber-800/40 text-xs text-slate-700 dark:text-slate-300 grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-in fade-in">
          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 dark:text-white font-bold mb-0.5">
                即時獲得積分
              </strong>
              <span>打勾作業(+1)、訂正(+1)、跑步(+1) 或三項全通(+1)，點數當下立即存入學生個人目前積分與累積總分。</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-2">
            <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 dark:text-white font-bold mb-0.5">
                每日 24:00 自動歸零打勾
              </strong>
              <span>午夜 24:00 系統自動以全新日期開啟任務，打勾方塊重設為空白，方便隔日繼續記錄。</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-slate-900 dark:text-white font-bold mb-0.5">
                積分永久保留
              </strong>
              <span>昨日打勾所賺取的積分已安全儲存，不會因每日任務打勾的重置而被扣除，學生可持續累積以進行抽獎！</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
