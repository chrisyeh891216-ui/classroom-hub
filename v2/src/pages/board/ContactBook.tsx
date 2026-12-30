import { useState } from 'react';
import ContactBookEditor, { dayLabel } from '../../components/ContactBookEditor';
import { Button } from '../../components/ui';
import { CONTACT_BOOK_FONT, saveContactBook } from '../../services/classService';
import { todayStr } from '../../services/fishEngine';
import type { ContactBook as Book } from '../../types';

const SIZE_MIN = 18;
const SIZE_MAX = 80;

/** 聯絡簿：老師打上今天的聯絡簿，大字顯示在大白板讓學生抄；存在班級資料裡 */
export default function ContactBook({ classId, book }: { classId: string; book?: Book }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const fontSize = book?.fontSize ?? CONTACT_BOOK_FONT;
  const today = todayStr();

  const save = async (patch: Partial<Book>) => {
    setSaving(true);
    try {
      await saveContactBook(classId, book, patch);
    } finally {
      setSaving(false);
    }
  };
  const resize = (step: number) => save({ fontSize: Math.min(SIZE_MAX, Math.max(SIZE_MIN, fontSize + step)) });

  if (editing) {
    return (
      <ContactBookEditor initial={book?.text ?? ''} onCancel={() => setEditing(false)}
        onSave={(text) => save({ text, date: today }).then(() => setEditing(false))} />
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
          <Button className="text-sm px-2 py-1" onClick={() => setEditing(true)}>編輯</Button>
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
