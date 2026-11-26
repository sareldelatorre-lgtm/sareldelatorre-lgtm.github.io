import { iniciarAcceso } from './edad.js';
import { iniciarColeccion } from './coleccion.js';

const html = document.documentElement;
let escenas = null;

// Las escenas y el video solo se cargan después de confirmar la edad.
document.addEventListener('sinner:acceso', () => {
  for (const v of document.querySelectorAll('video[data-src]')) { v.src = v.dataset.src; v.removeAttribute('data-src'); }
  if (!html.classList.contains('estatico')) cargarEscenas();
});

async function cargarEscenas() {
  if (escenas) return escenas.reanudar();
  try {
    escenas = await import('./escenas.js');
    await escenas.iniciar();
  } catch {
    // Si GSAP no carga, la página queda en su versión estática completa.
    html.classList.add('estatico');
  }
}

// Control «Detener movimiento» (no se guarda: solo afecta a esta página).
const control = document.querySelector('.control-movimiento');
if (control) {
  const pintar = () => {
    const quieto = html.classList.contains('estatico');
    control.setAttribute('aria-pressed', String(quieto));
    control.textContent = quieto ? control.dataset.off : control.dataset.on;
  };
  control.addEventListener('click', () => {
    const quieto = !html.classList.contains('estatico');
    html.classList.toggle('estatico', quieto);
    if (quieto) escenas?.detener(); else if (html.classList.contains('edad-ok')) cargarEscenas();
    pintar();
  });
  pintar();
}

iniciarColeccion();
iniciarAcceso();
