declare const __BUILD_ID__: string;

/**
 * 老師的大白板、手機和學生平板常常整天開著，網站更新後還在跑舊版，
 * 新舊版混用就會出錯（例如手機丟的點心大白板看不懂）。
 * 每次切回這個分頁、以及每 5 分鐘，檢查伺服器上的版本，不同就重新整理成新版。
 */
export function startUpdateCheck() {
  if (import.meta.env.DEV) return;
  const check = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
      const { id } = (await res.json()) as { id: string };
      if (id && id !== __BUILD_ID__) window.location.reload();
    } catch {
      // 離線或暫時連不上就下次再檢查
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.setInterval(check, 5 * 60 * 1000);
  check();
}
