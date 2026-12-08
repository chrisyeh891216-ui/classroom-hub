import { useEffect, useRef, useState } from 'react';
import { signInWithGoogleIdToken } from '../hooks/useAuth';

/** 本專案在 Google Cloud 的網頁用戶端（已授權 https://chrisyeh891216-ui.github.io） */
const CLIENT_ID = '952937108860-ht4rrl43h899sb9c3k37kiut42j8qukt.apps.googleusercontent.com';

interface GoogleId {
  initialize(opts: { client_id: string; callback: (r: { credential: string }) => void; ux_mode: 'popup'; use_fedcm_for_button?: boolean }): void;
  renderButton(el: HTMLElement, opts: Record<string, string | number>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | null = null;
function loadGis(): Promise<GoogleId> {
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('Google 登入元件載入失敗')));
    s.onerror = () => {
      loading = null;
      reject(new Error('Google 登入元件載入失敗，請檢查網路'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Google 官方的「使用 Google 帳號登入」按鈕。
 * 登入在 Google 自己的視窗完成、直接把身分交給 Firebase，不經過 firebaseapp.com 的轉址頁，
 * iPhone Safari 擋跨網站資料時也能登入（舊做法會出現 missing initial state）。
 */
export default function GoogleSignInButton({ onError }: { onError: (msg: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    loadGis()
      .then((gis) => {
        if (!alive || !ref.current) return;
        gis.initialize({
          client_id: CLIENT_ID,
          ux_mode: 'popup',
          use_fedcm_for_button: true,
          callback: ({ credential }) => {
            setBusy(true);
            signInWithGoogleIdToken(credential).catch((e: { code?: string; message?: string }) => {
              setBusy(false);
              onError(`登入失敗（${e.code ?? e.message ?? '未知原因'}），請再試一次`);
            });
          },
        });
        gis.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 280, locale: 'zh-TW' });
      })
      .catch((e: Error) => alive && onError(e.message));
    return () => {
      alive = false;
    };
  }, [onError]);

  return (
    <div className="flex flex-col items-center gap-2 min-h-[44px]">
      <div ref={ref} />
      {busy && <p className="text-sm text-ink/60">登入中…</p>}
    </div>
  );
}
