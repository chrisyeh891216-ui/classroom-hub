import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { startUpdateCheck } from './services/updateCheck';

startUpdateCheck();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

// 程式成功啟動：清掉「載入太久自動重整」的紀錄，下次載入太久時才會再自動重整
sessionStorage.removeItem('hub-boot-retry');
