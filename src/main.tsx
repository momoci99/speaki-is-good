import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jua';
import '@fontsource/ibm-plex-sans-kr/400.css';
import '@fontsource/ibm-plex-sans-kr/600.css';
import './app.css';
import { App } from './App.tsx';

// 사이트를 새로 올리면 열어둔 옛 화면이 찾는 파일이 사라진다. 새 화면을 한 번만 다시 받고, 그래도 안 되면 Guard가 안내한다.
addEventListener('vite:preloadError', e => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('speaki-reload') ?? 0) < 20_000) return;
    sessionStorage.setItem('speaki-reload', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  location.reload();
});

createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>);
