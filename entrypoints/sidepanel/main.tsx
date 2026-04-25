import React from 'react';
import ReactDOM from 'react-dom/client';
import { HeroUIProvider } from '@heroui/react';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import './style.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HeroUIProvider>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </HeroUIProvider>
  </React.StrictMode>,
);
