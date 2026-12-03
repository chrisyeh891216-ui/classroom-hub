import { LogIn, LogOut, Monitor, Smartphone } from 'lucide-react';

export type Entry = 'board' | 'remote';
const KEY = 'entry';
/** 記住老師從首頁選的入口，選完班級後導向對應頁面 */
export const rememberEntry = (e: Entry) => { sessionStorage.setItem(KEY, e); sessionStorage.setItem('entryPending', '1'); };
/** 登入完成後取出「待前往」旗標（只用一次） */
export const takeEntryPending = () => {
  const p = sessionStorage.getItem('entryPending') === '1';
  sessionStorage.removeItem('entryPending');
  return p;
};
export const entryUrl = (code: string) => {
  const e = sessionStorage.getItem(KEY) as Entry | null;
  return e ? `?view=${e}&class=${encodeURIComponent(code)}` : null;
};

/** 首頁：只有「電子大白板」與「教師後台」兩個入口，學生從白板 QR code 進入 */
export default function EntryHome({ loggedIn, onEnter, onLogout }: {
  loggedIn: boolean; onEnter: (e: Entry) => void; onLogout: () => void;
}) {
  const cards = [
    { key: 'board' as Entry, icon: Monitor, title: '電子大白板', desc: '教室大螢幕使用：選擇班級，進入魚缸、訂正名單與練習 QR code。' },
    { key: 'remote' as Entry, icon: Smartphone, title: '教師後台', desc: '手機使用：訂正、加分、分組、幹部、週俸與公告，即時同步白板。' },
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
      <div className="grid gap-6 sm:grid-cols-2">
        {cards.map(({ key, icon: Icon, title, desc }) => (
          <button key={key} onClick={() => onEnter(key)}
            className="flex flex-col items-start gap-4 border border-stone-300 bg-white p-8 text-left transition hover:border-stone-500">
            <Icon className="h-10 w-10 text-stone-600" strokeWidth={1.1} />
            <span className="text-2xl font-black">{title}</span>
            <span className="text-sm leading-relaxed text-stone-500">{desc}</span>
            <span className="mt-2 flex items-center gap-1 text-sm text-indigo-700">
              <LogIn className="h-4 w-4" strokeWidth={1.5} />{loggedIn ? '選擇班級' : '老師登入'}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-auto pt-12 text-center text-xs text-stone-400">學生請掃描白板上的 QR code 進入</p>
    </div>
  );
}
