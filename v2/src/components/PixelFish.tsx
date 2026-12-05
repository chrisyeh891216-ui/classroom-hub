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

/** 依成長階段顯示素材：魚卵起就帶學生選的顏色，大魚才揭曉魚種。裝備與法具以小徽章顯示 */
export default function PixelFish({ species, color, stage, armor, sword, roleId, scale = 3, flip }: Props) {
  const info = evolution.stages[stage] ?? evolution.stages[0];
  const [w, h] = info.size;
  const src =
    stage >= ADULT_STAGE && species && color ? `fish/${species}-${color}.png`
    : stage < ADULT_STAGE && color ? `fish/${info.id}-${color}.png`
    : info.sprite || 'fish/medium.png';
  const role = roleOf(roleId ?? '');
  const badge = Math.max(1, Math.round(scale / 2));
  return (
    <div className="inline-flex flex-col items-center">
      <Sprite src={src} w={w} h={h} scale={scale} flip={flip} alt={info.name} />
      {(armor || sword || role.bonus > 0) && (
        <div className="flex gap-0.5 mt-0.5">
          {role.bonus > 0 && <Sprite src={role.sprite} scale={badge} alt={role.tool} />}
          {armor && <Sprite src="gear/armor.png" scale={badge} alt="勇者盔甲" />}
          {sword && <Sprite src="gear/sword.png" scale={badge} alt="聖光寶劍" />}
        </div>
      )}
    </div>
  );
}
