// Packages
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/rethink-sans';

// Local Imports
import PAGES from './app/pages';
import AppShell from './components/layout/app-shell';
import './styles/arw.css';
import './styles/layout.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('Missing #root element');
}

createRoot(root).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppShell registry={PAGES} />
    </BrowserRouter>
  </React.StrictMode>,
);
