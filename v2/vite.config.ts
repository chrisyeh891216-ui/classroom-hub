import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** 每次建置的版本號：寫進程式，也輸出成 version.json，讓已開著的頁面發現有新版就自動更新 */
const BUILD_ID = Date.now().toString(36);

function versionFile(): Plugin {
  return {
    name: 'version-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD_ID }) });
    },
  };
}

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [react(), versionFile()],
  build: {
    rollupOptions: {
      output: {
        // 套件獨立成檔：網站更新時平板只重新下載我們自己的程式，Firebase 與 React 沿用快取
        manualChunks(id) {
          if (/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|@remix-run)\//.test(id)) return 'react';
        },
      },
    },
  },
});
