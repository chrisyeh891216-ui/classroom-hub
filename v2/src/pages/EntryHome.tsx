import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui';
import PixelFish from '../components/PixelFish';
import HelpGuide from '../components/HelpGuide';
import type { ClassMode } from '../types';
import { createClass, ensureWorkspace, listMyClasses, type MyClass } from '../services/classService';
import { downloadRosterTemplate, parseRoster, type RosterRow } from '../services/excelService';
import { signInWithGooglePopup, signOutUser, useAuth } from '../hooks/useAuth';
import GoogleSignInButton from '../components/GoogleSignInButton';
import FishingLoader from '../components/FishingLoader';
import Sprite from '../components/Sprite';

const lastKey = (uid: string) => `hub-last-class-${uid}`;

const ENTRIES = [
  { path: 'board', title: '大白板公共端', desc: '教室投影・魚缸舞台・計時器', icon: 'icons/board.png' },
  { path: 'student', title: '學生掃碼端', desc: '點選自己的魚＋PIN・養魚抽獎練習', icon: 'fish/goldfish-coral.png' },
  { path: 'teacher/mobile', title: '手機教師端', desc: '今天一頁看完・打勾加分', icon: 'icons/phone.png' },
  { path: 'teacher/admin', title: '電腦後台端', desc: '週結算・獎池・題庫・名冊・刪班', icon: 'icons/admin.png' },
];

function Logo() {
  return (
    <header className="text-center mt-6 mb-8">
      <div className="flex justify-center gap-3 mb-3">
        <PixelFish species="goldfish" color="coral" stage={4} />
        <PixelFish species="clown" color="sand" stage={4} flip />
      </div>
      <h1 className="text-3xl font-bold tracking-wide">Classroom Hub</h1>
      <p className="text-earth mt-1">班級經營・魚缸養成儀表板 V3.0（新版）</p>
    </header>
  );
}

/** LINE、FB、IG 等 App 內建瀏覽器會擋 Google 登入視窗，要改用 Safari / Chrome 開啟 */
const IN_APP = /Line\/|FBAN|FBAV|Instagram|; wv\)|GSA\/|MicroMessenger/i.test(navigator.userAgent);

function OpenInBrowserHint() {
  const [copied, setCopied] = useState(false);
  const url = window.location.href;
  return (
    <div className="bg-[#FBEFE3] border border-[#E8C9A8] rounded-lg p-3 text-sm text-left space-y-2">
      <p className="font-semibold">請用 Safari 或 Chrome 開啟這個網址再登入</p>
      <p className="text-ink/70">在 LINE、Facebook 或其他 App 裡面直接點開的網頁，Google 不允許登入。請點右上角「⋯」選「用瀏覽器開啟」，或複製網址貼到 Safari。</p>
      <button className="underline text-earth" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}>
        {copied ? '已複製網址' : '複製網址'}
      </button>
    </div>
  );
}

function LoginPage() {
  const [err, setErr] = useState('');
  const onError = useCallback((msg: string) => setErr(msg), []);
  return (
    <div className="min-h-screen p-6 flex flex-col items-center">
      <Logo />
      <Card className="w-full max-w-sm p-6 space-y-3 text-center">
        <p className="font-bold text-lg">教師登入</p>
        <p className="text-sm text-ink/60">每個 Google 帳號都有自己的私人工作區，只看得到自己建立的班級。</p>
        {IN_APP && <OpenInBrowserHint />}
        <GoogleSignInButton onError={onError} />
        <button className="text-xs text-ink/50 underline" onClick={() => signInWithGooglePopup().catch((e: { code?: string; message?: string }) => setErr(`登入失敗（${e.code ?? e.message ?? '未知原因'}），請再試一次`))}>
          按鈕沒反應？改用彈出視窗登入
        </button>
        {err && <p className="text-sm text-[#A0584A]">{err}</p>}
        {err && !IN_APP && <OpenInBrowserHint />}
        <p className="text-xs text-ink/40 pt-2">學生不用登入這裡：請掃大白板上的「診斷練習」QR code。</p>
        <HelpGuide className="text-sm" />
      </Card>
      <Card className="w-full max-w-sm p-5 mt-4">
        <h2 className="font-bold">學生資料放在哪裡</h2>
        <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-ink/70 leading-relaxed">
          <li>存座號、姓名或暱稱、班級紀錄，放在 Google Firebase 資料庫</li>
          <li>姓名和 PIN 不會給學生或其他老師看到</li>
          <li>學期結束可以整班刪除</li>
        </ul>
        <Link to="/privacy" className="inline-block mt-3 text-earth underline">看完整的學生資料說明</Link>
      </Card>
    </div>
  );
}

