import { Link } from 'react-router-dom';
import { Card } from './ui';
import FishingLoader from './FishingLoader';

export default function ClassStatus({ missing }: { missing: boolean }) {
  if (!missing) return <FishingLoader />;
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="p-6 text-center max-w-sm">
        <p className="font-bold mb-2">無法開啟此班級</p>
        <Link to="/" className="text-earth underline">回首頁選擇班級</Link>
      </Card>
    </div>
  );
}
