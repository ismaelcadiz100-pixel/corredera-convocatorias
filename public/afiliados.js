// Recursos recomendados con enlaces de afiliado. Se muestra solo si hay algún identificador en config.js.
(function(){
  var c=window.CONFIG||{},tag=c.AMAZON_TAG||'',enl=c.AFILIADOS_EXTRA||[];
  var sec=document.getElementById('recursos');if(!sec||(!tag&&!enl.length))return;
  var P=[];
  function pinta(){
  var amz=function(q){return 'https://www.amazon.es/s?k='+encodeURIComponent(q)+'&tag='+encodeURIComponent(tag)};
  var G=[
    ['Oposiciones',[['Temarios y libros de oposiciones','temario oposiciones'],['Libros de test de oposiciones','test oposiciones'],['Tests psicotécnicos','psicotécnicos oposiciones'],['Constitución y leyes (Código básico)','código básico constitución']]],
    ['Empleo',[['Cómo preparar la entrevista de trabajo','entrevista de trabajo libro'],['Hacer un buen currículum','curriculum vitae libro'],['Auriculares con micro para entrevistas online','auriculares con micrófono']]],
    ['Becas y estudios',[['Aprender inglés (B1, B2, C1)','preparación inglés B2'],['Técnicas de estudio','técnicas de estudio libro'],['Material de estudio y papelería','material de estudio']]],
    ['Ayudas y emprendimiento',[['Guías para autónomos','guía autónomos libro'],['Contabilidad y finanzas personales','finanzas personales libro']]]
  ];
  var e=function(s){return String(s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
  var h='<h2>Recursos para prepararte</h2><p class="aviso-af">Son enlaces de afiliado: si compras a través de ellos recibimos una pequeña comisión, sin coste extra para ti. No condiciona qué convocatorias mostramos.</p>';
  enl.forEach(function(x){if(/^https:\/\//.test(x.url))h+='<p><a href="'+e(x.url)+'" target="_blank" rel="sponsored noopener nofollow"><b>'+e(x.titulo)+'</b></a> — '+e(x.texto||'')+'</p>'});
  if(tag)G.forEach(function(g){h+='<h3>'+e(g[0])+'</h3><nav class="nav" aria-label="'+e(g[0])+'">'+g[1].map(function(i){return '<a href="'+e(amz(i[1]))+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>'});
  if(tag)h+='<h3>Otros productos recomendados</h3><nav class="nav" aria-label="Otros productos">'+P.map(function(i){return '<a href="'+e(i[1])+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>';
  if(tag){var M=[['Prueba gratuita de Amazon Prime','https://www.amazon.es/pruebaprime'],['Amazon Prime para estudiantes','https://www.amazon.es/joinstudent'],['Prueba gratuita de Prime Video','https://www.primevideo.com/'],['Prueba gratuita de Amazon Music Unlimited','https://www.amazon.es/gp/dmusic/promotions/AmazonMusicUnlimited'],['Prueba gratuita de Kindle Unlimited','https://www.amazon.es/kindleunlimited'],['Prueba gratuita de Audible (audiolibros)','https://www.amazon.es/hz/audible/mlp/mdp/discovery?actionCode=AMSTM1450129210001']];
    h+='<h3>Membresías con prueba gratuita</h3><nav class="nav" aria-label="Membresías">'+M.map(function(i){return '<a href="'+e(i[1]+(i[1].indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(tag))+'" target="_blank" rel="sponsored noopener nofollow">'+e(i[0])+'</a>'}).join('')+'</nav>'}
  h+='<p><a href="/recomendados">Ver todos los productos recomendados ›</a></p>';
  h+='<p><small>Como afiliado de Amazon, obtenemos ingresos por las compras adscritas que cumplen los requisitos aplicables.</small></p>';
  sec.innerHTML=h;sec.hidden=false;
  }
  pinta();
  fetch('/productos.json').then(function(r){return r.json()}).then(function(l){P=l.filter(function(x){return x.k==='Recomendado'}).map(function(x){return [x.t,x.u]});if(P.length)pinta()}).catch(function(){});
})();


// Bloques de publicidad (afiliados Amazon) repartidos por la página. Siempre marcados como «Publicidad».
(function(){
  var c=window.CONFIG||{},tag=c.AMAZON_TAG||'';if(!tag)return;
  var e=function(s){return String(s).replace(/[&<>"]/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]})};
  var amz=function(q){return 'https://www.amazon.es/s?k='+encodeURIComponent(q)+'&tag='+encodeURIComponent(tag)};
  var tg=function(u){return /[?&]tag=/.test(u)?u:u+(u.indexOf('?')<0?'?':'&')+'tag='+encodeURIComponent(tag)};

  if(!document.getElementById('ad-estilo')){var st=document.createElement('style');st.id='ad-estilo';st.textContent=
   '.ad{position:relative;overflow:hidden;border:1px solid var(--bd,#e3e7ee);border-radius:14px;background:linear-gradient(135deg,var(--card,#fff),color-mix(in srgb,var(--ac,#0b6bcb) 7%,var(--card,#fff)))}'+
   '.ad::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:linear-gradient(180deg,var(--ac,#0b6bcb),color-mix(in srgb,var(--ac,#0b6bcb) 35%,#fff),var(--ac,#0b6bcb));background-size:100% 300%}'+
   '.ad-e{padding-left:18px}'+
   '.ad-a{display:grid;grid-template-columns:46px 1fr;column-gap:12px;row-gap:4px;align-items:start;padding:4px 14px 14px 18px}'+
   '.ad-a>b,.ad-a>span:not(.ad-i),.ad-a>i{grid-column:2}'+
   '.ad-i{grid-column:1;grid-row:1/4;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:23px;background:color-mix(in srgb,var(--ac,#0b6bcb) 13%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac,#0b6bcb) 25%,transparent)}'+
   '.ad-a b{font-size:1.05rem;line-height:1.25}'+
   '.ad-b{justify-self:start;font-style:normal;font-weight:600;font-size:.92rem;padding:8px 16px;border-radius:999px;border:1.5px solid var(--ac,#0b6bcb);color:var(--ac,#0b6bcb);margin-top:4px}'+
   '.ad-a:focus-visible{outline:3px solid var(--ac,#0b6bcb);outline-offset:2px;border-radius:12px}'+
   '@media(min-width:760px){.ad-a{grid-template-columns:54px 1fr}.ad-i{width:54px;height:54px;font-size:27px}}'+
   '@media(prefers-reduced-motion:no-preference){.ad{animation:ad-in .55s cubic-bezier(.2,.7,.2,1) both;transition:transform .25s ease,box-shadow .25s ease}.ad:hover{transform:translateY(-3px);box-shadow:0 10px 26px rgba(0,0,0,.14)}.ad::before{animation:ad-sheen 7s ease-in-out infinite alternate}.ad-i{transition:transform .3s ease}.ad:hover .ad-i{transform:scale(1.08) rotate(-4deg)}.ad-b{transition:background .2s ease,transform .2s ease}.ad-a:hover .ad-b{background:color-mix(in srgb,var(--ac,#0b6bcb) 14%,transparent);transform:translateX(2px)}@keyframes ad-in{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}@keyframes ad-sheen{from{background-position:0 0}to{background-position:0 100%}}}';
   document.head.appendChild(st)}
  var ICO={'Oposiciones':'🏛️','Empleo':'💼','Estudio':'✏️','Idiomas':'🌍','Autónomos':'🧾','Amazon Prime':'📦','Estudiantes':'🎓','Audiolibros':'🎧','Lectura':'📖','Series y películas':'🎬','Música':'🎵','Recomendado':'🛍️'};
  function ico(k){return '<span class="ad-i" aria-hidden="true">'+(ICO[k]||'⭐')+'</span>'}
  var A=[],n=0;
  // Orden: dos anuncios útiles para quien busca empleo, becas u oposiciones por cada producto, y productos del mismo grupo (p. ej. cámaras) nunca seguidos.
  function ordena(l){
    var R=[],S=[];l.forEach(function(x){(x.k==='Recomendado'?S:R).push(x)});
    var out=[],i=0,prev='';
    while(i<R.length||S.length){
      for(var k=0;k<2&&i<R.length;k++)out.push(R[i++]);
      if(S.length){var j=0;if(prev)for(var q=0;q<S.length;q++)if(!S[q].g||S[q].g!==prev){j=q;break}
        var x=S.splice(j,1)[0];prev=x.g||'';out.push(x)}
    }
    return out}
  function cargar(l){
    A=ordena(l.map(function(x){return {k:x.k,t:x.t,d:x.d,b:x.b,g:x.g,w:x.w,fijo:x.fijo,u:x.q?amz(x.q):tg(x.u),id:x.id}}));
    n=Math.floor(Math.random()*A.length);
    window.ANUNCIOS=A;arranca()}
  function arranca(){
  // Anuncio al azar en cada visita o recarga, con preferencia por los que encajan con la sección y la convocatoria de al lado (los que ya salieron pesan menos). No se sigue ni se guarda nada del visitante.
  var TEMAS=[[/oposici|temario|examen|tribunal|auxiliar|administrativ|cuerpo|plazas?|opositor|celador|bombero|polic/,['Oposiciones','Estudio']],
    [/empleo|trabajo|contrat|bolsa|vacante|técnic|puesto|oferta|personal|laboral|peón|limpieza|docente/,['Empleo','Estudio']],
    [/beca|estudi|universit|máster|master|formaci|curso|erasmus|alumn|matrícula|doctor/,['Estudio','Estudiantes','Idiomas','Lectura','Audiolibros']],
    [/ayuda|subvenci|autónom|autonom|emprend|pyme|empresa|comercio|negocio|cooperativa/,['Autónomos','Empleo']],
    [/idioma|inglés|ingles|euskera|catal[aà]n|gallego|valenciano|lengua/,['Idiomas']]];
  var usos={},paso=0,ant='';
  function punt(x,tx){var s=0;TEMAS.forEach(function(r){if(r[0].test(tx)&&r[1].indexOf(x.k)>-1)s+=2});if(x.w&&new RegExp(x.w).test(tx))s+=1;return s}
  function elige(ctx){
    var tx=(ctx||'').toLowerCase(),prod=(paso++%3===2),best=null,bs=-1;
    A.forEach(function(x){
      if(prod!==(x.k==='Recomendado'))return;
      if(x.g&&x.g===ant)return;
      var s=punt(x,tx)*2+Math.random()*8-(usos[x.u]||0)*12;
      if(s>bs){bs=s;best=x}});
    if(!best)best=A[n++%A.length];
    usos[best.u]=(usos[best.u]||0)+1;ant=best.g||'';return best}
  var NAD=0;
  function ad(ctx){var x=elige(ctx);
    return '<aside class="ad" aria-label="Publicidad '+(++NAD)+'"><span class="ad-e">Publicidad · '+e(x.k)+'</span><a class="ad-a" href="'+e(x.u)+'" target="_blank" rel="sponsored noopener nofollow">'+ico(x.k)+'<b>'+e(x.t)+'</b><span>'+e(x.d)+'</span><i class="ad-b">'+e(x.b)+' ›</i></a></aside>'}
  function adFijo(x){return '<aside class="ad" aria-label="Publicidad '+(++NAD)+'"><span class="ad-e">Publicidad · '+e(x.k)+'</span><a class="ad-a" href="'+e(x.u)+'" target="_blank" rel="sponsored noopener nofollow">'+ico(x.k)+'<b>'+e(x.t)+'</b><span>'+e(x.d)+'</span><i class="ad-b">'+e(x.b)+' ›</i></a></aside>'}
  var SEC=location.pathname.replace(/[\/-]+/g,' ');
  function fijos(){
    var h1=document.querySelector('h1'),CX=SEC+' '+(h1?h1.textContent:'');
    var tn=document.getElementById('tienda');if(tn&&!tn.dataset.ok){tn.dataset.ok=1;var z=n,pos=0,ce=function(){var h='';for(var i=0;i<24&&pos<A.length;i++,pos++){h+='<div class="ad-uno">'+adFijo(A[pos])+(A[pos].id?'<a class="ficha" href="/p/'+e(A[pos].id)+'">Ver ficha</a>':'')+'</div>'}tn.insertAdjacentHTML('beforeend',h)};ce();
      if(window.IntersectionObserver){var sn=document.createElement('div');tn.after(sn);var io=new IntersectionObserver(function(r){if(r[0].isIntersecting){if(pos>=A.length){io.disconnect();return}ce()}},{rootMargin:'600px'});io.observe(sn)}else{while(pos<A.length)ce()}}
    document.querySelectorAll('.ads').forEach(function(o){if(!o.dataset.ok){o.dataset.ok=1;o.innerHTML=ad(CX)+ad(CX)}});
    var cnt=document.getElementById('cnt');
    if(!cnt&&!document.getElementById('ad-top')){var tb=document.querySelector('main .tabs');if(tb){var d2=document.createElement('div');d2.id='ad-top';d2.className='ads';d2.dataset.ok=1;d2.innerHTML=ad(CX);tb.after(d2)}}
    var f=document.querySelector('footer');
    if(f&&!document.getElementById('ad-subs')){var sb=document.createElement('div');sb.id='ad-subs';sb.className='ads';sb.dataset.ok=1;sb.innerHTML=A.filter(function(x){return x.fijo}).map(adFijo).join('');f.parentNode.insertBefore(sb,f)}
    if(f&&!document.getElementById('ad-pie')){var p=document.createElement('div');p.id='ad-pie';p.className='ads';p.dataset.ok=1;p.innerHTML=ad(CX)+ad(CX)+ad(CX)+ad(CX);f.parentNode.insertBefore(p,f)}
    if(!document.getElementById('ad-mid')){
      var hs=[].filter.call(document.querySelectorAll('main > h2, main > section.info'),function(x){return x.id!=='recursos'}),pr=!!document.getElementById('lista');
      hs.slice(pr?0:1,pr?6:8).forEach(function(h,i){if(!pr||i%2===0){var m=document.createElement('div');m.className='ads';m.dataset.ok=1;m.innerHTML=ad(CX);h.parentNode.insertBefore(m,h)}});
      var mk=document.createElement('span');mk.id='ad-mid';mk.hidden=true;document.body.appendChild(mk)}
    var r=document.getElementById('recursos');
    if(r&&!document.getElementById('ad-rec')){var q=document.createElement('div');q.id='ad-rec';q.className='ads';q.dataset.ok=1;q.innerHTML=ad(CX);r.parentNode.insertBefore(q,r.nextSibling)}
  }
  var L=document.getElementById('lista'),busy=false;
  function enLista(){
    if(!L||busy)return;busy=true;
    try{
      L.querySelectorAll(':scope>.ad').forEach(function(a){a.remove()});usos={};paso=0;ant='';
      var it=L.querySelectorAll(':scope>.item:not(.hueco)'),k=0;
      for(var i=2;i<it.length;i+=5){var t=document.createElement('div');t.className='ad-fila';var cx=SEC+' '+(it[i].textContent||'').slice(0,300);t.innerHTML=(k%2&&k>1?ad(cx)+ad(cx):ad(cx));it[i].after(t);if(++k>=40)break}
    }finally{busy=false}
  }
  fijos();
  // Rotación: cada pocos segundos un anuncio cambia por otro distinto. Se pausa con la pestaña oculta, con el ratón o el foco encima y para quien reduce el movimiento.
  var RM=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');
  setInterval(function(){
    if(document.hidden||(RM&&RM.matches))return;
    var l=[].filter.call(document.querySelectorAll('aside.ad'),function(x){return !x.closest('#ad-subs,#tienda,.ad-uno')&&!x.matches(':hover')&&!x.contains(document.activeElement)});
    if(!l.length)return;
    var o=l[Math.floor(Math.random()*l.length)],it=o.closest('.ad-fila,.ads'),pv=it&&it.previousElementSibling;
    var d=document.createElement('div');d.innerHTML=ad(SEC+' '+(pv?(pv.textContent||'').slice(0,300):''));o.replaceWith(d.firstChild)
  },9000);
  if(L&&window.MutationObserver){var tm=0;new MutationObserver(function(m){
    if(busy)return;if(m.every(function(x){return [].every.call(x.addedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})&&[].every.call(x.removedNodes,function(nn){return nn.classList&&nn.classList.contains('ad-fila')})}))return;
    clearTimeout(tm);tm=setTimeout(enLista,60)}).observe(L,{childList:true});enLista()}
  }
  fetch('/productos.json').then(function(r){return r.json()}).then(cargar).catch(function(){});
})();
