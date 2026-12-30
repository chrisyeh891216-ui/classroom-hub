import { useState } from 'react';
import { todayStr } from '../services/fishEngine';
import { Button } from './ui';

const WEEK = '日一二三四五六';

/** 2026-12-30 → 12/30（三） */
export function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}/${d}（${WEEK[new Date(y, m - 1, d).getDay()]}）`;
}

interface Props {
  initial: string;
  onSave: (text: string) => Promise<unknown>;
  onCancel: () => void;
}

/** 寫聯絡簿的輸入框：大白板和手機教師端共用 */
export default function ContactBookEditor({ initial, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(draft.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-earth">寫聯絡簿</h2>
        <span className="text-sm text-ink/50">{dayLabel(todayStr())}</span>
      </div>
      <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
        placeholder={'一行寫一項，例如：\n1. 國習 p.30–31\n2. 數學考卷訂正\n3. 帶美勞用具'}
        className="flex-1 min-h-[8rem] w-full rounded-lg border border-line bg-paper p-3 text-xl leading-relaxed resize-none" />
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" onClick={onCancel}>取消</Button>
        <Button disabled={saving} onClick={save}>儲存</Button>
      </div>
    </div>
  );
}
