/** vite.config.ts 的 questionBank 外掛在建置時產生 */
declare module 'virtual:question-bank' {
  /** 內建題數：counts[科目][年級] */
  export const counts: Record<string, Record<number, number>>;
  /** 下載某科某年級的內建題目，key 為「科目-年級」，例如「數學-5」 */
  export const loaders: Record<string, () => Promise<{ default: unknown[] }>>;
}
