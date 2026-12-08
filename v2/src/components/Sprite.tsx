const BASE = `${import.meta.env.BASE_URL}pixel/`;

interface Props {
  src: string;
  w?: number;
  h?: number;
  scale?: number;
  flip?: boolean;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
}

/** 像素素材：以整數倍放大並保持銳利方格 */
export default function Sprite({ src, w = 16, h = 16, scale = 2, flip, alt = '', className = '', style }: Props) {
  return (
    <img src={`${BASE}${src}`} width={w * scale} height={h * scale} alt={alt} draggable={false}
      className={className}
      style={{ imageRendering: 'pixelated', transform: flip ? 'scaleX(-1)' : undefined, ...style }} />
  );
}
