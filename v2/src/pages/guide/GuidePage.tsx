import { Link } from 'react-router-dom';
import Sprite from '../../components/Sprite';
import { CLASS_DRAW_COST, PERSONAL_DRAW_COST, BACKPACK_SIZE, WEEKLY_SALARY, MIN_QUIZ_QUESTIONS, QUIZ_REWARD, QUIZ_REWARD_LOWER } from '../../constants';

interface Section {
  id: string;
  icon: string;
  title: string;
  items: (string | [string, string])[];
}

/** 說明書內容：一段一個主題，[標題, 說明] 會排成粗體小標＋說明 */
const SECTIONS: Section[] = [
  {
    id: 'start',
    icon: 'icons/school.png',
    title: '開始使用（第一次設定）',
    items: [
      ['用瀏覽器打開', '請用 Safari、Chrome 或 Edge 直接打開網址。在 LINE、Facebook、Google App 裡面點開的網頁，Google 不允許登入，請先選「用瀏覽器開啟」。'],
      ['教師登入', '按「使用 Google 帳號登入」。每個 Google 帳號都有自己的私人工作區，只看得到自己建立的班級，別的老師也看不到你的。'],
      ['建立班級', '首頁按「＋ 建立班級」→ 輸入班名 → 下載名冊範本 → 填好座號與姓名後上傳 → 建立。有幾位學生就會產生幾顆魚卵。'],
      ['名冊欄位', '座號、姓名必填；PIN（4 位數）與幹部可以留空。PIN 沒填的同學預設 0000，之後可以在電腦後台改。'],
      ['四個入口', '首頁選好班級後有四張卡：大白板公共端、學生掃碼端、手機教師端、電腦後台端。'],
      ['導師班與科任班', '建立班級時可以選「導師班」或「科任班」。科任老師每教一個班就建一個科任班（例如「501 英語」），用首頁下拉選單切換。科任班沒有每日任務、訂正、幹部、週俸、檢核員；手機端改用「課堂表現」：點座號＝積分 +1、今天的健康 +1。大白板、加分、抽獎、捕魚抽問、餵魚、題庫都一樣能用。'],
    ],
  },
  {
    id: 'board',
    icon: 'icons/board.png',
    title: '大白板（教室投影）',
    items: [
      ['魚缸', '全班的魚在左邊游，下面的小標只顯示座號（不顯示姓名），三格小燈是今天的作業、訂正、運動。孩子可以點自己的魚，打開翻面卡、抽獎、背包與升級。'],
      ['全螢幕', '右上角「全螢幕」可以隱藏瀏覽器的網址列，按 Esc 離開。'],
      ['右側模組', '要訂正名單、使用中的卡片、全班加分、全班抽獎、捕魚抽問、倒數計時、QR code、聯絡簿。長按任一模組進入編輯：拖拉換位置、拉右下角調大小、拖拉魚缸旁的把手調整模組區寬度，也可以移除或加回，像 iPhone 主畫面一樣。版面存在班級裡，換電腦打開也一樣。'],
      ['聯絡簿', '導師班才有。按「編輯」把今天的聯絡簿打上去，按「儲存」就大字顯示讓孩子抄；A−／A＋ 調字的大小。內容不是今天寫的會提醒「今天還沒更新」。'],
      ['使用中的卡片', '實體卡核銷後會出現在這裡並倒數（例如一週桌遊卡就倒數 7 天）。超過三張會自動慢慢捲動；手指停在上面可以按 −／＋ 調整時間。'],
      ['全班加分', '選「第一名 +3、第二名 +2、第三名 +1、表現優良 +1」或自己調分數，按一次變紅色確認，3 秒內再按一次才會全班加分。'],
      ['全班抽獎', `全班每人都滿 ${CLASS_DRAW_COST} 分才會亮，按兩次確認後每人扣 ${CLASS_DRAW_COST} 分抽一次，獎品存進班級大獎庫。`],
      ['捕魚抽問', '隨機抓一條魚上台回答。魚越大、裝備越多越容易掙脫，被抓到的魚會冒金光。'],
      ['倒數計時', '點時間開始／暫停，可以用 −／＋ 或 10 秒、30 秒、1 分、3 分快速設定。'],
      ['自動更新', '大白板開著也會自己更新成新版，過了午夜會自動換成新的一天。畫面怪怪的時候按 Ctrl＋Shift＋R 重新整理。'],
    ],
  },
  {
    id: 'mobile',
    icon: 'icons/phone.png',
    title: '手機教師端（上課中快速操作）',
    items: [
      ['今天', '導師班一打開就是這一頁：作業還沒交的座號（交了點一下就打勾）、誰要訂正、今天的聯絡簿寫了沒。其他功能在下面的「更多功能」。'],
      ['每日任務', '分作業、訂正、運動三頁，點座號打勾＝積分 +1、當日健康 +1，再點一次取消。格子下面會顯示是誰勾的。'],
      ['檢核員', '指派最多 2 位學生當檢核員，他們可以在平板上幫忙打勾、核銷實體卡。'],
      ['訂正', '新增要訂正的項目，大白板會顯示還沒訂正的座號。'],
      ['個人 +1／−1、捕魚抽問、幹部、重設密碼、題庫', '都在「更多功能」的九宮格裡。'],
      ['丟點心餵魚', '「班務工具」裡按「丟一顆點心」，大白板魚缸中間會撒下一顆飯糰，孵化的魚都會衝過去搶，搶到的那條直接拿到 1 份點心。魚越大、今天健康值越高越容易搶到，偶爾會爆冷門；魚卵不會搶。'],
      ['分組加分、公告', '也在「班務工具」裡，公告會顯示在大白板上方。'],
    ],
  },
  {
    id: 'student',
    icon: 'icons/practice.png',
    title: '學生平板',
    items: [
      ['登入', '掃大白板上的 QR code → 點選自己的魚 → 輸入 4 位數 PIN。學生不需要 Google 帳號，學校平板共用也沒問題，用完按「登出」。'],
      ['第一次', '從三顆隨機顏色的魚卵挑一顆，顏色會一直跟著這條魚；魚種要看之後怎麼照顧。'],
      ['養成', '用點心照顧魚：投餵、水流訓練、探索躲藏處、日照活動、夜間觀察。每份點心＝成長 +1。'],
      ['抽獎', `個人獎池 ${PERSONAL_DRAW_COST} 分抽一次，也可以十連抽（${PERSONAL_DRAW_COST * 10} 分）。點心、虛寶、使用卡會放進背包。`],
      ['背包', `最多 ${BACKPACK_SIZE} 格，滿了就不能再抽獎，要先把不要的東西丟掉（按兩次確認）。盔甲、寶劍、幹部法具可以裝備，會直接戴在魚身上。`],
      ['練習', `選科目和年級做 ${MIN_QUIZ_QUESTIONS} 題選擇題，全對得 ${QUIZ_REWARD} 份點心；做比班級年級低的題目，全對得 ${QUIZ_REWARD_LOWER} 份。`],
      ['學藝、體育', '被指派為學藝或體育的同學會多一個分頁：學藝可以勾全班的作業、體育可以勾跑步，其他項目不能動。'],
    ],
  },
  {
    id: 'growth',
    icon: 'icons/sprout.png',
    title: '成長、健康與抽獎規則',
    items: [
      ['成長階段', '點心 1 份＝成長 +1：10 破殼成幼苗、20 小魚、30 中魚、50 大魚。長成大魚後，之後的點心會轉成榮譽值。'],
      ['魚種', '中魚時期（成長 30～49）做哪一種照顧最多，長大後就越可能是對應的魚：投餵→金魚、錦鯉；水流→鬥魚、孔雀魚；躲藏處→河豚、魟魚；日照→小丑魚、神仙魚；夜間→七彩神仙、燈籠魚。'],
      ['健康值', '總健康值＝當日健康（作業、訂正、運動各 +1，每天午夜歸零）＋幹部法具＋盔甲＋寶劍。健康值會影響搶食和捕魚掙脫。'],
      ['抽獎稀有度跟著成長解鎖', '魚卵只抽得到稀有；幼苗多了超稀有；小魚多了史詩；中魚多了神話；長成大魚五種稀有度都抽得到。抽獎畫面會顯示目前每種稀有度的機率。'],
      ['幹部與俸祿', `幹部有法具（班長王冠、午餐長廚師帽、體育頭帶戴在頭上，其他握在胸鰭），可增加健康值。有職務的同學每週自動領俸祿，預設 ${WEEKLY_SALARY} 分，可在電腦後台調整。`],
    ],
  },
  {
    id: 'admin',
    icon: 'icons/admin.png',
    title: '電腦後台',
    items: [
      ['週結算與帳本', '設定每週俸祿、登錄科任老師的評量分，查看所有加扣分的流水帳（誰、什麼時候、為什麼）。'],
      ['獎池與核銷', '編輯個人獎池與班級獎池的獎品、稀有度與卡片天數，直接發卡給學生，或核銷班級大獎。'],
      ['題庫管理', `已內建 1–6 年級國語、數學、英語、自然、社會的原創四選一選擇題，每題標上 108 課綱學習內容代碼、單元與難度（基礎、學力檢測、挑戰），學生打開就能練習，內建題目不能刪。學生每次練習的作答會記下來，按「看作答分析」可看每題答對率、鑑別度與各選項被選次數。想加自己的題目，可以上傳 Excel 範本，或直接上傳 Word 選擇題（.docx）：系統會自動拆出題號、選項和答案（認得「( B )1.」「(A)(B)」「A. B.」「①②」「答案：B」與最後的答案表），先讓你選科目年級、檢查答案再匯入；沒認出答案的題目點一下正確選項即可。每科每年級至少 ${MIN_QUIZ_QUESTIONS} 題學生才能練習。題庫跟著你的帳號，換班級也能繼續用。`],
      ['幹部・檢核員・分組', '指派幹部（法具會自動放進背包並裝備）、檢核員與小組，也可以全班加分並寫理由。'],
      ['名冊與安全重設', '重新上傳名冊（新座號會新增學生）、改姓名和 PIN、單獨移除某位學生、清除今日打勾、積分歸零、刪除整個班級。'],
    ],
  },
  {
    id: 'faq',
    icon: 'icons/warning.png',
    title: '常見問題',
    items: [
      ['登入出現英文錯誤或一直轉圈', '多半是在 LINE 等 App 裡打開的，請改用 Safari 或 Chrome。Google 按鈕沒反應時，可以按下面的「改用彈出視窗登入」。'],
      ['畫面一片空白或出現「畫面出了點問題」', '按 Ctrl＋Shift＋R（手機按重新整理）。還是不行，請把畫面上的錯誤訊息拍照回報。'],
      ['學生掃 QR code 後顯示無法開啟', '請老師先打開一次大白板或手機教師端，選魚畫面就會建立好。'],
      ['手機丟點心，大白板沒反應', '兩邊都重新整理一次，確認都是新版（手機要看到單一顆「丟一顆點心」按鈕）。'],
      ['資料安全', '每位老師只能讀寫自己的班級，學生看不到姓名。名冊只需要座號和姓名（可以用暱稱），請不要填身分證字號等敏感資料。學期結束可以在後台把整班資料刪除。完整內容請看登入頁的「學生資料說明」。'],
    ],
  },
];

