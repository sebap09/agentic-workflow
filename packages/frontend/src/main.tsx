import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BackofficeConsole } from './backoffice-console';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <h1>Hello world</h1>
    <BackofficeConsole/>
  </StrictMode>,
);
