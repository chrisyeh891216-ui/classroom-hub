import { useState } from 'react';
import { ROLES, defaultGroups } from '../../constants';
import { Button, Card } from '../../components/ui';
import { updateClass } from '../../services/classService';
import { adjustAll, adjustMany, setRole } from '../../services/studentService';
import type { Group } from '../../types';
import type { AdminProps } from './adminTypes';
import Icon from '../../components/Icon';

export default function RolesGroups({ classId, info, students, run }: AdminProps) {
  const [groupBonus, setGroupBonus] = useState(1);
  const [classBonus, setClassBonus] = useState(1);
  const [reason, setReason] = useState('');

  const toggleChecker = (seat: number) => {
    const has = info.checkers.includes(seat);
    if (!has && info.checkers.length >= 2) return run(async () => { throw new Error('檢核員最多 2 位'); });
    const checkers = has ? info.checkers.filter((x) => x !== seat) : [...info.checkers, seat];
    return run(() => updateClass(classId, { checkers }));
  };

  const moveSeat = (seat: number, toIdx: number) => {
    const groups: Group[] = info.groups.map((g, i) => ({
      ...g,
      seats: i === toIdx ? [...g.seats.filter((x) => x !== seat), seat].sort((a, b) => a - b) : g.seats.filter((x) => x !== seat),
    }));
    run(() => updateClass(classId, { groups }));
  };

  const homeroom = info.mode === 'homeroom';
  const groupOf = (seat: number) => info.groups.findIndex((g) => g.seats.includes(seat));

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card className="p-5">
        <h2 className="font-bold text-lg mb-1 flex items-center gap-2"><Icon name="crown" />{homeroom ? '幹部與檢核員' : '學生分組'}</h2>
        {homeroom && <p className="text-sm text-ink/60 mb-3">幹部自動綁定法具（健康加成）。檢核員最多 2 位（目前 {info.checkers.length}/2）。</p>}
        <table className="w-full text-sm">
          <thead className="text-left text-ink/60"><tr><th>座號</th><th>姓名</th>{homeroom && <><th>幹部</th><th>檢核員</th></>}<th>小組</th></tr></thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.seat} className="border-t border-line">
                <td className="py-1 font-bold">{s.seat}</td>
                <td>{s.name}</td>
                {homeroom && <td>
                  <select value={s.roleId} onChange={(e) => run(() => setRole(classId, s.seat, e.target.value))}
                    className="border border-line rounded px-1 py-0.5 bg-paper">
                    {ROLES.map((r) => <option key={r.id} value={r.id}>{r.name}{r.bonus ? `（${r.tool} +${r.bonus}）` : ''}</option>)}
                  </select>
                </td>}
                {homeroom && <td>
                  <input type="checkbox" checked={info.checkers.includes(s.seat)} onChange={() => toggleChecker(s.seat)} />
                </td>}
                <td>
                  <select value={groupOf(s.seat)} onChange={(e) => moveSeat(s.seat, Number(e.target.value))}
                    className="border border-line rounded px-1 py-0.5 bg-paper">
                    <option value={-1}>未分組</option>
                    {info.groups.map((g, i) => <option key={i} value={i}>{g.name}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2"><Icon name="group" />小組分組</h2>
          <Button variant="secondary" onClick={() => run(() => updateClass(classId, { groups: defaultGroups(info.seats) }), '已還原預設分組')}>還原預設分組</Button>
        </div>
        <div className="flex items-center gap-2 text-sm">
          小組一鍵加分：
          <input type="number" value={groupBonus} onChange={(e) => setGroupBonus(Number(e.target.value) || 0)}
            className="w-16 border border-line rounded-lg px-2 py-1 bg-paper" /> 分
        </div>
        {info.groups.map((g, i) => (
          <div key={i} className="bg-paper border border-line rounded-lg p-3 flex items-center gap-3">
            <input value={g.name}
              onChange={(e) => run(() => updateClass(classId, { groups: info.groups.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) }))}
              className="w-24 bg-transparent font-bold border-b border-line" />
            <div className="flex-1 flex flex-wrap gap-1">
              {g.seats.map((s) => <span key={s} className="bg-ivory border border-line rounded px-2 text-sm">{s}</span>)}
            </div>
            <Button className="text-sm" disabled={!g.seats.length || !groupBonus}
              onClick={() => run(() => adjustMany(classId, g.seats.map((seat) => ({ seat, points: groupBonus })), 'group', `${g.name} 小組加分`, 'teacher'), `${g.name} +${groupBonus}`)}>
              +{groupBonus}
            </Button>
          </div>
        ))}
        <div className="pt-3 border-t border-line space-y-2">
          <h3 className="font-bold flex items-center gap-2"><Icon name="confetti" />全班加分</h3>
          <div className="flex gap-2">
            <input type="number" value={classBonus} onChange={(e) => setClassBonus(Number(e.target.value) || 0)}
              className="w-20 border border-line rounded-lg px-2 py-1 bg-paper" />
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="事由，例如：運動會得名"
              className="flex-1 border border-line rounded-lg px-3 py-1 bg-paper" />
            <Button disabled={!classBonus}
              onClick={() => run(() => adjustAll(classId, info.seats, { points: classBonus }, 'classBonus', `全班 ${classBonus > 0 ? '+' : ''}${classBonus}${reason.trim() ? `：${reason.trim()}` : ''}`, 'teacher').then(() => setReason('')), `全班 ${classBonus > 0 ? '+' : ''}${classBonus}`)}>
              送出
            </Button>
          </div>
        </div>
        <p className="text-xs text-ink/50">未分組：{info.seats.filter((s) => groupOf(s) < 0).join('、') || '無'}</p>
      </Card>
    </div>
  );
}
