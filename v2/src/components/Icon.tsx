import Sprite from './Sprite';

export type IconName =
  | 'admin' | 'announcement' | 'backpack' | 'board' | 'check' | 'confetti' | 'crown' | 'gradebook'
  | 'group' | 'lock' | 'money-bag' | 'phone' | 'practice' | 'receipt' | 'roster' | 'school'
  | 'slot-machine' | 'sparkle' | 'sprout' | 'tent' | 'trash' | 'trophy' | 'warning';

/** 16×16 像素圖示（取代原本的 emoji） */
export default function Icon({ name, scale = 2, className = '' }: { name: IconName; scale?: number; className?: string }) {
  return <Sprite src={`icons/${name}.png`} scale={scale} className={`inline-block shrink-0 ${className}`} />;
}
