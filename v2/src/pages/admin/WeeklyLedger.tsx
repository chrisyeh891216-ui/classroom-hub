import { useEffect, useState } from 'react';
import { getDocs, limit, orderBy, query } from 'firebase/firestore';
import { Button, Card } from '../../components/ui';
import { updateClass } from '../../services/classService';
import { WEEKLY_SALARY } from '../../constants';
import { weekStr } from '../../services/fishEngine';
import { txCol } from '../../services/refs';
import { adjustMany } from '../../services/studentService';
import type { Transaction } from '../../types';
import type { AdminProps } from './adminTypes';
import Icon from '../../components/Icon';

export default function WeeklyLedger({ classId, info, students, run }: AdminProps) {
  const [subject, setSubject] = useState(info.subjects[0] ?? '');
  const [salary, setSalary] = useState(info.weeklySalary ?? WEEKLY_SALARY);
  const [scores, setScores] = useState<Record<number, number>>({});
  const [newSub, setNewSub] = useState('');
  const [txs, setTxs] = useState<Transaction[] | null>(null);
  const [filter, setFilter] = useState('');

  const loadTx = async () => {
    const snap = await getDocs(query(txCol(classId), orderBy('at', 'desc'), limit(300)));
    setTxs(snap.docs.map((d) => ({ ...(d.data() as Omit<Transaction, 'id'>), id: d.id })));
  };

  useEffect(() => {
    loadTx();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  const applyScores = () =>
    run(async () => {
      const items = Object.entries(scores).filter(([, v]) => v).map(([seat, v]) => ({ seat: Number(seat), points: v }));
      if (!items.length) throw new Error('請先輸入分數');
      await adjustMany(classId, items, 'subject', `${subject} 科任週評量`, 'teacher');
      setScores({});
      await loadTx();
    }, `${subject} 評量分已入帳`);

  const shown = (txs ?? []).filter((t) => !filter || String(t.seat) === filter || t.note.includes(filter) || t.operator.includes(filter));

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card className="p-5 space-y-4">
        {info.mode === 'homeroom' && (
          <>
        <h2 className="font-bold text-lg flex items-center gap-2"><Icon name="money-bag" />每週職務俸祿</h2>
        <p className="text-sm text-ink/70">擔任幹部的學生每週自動入帳（老師端開啟時檢查，同一週只發一次）。本週 {weekStr()}，最近一次發放 {info.lastSalaryWeek || '（尚未）'}。</p>
        <div className="flex items-center gap-2 text-sm">
          每週俸祿
          <input type="number" min={0} max={50} value={salary} onChange={(e) => setSalary(Math.max(0, Number(e.target.value) || 0))}
            className="w-16 border border-line rounded-lg px-2 py-1 bg-paper" /> 分
          <Button variant="secondary" disabled={salary === (info.weeklySalary ?? WEEKLY_SALARY)}
            onClick={() => run(() => updateClass(classId, { weeklySalary: salary }), '俸祿設定已更新')}>儲存</Button>
        </div>

          </>
        )}
        <h2 className="font-bold text-lg pt-3 flex items-center gap-2"><Icon name="gradebook" />{info.mode === 'subject' ? '每週評量分' : '科任老師每週評量分'}</h2>
        <div className="flex flex-wrap gap-2">
          {info.subjects.map((s) => (
            <span key={s} className="flex items-center">
              <button onClick={() => setSubject(s)}
                className={`px-3 py-1 rounded-l-full border ${subject === s ? 'bg-earth text-ivory border-earth' : 'bg-paper border-line'}`}>{s}</button>
              <button onClick={() => run(() => updateClass(classId, { subjects: info.subjects.filter((x) => x !== s) }))}
                className="px-2 py-1 rounded-r-full border border-l-0 border-line bg-soft text-xs" title="刪除科目">×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="新增科目"
            className="border border-line rounded-lg px-3 py-1.5 bg-paper flex-1" />
          <Button variant="secondary" disabled={!newSub.trim() || info.subjects.includes(newSub.trim())}
            onClick={() => run(() => updateClass(classId, { subjects: [...info.subjects, newSub.trim()] }).then(() => setNewSub('')))}>新增</Button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {students.map((s) => (
            <label key={s.seat} className="flex items-center gap-1 text-sm bg-paper border border-line rounded-lg px-2 py-1">
              <span className="w-6 font-bold">{s.seat}</span>
              <input type="number" value={scores[s.seat] ?? ''} onChange={(e) => setScores((o) => ({ ...o, [s.seat]: Number(e.target.value) }))}
                className="w-full bg-transparent outline-none" placeholder="0" />
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setScores(Object.fromEntries(students.map((s) => [s.seat, 1])))}>全部填 1</Button>
          <Button onClick={applyScores} disabled={!subject}>送出【{subject}】評量分</Button>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-lg flex items-center gap-2"><Icon name="receipt" />交易流水帳</h2>
          <Button variant="secondary" onClick={loadTx}>重新整理</Button>
        </div>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="搜尋座號、內容或經手人"
          className="w-full border border-line rounded-lg px-3 py-1.5 bg-paper mb-3" />
        {txs === null ? <p>載入中…</p> : (
          <div className="max-h-[560px] overflow-auto text-sm">
            <table className="w-full">
              <thead className="sticky top-0 bg-ivory text-left text-ink/60">
                <tr><th>時間</th><th>座號</th><th>內容</th><th>分</th><th>點心</th><th>經手</th></tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="py-1 whitespace-nowrap">{new Date(t.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>{t.seat || '全班'}</td>
                    <td>{t.note}</td>
                    <td className={t.points < 0 ? 'text-[#A0584A]' : ''}>{t.points || ''}</td>
                    <td>{t.snacks || ''}</td>
                    <td className="text-ink/60">{t.operator}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
