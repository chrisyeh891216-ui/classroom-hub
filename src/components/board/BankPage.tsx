import QuestionBankPanel from './QuestionBankPanel';
import { useBoardClass } from './useBoardClass';
import { useTeacherGuard } from './useTeacherGuard';

/** 題庫入口頁（取代原本的家長榜）：需該班老師登入 */
export default function BankPage({ code }: { code: string | null }) {
  const { cls, error } = useBoardClass(code);
  const guard = useTeacherGuard(cls);
  if (error) return <p className="p-6 text-center text-rose-600">{error}</p>;
  if (!cls || guard === 'loading') return <p className="p-6 text-center">載入中…</p>;
  if (guard === 'denied') return <p className="p-8 text-center">題庫需要老師登入。<a className="underline" href="./">回首頁</a></p>;
  return (
    <div className="mx-auto max-w-2xl p-4">
      <header className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">題庫</h1>
        <a className="text-sm underline" href={`?view=teacher&class=${encodeURIComponent(code!)}`}>回完整管理</a>
      </header>
      <QuestionBankPanel teacherUid={cls.teacherUid} />
    </div>
  );
}
