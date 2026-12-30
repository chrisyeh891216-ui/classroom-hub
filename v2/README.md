# Classroom Hub V3.0｜班級魚缸（新版）

React 18 + TypeScript + Vite + Tailwind + Firestore + HashRouter

## 啟動
1. Firebase 設定在 `firebase-config.json`，使用獨立專案 `classroom-hub-v2-3ab22`（與舊版分開）
2. `npm install`
3. `npm run dev`（開發）／`npm run build`；推上 `v3` 分支後，到 GitHub Actions 手動執行部署，發布到 `…/classroom-hub/v3/`（原本的網站是 main 分支的 `…/classroom-hub/v2/`，兩版共用同一個 Firebase 專案，資料欄位和規則要保持相容）
4. Firebase 主控台 → Authentication → 登入方式：啟用「Google」與「匿名」；授權網域加入 `你的帳號.github.io`
5. Firestore 規則請貼上 `firestore.rules`（教師 Google 登入可改全部；學生與白板為匿名登入，只能改養成相關欄位）

## 路由
- `/#/` 首頁（建立班級／四大入口）
- `/#/board/:classId` 大白板
- `/#/student/:classId` 學生端（預設 PIN 0000）
- 教師端以 Google 登入，只有建立班級的帳號能進入；老師自己的題目存在 `teachers/{uid}/questions`，換班級也帶得走；內建題庫在 `src/data/questions/`（每科一個 JSON，每題有固定 id、108 課綱學習內容代碼、單元與難度 1 基礎／2 學力檢測／3 挑戰），隨網站發布、所有老師共用，建置時由 `vite.config.ts` 的 questionBank 外掛切成「科目×年級」小檔，選了年級才下載；學生練習的作答存在 `classes/{classId}/quizAttempts`，題庫管理頁只讀目前選的科目×年級的紀錄，算每題答對率與點二系列鑑別度
- `/#/privacy` 學生資料說明（不用登入）
- `/#/teacher/mobile/:classId` 手機教師端（導師班先看到「今天」）
- `/#/teacher/admin/:classId` 電腦後台

## 數值規則
- 作業／訂正／運動打勾：積分 +1、當日健康 +1（取消扣回），健康每日歸零
- 自主練習送出：點心 +1（不加健康）
- 1 份點心 = 成長 +1；10 幼苗、20 小魚、30 中魚、50 大魚，滿 50 後轉榮譽值（門檻在 `src/data/evolution-tree.json`）
- 公式見 `src/services/fishEngine.ts`
