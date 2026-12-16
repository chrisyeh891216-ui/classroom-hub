import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

/**
 * 內建題庫按「科目×年級」切成小檔：原始資料仍是 src/data/questions/ 每科一個 JSON，
 * 建置時拆成 30 個小檔，學生選了年級才下載那一份；各科各年級題數直接寫進程式，不用先下載題目。
 * 用法：import { counts, loaders } from 'virtual:question-bank'
 */
function questionBank(): Plugin {
  const dir = new URL('./src/data/questions/', import.meta.url);
  const ID = 'virtual:question-bank';
  type Raw = { subject: string; grade: number };
  const read = () =>
    readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => {
        const path = fileURLToPath(new URL(f, dir));
        const list = JSON.parse(readFileSync(path, 'utf8')) as Raw[];
        // 一個檔案一個科目，切檔才不會混到別科
        if (new Set(list.map((q) => q.subject)).size > 1) throw new Error(`${f} 混了不只一個科目`);
        return { file: f.replace(/\.json$/, ''), path, list };
      });
  return {
    name: 'question-bank',
    resolveId(id) {
      if (id === ID || id.startsWith(`${ID}/`)) return `\0${id}`;
    },
    load(id) {
      if (!id.startsWith(`\0${ID}`)) return;
      const files = read();
      files.forEach((f) => this.addWatchFile(f.path));
      if (id === `\0${ID}`) {
        const counts: Record<string, Record<number, number>> = {};
        const loaders: string[] = [];
        for (const { file, list } of files) {
          for (const q of list) {
            const bySubject = (counts[q.subject] ??= {});
            if (!bySubject[q.grade]) loaders.push(`${JSON.stringify(`${q.subject}-${q.grade}`)}: () => import(${JSON.stringify(`${ID}/${file}/${q.grade}`)})`);
            bySubject[q.grade] = (bySubject[q.grade] ?? 0) + 1;
          }
        }
        return `export const counts = ${JSON.stringify(counts)};\nexport const loaders = {\n${loaders.join(',\n')}\n};`;
      }
      const [file, grade] = id.slice(`\0${ID}/`.length).split('/');
      const list = files.find((f) => f.file === file)!.list.filter((q) => q.grade === Number(grade));
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(list))});`;
    },
  };
}

export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [react(), versionFile(), questionBank()],
  build: {
    rollupOptions: {
      output: {
        // 套件獨立成檔：網站更新時平板只重新下載我們自己的程式，Firebase 與 React 沿用快取
        manualChunks(id) {
          // 題庫小檔用「科目檔名-年級」命名，例如 questions-math-5
          const qb = /^\0virtual:question-bank\/(\w+)\/(\d)$/.exec(id);
          if (qb) return `questions-${qb[1]}-${qb[2]}`;
          if (/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|@remix-run)\//.test(id)) return 'react';
        },
      },
    },
  },
});
