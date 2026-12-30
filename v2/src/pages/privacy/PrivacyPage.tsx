import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';

/**
 * 學生資料說明：不用登入就能看，老師可以把網址傳給學校或家長。
 * 每一句都對應 firestore.rules（誰能讀）、classService.ts 的 deleteClass／removeStudent（怎麼刪），改了那兩處要一起改這裡。
 */
const WHO: { what: string; who: string }[] = [
  { what: '姓名、PIN', who: '建立班級的老師。學生和別班老師都看不到。' },
  { what: '加扣分紀錄、練習作答', who: '建立班級的老師。學生和別班老師都看不到。' },
  { what: '積分、魚和背包、每日打勾、幹部、小組、訂正名單、公告、聯絡簿', who: '建立班級的老師，以及輸入正確 PIN 的同班學生。系統只用座號表示，不附姓名。' },
  { what: '座號和魚的樣子', who: '拿到學生端網址（QR code）的人，不用 PIN 就看得到，沒有姓名。' },
  { what: '以上全部', who: '網站的管理者。因為要維護資料庫，權限上看得到所有班級的資料。' },
];

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: '存了哪些資料',
    items: [
      '名冊：座號、姓名（可以填暱稱）、4 位數 PIN。',
      '班級紀錄：作業、訂正、運動的打勾，積分、加扣分、幹部、小組、公告、聯絡簿、魚和背包。',
      '練習作答：做了哪一題、選了什麼、對不對。',
      '老師：Google 帳號的 email、自己上傳的題目。',
      '身分證字號、電話、地址、健康狀況都用不到，請不要填。',
    ],
  },
  {
    title: '放在哪裡',
    items: [
      '存在 Google 的 Firebase 雲端資料庫，所有班級共用同一個資料庫，用權限規則分開。',
      '老師和學生的瀏覽器只記住登入狀態、上次選的班級和倒數秒數。',
      '網站沒有放廣告，也沒有流量追蹤程式；登入按鈕和字型由 Google 提供。',
    ],
  },
  {
    title: '怎麼刪掉',
    items: [
      '刪除整個班級：在電腦後台操作，名冊、PIN、魚、打勾、加扣分、練習作答都會刪除，老師自己上傳的題目會留著。',
      '移除一位學生：姓名、PIN、魚和積分會刪除；以前的打勾、加扣分和練習作答會留在班上，只有座號。',
      '學生沒按「登出」時，資料庫會留一筆登入紀錄（班級代碼、座號、PIN，沒有姓名），不會跟著班級一起刪除。用完平板請按「登出」。',
    ],
  },
  {
    title: '老師可以多做的事',
    items: [
      '名冊填暱稱，就不會存真名。',
      'PIN 沒填會是 0000。知道網址和 PIN 的人就能用那個座號登入，建班後請改掉。',
      '公告、聯絡簿和訂正項目同班學生都讀得到，請不要寫學生姓名或私事。',
      '用共用電腦時，離開前請登出。',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <header>
          <Link to="/" className="text-earth underline">← 回首頁</Link>
          <h1 className="text-2xl font-bold mt-3">學生資料說明</h1>
          <p className="text-ink/60 mt-1">給老師、學校和家長看：網站存了什麼、誰看得到、怎麼刪掉。</p>
        </header>

        <Card className="p-5">
          <h2 className="text-xl font-bold mb-3">誰看得到</h2>
          <dl className="divide-y divide-line">
            {WHO.map((x) => (
              <div key={x.what} className="py-3 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[13rem_1fr] sm:gap-4">
                <dt className="font-bold">{x.what}</dt>
                <dd className="text-ink/80 leading-relaxed">{x.who}</dd>
              </div>
            ))}
          </dl>
        </Card>

        {SECTIONS.map((s) => (
          <Card key={s.title} className="p-5">
            <h2 className="text-xl font-bold mb-3">{s.title}</h2>
            <ul className="list-disc pl-5 space-y-2 text-ink/80 leading-relaxed">
              {s.items.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
