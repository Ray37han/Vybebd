import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';
import './styles/mobile-performance.css';
import { captureAttribution } from './utils/attribution';

captureAttribution();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <ThemeProvider>
        <BrowserRouter>
          <App />
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: 'var(--bg-elevated)',
                color: 'var(--ink-primary)',
                border: '1px solid var(--border-grid)',
                borderRadius: '2px',
                padding: '12px 16px',
                fontSize: '13px',
                fontFamily: 'Inter, system-ui, sans-serif',
                maxWidth: '90vw',
                boxShadow: 'var(--shadow-gallery)',
              },
              success: {
                iconTheme: {
                  primary: '#0E7A42',
                  secondary: '#FFFFFF',
                },
              },
              error: {
                iconTheme: {
                  primary: '#E10600',
                  secondary: '#FFFFFF',
                },
              },
            }}
          />
        </BrowserRouter>
      </ThemeProvider>
    </HelmetProvider>
  </React.StrictMode>
);
