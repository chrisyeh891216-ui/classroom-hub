import { useState } from 'react';
import { BACKPACK_SIZE, cardMinutes, durationLabel, RARITY_COLOR, RARITY_LABEL, roleOf } from '../../constants';
import { Button, Modal, Toast } from '../../components/ui';
import Sprite from '../../components/Sprite';
import { useToast } from '../../hooks/useToast';
import { discardItem, setEquip } from '../../services/studentService';
import { useArmed } from '../../hooks/useArmed';
import type { BackpackItem, Student } from '../../types';

type Equipable = Exclude<BackpackItem['kind'], 'card'>;

const FIELD: Record<Equipable, 'equippedArmor' | 'equippedSword' | 'equippedTool'> = {
  armor: 'equippedArmor',
  sword: 'equippedSword',
  tool: 'equippedTool',
};

function icon(it: BackpackItem, s: Student): string {
  if (it.kind === 'tool') return roleOf(s.roleId).sprite;
  return { armor: 'gear/armor.png', sword: 'gear/sword.png', card: 'items/card.png' }[it.kind];
}

/** 幹部法具的名稱跟著目前的職務設定顯示 */
function label(it: BackpackItem, s: Student): string {
  if (it.kind !== 'tool') return it.name;
  const role = roleOf(s.roleId);
  return `${role.name}・${role.tool}`;
}

function isOn(it: BackpackItem, s: Student): boolean {
  return it.kind !== 'card' && s[FIELD[it.kind]];
}

/** 5×5 背包：盔甲、寶劍、幹部法具可穿戴（穿上後會出現在大白板的魚身上）；使用卡由檢核員或老師核銷 */
export default function Backpack({ classId, s }: { classId: string; s: Student }) {
  const { msg, run } = useToast();
  const [sel, setSel] = useState<BackpackItem | null>(null);
  const [armed, setArmed] = useArmed();
  const close = () => { setSel(null); setArmed(false); };
  const discard = (it: BackpackItem) => {
    if (!armed) return setArmed(true);
    run(() => discardItem(classId, s.seat, it.uid), `已丟掉【${it.name}】`).then(close);
  };
  const slots = Array.from({ length: BACKPACK_SIZE }, (_, i) => s.backpack[i] ?? null);

  return (
    <div>
      <p className="text-sm text-ink/70 mb-3">
        5×5 背包・已使用 {slots.filter(Boolean).length} / {BACKPACK_SIZE} 格
        {slots.every(Boolean) && <span className="text-[#A0584A] font-bold">・背包滿了，丟掉一些東西才能再抽獎</span>}
      </p>
      <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
        {slots.map((it, i) => (
          <button key={i} disabled={!it} onClick={() => it && setSel(it)}
            className="aspect-square rounded-lg border-2 bg-paper flex flex-col items-center justify-center relative"
            style={{ borderColor: it ? RARITY_COLOR[it.rarity] : '#E5DFD3' }}>
            {it && <Sprite src={icon(it, s)} scale={3} alt={label(it, s)} />}
            {it && isOn(it, s) && <span className="absolute top-0.5 right-1 text-[10px] text-earth font-bold">裝備中</span>}
          </button>
        ))}
      </div>

      <Modal open={!!sel} onClose={close} title={sel ? label(sel, s) : ''}>
        {sel && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Sprite src={icon(sel, s)} scale={4} alt={label(sel, s)} />
              <div className="text-sm" style={{ color: RARITY_COLOR[sel.rarity] }}>【{RARITY_LABEL[sel.rarity]}】</div>
            </div>
            {sel.kind === 'card' ? (
              <p className="text-sm">實體特權使用卡，有效時間 {durationLabel(cardMinutes(sel))}。要使用時請找檢核員或老師核銷，核銷後大白板會標上你的座號並開始倒數。</p>
            ) : (
              <>
                <p className="text-sm">
                  {sel.kind === 'tool' ? `幹部法具：裝備後總健康值 +${roleOf(s.roleId).bonus}` : '裝備後總健康值 +1'}，
                  搶食和掙脫率一起提升，大白板上的魚也會帶著它。
                </p>
                <Button onClick={() => run(() => setEquip(classId, s.seat, FIELD[sel.kind as Equipable], !isOn(sel, s)), isOn(sel, s) ? '已卸下' : '已裝備').then(close)}>
                  {isOn(sel, s) ? '卸下' : '裝備'}
                </Button>
              </>
            )}
            {sel.kind !== 'tool' && (
              <Button variant={armed ? 'danger' : 'secondary'} className="w-full" onClick={() => discard(sel)}>
                {armed ? '再按一次確認丟掉（丟了就拿不回來）' : '丟掉這個東西'}
              </Button>
            )}
          </div>
        )}
      </Modal>
      <Toast msg={msg} />
    </div>
  );
}
