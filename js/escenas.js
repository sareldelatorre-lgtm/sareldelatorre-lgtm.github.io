// Escenas con GSAP + ScrollTrigger (alojados en /vendor, licencia estándar sin costo de GSAP).
// Scroll nativo: no se secuestra la rueda, el gesto ni el teclado. scrub = la animación sigue al scroll
// y retrocede al subir. Si este módulo falla o hay movimiento reducido, la página es estática y completa.
const cargar = (src) => new Promise((ok, mal) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = mal;
  document.head.appendChild(s);
});

let disparadores = [];

export async function iniciar() {
  await cargar('/vendor/gsap.min.js');
  await cargar('/vendor/ScrollTrigger.min.js');
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('cine');
  disparadores = [...escenaRelieve(gsap), ...escenaServido(gsap), ...portadaProducto(gsap), ...revelar(gsap, ScrollTrigger)];
  ScrollTrigger.refresh();
}

export function detener() {
  disparadores.forEach((t) => t.kill(true));
  disparadores = [];
  document.documentElement.classList.remove('cine');
  for (const el of document.querySelectorAll('.escena [style], [data-revelar][style], .producto-portada [style]')) el.removeAttribute('style');
}

export function reanudar() { return iniciar(); }

// Escena 1 — Relieve: la luz recorre las letras y la cámara se aleja.
function escenaRelieve(gsap) {
  const sec = document.querySelector('[data-escena="relieve"]');
  if (!sec) return [];
  const img = sec.querySelector('.relieve-img');
  const luz = sec.querySelector('.relieve-luz');
  const revelado = sec.querySelector('.relieve-revelado');
  const texto = sec.querySelector('.portada-texto');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  });
  tl.fromTo(img, { scale: 2.1, transformOrigin: '50% 70%', filter: 'brightness(0.4)' }, { scale: 1, filter: 'brightness(0.95)', duration: 1 }, 0)
    .fromTo(luz, { xPercent: -120, opacity: 0.95 }, { xPercent: 140, opacity: 0.5, duration: 0.75 }, 0)
    .fromTo(texto, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.28 }, 0.62);
  if (revelado) tl.fromTo(revelado, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.8);
  return [tl.scrollTrigger];
}

// Escena 2 — La tapa: la botella → la tapa-vaso → la colección.
// Solo movimiento de cámara y luz sobre fotos de estudio: acercamiento, barrido, fundido. No se simula el vertido
// ni se deforma la imagen.
function escenaServido(gsap) {
  const sec = document.querySelector('[data-escena="servido"]');
  if (!sec) return [];
  const tomas = [...sec.querySelectorAll('.toma')];
  const barra = sec.querySelector('.servido-progreso span');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6,
      onUpdate: (self) => { if (barra) barra.style.transform = `scaleX(${self.progress})`; },
    },
  });
  gsap.set(tomas.slice(1), { autoAlpha: 0 });
  tomas.forEach((toma, i) => {
    const img = toma.querySelector('.toma-marco > img');
    const luz = toma.querySelector('.toma-luz');
    const pie = toma.querySelector('figcaption');
    const t0 = i * 1.2;
    if (i > 0) tl.to(toma, { autoAlpha: 1, duration: 0.35 }, t0 - 0.2);
    if (toma.classList.contains('toma-trio')) {
      // Las tres botellas suben a su sitio, una tras otra, con la base alineada.
      tl.fromTo(toma.querySelectorAll('.trio-botella'), { y: 90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.14, ease: 'power2.out' }, t0)
        .fromTo(toma.querySelector('.trio'), { scale: 1.08 }, { scale: 1, duration: 1.2 }, t0);
    } else if (toma.classList.contains('toma-vaso')) {
      // La tapa-vaso: la cámara retrocede despacio desde el cristal.
      tl.fromTo(img, { scale: 1.3, transformOrigin: '50% 40%' }, { scale: 1, duration: 1.2 }, t0 - 0.2);
    } else {
      // La botella: la cámara se acerca hacia la tapa facetada.
      tl.fromTo(img, { scale: 1, transformOrigin: '50% 18%' }, { scale: 1.45, duration: 1.3 }, t0);
    }
    if (luz) tl.fromTo(luz, { xPercent: -110, autoAlpha: 1 }, { xPercent: 110, autoAlpha: 0.7, duration: 0.8 }, t0 + 0.1);
    if (pie) tl.fromTo(pie, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.25 }, t0 + 0.1);
    if (i < tomas.length - 1) tl.to(toma, { autoAlpha: 0, duration: 0.35 }, t0 + 1.0);
  });
  return [tl.scrollTrigger];
}

// Portada de la ficha: la botella sale de la sombra y una franja de luz cruza el vidrio.
function portadaProducto(gsap) {
  const sec = document.querySelector('[data-escena="producto"]');
  if (!sec) return [];
  const foto = sec.querySelector('.producto-foto img');
  const luz = sec.querySelector('.producto-luz');
  const textos = sec.querySelectorAll('.producto-texto > *');
  const entrada = gsap.timeline({ defaults: { ease: 'power3.out' } });
  entrada.fromTo(foto, { autoAlpha: 0, y: 40, filter: 'brightness(0.3)' }, { autoAlpha: 1, y: 0, filter: 'brightness(1)', duration: 1.4 })
    .fromTo(luz, { xPercent: -100, autoAlpha: 1 }, { xPercent: 100, autoAlpha: 0.6, duration: 1.6, ease: 'power2.inOut' }, 0.2)
    .fromTo(textos, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1 }, 0.35);
  // Al bajar, la botella se aleja un poco y la portada se oscurece (parallax suave).
  const salida = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: 0.5 } });
  salida.to(foto, { yPercent: 12, scale: 0.94, ease: 'none' }, 0);
  return [salida.scrollTrigger, { kill: () => entrada.kill() }];
}

// Apariciones por capítulo: el contenido existe en el HTML y solo se anima su entrada una vez.
function revelar(gsap, ScrollTrigger) {
  const items = gsap.utils.toArray('[data-revelar]');
  if (!items.length) return [];
  gsap.set(items, { autoAlpha: 0, y: 28 });
  return ScrollTrigger.batch(items, {
    start: 'top 88%', once: true,
    onEnter: (lote) => gsap.to(lote, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
}
