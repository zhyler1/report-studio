(function(){
  var KEY='rs-sint',ON=true,ready=false,cur=null,tm=[],raf=0;
  try{ON=sessionStorage.getItem(KEY)!=='0'}catch(e){}
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  var U='https://images.unsplash.com/photo-';
  var Q='?w=1600&q=70&fm=jpg&fit=crop&auto=format';
  var FOTO={ // fotos libres de Unsplash relacionadas con cada sección (se ven en blanco y negro de alto contraste)
    personal:U+'1691393768145-77a2a1dced67'+Q,
    nomina:U+'1625225233840-695456021cde'+Q,
    bienestar:U+'1679500649263-e1be61dc15c8'+Q,
    comunicacion:U+'1683550501451-bfce20cd195a'+Q,
    historias:U+'1768119997334-bc76e6f60e7d'+Q,
    sst:U+'1582489853490-cd3a53eb4530'+Q
  };
  var KICK={personal:'Equipo',nomina:'Nómina',bienestar:'Bienestar',comunicacion:'Comunicación',historias:'Historias laborales',sst:'Seguridad y salud'};
  function src(p){var k=p.getAttribute('data-sint'),f=p.getAttribute('data-sfoto');if(f==='none')return '';return f||FOTO[k]||''}
  function pre(p){var s=src(p);if(s&&s.indexOf('data:')!==0){var i=new Image();i.src=s}}
  function ov(){var o=document.getElementById('sint');if(!o){o=document.createElement('div');o.id='sint';o.setAttribute('aria-hidden','true');document.body.appendChild(o);o.addEventListener('click',stop)}return o}
  function stop(){tm.forEach(clearTimeout);tm=[];cancelAnimationFrame(raf);var o=document.getElementById('sint');if(!o)return;o.classList.add('out');o.classList.remove('on');tm.push(setTimeout(function(){o.className='';o.innerHTML=''},380));cur=null}
  function ok(){var i=document.getElementById('intro');return ON&&ready&&!reduce&&!document.querySelector('[data-bp]')&&(!i||i.classList.contains('gone'))}
  function esc(t){return String(t||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function particles(cv){
    var W=cv.width=innerWidth,H=cv.height=innerHeight,c=cv.getContext('2d'),P=[],n=Math.min(70,Math.floor(W*H/22000)),t0=0;
    for(var i=0;i<n;i++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.9,vy:(Math.random()-.5)*.9,s:Math.random()*4+2,r:Math.random()*6.28,w:(Math.random()-.5)*.03,g:i%5===0});
    function f(ts){if(!t0)t0=ts;c.clearRect(0,0,W,H);
      for(var i=0;i<P.length;i++){var p=P[i];p.x+=p.vx;p.y+=p.vy;p.r+=p.w;if(p.x<0)p.x=W;if(p.x>W)p.x=0;if(p.y<0)p.y=H;if(p.y>H)p.y=0;
        c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.g?'#FDC800':'rgba(255,255,255,.85)';c.fillRect(-p.s/2,-p.s/2,p.s,p.s);c.restore();
        for(var j=i+1;j<P.length;j++){var q=P[j],dx=p.x-q.x,dy=p.y-q.y,d=dx*dx+dy*dy;if(d<16000){c.strokeStyle='rgba(255,255,255,'+(0.3*(1-d/16000)).toFixed(3)+')';c.lineWidth=1;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke()}}}
      raf=requestAnimationFrame(f)}
    raf=requestAnimationFrame(f);
  }
  function tiles(o){
    var W=innerWidth,H=innerHeight,cols=16,rows=Math.max(5,Math.round(cols*H/W)),h='';
    for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
      var d=(0.05+(c/cols)*0.55+Math.random()*0.45).toFixed(2),g=Math.random()<.06;
      h+='<i'+(g?' class="g"':'')+' style="--d:'+d+'s"></i>';
    }
    var t=document.createElement('div');t.className='tl';t.style.gridTemplateColumns='repeat('+cols+',1fr)';t.style.gridTemplateRows='repeat('+rows+',1fr)';t.innerHTML=h;return t;
  }
  function play(p){
    var k=p.getAttribute('data-sint');if(!k||!ok())return;
    tm.forEach(clearTimeout);tm=[];cancelAnimationFrame(raf);
    var o=ov(),s=src(p),h=p.querySelector('.ptitle h2'),sub=p.querySelector('.ptitle p'),all=document.querySelectorAll('.panel[data-sint]'),n=0;
    for(var i=0;i<all.length;i++)if(all[i]===p)n=i+1;
    o.className='';
    o.innerHTML='<div class="ph"'+(s?' style="background-image:url(&quot;'+esc(s)+'&quot;)"':'')+'></div><div class="tn"></div><canvas></canvas><div class="nm">'+(n<10?'0':'')+n+'</div>'
      +'<div class="tx"><div class="sk">'+esc(KICK[k]||'')+'</div><h2><span>'+esc(h?h.textContent:'')+'</span></h2><div class="sb"></div><div class="ss">'+esc(sub?sub.textContent:'')+'</div></div>'
      +'<div class="fr"><b></b><b></b><b></b><b></b></div>';
    o.insertBefore(tiles(o),o.querySelector('.fr'));
    particles(o.querySelector('canvas'));
    void o.offsetWidth;o.classList.add('on');cur=p;
    tm.push(setTimeout(stop,2500));
  }
  var seen=new WeakMap();
  function watch(p){
    pre(p);
    new MutationObserver(function(){
      var on=p.classList.contains('active');
      if(on&&!seen.get(p)){seen.set(p,1);play(p)}
      if(!on)seen.set(p,0);
    }).observe(p,{attributes:true,attributeFilter:['class']});
    seen.set(p,p.classList.contains('active'));
  }
  function btn(){
    var b=document.querySelector('.hbtns');if(!b||document.getElementById('sintBtn'))return;
    var x=document.createElement('button');x.type='button';x.id='sintBtn';x.className='theme';
    function lab(){x.textContent='Intros de sección';x.title='Animación corta al abrir cada sección: '+(ON?'activada':'desactivada')+' (clic para cambiar)';x.setAttribute('aria-pressed',ON?'true':'false')}
    x.addEventListener('click',function(){ON=!ON;try{sessionStorage.setItem(KEY,ON?'1':'0')}catch(e){}lab();if(!ON)stop()});
    lab();var ib=document.getElementById('introBtn');if(ib&&ib.nextSibling)b.insertBefore(x,ib.nextSibling);else b.appendChild(x);
  }
  function init(){document.querySelectorAll('.panel[data-sint]').forEach(watch);btn();setTimeout(function(){ready=true},900)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  document.addEventListener('keydown',function(e){if(cur&&(e.key==='Escape'||e.key==='Enter'||e.key===' ')){stop()}});
})();
