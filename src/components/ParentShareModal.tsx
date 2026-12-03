import React, { useState } from 'react';
import { X, Share2, Copy, Check, ExternalLink, ShieldCheck, Monitor } from 'lucide-react';
import { ClassDoc } from '../types';

interface ParentShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewParentView: () => void;
  classDoc: ClassDoc | null;
}

export const ParentShareModal: React.FC<ParentShareModalProps> = ({
  isOpen,
  onClose,
  onPreviewParentView,
  classDoc,
}) => {
  const [copiedType, setCopiedType] = useState<'parent' | 'student' | null>(null);

  if (!isOpen) return null;

  const origin = window.location.origin + window.location.pathname;
  const classCode = classDoc?.code || classDoc?.id || '';
  const parentUrl = classCode ? `${origin}?view=parent&class=${classCode}` : `${origin}?view=parent`;
  const studentUrl = classCode ? `${origin}?view=student&class=${classCode}` : `${origin}?view=student`;

  const handleCopy = async (type: 'parent' | 'student', url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
            <Share2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <span>班級專屬公開連結分享</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="p-3.5 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-900 dark:text-cyan-200 text-xs rounded-xl border border-cyan-200 dark:border-cyan-800 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>唯讀安全保護</span>
            </div>
            <p className="leading-relaxed">
              家長端與電子白板端皆不需帳號登入即可開啟。家長端僅可查閱「{classDoc?.className || '本班'}累積總積分排行榜」，完全無法看到可用積分、每日任務、抽獎或修改任何數據。
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              🏆 家長唯讀排行榜連結
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={parentUrl}
                className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-slate-700 dark:text-slate-300 truncate"
              />
              <button
                type="button"
                onClick={() => handleCopy('parent', parentUrl)}
                className={`inline-flex items-center gap-1 px-4 py-2 text-xs font-bold rounded-lg transition-colors shrink-0 cursor-pointer ${
                  copiedType === 'parent'
                    ? 'bg-emerald-600 text-stone-800'
                    : 'bg-cyan-600 hover:bg-cyan-700 text-stone-800'
                }`}
              >
                {copiedType === 'parent' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>已複製</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>複製</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              🎁 教室電子白板學生抽獎專用連結
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={studentUrl}
                className="w-full px-3 py-2 text-xs bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg font-mono text-slate-700 dark:text-slate-300 truncate"
              />
              <button
                type="button"
                onClick={() => handleCopy('student', studentUrl)}
                className={`inline-flex items-center gap-1 px-4 py-2 text-xs font-bold rounded-lg transition-colors shrink-0 cursor-pointer ${
                  copiedType === 'student'
                    ? 'bg-emerald-600 text-stone-800'
                    : 'bg-[#8a7a66] hover:bg-purple-700 text-stone-800'
                }`}
              >
                {copiedType === 'student' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>已複製</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>複製</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewParentView();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg transition-colors cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>即時預覽家長畫面</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg cursor-pointer"
            >
              完成
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
