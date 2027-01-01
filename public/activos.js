// Visitantes activos de TODA la web y lo que pasa de verdad, en tiempo real (portada, categorías, zonas, estadísticas, legal...).
// Cada navegador abre UN WebSocket (solo la pestaña con el "turno"; las demás reciben los datos por BroadcastChannel).
// El servidor cuenta sesiones y difunde datos EN CONJUNTO y anónimos: cuántos hay, en qué sección, y un registro de hechos
// (entrar, pasar de sección, abrir una convocatoria, salir). Sin cookies ni IP. Solo se envía la ruta (p. ej. /becas/andalucia),
// nunca el contenido de la página ni qué convocatoria concreta se abre. Si el contador no está disponible, se oculta.
(function () {
  if (window.__activos) return; window.__activos = 1;
  var tok = ''; try { tok = sessionStorage.getItem('act') || ''; } catch (e) {}
  if (!/^[a-z0-9]{8,24}$/.test(tok)) {
    var r = crypto.getRandomValues(new Uint8Array(12)); tok = ''; for (var i = 0; i < r.length; i++) tok += (r[i] + 256).toString(16).slice(1);
    try { sessionStorage.setItem('act', tok); } catch (e) {}
  }
  var el = null, panel = null, abiertoPanel = false, ws = null, lider = false, parado = false, est = null, fallos = 0, abierto = false;
  var timer = 0, ping = 0, dormido = false, vistoPar = 0, desde = Date.now(), bc = null;
  try { bc = new BroadcastChannel('activos'); } catch (e) {}
  var visible = function () { return document.visibilityState === 'visible'; };
  function t(tag, css, txt) { var x = document.createElement(tag); if (css) x.style.cssText = css; if (txt != null) x.textContent = txt; return x; }
  function hace(ms) { var s = Math.max(0, Math.round(ms / 1000)); return s < 5 ? 'ahora' : s < 60 ? 'hace ' + s + ' s' : s < 3600 ? 'hace ' + Math.round(s / 60) + ' min' : 'hace ' + Math.round(s / 3600) + ' h'; }
  // Si el aviso de cookies está a la vista, el contador se coloca encima para no quedar tapado.
  function suelo() { var k = document.getElementById('ck'); return 10 + (k && !k.hidden && k.offsetHeight ? k.offsetHeight + 12 : 0); }
  function ajustar() { var b = suelo(); if (el) el.style.bottom = b + 'px'; if (panel) panel.style.bottom = (b + 36) + 'px'; }
  function pintar() {
    if (!est || typeof est.n !== 'number' || est.n < 1) return;
    if (!el) {
      el = t('button', 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(20,30,50,.9);color:#fff;font:600 12px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;border:0;box-shadow:0 1px 6px rgba(0,0,0,.25);cursor:pointer');
      el.id = 'activos'; el.type = 'button'; el.setAttribute('aria-expanded', 'false'); el.title = 'Ver la actividad en tiempo real';
      el.onclick = function (ev) { ev.stopPropagation(); abiertoPanel = !abiertoPanel; el.setAttribute('aria-expanded', abiertoPanel ? 'true' : 'false'); pintar(); };
      document.body.appendChild(el);
    }
    ajustar();
    el.textContent = '';
    el.appendChild(t('span', 'color:#3ddc84;margin-right:6px', '●'));
    el.appendChild(document.createTextNode(est.n + (est.n === 1 ? ' activo ahora' : ' activos ahora')));
    if (!abiertoPanel) { if (panel) { panel.remove(); panel = null; } return; }
    if (!panel) { panel = t('div', 'position:fixed;left:10px;bottom:46px;z-index:6;width:min(260px,calc(100vw - 20px));background:rgba(20,30,50,.96);color:#fff;font:13px/1.35 system-ui,sans-serif;padding:10px 12px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.35);pointer-events:none'); panel.id = 'activos-panel'; panel.setAttribute('role', 'status'); document.body.appendChild(panel); }
    ajustar();
    panel.textContent = '';
    var sec = est.sec || {}, ks = Object.keys(sec).sort(function (a, b) { return sec[b] - sec[a]; }).slice(0, 3);
    if (ks.length) panel.appendChild(t('div', 'margin-bottom:4px', ks.map(function (k) { return k + ' ' + sec[k]; }).join(' · ')));
    var h = est.hoy || {}, hi = est.hist || [], tot = h.e || 0;
    hi.forEach(function (d) { tot += d.e || 0; });
    var linea = 'Hoy ' + (h.e || 0) + ' entradas' + (hi.length ? ' · ayer ' + (hi[hi.length - 1].e || 0) + ' · ' + (hi.length + 1) + ' días: ' + tot : '') + ' · pico ' + (h.p || est.n);
    panel.appendChild(t('div', 'opacity:.8', linea));
  }
  function quitar() { if (el) { el.remove(); el = null; } if (panel) { panel.remove(); panel = null; } }
  function parar() { parado = true; clearTimeout(timer); clearInterval(ping); quitar(); try { if (ws) ws.close(); } catch (e) {} if (bc) bc.postMessage({ k: 'off' }); }
  function cerrar() { clearInterval(ping); var w = ws; ws = null; abierto = false; try { if (w) w.close(1000); } catch (e) {} }
  function enviar(o) { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} }
  function conectar() {
    if (parado || !lider || ws) return;
    var w;
    try { w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/activos'); } catch (e) { return fallo(); }
    ws = w; abierto = false;
    w.onopen = function () {
      enviar({ t: 'h', k: tok, p: location.pathname });
      clearInterval(ping); ping = setInterval(function () { try { if (w.readyState === 1) w.send('ping'); } catch (e) {} }, 50000);
    };
    w.onmessage = function (e) {
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      if (d && typeof d.n === 'number' && d.n > 0) { abierto = true; fallos = 0; est = d; pintar(); if (bc) bc.postMessage({ k: 'est', d: d }); }
    };
    w.onclose = function () { if (ws !== w) return; ws = null; clearInterval(ping); if (!abierto) fallo(); else { abierto = false; reintentar(3000); } };
  }
  function fallo() { if (++fallos >= 3) return parar(); reintentar(Math.min(60000, 5000 * Math.pow(3, fallos - 1))); }
  function reintentar(ms) { clearTimeout(timer); timer = setTimeout(function () { if (!dormido) conectar(); }, ms); }
  // Si nadie mira la web (todas las pestañas ocultas) durante 5 minutos, se cierra la conexión; vuelve al mirar.
  function vigilar() {
    if (!lider || parado) return;
    var ahora = Date.now(), mirando = visible() || ahora - vistoPar < 90000;
    if (mirando) { if (visible()) vistoPar = ahora; desde = ahora; if (dormido) { dormido = false; conectar(); } else if (!ws) conectar(); }
    else if (!dormido && ahora - desde > 300000) { dormido = true; cerrar(); }
  }
  window.addEventListener('resize', ajustar);
  try { var kk = document.getElementById('ck'); if (kk) new MutationObserver(ajustar).observe(kk, { attributes: true }); } catch (e) {}
  // El panel se cierra al pulsar en cualquier punto de la pantalla.
  document.addEventListener('click', function () { if (abiertoPanel) { abiertoPanel = false; if (el) el.setAttribute('aria-expanded', 'false'); pintar(); } });
  // Abrir una convocatoria = pulsar un enlace hacia fuera de la web (salvo donaciones y publicidad de afiliados).
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null; if (!a) return;
    var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin === location.origin || !/^https?:$/.test(u.protocol) || /paypal|amazon|amzn/i.test(u.hostname)) return;
    if (lider) enviar({ t: 'c' }); else if (bc) bc.postMessage({ k: 'c' });
  }, true);
  if (bc) bc.onmessage = function (e) {
    var m = e.data || {};
    if (m.k === 'v') { vistoPar = Date.now(); if (lider) vigilar(); }
    else if (m.k === 'q') { if (lider && est && !dormido) bc.postMessage({ k: 'est', d: est }); }
    else if (m.k === 'est' && !lider && !parado && m.d && typeof m.d.n === 'number') { est = m.d; pintar(); }
    else if (m.k === 'c' && lider) enviar({ t: 'c' });
    else if (m.k === 'off' && !lider) { parado = true; quitar(); }
  };
  document.addEventListener('visibilitychange', function () {
    if (visible()) { vistoPar = Date.now(); if (lider) vigilar(); else if (bc) bc.postMessage({ k: 'v' }); }
  });
  setInterval(function () { if (lider) vigilar(); else if (bc && visible()) bc.postMessage({ k: 'v' }); if (abiertoPanel && est) pintar(); }, 30000);
  function serLider() { lider = true; parado = false; vistoPar = Date.now(); desde = Date.now(); conectar(); }
  if (bc && navigator.locks && navigator.locks.request) {
    bc.postMessage({ k: 'q' });
    navigator.locks.request('activos-turno', function () { serLider(); return new Promise(function () {}); });
  } else serLider();
})();
