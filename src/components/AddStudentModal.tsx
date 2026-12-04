import React, { useState } from 'react';
import { X, UserPlus } from 'lucide-react';
import * as XLSX from 'xlsx';

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (seatNumber: number, name: string) => Promise<void>;
  /** 匯入整班名單，回傳新增與略過的人數 */
  onImport: (rows: Record<string, unknown>[]) => Promise<{ added: number; skipped: number }>;
  suggestedSeatNumber: number;
}

export const AddStudentModal: React.FC<AddStudentModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  onImport,
  suggestedSeatNumber,
}) => {
  const [seatNumber, setSeatNumber] = useState<number | ''>(suggestedSeatNumber);
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [importMsg, setImportMsg] = useState('');

  const importFile = async (file: File) => {
    setImportMsg('匯入中…');
    try {
      const wb = XLSX.read(await file.arrayBuffer());
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
      const { added, skipped } = await onImport(rows);
      setImportMsg(`已匯入 ${added} 位學生${skipped ? `，${skipped} 列座號重複或格式不對已略過` : ''}`);
    } catch (err: any) {
      setImportMsg(err?.message || '匯入失敗');
    }
  };

  // Update suggested seat number when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setSeatNumber(suggestedSeatNumber);
      setName('');
      setError('');
      setImportMsg('');
    }
  }, [isOpen, suggestedSeatNumber]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (seatNumber === '' || Number(seatNumber) <= 0) {
      setError('請輸入有效的座號（正整數）');
      return;
    }
    if (!name.trim()) {
      setError('請輸入學生姓名');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await onAdd(Number(seatNumber), name.trim());
      onClose();
    } catch (err: any) {
      setError(err?.message || '建立學生時發生錯誤');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
            <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>新增學生</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-lg border border-rose-200 dark:border-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              學生座號
            </label>
            <input
              type="number"
              min="1"
              max="99"
              value={seatNumber}
              onChange={(e) => setSeatNumber(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder="例如：1"
              required
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              學生姓名
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：王小明"
              required
              autoFocus
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? '建立中...' : '建立'}
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-700">或從 Excel 匯入整班名單</p>
          <p>第一列要有「座號」「姓名」兩欄，已經有的座號會略過。</p>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
          {importMsg && <p className="font-bold text-indigo-700">{importMsg}</p>}
        </div>
      </div>
    </div>
  );
};
