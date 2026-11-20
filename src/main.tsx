import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App';
import { bootstrapApi } from '@/app/bootstrapApi';
import '@/app/styles/index.css';

bootstrapApi();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Schematica root element was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
