# 班級魚缸｜截圖版原始碼

解壓後進入 classroom-hub 資料夾，以 Node.js 22 執行：

```sh
npm install
npm run dev
```

開啟終端顯示的本機網址。檢查型別用 npm run lint，建立發布檔用 npm run build。

首頁有電子大白板與教師後台兩個入口，學生由班級 QR code 進入。教師登入與班級資料依賴 Firebase 專案設定、教師帳號及已部署的 Firestore 規則。包內沒有正式班級資料或截圖用的示範資料。
