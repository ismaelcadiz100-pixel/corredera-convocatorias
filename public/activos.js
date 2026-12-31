// Contador de visitantes activos de TODA la web, en tiempo real (portada, categorías, territorios, estadísticas, legal...).
// Cada navegador abre UN WebSocket (solo la pestaña que tiene el "turno"; las demás reciben el número por BroadcastChannel).
// El servidor cuenta conexiones abiertas: sube al entrar alguien y baja al irse. Sin cookies, sin identificadores, sin IP.
// Si el contador no está disponible (tope diario, fallo) se oculta.
(function () {
  if (window.__activos) return; window.__activos = 1;
  var el = null, ws = null, lider = false, parado = false, n = 0, fallos = 0, abierto = false, timer = 0, ping = 0, dormido = false;
  var vistoPar = 0, bc = null;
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
  function parar() { parado = true; clearTimeout(timer); clearInterval(ping); quitar(); try { if (ws) ws.close(); } catch (e) {} if (bc) bc.postMessage({ t: 'off' }); }
  function cerrar() { clearInterval(ping); var w = ws; ws = null; abierto = false; try { if (w) w.close(1000); } catch (e) {} }
  function conectar() {
    if (parado || !lider || ws) return;
    var w;
    try { w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/activos'); } catch (e) { return fallo(); }
    ws = w; abierto = false;
    w.onmessage = function (e) {
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      if (d && typeof d.n === 'number' && d.n > 0) { abierto = true; fallos = 0; pintar(d.n); if (bc) bc.postMessage({ t: 'n', n: d.n }); }
    };
    w.onopen = function () { clearInterval(ping); ping = setInterval(function () { try { if (w.readyState === 1) w.send('ping'); } catch (e) {} }, 50000); };
    w.onclose = function () { if (ws !== w) return; ws = null; clearInterval(ping); if (!abierto) fallo(); else { abierto = false; reintentar(3000); } };
  }
  function fallo() { if (++fallos >= 3) return parar(); reintentar(Math.min(60000, 5000 * Math.pow(3, fallos - 1))); }
  function reintentar(ms) { clearTimeout(timer); timer = setTimeout(function () { if (!dormido) conectar(); }, ms); }
  // Si nadie mira la web (todas las pestañas ocultas) durante 5 minutos, se cierra la conexión; vuelve al mirar.
  function vigilar() {
    if (!lider || parado) return;
    var ahora = Date.now(), mirando = visible() || ahora - vistoPar < 90000;
    if (mirando) { vistoPar = visible() ? ahora : vistoPar; if (dormido) { dormido = false; conectar(); } else if (!ws) conectar(); desde = ahora; }
    else if (!dormido && ahora - desde > 300000) { dormido = true; cerrar(); }
  }
  var desde = Date.now();
  if (bc) bc.onmessage = function (e) {
    var m = e.data || {};
    if (m.t === 'v') { vistoPar = Date.now(); if (lider) vigilar(); }
    else if (m.t === 'q') { if (lider && n && !dormido) bc.postMessage({ t: 'n', n: n }); }
    else if (m.t === 'n' && !lider && typeof m.n === 'number' && !parado) pintar(m.n);
    else if (m.t === 'off' && !lider) { parado = true; quitar(); }
  };
  document.addEventListener('visibilitychange', function () {
    if (visible()) { vistoPar = Date.now(); if (lider) vigilar(); else if (bc) bc.postMessage({ t: 'v' }); }
  });
  setInterval(function () { if (lider) vigilar(); else if (bc && visible()) bc.postMessage({ t: 'v' }); }, 30000);
  function serLider() { lider = true; parado = false; vistoPar = Date.now(); desde = Date.now(); conectar(); }
  if (bc && navigator.locks && navigator.locks.request) {
    bc.postMessage({ t: 'q' });
    navigator.locks.request('activos-turno', function () { serLider(); return new Promise(function () {}); });
  } else serLider();
})();
