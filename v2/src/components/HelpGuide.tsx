import { useState } from 'react';
import { Modal } from './ui';

const TEACHER_STEPS: [string, string][] = [
  ['登入', '用自己的 Google 帳號登入。請用 Safari 或 Chrome 開啟，在 LINE、FB 等 App 內直接點開會無法登入。'],
  ['建立班級', '首頁按「＋ 建立班級」，輸入班名，下載名冊範本，填好座號與姓名（PIN、幹部可留空）後上傳。有幾位學生就產生幾顆魚卵。'],
  ['設定 PIN', '名冊沒填 PIN 的同學預設 0000。到「電腦後台 → 名冊與安全重設」改成每人自己的 4 位數，或重新上傳名冊。'],
  ['投影大白板', '教室電腦登入後點「大白板公共端」。孩子可以點自己的魚抽卡、看背包和升級；全班抽獎、全班加分、捕魚抽問、計時器都在右側，模組長按可以移除或加回。'],
  ['學生用平板', '大白板上的 QR code 給學生掃，點選自己的魚、輸入 PIN 就能照顧魚、抽獎、做練習。學生不需要 Google 帳號。'],
  ['每天打勾', '手機開「手機教師端」：每日任務分作業、訂正、運動，打勾＝積分 +1、當日健康 +1。可以指派最多 2 位檢核員幫忙；學藝、體育也能在平板上勾作業、跑步。「班務工具」可以丟點心餵魚。'],
  ['題庫', '「題庫」下載 Excel 範本，依科目與年級上傳選擇題。每科每年級至少 5 題，學生才能練習；5 題全對得 2 份點心。'],
  ['學期結束', '在「電腦後台 → 名冊與安全重設 → 刪除班級」可以把整班資料刪乾淨；你的題庫會保留，新學期可以繼續用。'],
];

/** 給新老師的使用說明 */
export default function HelpGuide({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`underline text-earth ${className}`} onClick={() => setOpen(true)}>使用說明</button>
      <Modal open={open} onClose={() => setOpen(false)} title="班級魚缸使用說明">
        <ol className="space-y-3 text-sm">
          {TEACHER_STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-earth text-ivory text-xs flex items-center justify-center">{i + 1}</span>
              <div>
                <div className="font-bold">{title}</div>
                <div className="text-ink/70 leading-relaxed">{body}</div>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-xs text-ink/50 mt-4 leading-relaxed">
          成長規則：點心 1 份＝成長 +1，10 破殼、20 小魚、30 中魚、50 大魚；中魚時期的照顧方式決定長大後的魚種。
        </p>
      </Modal>
    </>
  );
}
