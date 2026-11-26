// Acceso de edad — autodeclaración (enfoque del código DISCUS: día, mes y año).
// PRIVACIDAD: la fecha de nacimiento solo existe en memoria durante el cálculo.
// Nunca se guarda, nunca se registra en consola y nunca viaja en una solicitud de red.
// En sessionStorage solo se guarda { mercado, aprobado, fecha } (fecha = día de la comprobación).

export const CLAVE = 'sinner_acceso';
// int = «Otros países»: se aplica 21, la edad mínima más alta habitual.
export const UMBRAL = { us: 21, int: 21, mx: 18 };

const esBisiesto = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
export const diasDelMes = (a, m) => [31, esBisiesto(a) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

/** Valida la fecha. Devuelve { ok:true, fecha:{a,m,d} } o { ok:false, error }. */
export function validarFecha(dTxt, mTxt, aTxt, hoy) {
  const limpio = (v) => String(v ?? '').trim();
  const [d, m, a] = [limpio(dTxt), limpio(mTxt), limpio(aTxt)];
  if (!d || !m || !a) return { ok: false, error: 'incompleta' };
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m)) return { ok: false, error: 'imposible' };
  if (!/^\d{4}$/.test(a)) return { ok: false, error: 'anio' };
  const [D, M, A] = [Number(d), Number(m), Number(a)];
  if (A < 1900) return { ok: false, error: 'imposible' };
  if (M < 1 || M > 12 || D < 1 || D > diasDelMes(A, M)) return { ok: false, error: 'imposible' };
  const h = partes(hoy);
  if (A > h.a || (A === h.a && (M > h.m || (M === h.m && D > h.d)))) return { ok: false, error: 'futura' };
  return { ok: true, fecha: { a: A, m: M, d: D } };
}

/**
 * Edad cumplida a la fecha `hoy`, con el cumpleaños exacto.
 * Nacidos el 29 de febrero: en años no bisiestos cumplen el 1 de marzo
 * (criterio a validar por el abogado; ver docs/matriz-regulatoria.md).
 */
export function calcularEdad(fecha, hoy) {
  const h = partes(hoy);
  let edad = h.a - fecha.a;
  if (h.m < fecha.m || (h.m === fecha.m && h.d < fecha.d)) edad -= 1;
  return edad;
}

function partes(hoy) {
  const f = hoy instanceof Date ? hoy : new Date();
  return { a: f.getFullYear(), m: f.getMonth() + 1, d: f.getDate() };
}

const hoyISO = (hoy) => {
  const { a, m, d } = partes(hoy);
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export function leerAcceso() {
  try { return JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); } catch { return null; }
}

function guardarAcceso(mercado, aprobado) {
  try { sessionStorage.setItem(CLAVE, JSON.stringify({ mercado, aprobado, fecha: hoyISO(new Date()) })); } catch { /* almacenamiento bloqueado: el acceso dura solo esta página */ }
}

// ---------------- Controlador del formulario ----------------
export function iniciarAcceso() {
  const html = document.documentElement;
  const gate = document.getElementById('acceso');
  if (!gate) return;
  const mercadoPagina = gate.dataset.mercado;
  const sitio = document.getElementById('sitio');
  const form = gate.querySelector('form');
  const campos = { d: form.elements.dia, m: form.elements.mes, a: form.elements.anio };
  const pais = form.elements.pais;
  const idioma = form.elements.idioma;
  const error = gate.querySelector('#acceso-error');
  const errores = JSON.parse(gate.dataset.errores);

  const abrir = () => { html.classList.remove('edad-ok'); if (sitio) sitio.inert = true; };
  const cerrar = () => {
    html.classList.add('edad-ok');
    if (sitio) sitio.inert = false;
    document.dispatchEvent(new CustomEvent('sinner:acceso'));
  };

  // México solo en español.
  const ajustarIdioma = () => {
    const en = idioma.querySelector('option[value="en"]');
    en.disabled = pais.value === 'mx';
    if (pais.value === 'mx') idioma.value = 'es';
  };
  pais.addEventListener('change', ajustarIdioma);
  ajustarIdioma();

  const acceso = leerAcceso();
  if (acceso && acceso.mercado === mercadoPagina && acceso.aprobado === true) { cerrar(); return; }
  if (acceso && acceso.mercado === mercadoPagina && acceso.aprobado === false) { mostrarMenor(); return; }
  abrir();

  // Solo dígitos; avanza al siguiente campo al completar.
  for (const [k, el] of Object.entries(campos)) {
    el.addEventListener('input', () => {
      el.value = el.value.replace(/\D+/g, '').slice(0, k === 'a' ? 4 : 2);
      if (el.value.length === (k === 'a' ? 4 : 2)) (k === 'd' ? campos.m : k === 'm' ? campos.a : null)?.focus();
    });
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const hoy = new Date();
    const r = validarFecha(campos.d.value, campos.m.value, campos.a.value, hoy);
    for (const el of Object.values(campos)) el.removeAttribute('aria-invalid');
    if (!r.ok) {
      error.textContent = errores[r.error];
      const malo = r.error === 'anio' ? [campos.a] : r.error === 'incompleta' ? Object.values(campos).filter((c) => !c.value.trim()) : Object.values(campos);
      for (const el of malo) el.setAttribute('aria-invalid', 'true');
      (malo[0] || campos.d).focus();
      return;
    }
    const mercado = UMBRAL[pais.value] ? pais.value : 'us';
    const aprobado = calcularEdad(r.fecha, hoy) >= UMBRAL[mercado];
    // Borrar la fecha de nacimiento de la memoria y del formulario de inmediato.
    for (const el of Object.values(campos)) el.value = '';
    r.fecha = null;
    error.textContent = '';
    guardarAcceso(mercado, aprobado);
    if (!aprobado) { mostrarMenor(); return; }

    const destino = rutaEquivalente(mercado, mercado === 'mx' ? 'es' : idioma.value);
    if (destino !== location.pathname) { location.assign(destino); return; }
    cerrar();
  });

  function mostrarMenor() {
    html.classList.remove('edad-ok');
    html.classList.add('edad-menor');
    if (sitio) sitio.inert = true;
    const m = document.getElementById('acceso-menor');
    m.hidden = false;
    form.hidden = true;
    m.querySelector('h2').focus();
  }
}

/** Misma página en otro mercado/idioma: /us/en/silver/ → /mx/es/silver/ */
export function rutaEquivalente(mercado, idioma, ruta = location.pathname) {
  const coincide = ruta.match(/^\/(us|int|mx)\/(en|es)\/(.*)$/);
  const resto = coincide ? coincide[3] : '';
  const mapa = { privacy: 'privacidad', terms: 'terminos', privacidad: 'privacidad', terminos: 'terminos' };
  let r = resto;
  for (const [a, b] of Object.entries(mapa)) if (r.startsWith(a + '/')) r = (idioma === 'en' ? { privacidad: 'privacy', terminos: 'terms' }[b] : b) + r.slice(a.length);
  return `/${mercado}/${idioma}/${r}`;
}
