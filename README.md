# Classroom Hub｜班級魚缸

國小班級經營與像素魚缸養成儀表板，程式在 `v2/`（React、TypeScript、Vite、Tailwind、Firebase Firestore）。

```sh
cd v2
npm install
npm run dev
```

推送到 main 會自動建置並發布到 GitHub Pages，根網址會自動轉到 `/v2/`。資料庫權限規則在 `v2/firestore.rules`，改完要到 Firebase 主控台發布。

兩個網站並存，共用同一個資料庫：

- `/v2/`：原本的網站，程式在 main 分支。
- `/v3/`：新版，程式在 `v3` 分支的 `v2/`。更新後到 Actions 手動執行「Deploy to GitHub Pages」才會發布。原本網站的修正要合併到 `v3`，新版才會有。
