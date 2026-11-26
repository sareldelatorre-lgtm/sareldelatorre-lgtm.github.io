// Carrusel de la colección: botones, puntos y flechas del teclado.
// Transición breve de "cortina de luz"; sin animación con movimiento reducido.
export function iniciarColeccion() {
  const raiz = document.querySelector('.coleccion');
  if (!raiz) return;
  const fichas = [...raiz.querySelectorAll('.ficha')];
  const puntos = [...raiz.querySelectorAll('[data-ir]')];
  const estado = raiz.querySelector('#carrusel-estado');
  const cortina = raiz.querySelector('.cortina');
  let actual = 0;

  const ir = (n, enfocar = false) => {
    const sig = (n + fichas.length) % fichas.length;
    if (sig === actual) return;
    const cambiar = () => {
      fichas[actual].hidden = true;
      fichas[sig].hidden = false;
      puntos.forEach((p, i) => (i === sig ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current')));
      actual = sig;
      estado.textContent = fichas[sig].getAttribute('aria-label');
      if (enfocar) fichas[sig].querySelector('h3')?.focus?.();
    };
    if (document.documentElement.classList.contains('estatico') || !cortina) return cambiar();
    cortina.classList.remove('pasa');
    void cortina.offsetWidth;
    cortina.classList.add('pasa');
    setTimeout(cambiar, 260);
  };

  raiz.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => ir(actual + Number(b.dataset.dir))));
  puntos.forEach((p) => p.addEventListener('click', () => ir(Number(p.dataset.ir))));
  raiz.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual - 1); }
  });
}
