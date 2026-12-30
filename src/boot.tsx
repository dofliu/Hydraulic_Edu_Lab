import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { tr } from './i18n';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './styles/base.css';
import './styles/home.css';
import './styles/workspace.css';

// index.html 的說明是中文寫死的；換成目前語言，分享連結與書籤才會是對的文字
document
  .querySelector('meta[name="description"]')
  ?.setAttribute('content', tr('Hydraulic Edu Lab：在瀏覽器裡接油管、調壓力、扳手把的油壓實習模擬，附 2.5D 機台與自動檢查。'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
