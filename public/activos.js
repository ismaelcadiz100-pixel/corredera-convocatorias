// Contador de visitantes activos de TODA la web (portada, categorías, territorios, estadísticas, legal...).
// Cada pestaña a la vista avisa una vez por minuto con un id aleatorio anónimo (sin cookies ni IP). Si falla o hay tope diario, el contador se oculta.
(function () {
  if (window.__activos) return; window.__activos = 1;
  var sid = ''; try { sid = sessionStorage.getItem('act') || ''; } catch (e) {}
  if (!/^[a-z0-9]{8,24}$/.test(sid)) {
    var b = crypto.getRandomValues(new Uint8Array(12)); sid = ''; for (var i = 0; i < b.length; i++) sid += (b[i] % 36).toString(36);
    try { sessionStorage.setItem('act', sid); } catch (e) {}
  }
  var el = null, fallos = 0, parado = false, ultimo = 0, timer = 0;
  function pintar(n) {
    if (!el) {
      el = document.createElement('div'); el.id = 'activos'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'off');
      el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:5;background:rgba(20,30,50,.88);color:#fff;font:600 12px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;box-shadow:0 1px 6px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = '';
    var p = document.createElement('span'); p.style.cssText = 'color:#3ddc84;margin-right:6px'; p.textContent = '●'; el.appendChild(p);
    el.appendChild(document.createTextNode(n + (n === 1 ? ' activo ahora' : ' activos ahora')));
  }
  function parar() { parado = true; clearInterval(timer); if (el) { el.remove(); el = null; } }
  function aviso() {
    if (parado || document.visibilityState !== 'visible' || Date.now() - ultimo < 20000) return;
    ultimo = Date.now();
    fetch('/api/activos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ s: sid }), cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) { if (d && typeof d.n === 'number' && d.n > 0) { fallos = 0; pintar(d.n); } else parar(); })
      .catch(function () { if (++fallos >= 3) parar(); });
  }
  document.addEventListener('visibilitychange', aviso);
  timer = setInterval(aviso, 60000);
  aviso();
})();
