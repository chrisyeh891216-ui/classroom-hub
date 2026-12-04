import { useState } from 'react';
import { BACKPACK_SIZE, RARITY_COLOR, RARITY_LABEL } from '../../constants';
import { Button, Modal, Toast } from '../../components/ui';
import Sprite from '../../components/Sprite';
import { useToast } from '../../hooks/useToast';
import { setEquip } from '../../services/studentService';
import type { BackpackItem, Student } from '../../types';

const ICON: Record<BackpackItem['kind'], string> = { armor: 'gear/armor.png', sword: 'gear/sword.png', card: 'items/card.png' };

export default function Backpack({ classId, s }: { classId: string; s: Student }) {
  const { msg, run } = useToast();
  const [sel, setSel] = useState<BackpackItem | null>(null);
  const slots = Array.from({ length: BACKPACK_SIZE }, (_, i) => s.backpack[i] ?? null);

  const field = sel?.kind === 'armor' ? 'equippedArmor' : 'equippedSword';
  const equipped = sel?.kind === 'armor' ? s.equippedArmor : s.equippedSword;

  return (
    <div>
      <p className="text-sm text-ink/70 mb-3">5×5 背包・已使用 {slots.filter(Boolean).length} / {BACKPACK_SIZE} 格</p>
      <div className="grid grid-cols-5 gap-2 max-w-sm mx-auto">
        {slots.map((it, i) => (
          <button key={i} disabled={!it} onClick={() => it && setSel(it)}
            className="aspect-square rounded-lg border-2 bg-paper flex flex-col items-center justify-center text-2xl relative"
            style={{ borderColor: it ? RARITY_COLOR[it.rarity] : '#E5DFD3' }}>
            {it && <Sprite src={ICON[it.kind]} scale={3} alt={it.name} />}
            {it && ((it.kind === 'armor' && s.equippedArmor) || (it.kind === 'sword' && s.equippedSword)) && (
              <span className="absolute top-0.5 right-1 text-[10px] text-earth font-bold">裝備</span>
            )}
          </button>
        ))}
      </div>

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''}>
        {sel && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Sprite src={ICON[sel.kind]} scale={4} alt={sel.name} />
              <div className="text-sm" style={{ color: RARITY_COLOR[sel.rarity] }}>【{RARITY_LABEL[sel.rarity]}】</div>
            </div>
            {sel.kind === 'card' ? (
              <p className="text-sm">實體特權使用卡。要使用時請找老師或檢核員（不能是自己）核銷。</p>
            ) : (
              <>
                <p className="text-sm">裝備後總健康值 +1，搶食權重與掙脫率同步提升。</p>
                <Button onClick={() => run(() => setEquip(classId, s.seat, field, !equipped), equipped ? '已卸下' : '已穿戴').then(() => setSel(null))}>
                  {equipped ? '卸下' : '穿戴'}
                </Button>
              </>
            )}
          </div>
        )}
      </Modal>
      <Toast msg={msg} />
    </div>
  );
}
