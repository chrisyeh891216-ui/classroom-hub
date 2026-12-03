import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import BoardDisplay from './components/board/BoardDisplay.tsx';
import StudentTablet from './components/tablet/StudentTablet.tsx';
import CheckerView from './components/check/CheckerView.tsx';
import BankPage from './components/board/BankPage.tsx';
import TeacherRemote from './components/board/TeacherRemote.tsx';
import './index.css';

const params = new URLSearchParams(window.location.search);
const view = params.get('view');
const code = params.get('class');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {view === 'board' ? <BoardDisplay code={code} /> : view === 'remote' ? <TeacherRemote code={code} /> : view === 'bank' ? <BankPage code={code} /> : view === 'check' ? <CheckerView code={code} /> : view === 'tablet' ? <StudentTablet code={code} /> : <App />}
  </StrictMode>,
);
