import { useRef, useState } from 'react';
import { Button, Card } from '../../components/ui';
import { useNavigate } from 'react-router-dom';
import { applyRoster, clearDrawHistory, deleteClass, removeStudent, resetToday, saveRoster, updateClass, zeroAllPoints } from '../../services/classService';
import { useRoster } from '../../hooks/useLive';
import { downloadRosterTemplate, parseRoster } from '../../services/excelService';
import type { AdminProps } from './adminTypes';
import Icon from '../../components/Icon';

function confirmTwice(msg: string): boolean {
  return window.confirm(msg) && window.confirm('再次確認：此操作無法復原，確定執行？');
}

export default function ResetCenter({ classId, info, students, run, show }: AdminProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [names, setNames] = useState<Record<number, string>>({});
  const [pins, setPins] = useState<Record<number, string>>({});
  const [className, setClassName] = useState(info.name);
  const roster = useRoster(classId);
  const nav = useNavigate();
  const [deleting, setDeleting] = useState('');

  const save = () =>
    run(async () => {
      const cleanNames = Object.fromEntries(Object.entries(names).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()]));
      for (const [seat, pin] of Object.entries(pins)) {
        if (!/^\d{4}$/.test(pin)) throw new Error(`${seat} 號 PIN 必須是 4 位數字`);
      }
      await saveRoster(classId, cleanNames, pins);
      setNames({});
      setPins({});
    }, '名冊已儲存');

  const removeClass = async () => {
    if (!window.confirm(`即將刪除「${info.name}」：學生、魚、積分、背包、打勾、訂正、抽獎與流水帳、名冊與 PIN 都會清除，學生 QR 與舊網址立即失效。私人題庫保留。`)) return;
    if (window.prompt(`確定刪除請輸入班級名稱「${info.name}」`)?.trim() !== info.name) return setDeleting('名稱不符，已取消');
    try {
      await deleteClass(classId, setDeleting);
      setDeleting('已刪除');
      nav('/', { replace: true });
    } catch (e) {
      setDeleting(`刪除中斷：${e instanceof Error ? e.message : '請重試'}，可以再按一次繼續`);
    }
  };

  const importRoster = async (file: File | undefined) => {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = '';
    try {
      const { rows, errors } = await parseRoster(file);
      if (errors.length) throw new Error(errors.slice(0, 3).join('；'));
      if (!rows.length) throw new Error('檔案裡沒有學生資料，請對照範本格式');
      await applyRoster(classId, info, rows);
      setNames({});
      setPins({});
      show(`已匯入 ${rows.length} 位學生`);
    } catch (e) {
      show(e instanceof Error ? e.message : '匯入失敗');
    }
  };

  return (
    <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
      <Card className="p-5">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Icon name="roster" />學生名冊與 PIN 碼</h2>
        <div className="grid grid-cols-2 gap-3 mb-2">
          <button className="bg-ivory border border-line rounded-xl py-3" onClick={() => run(downloadRosterTemplate)}>下載名冊範本</button>
          <button className="bg-[#6E7B63] text-ivory rounded-xl py-3" onClick={() => fileRef.current?.click()}>上傳 Excel 自動建立</button>
          <input ref={fileRef} type="file" accept=".xlsx" className="hidden" onChange={(e) => importRoster(e.target.files?.[0])} />
        </div>
        <p className="text-xs text-ink/60 mb-3">範本欄位：座號、姓名、PIN、幹部（班長、副班長、風紀、學藝、衛生、總務、體育、小老師、午餐長、值日生長）。PIN、幹部可留空，留空就保留原本設定。名冊裡新出現的座號會新增學生；要讓學生離開班級，按該列右邊的 ✕。</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {students.map((s) => (
            <div key={s.seat} className="flex items-center gap-2 bg-paper border border-line rounded-lg px-2 py-1">
              <b className="w-6">{s.seat}</b>
              <input value={names[s.seat] ?? roster.names[s.seat] ?? ''} onChange={(e) => setNames((o) => ({ ...o, [s.seat]: e.target.value }))}
                className="flex-1 bg-transparent border-b border-line min-w-0" />
              <input value={pins[s.seat] ?? roster.pins[s.seat] ?? ''} inputMode="numeric"
                onChange={(e) => setPins((o) => ({ ...o, [s.seat]: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                className="w-14 bg-transparent border-b border-line text-center tracking-widest" />
              <button title={`移除 ${s.seat} 號`} aria-label={`移除 ${s.seat} 號`} className="press shrink-0 w-6 h-6 rounded-full text-ink/40 hover:text-[#A0584A] hover:bg-soft"
                onClick={() => confirmTwice(`移除 ${s.seat} 號 ${roster.names[s.seat] ?? ''}？他的魚、背包、積分、名冊與 PIN 都會刪除，也會從分組、檢核員和訂正名單拿掉。流水帳紀錄會保留。`)
                  && run(() => removeStudent(classId, s.seat), `已移除 ${s.seat} 號`)}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <Button className="mt-3" onClick={save}>儲存名冊與 PIN</Button>
      </Card>

      <div className="space-y-5">
        <Card className="p-5 space-y-3">
          <h2 className="font-bold text-lg flex items-center gap-2"><Icon name="school" />班級設定</h2>
          <input value={className} onChange={(e) => setClassName(e.target.value)} className="w-full border border-line rounded-lg px-3 py-2 bg-paper" />
          <Button variant="secondary" onClick={() => run(() => updateClass(classId, { name: className.trim() || info.name }), '班級名稱已更新')}>更新名稱</Button>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-bold text-lg text-[#A0584A] flex items-center gap-2"><Icon name="warning" />資料重設</h2>
          {info.mode === 'homeroom' && (
            <Button variant="danger" className="w-full"
              onClick={() => confirmTwice('清除今日所有打勾，並扣回今日因打勾獲得的積分與健康值？') && run(() => resetToday(classId), '今日打勾已清除')}>
              清除今日打勾並扣回點數
            </Button>
          )}
          <Button variant="danger" className="w-full"
            onClick={() => confirmTwice('將全班「目前積分」全部歸零？') && run(() => zeroAllPoints(classId, info.seats), '全班積分已歸零')}>
            歸零全班目前積分
          </Button>
          <Button variant="danger" className="w-full"
            onClick={() => confirmTwice('清空所有抽獎紀錄與班級大獎庫？') && run(() => clearDrawHistory(classId), '抽獎紀錄已清空')}>
            清空抽獎歷史紀錄
          </Button>
          <Button variant="danger" className="w-full"
            onClick={() => confirmTwice('把全班姓名全部改回預設「N 號」？（積分與魚不受影響）') && run(() =>
              saveRoster(classId, Object.fromEntries(students.map((st) => [st.seat, `${st.seat} 號`])), {}), '名冊已清空')}>
            清空全班學生名冊
          </Button>
        </Card>

        <Card className="p-5 space-y-3 border-[#A0584A]">
          <h2 className="font-bold text-lg text-[#A0584A] flex items-center gap-2"><Icon name="trash" />刪除班級</h2>
          <p className="text-sm text-ink/70">刪除後學生、魚缸、積分、紀錄、名冊全部清除，大白板與學生 QR 立即失效；你的私人題庫與其他班級保留。</p>
          <Button variant="danger" className="w-full" onClick={removeClass}>刪除「{info.name}」</Button>
          {deleting && <p className="text-sm text-[#A0584A]">{deleting}</p>}
        </Card>
      </div>
    </div>
  );
}
