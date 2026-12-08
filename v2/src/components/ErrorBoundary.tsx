import { Component, type ReactNode } from 'react';

/**
 * 畫面出錯時不要整片空白：顯示錯誤訊息和「重新整理」，老師拍照回報就能知道是哪裡壞了。
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="bg-ivory border border-line rounded-2xl p-6 max-w-lg w-full space-y-3 text-center">
          <h1 className="text-xl font-bold">畫面出了點問題</h1>
          <p className="text-sm text-ink/70">請按下面的按鈕重新整理；如果一直出現，請把這個畫面拍照回報。</p>
          <pre className="text-left text-xs bg-paper border border-line rounded-lg p-3 whitespace-pre-wrap break-all max-h-48 overflow-auto">
            {`${error.name}: ${error.message}\n${(error.stack ?? '').split('\n').slice(1, 4).join('\n')}\n${location.hash}`}
          </pre>
          <button className="press bg-earth text-ivory rounded-lg px-4 py-2 font-semibold" onClick={() => location.reload()}>
            重新整理
          </button>
        </div>
      </div>
    );
  }
}
