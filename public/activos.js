// Contador de visitantes activos de TODA la web (portada, categorías, territorios, estadísticas, legal...).
// Solo avisa UNA pestaña por navegador (la que tiene el "turno"); las demás le dicen si están a la vista y reciben el número.
// Id aleatorio anónimo, solo en memoria (sin cookies, sin almacenamiento, sin IP). Si falla o hay tope diario, el contador se oculta.
(function () {
  if (window.__activos) return; window.__activos = 1;
  var b = crypto.getRandomValues(new Uint8Array(12)), sid = '';
  for (var i = 0; i < b.length; i++) sid += (b[i] + 256).toString(16).slice(1);
  var el = null, fallos = 0, parado = false, ultimo = 0, lider = false, n = 0, vistoPar = 0, bc = null;
  try { bc = new BroadcastChannel('activos'); } catch (e) {}
  var visible = function () { return document.visibilityState === 'visible'; };
  function pintar(v) {
    n = v;
    if (!el) {
      el = document.createElement('div'); el.id = 'activos'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'off');
      el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(20,30,50,.88);color:#fff;font:600 12px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;box-shadow:0 1px 6px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = '';
    var p = document.createElement('span'); p.style.cssText = 'color:#3ddc84;margin-right:6px'; p.textContent = '●'; el.appendChild(p);
    el.appendChild(document.createTextNode(v + (v === 1 ? ' activo ahora' : ' activos ahora')));
  }
  function quitar() { if (el) { el.remove(); el = null; } }
  function parar() { parado = true; quitar(); if (bc) bc.postMessage({ t: 'off' }); }
  function aviso() {
    if (parado) return;
    if (!lider) { if (bc && visible()) bc.postMessage({ t: 'v' }); return; }
    var ahora = Date.now();
    if ((!visible() && ahora - vistoPar > 90000) || ahora - ultimo < 20000) return;
    ultimo = ahora;
    fetch('/api/activos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ s: sid }), cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) {
        if (d && typeof d.n === 'number' && d.n > 0) { fallos = 0; pintar(d.n); if (bc) bc.postMessage({ t: 'n', n: d.n }); } else parar();
      })
      .catch(function () { if (++fallos >= 3) parar(); });
  }
  if (bc) bc.onmessage = function (e) {
    var m = e.data || {};
    if (m.t === 'v') { vistoPar = Date.now(); if (lider) aviso(); }
    else if (m.t === 'q') { if (lider && n) bc.postMessage({ t: 'n', n: n }); }
    else if (m.t === 'n' && !lider && typeof m.n === 'number' && !parado) pintar(m.n);
    else if (m.t === 'off' && !lider) { parado = true; quitar(); }
  };
  document.addEventListener('visibilitychange', aviso);
  setInterval(aviso, 60000);
  if (bc && navigator.locks && navigator.locks.request) {
    bc.postMessage({ t: 'q' });
    navigator.locks.request('activos-turno', function () { lider = true; parado = false; aviso(); return new Promise(function () {}); });
  } else { lider = true; aviso(); }
})();
