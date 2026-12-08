import evolution from '../data/evolution-tree.json';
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

/** 依成長階段顯示素材：魚卵起就帶學生選的顏色，大魚才揭曉魚種。裝備直接穿戴在魚身上（魚頭朝右）：盔甲在身體、寶劍背在背上、幹部法具握在胸鰭 */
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
  return (
    <div className="relative inline-block" style={{ width: w * scale, height: h * scale, transform: flip ? 'scaleX(-1)' : undefined }}>
      <Sprite src={src} w={w} h={h} scale={scale} alt={info.name} className="block" />
      {armor && <Sprite src="gear/armor.png" scale={gear} alt="勇者盔甲" className="absolute opacity-90" style={at(0.5, 0.55)} />}
      {sword && <Sprite src="gear/sword.png" scale={gear} alt="聖光寶劍" className="absolute" style={at(0.3, 0.2)} />}
      {role.bonus > 0 && <Sprite src={role.sprite} scale={gear} alt={role.tool} className="absolute" style={at(0.6, 0.85)} />}
    </div>
  );
}

