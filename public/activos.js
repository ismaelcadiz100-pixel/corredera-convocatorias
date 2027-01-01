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
  function pintar() {
    if (!est || typeof est.n !== 'number' || est.n < 1) return;
    if (!el) {
      el = t('button', 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(20,30,50,.9);color:#fff;font:600 12px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;border:0;box-shadow:0 1px 6px rgba(0,0,0,.25);cursor:pointer');
      el.id = 'activos'; el.type = 'button'; el.setAttribute('aria-expanded', 'false'); el.title = 'Ver la actividad en tiempo real';
      el.onclick = function () { abiertoPanel = !abiertoPanel; el.setAttribute('aria-expanded', abiertoPanel ? 'true' : 'false'); pintar(); };
      document.body.appendChild(el);
    }
    el.textContent = '';
    el.appendChild(t('span', 'color:#3ddc84;margin-right:6px', '●'));
    el.appendChild(document.createTextNode(est.n + (est.n === 1 ? ' activo ahora' : ' activos ahora')));
    if (!abiertoPanel) { if (panel) { panel.remove(); panel = null; } return; }
    if (!panel) { panel = t('div', 'position:fixed;left:10px;bottom:46px;z-index:6;width:min(320px,calc(100vw - 20px));max-height:60vh;overflow:auto;background:rgba(20,30,50,.96);color:#fff;font:13px/1.35 system-ui,sans-serif;padding:12px;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.35)'); panel.id = 'activos-panel'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Actividad en tiempo real'); document.body.appendChild(panel); }
    panel.textContent = '';
    panel.appendChild(t('div', 'font-weight:700;margin-bottom:6px', 'Actividad en tiempo real'));
    var sec = est.sec || {}, ks = Object.keys(sec).sort(function (a, b) { return sec[b] - sec[a]; });
    panel.appendChild(t('div', 'opacity:.75;margin-bottom:4px', 'Viendo ahora'));
    if (!ks.length) panel.appendChild(t('div', 'margin-bottom:6px', '—'));
    ks.forEach(function (k) { panel.appendChild(t('div', '', '• ' + k + ': ' + sec[k])); });
    var h = est.hoy || {};
    panel.appendChild(t('div', 'margin:8px 0 4px;opacity:.75', 'Hoy'));
    panel.appendChild(t('div', '', (h.e || 0) + ' entradas · ' + (h.v || 0) + ' páginas vistas · ' + (h.c || 0) + ' convocatorias abiertas · ' + (h.s || 0) + ' salidas'));
    panel.appendChild(t('div', 'margin:8px 0 4px;opacity:.75', 'Últimos hechos'));
    (est.feed || []).slice(0, 12).forEach(function (f) { var d = t('div', 'margin-bottom:3px'); d.appendChild(t('span', 'opacity:.6;margin-right:6px', hace(Date.now() - f.t))); d.appendChild(document.createTextNode(String(f.m))); panel.appendChild(d); });
    panel.appendChild(t('div', 'margin-top:8px;opacity:.6;font-size:11px', 'Datos anónimos y en conjunto, sin seguir a nadie. Más en Privacidad.'));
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
