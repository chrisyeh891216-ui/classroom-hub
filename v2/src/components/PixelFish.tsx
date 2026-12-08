import evolution from '../data/evolution-tree.json';
import heads from '../data/fish-heads.json';
import { ADULT_STAGE, roleOf } from '../constants';
import Sprite from './Sprite';

interface Props {
  species: string;
  color: string;
  stage: number;
  armor?: boolean;
  sword?: boolean;
  roleId?: string;
  scale?: number;
  flip?: boolean;
}

/**
 * 依成長階段顯示素材：魚卵起就帶學生選的顏色，大魚才揭曉魚種。裝備直接穿戴在魚身上（魚頭朝右）：
 * 盔甲在身體、寶劍背在背上；幹部法具依種類戴在頭頂（王冠、帽子、頭帶）或握在胸鰭。
 * 頭頂位置來自 fish-heads.json（每種魚圖在頭部那一欄最上緣的位置）。
 */
export default function PixelFish({ species, color, stage, armor, sword, roleId, scale = 3, flip }: Props) {
  const info = evolution.stages[stage] ?? evolution.stages[0];
  const [w, h] = info.size;
  const src =
    stage >= ADULT_STAGE && species && color ? `fish/${species}-${color}.png`
    : stage < ADULT_STAGE && color ? `fish/${info.id}-${color}.png`
    : info.sprite || 'fish/medium.png';
  const role = roleOf(roleId ?? '');
  const gear = Math.max(1, Math.round((h * scale * 0.6) / 16));
  const size = 16 * gear;
  const at = (x: number, y: number) => ({ left: w * scale * x - size / 2, top: h * scale * y - size / 2 });
  const head = heads[(stage >= ADULT_STAGE && species ? species : info.id) as keyof typeof heads] ?? heads.medium;
  // 頭頂：法具圖案的底部貼齊頭頂，往下壓 1 格讓它戴穩
  const onHead = { left: w * scale * head.x - size / 2, top: h * scale * head.top + scale - ((role.rest ?? 16) / 16) * size };
  return (
    <div className="relative inline-block" style={{ width: w * scale, height: h * scale, transform: flip ? 'scaleX(-1)' : undefined }}>
      <Sprite src={src} w={w} h={h} scale={scale} alt={info.name} className="block" />
      {armor && <Sprite src="gear/armor.png" scale={gear} alt="勇者盔甲" className="absolute opacity-90" style={at(0.5, 0.55)} />}
      {sword && <Sprite src="gear/sword.png" scale={gear} alt="聖光寶劍" className="absolute" style={at(0.3, 0.2)} />}
      {role.bonus > 0 && (
        <Sprite src={role.sprite} scale={gear} alt={role.tool} className="absolute" style={role.slot === 'head' ? onHead : at(0.6, 0.85)} />
      )}
    </div>
  );
}

