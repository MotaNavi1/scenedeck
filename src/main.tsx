import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ViewApp } from './view/ViewApp';
import './styles/global.css';

// Режим вывода для OBS Browser Source включается параметром ?mode=view в адресе.
const isViewMode = new URLSearchParams(window.location.search).get('mode') === 'view';

if (isViewMode) {
  document.body.classList.add('view-mode');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{isViewMode ? <ViewApp /> : <App />}</React.StrictMode>
);