/** 首頁：沒登入只有登入頁；登入後是「目前帳號＋班級下拉選單＋四張卡片」 */
export default function EntryHome() {
  const { user, ready, isTeacher } = useAuth();
  if (!ready) return <FishingLoader text="確認登入中…" />;
  if (!isTeacher || !user) return <LoginPage />;
  // 以帳號當 key：換帳號時整個工作區重建，不會殘留上一位老師的班級
  return <Workspace key={user.uid} uid={user.uid} email={user.email ?? ''} />;
}

function Workspace({ uid, email }: { uid: string; email: string }) {
  const nav = useNavigate();
  const [classes, setClasses] = useState<MyClass[] | null>(null);
  const [current, setCurrent] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const readRoster = async (file: File | undefined) => {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = '';
    try {
      const { rows: parsed, errors } = await parseRoster(file);
      if (errors.length) throw new Error(errors.slice(0, 3).join('；'));
      if (!parsed.length) throw new Error('檔案裡沒有學生，請對照範本填寫座號與姓名');
      setRows(parsed.sort((a, b) => a.seat - b.seat));
      setMsg(`已讀取 ${parsed.length} 位學生`);
    } catch (e) {
      setRows([]);
      setMsg(e instanceof Error ? e.message : '讀取失敗');
    }
  };

  useEffect(() => {
    ensureWorkspace(uid, email)
      .then(() => listMyClasses(uid))
      .then((list) => {
        setClasses(list);
        const last = localStorage.getItem(lastKey(uid));
        const pick = list.find((c) => c.id === last) ?? (list.length === 1 ? list[0] : undefined);
        setCurrent(pick?.id ?? '');
        setCreating(list.length === 0);
      })
      .catch(() => setMsg('讀取班級失敗，請重新整理'));
  }, [uid, email]);

  const choose = (id: string) => {
    setCurrent(id);
    if (id) localStorage.setItem(lastKey(uid), id);
  };

  const [mode, setMode] = useState<ClassMode>('homeroom');

  const create = async () => {
    setMsg('建立中…');
    try {
      const id = await createClass(name, uid, rows, mode);
      setClasses((list) => [...(list ?? []), { id, name: name.trim(), mode }]);
      choose(id);
      setCreating(false);
      setName('');
      setRows([]);
      setMsg(`班級建立完成，已產生 ${rows.length} 顆魚卵（名冊沒填 PIN 的預設 0000）`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '建立失敗');
    }
  };

  const mine = classes ?? [];
  const selected = mine.find((c) => c.id === current);

  return (
    <div className="min-h-screen p-6 flex flex-col items-center">
      <div className="w-full max-w-xl flex justify-end items-center gap-3 text-sm">
        <HelpGuide className="shrink-0 mr-auto" />
        <span className="text-ink/60 truncate">目前帳號：{email}</span>
        <button className="underline text-earth shrink-0" onClick={() => signOutUser()}>登出</button>
      </div>
      <Logo />

      <Card className="w-full max-w-xl p-5 mb-6 space-y-3">
        <div className="flex items-center gap-3">
          <span className="font-bold shrink-0">目前班級</span>
          {classes === null ? (
            <span className="text-sm text-ink/60">讀取中…</span>
          ) : mine.length === 0 ? (
            <span className="text-sm text-ink/60">尚未建立班級</span>
          ) : (
            <select value={current} onChange={(e) => choose(e.target.value)}
              className="flex-1 border border-line rounded-lg px-3 py-2 bg-paper">
              {!selected && <option value="">請選擇班級</option>}
              {mine.map((c) => <option key={c.id} value={c.id}>{c.name}{c.mode === 'subject' ? '（科任）' : ''}</option>)}
            </select>
          )}
          <button className="text-sm text-earth underline shrink-0" onClick={() => setCreating((v) => !v)}>
            {creating ? '收起' : mine.length === 0 ? '建立第一個班級' : '＋ 建立班級'}
          </button>
        </div>
        {creating && (
          <div className="space-y-3 pt-3 border-t border-line">
            <div className="grid grid-cols-2 gap-2">
              {([['homeroom', '導師班', '完整班級經營'], ['subject', '科任班', '只留上課用的功能']] as const).map(([m, label, desc]) => (
                <button key={m} onClick={() => setMode(m)}
                  className={`rounded-lg border-2 py-2 px-3 text-left press ${mode === m ? 'border-earth bg-earth text-ivory' : 'border-line bg-paper'}`}>
                  <div className="font-bold">{label}</div>
                  <div className={`text-xs ${mode === m ? 'text-ivory/80' : 'text-ink/50'}`}>{desc}</div>
                </button>
              ))}
            </div>
            <input value={name} onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'subject' ? '班級名稱（例：501 英語）' : '班級名稱（例：115學年度 503班）'}
              className="w-full border border-line rounded-lg px-3 py-2 bg-paper" />
            <div className="grid grid-cols-2 gap-2">
              <button className="bg-ivory border border-line rounded-lg py-2" onClick={() => downloadRosterTemplate().catch(() => setMsg('下載失敗'))}>
                下載名冊範本
              </button>
              <button className="bg-[#6E7B63] text-ivory rounded-lg py-2" onClick={() => fileRef.current?.click()}>
                上傳名冊 Excel
              </button>
              <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={(e) => readRoster(e.target.files?.[0])} />
            </div>
            <p className="text-xs text-ink/50">
              名冊欄位：座號、姓名（必填），PIN、幹部（可留空）。有幾位學生就會產生幾顆魚卵。
              {mode === 'subject' && ' 科任班沒有每日任務、幹部、週俸與檢核員，健康值改由「課堂表現」加。'}
            </p>
            {rows.length > 0 && (
              <div className="flex flex-wrap gap-1 text-xs">
                {rows.map((r) => <span key={r.seat} className="bg-paper border border-line rounded px-1.5 py-0.5">{r.seat} {r.name}</span>)}
              </div>
            )}
            <Button className="w-full" onClick={create} disabled={!name.trim() || rows.length === 0}>
              {rows.length ? `建立班級（${rows.length} 位學生）` : '先上傳名冊才能建立'}
            </Button>
          </div>
        )}
        {msg && <p className="text-sm text-earth">{msg}</p>}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">
        {ENTRIES.map((e) => (
          <button key={e.path} disabled={!selected} onClick={() => selected && nav(`/${e.path}/${encodeURIComponent(selected.id)}`)}
            className="text-left bg-ivory border border-line rounded-xl p-5 hover:border-earth transition disabled:opacity-40 disabled:cursor-not-allowed">
            <div className="h-10 flex items-center">
              {e.icon.startsWith('fish/') ? <Sprite src={e.icon} w={32} h={20} scale={2} /> : <Sprite src={e.icon} scale={3} />}
            </div>
            <div className="font-bold text-lg mt-1">{e.title}</div>
            <div className="text-sm text-ink/60">{e.desc}</div>
          </button>
        ))}
      </div>
      {!selected && classes !== null && <p className="text-sm text-ink/50 mt-3">先選擇或建立班級，四張卡片才能使用。</p>}
    </div>
  );
}
