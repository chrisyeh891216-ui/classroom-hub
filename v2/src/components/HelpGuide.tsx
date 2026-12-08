import { Link } from 'react-router-dom';

/** 「使用說明」連結：打開完整說明書頁面（不用登入也能看） */
export default function HelpGuide({ className = '' }: { className?: string }) {
  return (
    <Link to="/guide" className={`underline text-earth ${className}`}>使用說明</Link>
  );
}
