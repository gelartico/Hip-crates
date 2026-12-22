import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {AccountGate} from './account/Session';
import App from './App.tsx';
import './index.css';
import './components/completion.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.TEACHER_BUILD || import.meta.env.FACULTY ? <App /> : <AccountGate><App /></AccountGate>}
  </StrictMode>,
);
