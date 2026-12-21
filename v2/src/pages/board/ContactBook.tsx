import { useState } from 'react';
import { Button } from '../../components/ui';
import { updateClass } from '../../services/classService';
import { todayStr } from '../../services/fishEngine';
import type { ContactBook as Book } from '../../types';

const SIZE_DEFAULT = 32;
const SIZE_MIN = 18;
const SIZE_MAX = 80;
const WEEK = '日一二三四五六';

function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${m}/${d}（${WEEK[new Date(y, m - 1, d).getDay()]}）`;
}

/** 聯絡簿：老師打上今天的聯絡簿，大字顯示在大白板讓學生抄；存在班級資料裡 */
export default function ContactBook({ classId, book }: { classId: string; book?: Book }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fontSize = book?.fontSize ?? SIZE_DEFAULT;
  const today = todayStr();

  const save = async (patch: Partial<Book>) => {
    setSaving(true);
    try {
      await updateClass(classId, { contactBook: { text: book?.text ?? '', date: book?.date ?? today, fontSize, ...patch } });
    } finally {
      setSaving(false);
    }
  };
  const resize = (step: number) => save({ fontSize: Math.min(SIZE_MAX, Math.max(SIZE_MIN, fontSize + step)) });

  if (draft !== null) {
    return (
      <div className="h-full flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-earth">寫聯絡簿</h2>
          <span className="text-sm text-ink/50">{dayLabel(today)}</span>
        </div>
        <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)}
          placeholder={'一行寫一項，例如：\n1. 國習 p.30–31\n2. 數學考卷訂正\n3. 帶美勞用具'}
          className="flex-1 min-h-[8rem] w-full rounded-lg border border-line bg-paper p-3 text-xl leading-relaxed resize-none" />
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={() => setDraft(null)}>取消</Button>
          <Button disabled={saving} onClick={async () => {
            await save({ text: draft.trim(), date: today });
            setDraft(null);
          }}>儲存</Button>
        </div>
      </div>
    );
  }

  const text = book?.text ?? '';
  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center gap-2">
        <h2 className="text-2xl font-bold text-earth whitespace-nowrap">
          聯絡簿 <span className="text-lg font-normal text-ink/60">{dayLabel(book?.date ?? today)}</span>
        </h2>
        <div className="flex gap-1 no-print">
          <Button variant="secondary" className="text-sm px-2 py-1" disabled={saving || fontSize <= SIZE_MIN}
            onClick={() => resize(-4)} aria-label="字變小">A−</Button>
          <Button variant="secondary" className="text-sm px-2 py-1" disabled={saving || fontSize >= SIZE_MAX}
            onClick={() => resize(4)} aria-label="字變大">A＋</Button>
          <Button className="text-sm px-2 py-1" onClick={() => setDraft(text)}>編輯</Button>
        </div>
      </div>
      {book && book.date !== today && text && (
        <p className="text-sm text-[#A0584A] mt-1">這是 {dayLabel(book.date)} 寫的，今天還沒更新</p>
      )}
      {text ? (
        <div className="mt-2 flex-1 whitespace-pre-wrap break-words font-bold leading-snug text-ink" style={{ fontSize }}>{text}</div>
      ) : (
        <p className="mt-3 text-xl text-ink/40">按「編輯」寫今天的聯絡簿</p>
      )}
    </div>
  );
}
