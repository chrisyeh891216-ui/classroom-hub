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
});
