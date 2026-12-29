import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ProvedorDoApp } from './estado/contexto';
import './estilos/base.css';
import './estilos/layout.css';
import './estilos/componentes.css';
import './estilos/telas.css';
import './estilos/estudo.css';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <ProvedorDoApp>
      <App />
    </ProvedorDoApp>
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Sem service worker o app funciona igual, só não abre offline.
    });
  });
}
