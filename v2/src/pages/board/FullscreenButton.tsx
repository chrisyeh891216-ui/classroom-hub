import { useEffect, useState } from 'react';

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

/** 大白板全螢幕：投影時隱藏瀏覽器的網址列與分頁，按 Esc 或再按一次離開 */
export default function FullscreenButton() {
  const doc = document as FsDoc;
  const current = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
  const [on, setOn] = useState(current);

  useEffect(() => {
    const sync = () => setOn(current());
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const supported = !!(document.documentElement.requestFullscreen ?? (document.documentElement as FsEl).webkitRequestFullscreen);
  if (!supported) return null;

  const toggle = () => {
    const el = document.documentElement as FsEl;
    if (current()) (doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.());
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => undefined);
    else el.webkitRequestFullscreen?.();
  };

  return (
    <button onClick={toggle} className="press shrink-0 px-3 py-1.5 rounded-lg border border-line bg-soft text-sm font-semibold">
      {on ? '離開全螢幕' : '全螢幕'}
    </button>
  );
}
