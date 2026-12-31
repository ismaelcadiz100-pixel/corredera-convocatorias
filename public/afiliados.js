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
  var P=[['Mini PC NiPoGi AK1PLUS (Windows 11 Pro, 12 GB, 256 GB)','https://amzn.to/4h0hxoW'],['Tarjeta microSD Netac de 128 GB','https://amzn.to/49INyy2'],['Rastreador Qoosea para mascotas y objetos (sin suscripción)','https://amzn.to/4k0y12w'],['Kit de disfraz de agente de seguridad (Neuytiky)','https://amzn.to/4uxRuev'],['Cinta adhesiva de doble cara transparente (6 m)','https://amzn.to/4unck05']];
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


// Bloques de publicidad (afiliados Amazon) repartidos por la página. Siempre marcados como «Publicidad».
(function(){
  var c=window.CONFIG||{},tag=c.AMAZON_TAG||'';if(!tag)return;
  var e=function(s){return String(s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
  var amz=function(q){return 'https://www.amazon.es/s?k='+encodeURIComponent(q)+'&tag='+encodeURIComponent(tag)};
  var tg=function(u){return u+(u.indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(tag)};
  var A=[
    {k:'Amazon Prime',t:'Prueba Amazon Prime gratis',d:'Envíos rápidos, Prime Video y más durante el periodo de prueba.',u:tg('https://www.amazon.es/pruebaprime'),b:'Probar gratis'},
    {k:'Estudiantes',t:'Prime para estudiantes',d:'Consulta las condiciones y la prueba disponibles para estudiantes.',u:tg('https://www.amazon.es/joinstudent'),b:'Ver oferta'},
    {k:'Audiolibros',t:'Audible: audiolibros y podcasts',d:'Escucha audiolibros mientras vas de camino. Consulta la prueba disponible.',u:tg('https://www.amazon.es/hz/audible/mlp/mdp/discovery?actionCode=AMSTM1450129210001'),b:'Ver Audible'},
    {k:'Lectura',t:'Kindle Unlimited',d:'Miles de libros digitales para leer en Kindle. Consulta la prueba disponible.',u:tg('https://www.amazon.es/kindleunlimited'),b:'Ver Kindle Unlimited'},
    {k:'Series y películas',t:'Prime Video',d:'Series y películas incluidas con Prime. Consulta la prueba disponible.',u:tg('https://www.primevideo.com/'),b:'Ver Prime Video'},
    {k:'Música',t:'Amazon Music Unlimited',d:'Música sin anuncios para concentrarte. Consulta la prueba disponible.',u:tg('https://www.amazon.es/gp/dmusic/promotions/AmazonMusicUnlimited'),b:'Ver Music Unlimited'},
    {k:'Oposiciones',t:'Temarios y libros de oposiciones',d:'Encuentra el temario de tu oposición en Amazon.',u:amz('temario oposiciones'),b:'Buscar temarios'},
    {k:'Oposiciones',t:'Libros de test y psicotécnicos',d:'Practica con tests antes del examen.',u:amz('test oposiciones'),b:'Buscar tests'},
    {k:'Empleo',t:'Prepara tu entrevista de trabajo',d:'Libros para afrontar entrevistas y mejorar tu currículum.',u:amz('entrevista de trabajo libro'),b:'Ver libros'},
    {k:'Idiomas',t:'Prepara inglés B1, B2 o C1',d:'Material para acreditar tu nivel de inglés.',u:amz('preparación inglés B2'),b:'Ver material'},
    {k:'Estudio',t:'Material de estudio y papelería',d:'Cuadernos, subrayadores y todo para tu preparación.',u:amz('material de estudio'),b:'Ver material'},
    {k:'Autónomos',t:'Guías para autónomos y emprendedores',d:'Aprende a gestionar tu actividad y tus ayudas.',u:amz('guía autónomos libro'),b:'Ver guías'},
    {k:'Recomendado',t:'Mini PC NiPoGi AK1PLUS',d:'Mini ordenador con Windows 11 Pro, 12 GB de RAM y 256 GB de SSD.',u:'https://amzn.to/4h0hxoW',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Tarjeta microSD Netac de 128 GB',d:'Almacenamiento extra para móvil, cámara o tableta.',u:'https://amzn.to/49INyy2',b:'Ver en Amazon'}
  ];
  var n=Math.floor(Math.random()*A.length);
  function ad(){var x=A[n++%A.length];
    return '<aside class="ad" aria-label="Publicidad"><span class="ad-e">Publicidad · '+e(x.k)+'</span><a class="ad-a" href="'+e(x.u)+'" target="_blank" rel="sponsored noopener nofollow"><b>'+e(x.t)+'</b><span>'+e(x.d)+'</span><i class="ad-b">'+e(x.b)+' ›</i></a></aside>'}
  function fijos(){
    document.querySelectorAll('.ads').forEach(function(o){if(!o.dataset.ok){o.dataset.ok=1;o.innerHTML=ad()+ad()}});
    var cnt=document.getElementById('cnt');
    if(cnt&&!document.getElementById('ad-top')){var d=document.createElement('div');d.id='ad-top';d.className='ads';d.dataset.ok=1;d.innerHTML=ad();cnt.parentNode.parentNode.insertBefore(d,cnt.parentNode)}
    if(!cnt&&!document.getElementById('ad-top')){var tb=document.querySelector('main .tabs');if(tb){var d2=document.createElement('div');d2.id='ad-top';d2.className='ads';d2.dataset.ok=1;d2.innerHTML=ad();tb.after(d2)}}
    var f=document.querySelector('footer');
    if(f&&!document.getElementById('ad-pie')){var p=document.createElement('div');p.id='ad-pie';p.className='ads';p.dataset.ok=1;p.innerHTML=ad()+ad();f.parentNode.insertBefore(p,f)}
    var r=document.getElementById('recursos');
    if(r&&!document.getElementById('ad-rec')){var q=document.createElement('div');q.id='ad-rec';q.className='ads';q.dataset.ok=1;q.innerHTML=ad();r.parentNode.insertBefore(q,r.nextSibling)}
  }
  var L=document.getElementById('lista'),busy=false;
  function enLista(){
    if(!L||busy)return;busy=true;
    try{
      L.querySelectorAll(':scope>.ad').forEach(function(a){a.remove()});
      var it=L.querySelectorAll(':scope>.item:not(.hueco)'),k=0;
      for(var i=7;i<it.length;i+=8){var t=document.createElement('div');t.className='ad-fila';t.innerHTML=ad();it[i].after(t);if(++k>=12)break}
    }finally{busy=false}
  }
  fijos();
  if(L&&window.MutationObserver){var tm=0;new MutationObserver(function(m){
    if(busy)return;if(m.every(function(x){return [].every.call(x.addedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})&&[].every.call(x.removedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})}))return;
    clearTimeout(tm);tm=setTimeout(enLista,60)}).observe(L,{childList:true});enLista()}
})();
