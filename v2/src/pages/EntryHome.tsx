import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card } from '../components/ui';
import PixelFish from '../components/PixelFish';
import { classExists, createClass } from '../services/classService';
import { signInTeacher, signOutUser, useAuth } from '../hooks/useAuth';

const LAST_KEY = 'hub-last-class';

const ENTRIES = [
  { path: 'board', title: '大白板公共端', desc: '教室投影・魚缸舞台・計時器', icon: '🖥' },
  { path: 'student', title: '學生掃碼端', desc: '座號＋PIN 碼・養魚抽獎練習', icon: '🐟' },
  { path: 'teacher/mobile', title: '手機教師端', desc: '九宮格快速打勾加分', icon: '📱' },
  { path: 'teacher/admin', title: '電腦後台端', desc: '週結算・獎池・題庫・名冊', icon: '🗂' },
];

export default function EntryHome() {
  const nav = useNavigate();
  const [classId, setClassId] = useState(() => localStorage.getItem(LAST_KEY) ?? '');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const { user, isTeacher } = useAuth();

  const id = classId.trim();

  const go = async (path: string) => {
    if (!id) return setMsg('請先輸入班級代碼');
    setMsg('確認班級中…');
    if (!(await classExists(id))) {
      setMsg('找不到此班級，可在下方建立新班級');
      setCreating(true);
      return;
    }
    localStorage.setItem(LAST_KEY, id);
    nav(`/${path}/${encodeURIComponent(id)}`);
  };

  const create = async () => {
    try {
      if (!isTeacher || !user) throw new Error('請先用 Google 登入');
      await createClass(id, name.trim() || id, user.uid);
      localStorage.setItem(LAST_KEY, id);
      setMsg('班級建立完成，已產生 1–22 號魚隻');
      setCreating(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '建立失敗');
    }
  };

  return (
    <div className="min-h-screen p-6 flex flex-col items-center">
      <div className="w-full max-w-xl flex justify-end items-center gap-3 text-sm">
        {isTeacher ? (
          <>
            <span className="text-ink/60 truncate">教師：{user?.email}</span>
            <button className="underline text-earth shrink-0" onClick={() => signOutUser().then(() => setMsg('已登出教師帳號'))}>登出</button>
          </>
        ) : (
          <button className="underline text-earth" onClick={() => signInTeacher().catch(() => setMsg('登入失敗'))}>教師登入</button>
        )}
      </div>
      <header className="text-center mt-6 mb-8">
        <div className="flex justify-center gap-3 mb-3">
          <PixelFish species="goldfish" color="coral" stage={3} />
          <PixelFish species="clown" color="sand" stage={2} flip />
        </div>
        <h1 className="text-3xl font-bold tracking-wide">Classroom Hub</h1>
        <p className="text-earth mt-1">班級經營・魚缸養成儀表板 V2.0</p>
      </header>

      <Card className="w-full max-w-xl p-5 mb-6">
        <label className="text-sm text-ink/70">班級代碼</label>
        <input value={classId} onChange={(e) => setClassId(e.target.value)} placeholder="例如 class503"
          className="w-full mt-1 border border-line rounded-lg px-3 py-2 bg-paper" />
        {msg && <p className="text-sm text-earth mt-2">{msg}</p>}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-xl">
        {ENTRIES.map((e) => (
          <button key={e.path} onClick={() => go(e.path)}
            className="text-left bg-ivory border border-line rounded-xl p-5 hover:border-earth transition">
            <div className="text-2xl">{e.icon}</div>
            <div className="font-bold text-lg mt-1">{e.title}</div>
            <div className="text-sm text-ink/60">{e.desc}</div>
          </button>
        ))}
      </div>

      <div className="w-full max-w-xl mt-6">
        <button className="text-sm text-earth underline" onClick={() => setCreating((v) => !v)}>
          {creating ? '收起' : '＋ 建立新班級'}
        </button>
        {creating && (
          <Card className="p-5 mt-3 space-y-3">
            <p className="text-sm">班級代碼：<b>{id || '（請先在上方輸入）'}</b></p>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="班級名稱（例：六年三班）"
              className="w-full border border-line rounded-lg px-3 py-2 bg-paper" />
            {isTeacher ? (
              <>
                <p className="text-xs text-ink/60">班級將綁定 {user?.email}，教師端只有這個帳號能進入。</p>
                <Button onClick={create} disabled={!id} className="w-full">建立班級</Button>
              </>
            ) : (
              <Button onClick={() => signInTeacher().catch(() => setMsg('登入失敗'))} className="w-full">先用 Google 登入</Button>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
