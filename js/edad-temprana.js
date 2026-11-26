/* Se ejecuta en <head> antes de pintar: evita que el acceso de edad parpadee
   para quien ya lo aprobó en esta sesión y mercado. No lee ni guarda datos personales. */
(function () {
  try {
    var html = document.documentElement;
    var a = JSON.parse(sessionStorage.getItem('sinner_acceso') || 'null');
    if (a && a.mercado === html.getAttribute('data-mercado')) {
      html.classList.add(a.aprobado === true ? 'edad-ok' : 'edad-menor');
    }
    var c = navigator.connection;
    var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lenta = c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''));
    if (reducir || lenta) html.classList.add('estatico');
    html.classList.add('js');
  } catch (e) { /* sin almacenamiento: el acceso se mostrará */ }
})();
