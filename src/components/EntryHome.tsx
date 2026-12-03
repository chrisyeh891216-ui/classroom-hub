import { useEffect } from 'react';
import { LogIn, LogOut, Monitor, School } from 'lucide-react';
import { ClassDoc } from '../types';

export type Entry = 'board' | 'manage';
const KEY = 'entryPending';
/** 尚未登入時記住老師按的入口，登入完成後由 takeEntry 取出（只用一次） */
export const rememberEntry = (e: Entry) => sessionStorage.setItem(KEY, e);
export const takeEntry = (): Entry | null => {
  const e = sessionStorage.getItem(KEY) as Entry | null;
  sessionStorage.removeItem(KEY);
  return e;
};
export const boardUrl = (cls: ClassDoc) => `?view=board&class=${encodeURIComponent(cls.code || cls.id)}`;

/** 首頁：「電子大白板」直接開白板魚缸；「班級管理」進入班級管理中心。學生從白板 QR code 進入 */
export default function EntryHome({ loggedIn, boardClasses, loadingClasses, onEnter, onCancelBoard, onLogout }: {
  loggedIn: boolean;
  /** 非 null 時顯示「選擇要開白板的班級」 */
  boardClasses: ClassDoc[] | null;
  loadingClasses: boolean;
  onEnter: (e: Entry) => void;
  onCancelBoard: () => void;
  onLogout: () => void;
}) {
  // 只有一個班級時不用選，直接開白板
  useEffect(() => {
    if (boardClasses && !loadingClasses && boardClasses.length === 1) window.location.href = boardUrl(boardClasses[0]);
  }, [boardClasses, loadingClasses]);

  const cards = [
    { key: 'board' as Entry, icon: Monitor, title: '電子大白板', desc: '教室大螢幕使用：開啟班級魚缸、訂正名單與練習 QR code。' },
    { key: 'manage' as Entry, icon: School, title: '班級管理', desc: '管理班級、學生與題庫，也可以從這裡開啟手機遙控。' },
  ];
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-10">
      <header className="mb-12 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-widest">班級魚缸</h1>
          <p className="mt-1 text-sm text-stone-500">班級經營・電子白板・學習養成</p>
        </div>
        {loggedIn && (
          <button onClick={onLogout} className="flex items-center gap-1 text-sm text-stone-500">
            <LogOut className="h-4 w-4" strokeWidth={1.5} />登出
          </button>
        )}
      </header>
      {boardClasses ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-black">選擇要開白板的班級</h2>
          {loadingClasses && <p className="text-stone-500">載入班級中…</p>}
          {!loadingClasses && boardClasses.length === 0 && <p className="text-stone-500">還沒有班級，請先到「班級管理」建立班級。</p>}
          {!loadingClasses && boardClasses.map((cls) => (
            <a key={cls.id} href={boardUrl(cls)}
              className="flex items-center gap-3 border border-stone-300 bg-white p-5 text-xl font-bold hover:border-stone-500">
              <Monitor className="h-6 w-6 text-stone-600" strokeWidth={1.2} />
              {cls.className || `${cls.academicYear || ''}學年度 ${cls.classNumber || ''}班`}
            </a>
          ))}
          <button onClick={onCancelBoard} className="mt-2 self-start text-sm text-stone-500 underline">返回</button>
        </section>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {cards.map(({ key, icon: Icon, title, desc }) => (
            <button key={key} onClick={() => onEnter(key)}
              className="flex flex-col items-start gap-4 border border-stone-300 bg-white p-8 text-left transition hover:border-stone-500">
              <Icon className="h-10 w-10 text-stone-600" strokeWidth={1.1} />
              <span className="text-2xl font-black">{title}</span>
              <span className="text-sm leading-relaxed text-stone-500">{desc}</span>
              <span className="mt-2 flex items-center gap-1 text-sm text-indigo-700">
                <LogIn className="h-4 w-4" strokeWidth={1.5} />{loggedIn ? '進入' : '老師登入'}
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-auto pt-12 text-center text-xs text-stone-400">學生請掃描白板上的 QR code 進入</p>
    </div>
  );
}
