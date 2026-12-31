// Recursos recomendados con enlaces de afiliado. Se muestra solo si hay algún identificador en config.js.
(function(){
  var c=window.CONFIG||{},tag=c.AMAZON_TAG||'',enl=c.AFILIADOS_EXTRA||[];
  var sec=document.getElementById('recursos');if(!sec||(!tag&&!enl.length))return;
  var amz=function(q){return 'https://www.amazon.es/s?k='+encodeURIComponent(q)+'&tag='+encodeURIComponent(tag)};
  var G=[
    ['Oposiciones',[['Temarios y libros de oposiciones','temario oposiciones'],['Libros de test de oposiciones','test oposiciones'],['Tests psicotécnicos','psicotécnicos oposiciones'],['Constitución y leyes (Código básico)','código básico constitución']]],
    ['Empleo',[['Cómo preparar la entrevista de trabajo','entrevista de trabajo libro'],['Hacer un buen currículum','curriculum vitae libro'],['Auriculares con micro para entrevistas online','auriculares con micrófono']]],
    ['Becas y estudios',[['Aprender inglés (B1, B2, C1)','preparación inglés B2'],['Técnicas de estudio','técnicas de estudio libro'],['Material de estudio y papelería','material de estudio']]],
    ['Ayudas y emprendimiento',[['Guías para autónomos','guía autónomos libro'],['Contabilidad y finanzas personales','finanzas personales libro']]]
  ];
  var P=[['Mini PC NiPoGi','https://amzn.to/4h0hxoW'],['Tarjeta de memoria Netac','https://amzn.to/49INyy2'],['Rastreador Qoosea','https://amzn.to/4k0y12w'],['Accesorios de seguridad Neuytiky','https://amzn.to/4uxRuev'],['Cinta adhesiva transparente multiusos','https://amzn.to/4unck05']];
  var e=function(s){return String(s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
  var h='<h2>Recursos para prepararte</h2><p class="aviso-af">Son enlaces de afiliado: si compras a través de ellos recibimos una pequeña comisión, sin coste extra para ti. No condiciona qué convocatorias mostramos.</p>';
  enl.forEach(function(x){if(/^https:\/\//.test(x.url))h+='<p><a href="'+e(x.url)+'" target="_blank" rel="sponsored noopener nofollow"><b>'+e(x.titulo)+'</b></a> — '+e(x.texto||'')+'</p>'});
  if(tag)G.forEach(function(g){h+='<h3>'+e(g[0])+'</h3><nav class="nav" aria-label="'+e(g[0])+'">'+g[1].map(function(i){return '<a href="'+e(amz(i[1]))+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>'});
  if(tag)h+='<h3>Otros productos recomendados</h3><nav class="nav" aria-label="Otros productos">'+P.map(function(i){return '<a href="'+e(i[1])+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>';
  if(tag){var M=[['Prueba gratuita de Amazon Prime','https://www.amazon.es/pruebaprime'],['Amazon Prime para estudiantes','https://www.amazon.es/joinstudent'],['Prueba gratuita de Prime Video','https://www.primevideo.com/'],['Prueba gratuita de Amazon Music Unlimited','https://www.amazon.es/gp/dmusic/promotions/AmazonMusicUnlimited'],['Prueba gratuita de Kindle Unlimited','https://www.amazon.es/kindleunlimited'],['Prueba gratuita de Audible (audiolibros)','https://www.amazon.es/hz/audible/mlp/mdp/discovery?actionCode=AMSTM1450129210001']];
    h+='<h3>Membresías con prueba gratuita</h3><nav class="nav" aria-label="Membresías">'+M.map(function(i){return '<a href="'+e(i[1]+(i[1].indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(tag))+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>'}
  h+='<p><small>Como afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables.</small></p>';
  sec.innerHTML=h;sec.hidden=false;
})();
