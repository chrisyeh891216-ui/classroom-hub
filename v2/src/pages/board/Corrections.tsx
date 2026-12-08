import { Button } from '../../components/ui';
import { todayStr } from '../../services/fishEngine';
import type { ClassInfo } from '../../types';
import Icon from '../../components/Icon';

/** 要訂正（唯讀，只顯示座號；可列印） */
export default function Corrections({ info }: { info: ClassInfo }) {
  const items = info.corrections ?? [];
  return (
    <div className="print-area">
      <div className="print-only text-lg font-bold mb-2">{info.name}・{todayStr()} 要訂正名單</div>
      <div className="flex justify-between items-start">
        <h2 className="text-3xl font-bold text-[#8C6A5B]">要訂正</h2>
        <Button variant="secondary" className="no-print text-xs px-2 py-1" onClick={() => window.print()}>列印</Button>
      </div>
      {items.length === 0 ? (
        <p className="text-2xl text-ink/40 mt-3 flex items-center gap-2">全部完成 <Icon name="confetti" scale={2} /></p>
      ) : (
        <div className="space-y-3 mt-3 max-h-[40vh] overflow-auto">
          {items.map((x) => (
            <div key={x.id}>
              <div className="font-bold text-[#8C6A5B]">{x.title}</div>
              <ul className="grid grid-cols-4 gap-1.5 mt-1">
                {x.pending.map((seat) => (
                  <li key={seat} className="bg-paper border border-line rounded-lg text-center py-1">
                    <div className="text-xl font-bold leading-none">{seat}</div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
