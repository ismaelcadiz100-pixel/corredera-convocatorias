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
  var P=[['Mini PC NiPoGi AK1PLUS (Windows 11 Pro, 12 GB, 256 GB)','https://amzn.to/4h0hxoW'],['Tarjeta microSD Netac de 128 GB','https://amzn.to/49INyy2'],['Reloj de pared con cámara YCCNIU CYC30','https://www.amazon.es/dp/B0HJZH3QYP?tag=k206-21'],['Reloj con cámara HopeGem W5000','https://www.amazon.es/dp/B0CNBZQFSL?tag=k206-21'],['Despertador digital con cámara WiFi NexusGuard','https://www.amazon.es/dp/B0HQ4R761F?tag=k206-21'],['Minicámara WiFi Yadayuki (no detecta humo)','https://www.amazon.es/dp/B0HNNP7HR7?tag=k206-21'],['Gafas de sol con cámara Nisanuki','https://www.amazon.es/dp/B0HQZW43BH?tag=k206-21'],['Minicámara pokurui con batería externa','https://www.amazon.es/dp/B0H7XGV1BY?tag=k206-21'],['Móvil Blackview Wave 10 (Android 16)','https://link.amazon/B0e3K285d'],['Portátil DIAKUOE de 15,6 pulgadas','https://link.amazon/B0cOcZrRj'],['Calvin Klein Eternity para hombre','https://link.amazon/B01bz4yjL'],['Calvin Klein Eternity para mujer','https://link.amazon/B06ieB6b7'],['Rastreador Qoosea para mascotas y objetos (sin suscripción)','https://amzn.to/4k0y12w'],['Kit de disfraz de agente de seguridad (Neuytiky)','https://amzn.to/4uxRuev'],['Cinta adhesiva de doble cara transparente (6 m)','https://amzn.to/4unck05']];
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
    {k:'Oposiciones',t:'Calculadoras y material de examen',d:'Calculadoras, bolígrafos y todo lo permitido para el día del examen. Comprueba antes las bases de tu convocatoria.',u:amz('calculadora científica'),b:'Ver calculadoras'},
    {k:'Estudio',t:'Lámparas y accesorios de escritorio',d:'Una buena luz para estudiar o teletrabajar.',u:amz('lámpara escritorio led'),b:'Ver lámparas'},
    {k:'Estudio',t:'Auriculares con micrófono',d:'Para entrevistas y pruebas por videollamada.',u:amz('auriculares con micrófono'),b:'Ver auriculares'},
    {k:'Estudio',t:'Lectores Kindle',d:'Lleva tus temarios y libros en un solo dispositivo.',u:amz('kindle'),b:'Ver Kindle'},
    {k:'Empleo',t:'Libros para mejorar tu currículum',d:'Guías para redactar un buen CV y buscar trabajo.',u:amz('curriculum vitae libro'),b:'Ver libros'},
    {k:'Estudio',t:'Técnicas de estudio y memoria',d:'Libros para estudiar mejor y retener más.',u:amz('técnicas de estudio libro'),b:'Ver libros'},
    {k:'Oposiciones',t:'Constitución y leyes básicas',d:'Códigos básicos para tus oposiciones.',u:amz('código básico constitución'),b:'Ver códigos'},
    {k:'Idiomas',t:'Diccionarios y gramática',d:'Material para reforzar idiomas y acreditar tu nivel.',u:amz('gramática inglesa libro'),b:'Ver libros'},
    {k:'Autónomos',t:'Finanzas personales y contabilidad',d:'Entiende tus cuentas y tus ayudas.',u:amz('finanzas personales libro'),b:'Ver libros'},
    {k:'Estudio',t:'Mochilas y portátiles de estudio',d:'Material para llevar tus apuntes a todas partes.',u:amz('mochila portátil'),b:'Ver mochilas'},
    {k:'Recomendado',t:'Rastreador Qoosea para mascotas y objetos',d:'Rastreador sin suscripción para llaves, equipaje o mascotas.',u:'https://amzn.to/4k0y12w',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Cinta adhesiva de doble cara',d:'Cinta transparente de doble cara (6 m) para el hogar o la oficina.',u:'https://amzn.to/4unck05',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Kit de disfraz de agente de seguridad',d:'Accesorios de disfraz para fiestas y carnaval.',u:'https://amzn.to/4uxRuev',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Mini PC NiPoGi AK1PLUS',d:'Mini ordenador con Windows 11 Pro, 12 GB de RAM y 256 GB de SSD.',u:'https://amzn.to/4h0hxoW',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Reloj de pared con cámara oculta YCCNIU CYC30',d:'Vídeo Full HD 1080p a 30 fps, detección de movimiento, grabación en bucle en microSD (hasta 128 GB, no incluida), batería de 1000 mAh con hasta 10 h de grabación y sin necesidad de WiFi ni app. Úsala solo en tu propio espacio y respetando la privacidad de los demás.',u:'https://www.amazon.es/dp/B0HJZH3QYP?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Reloj con cámara HopeGem W5000 (1080p, 32 GB)',d:'Grabación de vídeo y audio en 1080p, memoria de 32 GB incorporada y encendido con pulsación larga del botón. Úsala solo en tu propio espacio y respetando la privacidad de los demás.',u:'https://www.amazon.es/dp/B0CNBZQFSL?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Despertador digital con cámara WiFi NexusGuard',d:'Cámara Full HD con visión nocturna infrarroja, aviso por movimiento en la app Tuya Smart, batería recargable y grabación en bucle en microSD (hasta 128 GB). Úsala solo en tu propio espacio y respetando la privacidad de los demás.',u:'https://www.amazon.es/dp/B0HQ4R761F?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Minicámara WiFi Yadayuki con forma de detector de humo',d:'Vídeo Full HD 1080p a 30 fps con visión a distancia desde el móvil, visión nocturna infrarroja, aviso por movimiento y grabación en bucle en microSD (hasta 128 GB, no incluida). Ojo: no detecta humo, es solo una cámara.',u:'https://www.amazon.es/dp/B0HNNP7HR7?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Gafas de sol con cámara Nisanuki (1080p, 32 GB)',d:'Lentes polarizadas con protección UV400, vídeo Full HD y fotos, grabación en bucle, tarjeta microSD de 32 GB incluida (ampliable a 256 GB según la ficha) y hasta 75 minutos de grabación continua.',u:'https://www.amazon.es/dp/B0HQZW43BH?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Minicámara pokurui con batería externa de 5000 mAh',d:'Vídeo Full HD 1080p a 30 fps, visión nocturna infrarroja, grabación en bucle en microSD (hasta 128 GB) y más de 17 horas de autonomía.',u:'https://www.amazon.es/dp/B0H7XGV1BY?tag=k206-21',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Móvil Blackview Wave 10 (Android 16)',d:'Pantalla de 6,88" a 120 Hz, 256 GB de almacenamiento, 8 GB de RAM (ampliables con 24 GB virtuales), batería de 5000 mAh, doble SIM y 4G.',u:'https://link.amazon/B0e3K285d',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Portátil DIAKUOE de 15,6 pulgadas',d:'Pantalla Full HD de 15,6", Core i5, 16 GB de RAM, 512 GB de SSD, Windows 11 y teclado retroiluminado con teclado numérico.',u:'https://link.amazon/B0cOcZrRj',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Calvin Klein Eternity para hombre',d:'Eau de parfum de 100 ml, fragancia fougère amaderada con salvia, geranio y vetiver.',u:'https://link.amazon/B01bz4yjL',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Calvin Klein Eternity para mujer',d:'Eau de parfum de 100 ml, fragancia floral y especiada con bergamota, lirio blanco y rosa blanca.',u:'https://link.amazon/B06ieB6b7',b:'Ver en Amazon'},
    {k:'Recomendado',t:'Tarjeta microSD Netac de 128 GB',d:'Almacenamiento extra para móvil, cámara o tableta.',u:'https://amzn.to/49INyy2',b:'Ver en Amazon'}
  ];
  // Orden: contenido útil para quien busca empleo, becas u oposiciones, con un producto recomendado cada tres anuncios y sin cámaras seguidas.
  (function(){
    var orden=['Portátil','Eternity para hombre','Despertador','Móvil','Eternity para mujer','Gafas','Reloj de pared','Mini PC','Rastreador','Minicámara pokurui','Reloj con cámara','Tarjeta microSD','Minicámara WiFi','Cinta','Kit de disfraz'];
    var R=A.filter(function(x){return x.k!=='Recomendado'}),S=A.filter(function(x){return x.k==='Recomendado'});
    function pos(x){for(var i=0;i<orden.length;i++)if(x.t.indexOf(orden[i])>-1)return i;return 99}
    S.sort(function(a,b){return pos(a)-pos(b)});
    var out=[],i=0,j=0;
    while(i<R.length||j<S.length){for(var k=0;k<2&&i<R.length;k++)out.push(R[i++]);if(j<S.length)out.push(S[j++])}
    A=out;
  })();
  var n=Math.floor(Math.random()*A.length);
  function ad(){var x=A[n++%A.length];
    return '<aside class="ad" aria-label="Publicidad"><span class="ad-e">Publicidad · '+e(x.k)+'</span><a class="ad-a" href="'+e(x.u)+'" target="_blank" rel="sponsored noopener nofollow"><b>'+e(x.t)+'</b><span>'+e(x.d)+'</span><i class="ad-b">'+e(x.b)+' ›</i></a></aside>'}
  function fijos(){
    document.querySelectorAll('.ads').forEach(function(o){if(!o.dataset.ok){o.dataset.ok=1;o.innerHTML=ad()+ad()}});
    var cnt=document.getElementById('cnt');
    if(!cnt&&!document.getElementById('ad-top')){var tb=document.querySelector('main .tabs');if(tb){var d2=document.createElement('div');d2.id='ad-top';d2.className='ads';d2.dataset.ok=1;d2.innerHTML=ad();tb.after(d2)}}
    var f=document.querySelector('footer');
    if(f&&!document.getElementById('ad-pie')){var p=document.createElement('div');p.id='ad-pie';p.className='ads';p.dataset.ok=1;p.innerHTML=ad()+ad();f.parentNode.insertBefore(p,f)}
    if(!document.getElementById('ad-mid')){
      var hs=[].filter.call(document.querySelectorAll('main > h2, main > section.info'),function(x){return x.id!=='recursos'}),pr=!!document.getElementById('lista');
      hs.slice(pr?0:1,pr?6:8).forEach(function(h,i){if(!pr||i%2===0){var m=document.createElement('div');m.className='ads';m.dataset.ok=1;m.innerHTML=ad();h.parentNode.insertBefore(m,h)}});
      var mk=document.createElement('span');mk.id='ad-mid';mk.hidden=true;document.body.appendChild(mk)}
    var r=document.getElementById('recursos');
    if(r&&!document.getElementById('ad-rec')){var q=document.createElement('div');q.id='ad-rec';q.className='ads';q.dataset.ok=1;q.innerHTML=ad();r.parentNode.insertBefore(q,r.nextSibling)}
  }
  var L=document.getElementById('lista'),busy=false;
  function enLista(){
    if(!L||busy)return;busy=true;
    try{
      L.querySelectorAll(':scope>.ad').forEach(function(a){a.remove()});
      var it=L.querySelectorAll(':scope>.item:not(.hueco)'),k=0;
      for(var i=2;i<it.length;i+=5){var t=document.createElement('div');t.className='ad-fila';t.innerHTML=(k%2&&k>1?ad()+ad():ad());it[i].after(t);if(++k>=24)break}
    }finally{busy=false}
  }
  fijos();
  if(L&&window.MutationObserver){var tm=0;new MutationObserver(function(m){
    if(busy)return;if(m.every(function(x){return [].every.call(x.addedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})&&[].every.call(x.removedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})}))return;
    clearTimeout(tm);tm=setTimeout(enLista,60)}).observe(L,{childList:true});enLista()}
})();