/** 說明書：不用登入也能看，老師可以直接把網址傳給同事 */
export default function GuidePage() {
  const jump = (id: string) => document.getElementById(`guide-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <header className="flex items-center gap-3">
          <Link to="/" className="text-sm underline text-earth shrink-0">← 回首頁</Link>
          <h1 className="text-2xl md:text-3xl font-bold flex-1 text-center">班級魚缸使用說明書</h1>
          <button onClick={() => window.print()} className="no-print text-sm underline text-earth shrink-0">列印</button>
        </header>

        <nav className="bg-ivory border border-line rounded-2xl p-4 no-print">
          <p className="font-bold mb-2">目錄</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SECTIONS.map((s, i) => (
              <button key={s.id} onClick={() => jump(s.id)} className="press text-left bg-paper border border-line rounded-lg px-3 py-2 text-sm flex items-center gap-2">
                <Sprite src={s.icon} scale={1} />{i + 1}. {s.title.replace(/（.*）/, '')}
              </button>
            ))}
          </div>
        </nav>

        {SECTIONS.map((s, i) => (
          <section key={s.id} id={`guide-${s.id}`} className="bg-ivory border border-line rounded-2xl p-5 space-y-3 scroll-mt-4 break-inside-avoid">
            <h2 className="text-xl font-bold flex items-center gap-2"><Sprite src={s.icon} scale={2} />{i + 1}. {s.title}</h2>
            <ul className="space-y-2.5">
              {s.items.map((it) =>
                typeof it === 'string' ? (
                  <li key={it} className="leading-relaxed">{it}</li>
                ) : (
                  <li key={it[0]} className="leading-relaxed">
                    <span className="font-bold">{it[0]}：</span>
                    <span className="text-ink/80">{it[1]}</span>
                  </li>
                ),
              )}
            </ul>
          </section>
        ))}

        <p className="text-center text-xs text-ink/40 pb-6">班級魚缸 Classroom Hub V3.0（新版）</p>
      </div>
    </div>
  );
}
