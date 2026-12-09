/** 載入中的釣魚動畫（樣式寫在 index.html，程式還沒載入前的畫面也是同一個） */
export default function FishingLoader({ text = '正在把魚釣進魚缸…' }: { text?: string }) {
  return (
    <div className="fishing">
      <div className="fishing-pond">
        <div className="fishing-water" />
        <span className="fishing-line" />
        <span className="fishing-ripple" />
        <span className="fishing-bobber" />
        <img className="fishing-fish" src={`${import.meta.env.BASE_URL}pixel/fish/small-sand.png`} alt="" />
      </div>
      <p className="fishing-text">{text}</p>
    </div>
  );
}
