import { Link } from 'react-router-dom';
import { Card } from './ui';

export default function ClassStatus({ missing }: { missing: boolean }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="p-6 text-center max-w-sm">
        {missing ? (
          <>
            <p className="font-bold mb-2">找不到這個班級</p>
            <Link to="/" className="text-earth underline">回首頁建立或切換班級</Link>
          </>
        ) : (
          <p className="text-ink/70">魚缸載入中…</p>
        )}
      </Card>
    </div>
  );
}
