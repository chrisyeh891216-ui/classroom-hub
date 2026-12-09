import { Link, useParams, useSearchParams } from 'react-router-dom';
import ClassStatus from '../../components/ClassStatus';
import { Toast } from '../../components/ui';
import { useClassInfo, useNamedStudents } from '../../hooks/useLive';
import { useToast } from '../../hooks/useToast';
import type { ClassInfo } from '../../types';
import WeeklyLedger from './WeeklyLedger';
import PrizePoolAdmin from './PrizePoolAdmin';
import QuestionBank from './QuestionBank';
import RolesGroups from './RolesGroups';
import ResetCenter from './ResetCenter';

const TABS = [
  { id: 'weekly', label: '週結算與帳本' },
  { id: 'prizes', label: '獎池與核銷' },
  { id: 'questions', label: '題庫管理' },
  { id: 'roles', label: '幹部・檢核員・分組' },
  { id: 'reset', label: '名冊與安全重設' },
];

export default function AdminPage() {
  const { classId = '' } = useParams();
  const { info, missing } = useClassInfo(classId, true);
  if (!info) return <ClassStatus missing={missing} />;
  return (
    <AdminBody classId={classId} info={info} />
  );
}

function AdminBody({ classId, info }: { classId: string; info: ClassInfo }) {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'weekly';
  const students = useNamedStudents(classId);
  const { msg, show, run } = useToast();
  const props = { classId, info, students, run, show };

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto">
      <header className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold">{info.name}・電腦後台</h1>
          <p className="text-sm text-ink/60">班級代碼 {classId}</p>
        </div>
        <div className="flex gap-4 text-earth text-sm">
          <Link to={`/board/${encodeURIComponent(classId)}`} className="underline">大白板</Link>
          <Link to={`/teacher/mobile/${encodeURIComponent(classId)}`} className="underline">手機端</Link>
          <Link to="/" className="underline">首頁</Link>
          <Link to="/guide" className="underline">說明書</Link>
        </div>
      </header>
      <nav className="flex flex-wrap gap-2 mb-5">
        {TABS.map((t) => ({ ...t, label: info.mode === 'subject' && t.id === 'roles' ? '分組' : t.label })).map((t) => (
          <button key={t.id} onClick={() => setParams({ tab: t.id })}
            className={`px-4 py-2 rounded-full border ${tab === t.id ? 'bg-earth text-ivory border-earth' : 'bg-ivory border-line'}`}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'weekly' && <WeeklyLedger {...props} />}
      {tab === 'prizes' && <PrizePoolAdmin {...props} />}
      {tab === 'questions' && <QuestionBank {...props} />}
      {tab === 'roles' && <RolesGroups {...props} />}
      {tab === 'reset' && <ResetCenter {...props} />}
      <Toast msg={msg} />
    </div>
  );
}
