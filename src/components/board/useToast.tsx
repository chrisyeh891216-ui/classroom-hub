import { useEffect, useState } from 'react';

interface Toast { text: string; undo?: () => unknown; id: number }

/** 手機操作回饋：每次操作都跳出提示並輕震動；可復原的操作附「復原」按鈕（5 秒內有效） */
export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.undo ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (text: string, undo?: () => unknown) => {
    navigator.vibrate?.(15);
    setToast({ text, undo, id: Date.now() });
  };

  const view = toast && (
    <div key={toast.id} className="fixed inset-x-4 bottom-6 z-50 flex items-center gap-3 rounded-lg bg-stone-800 p-3 text-[#fbf8f1]">
      <span className="flex-1 text-center">{toast.text}</span>
      {toast.undo && (
        <button className="shrink-0 rounded-md border border-[#fbf8f1]/60 px-3 py-1 font-bold"
          onClick={() => { toast.undo!(); setToast({ text: `已復原：${toast.text}`, id: Date.now() }); }}>復原</button>
      )}
    </div>
  );
  return { notify, view };
}
