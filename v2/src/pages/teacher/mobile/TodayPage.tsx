import { useState, type ReactNode } from 'react';
import ContactBookEditor, { dayLabel } from '../../../components/ContactBookEditor';
import Icon, { type IconName } from '../../../components/Icon';
import { Button, Card } from '../../../components/ui';
import { CHECK_LOADING } from '../../../hooks/useLive';
import { toggleCheck } from '../../../services/checkService';
import { saveContactBook } from '../../../services/classService';
import { todayStr } from '../../../services/fishEngine';
import type { ClassInfo, DailyCheck, Student } from '../../../types';
import SeatGrid from './SeatGrid';

interface Props {
  classId: string;
  info: ClassInfo;
  students: Student[];
  check: DailyCheck;
  run: (fn: () => Promise<unknown>, ok?: string) => Promise<void>;
  /** 到「每日任務 → 訂正」打勾 */
  onCheckCorrections: () => void;
}

function Section({ icon, title, status, alert, children }: {
  icon: IconName; title: string; status: string; alert?: boolean; children?: ReactNode;
}) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Icon name={icon} scale={2} />
        <h2 className="text-xl font-bold">{title}</h2>
        <span className={`ml-auto ${alert ? 'text-lg font-bold text-[#A0584A]' : 'text-ink/50'}`}>{status}</span>
      </div>
      {children}
    </Card>
  );
}

/**
 * 今天一頁看完：誰的作業還沒交、誰要訂正、聯絡簿寫了沒。
 * 只用手機教師端原本就訂閱的資料，不會多讀資料庫；打勾和聯絡簿的寫法也和其他畫面相同。
 */
export default function TodayPage(props: Props) {
  const { students, check } = props;
  if (students.length === 0 || check === CHECK_LOADING) return <p className="text-ink/60 py-10 text-center">讀取今天的紀錄…</p>;
  return (
    <div className="space-y-4">
      <Homework {...props} />
      <CorrectionList {...props} />
      {/* 換日時重建，不會把昨天沒存的草稿當成今天的 */}
      <TodayContactBook key={todayStr()} {...props} />
    </div>
  );
}

function Homework({ classId, students, check, run }: Props) {
  // 這次點過的座號留在原位變綠色：連點時不會因為格子往前補而勾到下一位，再點一次也能撤銷
  const [tapped, setTapped] = useState<number[]>([]);
  const by = (seat: number) => check.homework[seat];
  const missing = students.filter((s) => !by(s.seat)).length;
  const shown = students.filter((s) => !by(s.seat) || tapped.includes(s.seat));

  const tap = ({ seat }: Student) => {
    setTapped((list) => (list.includes(seat) ? list : [...list, seat]));
    run(() => toggleCheck(classId, 'homework', seat, !by(seat), '老師'));
  };

  return (
    <Section icon="gradebook" title="作業還沒交" status={missing ? `${missing} 人` : '全部交齊'} alert={missing > 0}>
      {shown.length > 0 && (
        <>
          <SeatGrid students={shown} onColor="bg-[#3E8B6B] border-[#3E8B6B]"
            isOn={(s) => !!by(s.seat)} label={(s) => (by(s.seat) ? '√ 交了' : s.name)} onTap={tap} />
          <p className="text-sm text-ink/50">交了就點一下，積分和今天的健康各 +1；點錯再點一次撤銷。</p>
        </>
      )}
    </Section>
  );
}

function CorrectionList({ info, onCheckCorrections }: Props) {
  const items = info.corrections.filter((x) => x.pending.length > 0);
  const people = new Set(items.flatMap((x) => x.pending)).size;
  return (
    <Section icon="check" title="要訂正" status={people ? `${people} 人` : '沒有'} alert={people > 0}>
      {people > 0 && (
        <>
          <ul className="space-y-1.5 text-lg">
            {items.map((x) => (
              <li key={x.id} className="flex gap-3">
                <span className="min-w-0 break-words">{x.title}</span>
                <b className="ml-auto text-right">{x.pending.join('、')}</b>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="w-full" onClick={onCheckCorrections}>交回訂正了，去打勾</Button>
        </>
      )}
    </Section>
  );
}

function TodayContactBook({ classId, info, run }: Props) {
  const [editing, setEditing] = useState(false);
  const book = info.contactBook;
  const written = !!book?.text && book.date === todayStr();

  if (editing) {
    return (
      <Card className="p-4">
        <ContactBookEditor initial={book?.text ?? ''} onCancel={() => setEditing(false)}
          onSave={(text) => run(async () => {
            await saveContactBook(classId, book, { text, date: todayStr() });
            setEditing(false);
          }, '聯絡簿已儲存，大白板會同時更新')} />
      </Card>
    );
  }
  return (
    <Section icon="receipt" title="聯絡簿" status={written ? '今天寫好了' : '今天還沒寫'}>
      {written && <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">{book.text}</p>}
      {!written && book?.text && <p className="text-sm text-ink/50">大白板上還是 {dayLabel(book.date)} 的內容</p>}
      <Button variant={written ? 'secondary' : 'primary'} className="w-full" onClick={() => setEditing(true)}>
        {written ? '修改' : '寫聯絡簿'}
      </Button>
    </Section>
  );
}
