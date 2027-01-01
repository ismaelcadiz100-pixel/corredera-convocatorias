// Google Apps Script del boletín de Corredera de Convocatorias. Se pega UNA vez en script.google.com con la cuenta de Gmail que enviará los correos.
// Implementar > Nueva implementación > Aplicación web > Ejecutar como: Yo > Quién tiene acceso: Cualquier usuario.
// Propiedades del script: CLAVE = una contraseña larga inventada (la misma que el secreto CORREO_CLAVE de GitHub).
// Solo GitHub Actions (que conoce la clave) puede pedirle que envíe; sin la clave correcta no hace nada.
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return salida({ ok: false, error: 'datos' }); }
  var clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!clave || d.clave !== clave) return salida({ ok: false, error: 'clave' });
  if (d.accion === 'cuota') return salida({ ok: true, restante: MailApp.getRemainingDailyQuota() });
  var res = [], lista = d.mensajes || [];
  for (var i = 0; i < lista.length && i < 50; i++) {
    var m = lista[i];
    try {
      if (MailApp.getRemainingDailyQuota() < 1) { res.push(false); continue; }
      MailApp.sendEmail({ to: m.para, subject: m.asunto, body: m.texto, htmlBody: m.html, name: 'Corredera de Convocatorias' });
      res.push(true);
    } catch (err) { res.push(false); }
  }
  return salida({ ok: true, enviados: res, restante: MailApp.getRemainingDailyQuota() });
}
function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
