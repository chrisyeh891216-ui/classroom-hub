import React, { useState, useEffect } from 'react';
import { X, Settings, Check, Copy, School, User, Link as LinkIcon, Monitor, Share2 } from 'lucide-react';
import { ClassDoc } from '../types';

interface ClassSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  classDoc: ClassDoc | null;
  onUpdateClass: (updates: { teacherName?: string; className?: string }) => Promise<void>;
  onDeleteClass: () => Promise<void>;
}

export const ClassSettingsModal: React.FC<ClassSettingsModalProps> = ({
  isOpen,
  onClose,
  classDoc,
  onUpdateClass,
  onDeleteClass,
}) => {
  const [deleteInput, setDeleteInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [teacherName, setTeacherName] = useState(classDoc?.teacherName || '');
  const [className, setClassName] = useState(classDoc?.className || '');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedType, setCopiedType] = useState<'student' | 'parent' | null>(null);

  useEffect(() => {
    if (classDoc) {
      setTeacherName(classDoc.teacherName || '');
      setClassName(classDoc.className || '');
    }
  }, [classDoc]);

  if (!isOpen || !classDoc) return null;

  const baseUrl = window.location.origin + window.location.pathname;
  const studentDrawUrl = `${baseUrl}?view=student&classId=${classDoc.id}`;
  const parentUrl = `${baseUrl}?view=parent&classId=${classDoc.id}`;

  const handleCopy = async (type: 'student' | 'parent', url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2500);
    } catch {
      // fallback
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim() || !className.trim()) return;
    try {
      setSaving(true);
      await onUpdateClass({
        teacherName: teacherName.trim(),
        className: className.trim(),
      });
      setSuccessMsg('班級資訊已成功更新！');
      setTimeout(() => setSuccessMsg(''), 2500);
    } catch (err) {
      console.error('Update class err:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-100/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">班級與系統設定</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                管理目前班級名稱與專屬連結
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-stone-300 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                班級代碼 (Code)
              </label>
              <input
                type="text"
                readOnly
                value={classDoc.code || classDoc.id}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-xs cursor-default"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                學年度／班級
              </label>
              <input
                type="text"
                readOnly
                value={`${classDoc.academicYear || ''} / ${classDoc.classNumber || ''}`}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-stone-500 font-mono text-xs cursor-default"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                教師稱呼
              </label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                班級名稱
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            {successMsg ? (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <Check className="w-4 h-4" /> {successMsg}
              </span>
            ) : <span />}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-stone-50 hover:bg-stone-200 dark:bg-white dark:hover:bg-slate-100 dark:text-slate-900 text-stone-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              {saving ? '儲存中...' : '儲存修改'}
            </button>
          </div>
        </form>

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            班級專屬網址（直接開啟即可）
          </h3>

          {/* Student Whiteboard Draw Link */}
          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900 dark:text-purple-200">
                <Monitor className="w-3.5 h-3.5 text-[#8a7a66] dark:text-purple-400" />
                <span>電子白板學生抽獎專用頁</span>
              </div>
              <p className="text-[11px] text-purple-700/80 dark:text-purple-300/80 truncate font-mono mt-0.5">
                {studentDrawUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('student', studentDrawUrl)}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8a7a66] hover:bg-purple-500 text-stone-800 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              {copiedType === 'student' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>已複製</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>複製網址</span>
                </>
              )}
            </button>
          </div>

          {/* Parent Leaderboard Link */}
          <div className="p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/60 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-900 dark:text-cyan-200">
                <Share2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>家長唯讀總積分排行榜</span>
              </div>
              <p className="text-[11px] text-cyan-700/80 dark:text-cyan-300/80 truncate font-mono mt-0.5">
                {parentUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('parent', parentUrl)}
              className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-stone-800 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              {copiedType === 'parent' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  <span>已複製</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>複製網址</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 危險區：刪除整個班級（要輸入班級代碼才能按） */}
        <div className="space-y-2 rounded-2xl border-2 border-rose-300 p-4">
          <p className="text-sm font-black text-rose-700">刪除整個班級</p>
          <p className="text-xs text-stone-500">學生、魚、分組、每日任務、抽獎和積分紀錄會全部刪除，無法復原。請輸入班級代碼「{classDoc.code || classDoc.id}」確認。</p>
          <div className="flex gap-2">
            <input value={deleteInput} onChange={(e) => { setDeleteInput(e.target.value); setDeleteError(''); }}
              placeholder={classDoc.code || classDoc.id}
              className="min-w-0 flex-1 rounded-xl border border-rose-300 px-3 py-2 font-mono text-sm" />
            <button type="button" disabled={deleting || deleteInput.trim() !== (classDoc.code || classDoc.id)}
              className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
              onClick={async () => {
                setDeleting(true);
                try { await onDeleteClass(); } catch (err: any) { setDeleteError(err?.message || '刪除失敗，請稍後再試'); }
                setDeleting(false);
              }}>
              {deleting ? '刪除中…' : '永久刪除'}
            </button>
          </div>
          {deleteError && <p className="text-xs text-rose-700">{deleteError}</p>}
        </div>
      </div>
    </div>
  );
};
