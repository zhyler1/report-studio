(function(){
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var played={},amb=null;
  function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function snow(cv,n,sp,al){   // copos con dos capas de profundidad; devuelve stop()
    var c=cv.getContext('2d'),W=0,H=0,run=1,dpr=Math.min(2,window.devicePixelRatio||1),f=[];
    function rs(){W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr}rs();window.addEventListener('resize',rs);
    for(var i=0;i<n;i++)f.push({x:Math.random()*W,y:Math.random()*H,r:(.6+Math.random()*2.2)*dpr,v:(.25+Math.random())*sp*dpr,d:Math.random()*6.28,s:.4+Math.random()*.9});
    (function tick(){if(!run)return;c.clearRect(0,0,W,H);
      for(var i=0;i<f.length;i++){var p=f[i];p.y+=p.v;p.d+=.012*p.s;p.x+=Math.sin(p.d)*.6*dpr;if(p.y>H+8){p.y=-8;p.x=Math.random()*W}
        c.beginPath();c.fillStyle='rgba(255,255,255,'+(al*(.5+p.r/(3*dpr)))+')';c.arc(p.x,p.y,p.r,0,6.28);c.fill()}
      requestAnimationFrame(tick)})();
    return function(){run=0;window.removeEventListener('resize',rs)};
  }
  function active(){return document.querySelector('.panel.active .sub.on[data-tema="navidad"]')}
  function ambient(on){
    if(RM)return;
    if(on&&!amb){var cv=document.createElement('canvas');cv.id='xmSnow';document.body.appendChild(cv);amb={cv:cv,stop:snow(cv,70,.9,.8)}}
    else if(!on&&amb){amb.stop();amb.cv.remove();amb=null}
  }
  function fx(cs,cf){   // nieve + bokeh (cs) y fuegos artificiales con estela (cf); devuelve {burst,stop}
    var a=cs.getContext('2d'),b=cf.getContext('2d'),W=0,H=0,run=1,dpr=Math.min(2,window.devicePixelRatio||1),f=[],bk=[],ps=[];
    function rs(){W=cs.width=cf.width=innerWidth*dpr;H=cs.height=cf.height=innerHeight*dpr}rs();window.addEventListener('resize',rs);
    for(var i=0;i<170;i++)f.push({x:Math.random()*W,y:Math.random()*H,r:(.6+Math.random()*2.4)*dpr,v:(.3+Math.random())*1.7*dpr,d:Math.random()*6.28,s:.4+Math.random()*.9});
    for(i=0;i<18;i++)bk.push({x:Math.random()*W,y:Math.random()*H,r:(18+Math.random()*60)*dpr,v:(.12+Math.random()*.3)*dpr,a:.035+Math.random()*.07,c:Math.random()<.6?'255,214,120':'255,110,120'});
    var C=['255,224,138','255,92,104','120,222,255','150,255,170','255,255,255','255,170,70'];
    function burst(x,y,n,pw){
      var c1=C[(Math.random()*C.length)|0],c2=C[(Math.random()*C.length)|0],k=Math.random()<.35;
      for(var i=0;i<n;i++){var an=Math.PI*2*i/n+Math.random()*.1,sp=(k?(i%2?.55:1):(.4+Math.random()*.6))*pw*dpr*(.8+Math.random()*.4);
        ps.push({x:x*dpr,y:y*dpr,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,l:1,dc:.008+Math.random()*.012,r:(1.2+Math.random()*1.8)*dpr,c:i%3?c1:c2})}
    }
    (function tick(){if(!run)return;
      a.clearRect(0,0,W,H);
      for(var i=0;i<bk.length;i++){var o=bk[i];o.y-=o.v;if(o.y<-o.r){o.y=H+o.r;o.x=Math.random()*W}
        var g=a.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r);g.addColorStop(0,'rgba('+o.c+','+o.a+')');g.addColorStop(1,'rgba('+o.c+',0)');a.fillStyle=g;a.beginPath();a.arc(o.x,o.y,o.r,0,6.28);a.fill()}
      for(i=0;i<f.length;i++){var p=f[i];p.y+=p.v;p.d+=.012*p.s;p.x+=Math.sin(p.d)*.7*dpr;if(p.y>H+8){p.y=-8;p.x=Math.random()*W}
        a.beginPath();a.fillStyle='rgba(255,255,255,'+(.95*(.45+p.r/(3.2*dpr)))+')';a.arc(p.x,p.y,p.r,0,6.28);a.fill()}
      b.globalCompositeOperation='destination-out';b.fillStyle='rgba(0,0,0,.2)';b.fillRect(0,0,W,H);b.globalCompositeOperation='lighter';
      for(i=ps.length-1;i>=0;i--){var q=ps[i];q.vx*=.985;q.vy=q.vy*.985+.045*dpr;q.x+=q.vx;q.y+=q.vy;q.l-=q.dc;
        if(q.l<=0){ps.splice(i,1);continue}
        b.fillStyle='rgba('+q.c+','+q.l+')';b.beginPath();b.arc(q.x,q.y,q.r*(.5+q.l),0,6.28);b.fill();
        if(Math.random()<.04&&ps.length<900)ps.push({x:q.x,y:q.y,vx:0,vy:.2*dpr,l:.6,dc:.03,r:q.r*.6,c:'255,240,200'})}
      requestAnimationFrame(tick)})();
    return {burst:burst,stop:function(){run=0;window.removeEventListener('resize',rs)}};
  }
  function tree(){
    var o='',pos=[[100,70,'#ff4a57'],[78,104,'#ffd24d'],[124,112,'#59d6ff'],[62,146,'#ff4a57'],[100,138,'#8dff9b'],[140,150,'#ffd24d'],[46,184,'#59d6ff'],[84,178,'#ff4a57'],[122,184,'#ffd24d'],[158,186,'#8dff9b']];
    pos.forEach(function(p,i){o+='<circle class="xi-orn" style="animation-delay:'+(2.1+i*.1)+'s,'+(2.1+i*.1)+'s" cx="'+p[0]+'" cy="'+p[1]+'" r="6" fill="'+p[2]+'"/>'});
    var gl='<path class="xi-gl" d="M70 92 Q100 108 130 92"/><path class="xi-gl" d="M52 138 Q100 164 148 138"/><path class="xi-gl" d="M36 192 Q100 222 164 192"/>';
    return '<svg class="xi-tree" viewBox="0 0 200 250" aria-hidden="true"><rect class="t tk" x="88" y="204" width="24" height="26" rx="3" fill="#6b4226"/><polygon class="t t3" points="100,96 180,204 20,204" fill="#0b4d2d" stroke="#f6c453" stroke-width="2"/><polygon class="t t2" points="100,56 168,150 32,150" fill="#0f6238" stroke="#f6c453" stroke-width="2"/><polygon class="t t1" points="100,22 156,100 44,100" fill="#157a45" stroke="#f6c453" stroke-width="2"/>'+gl+o+'<polygon class="xi-star" points="100,0 106,15 122,15 109,25 114,41 100,31 86,41 91,25 78,15 94,15" fill="#ffe08a" stroke="#f6c453"/></svg>';
  }
  function play(sub){
    if(RM||document.getElementById('xmIntro'))return;
    var t=sub.getAttribute('data-it')||'Navidad en Presidencia',s=sub.getAttribute('data-is')||'',n=0;
    var words=t.split(/\s+/).filter(Boolean).map(function(w){
      return '<span class="xi-w">'+w.split('').map(function(ch){return '<i style="animation-delay:'+(3.6+(n++)*.07).toFixed(2)+'s,'+(5.4+n*.05).toFixed(2)+'s">'+esc(ch)+'</i>'}).join('')+'</span>'}).join(' ');
    var sky='';for(var i=0;i<90;i++){var z=1+Math.random()*2.2;sky+='<b class="xi-st" style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*75).toFixed(1)+'%;width:'+z.toFixed(1)+'px;height:'+z.toFixed(1)+'px;animation-delay:'+(Math.random()*3).toFixed(2)+'s;animation-duration:'+(2+Math.random()*3).toFixed(1)+'s"></b>'}
    var el=document.createElement('div');el.id='xmIntro';
    el.innerHTML='<div class="xi-sky">'+sky+'</div><div class="xi-au a"></div><div class="xi-au b"></div><canvas class="cs"></canvas><canvas class="cf"></canvas><div class="xi-lights"></div><div class="xi-wrap"><div class="xi-tb"><div class="xi-rays"></div>'+tree()+'</div><div class="xi-kick">Oficina de Talento Humano</div><div class="xi-title">'+words+'</div>'+(s?'<div class="xi-subw"><div class="xi-sub">'+esc(s)+'</div></div>':'')+'</div><button class="xi-skip" type="button">Saltar ▸</button>';
    document.body.appendChild(el);
    var E=fx(el.querySelector('.cs'),el.querySelector('.cf')),done=0,T=[];
    function at(ms,fn){T.push(setTimeout(fn,ms))}
    function ring(x,y){var r=document.createElement('div');r.className='xi-ring';r.style.left=x+'px';r.style.top=y+'px';el.appendChild(r);setTimeout(function(){r.remove()},1600)}
    function rnd(){return [innerWidth*(.08+Math.random()*.84),innerHeight*(.12+Math.random()*.5)]}
    at(2800,function(){var st=el.querySelector('.xi-star');if(!st)return;var r=st.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;E.burst(x,y,110,5.2);E.burst(x,y,60,2.6);ring(x,y)});
    [3700,4000,4300,4600,4900,5200].forEach(function(ms,k){at(ms,function(){var p=rnd();p[0]=k%2?innerWidth*(.1+Math.random()*.22):innerWidth*(.68+Math.random()*.22);E.burst(p[0],p[1],70,4.4)})});
    at(5600,function(){ring(innerWidth/2,innerHeight*.52);for(var k=0;k<6;k++)(function(k){setTimeout(function(){var p=rnd();E.burst(p[0],p[1],95,5.6)},k*170)})(k)});
    for(var m=7000;m<10500;m+=950)at(m,function(){var p=rnd();E.burst(p[0],p[1],60,4.2)});
    function end(){if(done)return;done=1;T.forEach(clearTimeout);el.classList.add('out');setTimeout(function(){E.stop();el.remove()},1000)}
    el.addEventListener('click',end);T.push(setTimeout(end,10800));
  }
  function sync(intro){
    var a=active();ambient(!!a);
    if(a&&intro&&a.getAttribute('data-intro')==='1'&&!played[a.getAttribute('data-sub')]&&!document.querySelector('[data-bp]')){played[a.getAttribute('data-sub')]=1;play(a)}
  }
  document.addEventListener('click',function(e){
    var r=e.target.closest&&e.target.closest('.xm-replay');
    if(r){var a=active();if(a)play(a);return}
    setTimeout(function(){sync(true)},40);
  },true);
  setTimeout(function(){sync(false)},900);

  /* ───── Mundo de Navidad (pantalla completa): carrilera sinuosa por un bosque nevado; cada sub-botón es una estación ───── */
  var NS='http://www.w3.org/2000/svg';
  function rng(seed){return function(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}}
  function pineS(x,y,s,c,lit,k){   // pino nevado (símbolo ligero)
    var g=c==1?['#0b4a2e','#0f5b38','#146b41']:['#0e5233','#136b41','#188050'];
    var o='<g transform="translate('+x.toFixed(0)+' '+y.toFixed(0)+') scale('+s.toFixed(2)+')"><ellipse cx="3" cy="4" rx="26" ry="7" fill="rgba(0,10,40,.35)"/><rect x="-4" y="-4" width="8" height="12" fill="#3a2418"/>';
    [[-24,30,g[0]],[-48,24,g[1]],[-70,17,g[2]]].forEach(function(t){o+='<polygon points="0,'+(t[0]-30)+' '+t[1]+','+t[0]+' '+(-t[1])+','+t[0]+'" fill="'+t[2]+'"/><path d="M0 '+(t[0]-30)+' L'+(t[1]*.62)+' '+(t[0]-8)+' Q'+(t[1]*.2)+' '+(t[0]-14)+' 0 '+(t[0]-7)+' Q'+(-t[1]*.3)+' '+(t[0]-15)+' '+(-t[1]*.62)+' '+(t[0]-8)+'Z" fill="#eef4ff"/>'});
    if(lit){var cs=['#ff4a57','#ffd24d','#59d6ff','#8dff9b'];for(var i=0;i<6;i++)o+='<circle class="xw-tw" style="animation-delay:'+(((i*.43)+k*.17)%2.2).toFixed(2)+'s" cx="'+(((i*47+k*13)%36)-18)+'" cy="'+(-10-((i*23+k*7)%58))+'" r="2.4" fill="'+cs[(i+k)%4]+'"/>'}
    return o+'</g>';
  }
  function cottage(x,y,s,c){return '<g transform="translate('+x+' '+y+') scale('+s+')"><ellipse cx="4" cy="6" rx="46" ry="9" fill="rgba(0,10,40,.35)"/><rect x="-32" y="-34" width="64" height="38" fill="'+c+'"/><polygon points="-40,-34 0,-72 40,-34" fill="#8f2b35"/><path d="M-40 -34 L0 -72 L40 -34 L33 -34 L0 -64 L-33 -34Z" fill="#fff"/><rect x="-20" y="-24" width="14" height="14" fill="#ffd978" class="xw-win"/><rect x="6" y="-24" width="14" height="14" fill="#ffd978" class="xw-win" style="animation-delay:.8s"/><rect x="14" y="-84" width="9" height="20" fill="#6b3a2a"/><circle class="xw-ch" cx="18" cy="-90" r="5" fill="#fff"/></g>'}
  function bigTree(x,y,s){
    var o='<g transform="translate('+x+' '+y+') scale('+s+')"><ellipse cx="6" cy="10" rx="80" ry="14" fill="rgba(0,10,40,.35)"/><rect x="-9" y="-8" width="18" height="22" fill="#4a2c1a"/>';
    [[10,86,'#0e5233'],[-42,70,'#12633c'],[-88,54,'#178048']].forEach(function(t){o+='<polygon points="0,'+(t[0]-80)+' '+t[1]+','+t[0]+' '+(-t[1])+','+t[0]+'" fill="'+t[2]+'" stroke="#f6c453" stroke-width="1.4"/>'});
    var cs=['#ff4a57','#ffd24d','#59d6ff','#8dff9b','#ff8ad8'];
    for(var i=0;i<30;i++){var yy=-150+i*5.2,hw=(yy+160)*.5;o+='<circle class="xw-tw" style="animation-delay:'+((i*.29)%2.4).toFixed(2)+'s" cx="'+(Math.sin(i*2.1)*hw*.8).toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="3.6" fill="'+cs[i%5]+'"/>'}
    return o+'<g class="xw-star" transform="translate(0 -168)"><polygon points="0,-22 6,-7 22,-7 9,3 14,18 0,9 -14,18 -9,3 -22,-7 -6,-7" fill="#ffe08a" stroke="#fff3c4" stroke-width="2"/><circle r="46" fill="url(#xwGlow)"/></g></g>';
  }
  function gift(x,y,w,h,c){return '<g transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="'+(-h)+'" width="'+w+'" height="'+h+'" fill="'+c+'"/><rect x="-3" y="'+(-h)+'" width="6" height="'+h+'" fill="#ffe08a"/><rect x="'+(-w/2)+'" y="'+(-h/2-3)+'" width="'+w+'" height="6" fill="#ffe08a"/></g>'}
  function snowman(x,y){return '<g transform="translate('+x+' '+y+') scale(.8)"><ellipse cx="4" cy="4" rx="30" ry="7" fill="rgba(0,10,40,.35)"/><circle cy="-20" r="23" fill="#f4f8ff"/><circle cy="-54" r="17" fill="#f4f8ff"/><circle cy="-80" r="12" fill="#f4f8ff"/><rect x="-10" y="-102" width="20" height="14" fill="#222" rx="2"/><rect x="-15" y="-91" width="30" height="5" fill="#222" rx="2"/><polygon points="0,-81 16,-77 0,-74" fill="#ff8a2a"/><path d="M-12 -68 q12 9 24 0" stroke="#c62a38" stroke-width="5" fill="none"/></g>'}
  function xwVert(){var w=innerWidth,h=innerHeight;return w<600||(w<=1024&&h>w)}   // celular o tablet en retrato
  function stationSVGv(i,label,sx,sy,s,ang){   // estación vertical: andén girado según la vía, casita hacia adentro de la curva, cartel encima
    var c=['#d98c5f','#c9a36b','#b7795a','#cf9a6a'][i%4],bx=sx-s*120,by=sy+20,lx=sx-s*185,ca=Math.cos(ang),sa=Math.sin(ang),dg=(ang*180/Math.PI).toFixed(1);
    function wp(lx2,ly2){return [(sx+ca*lx2-sa*ly2).toFixed(1),(sy+sa*lx2+ca*ly2).toFixed(1)]}
    var l1=wp(-58,s*44),l2=wp(58,s*44);
    function lamp(p,d){return '<g transform="translate('+p[0]+' '+p[1]+')"><rect x="-2" y="-54" width="4" height="54" fill="#2a2c3a"/><circle cy="-58" r="26" fill="url(#xwGlow)" class="xw-tw"'+(d?' style="animation-delay:.8s"':'')+'/><circle cy="-58" r="5" fill="#fff1b0"/></g>'}
    return '<g class="xw-st" tabindex="0" role="button" aria-label="Estación '+(i+1)+': '+esc(label)+'" style="cursor:pointer">'
     +'<ellipse class="xw-ring" cx="'+bx+'" cy="'+(by-40)+'" rx="120" ry="72" fill="url(#xwGlow)"/>'
     +'<g transform="translate('+sx+' '+sy+') rotate('+dg+')"><rect x="-72" y="'+(s>0?16:-38)+'" width="144" height="22" rx="3" fill="#8a6a4a" stroke="#4b3622" stroke-width="2"/><rect x="-72" y="'+(s>0?31:-38)+'" width="144" height="7" rx="3" fill="#f4f8ff" opacity=".9"/></g>'
     +'<g transform="translate('+bx+' '+by+')"><ellipse cx="5" cy="8" rx="52" ry="10" fill="rgba(0,10,40,.4)"/><rect x="-40" y="-34" width="80" height="40" fill="'+c+'"/><rect x="-40" y="-34" width="80" height="6" fill="rgba(0,0,0,.15)"/>'
     +'<polygon points="-50,-34 0,-76 50,-34" fill="#9a2f3a"/><polygon points="-50,-34 0,-76 0,-34" fill="#b73845"/><path d="M-50 -34 L0 -76 L50 -34 L42 -34 L0 -66 L-42 -34Z" fill="#fff"/>'
     +'<rect x="-30" y="-24" width="16" height="16" fill="#ffd978" class="xw-win"/><rect x="14" y="-24" width="16" height="16" fill="#ffd978" class="xw-win" style="animation-delay:.9s"/><rect x="-7" y="-22" width="14" height="28" rx="2" fill="#5b3a21"/>'
     +'<rect x="24" y="-90" width="10" height="22" fill="#6b3a2a"/><circle class="xw-ch" cx="29" cy="-96" r="6" fill="#fff"/><circle class="xw-ch" style="animation-delay:1.5s" cx="29" cy="-96" r="5" fill="#fff"/></g>'
     +lamp(l1,0)+lamp(l2,1)
     +'<g class="xw-flag" transform="translate('+(bx-s*64)+' '+(by-8)+') scale(1.2)"><rect x="-1.5" y="-62" width="3" height="62" fill="#d9dbe6"/><circle cy="-70" r="14" fill="#c62a38" stroke="#ffe08a" stroke-width="2.5"/><text y="-65" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Inter,system-ui,sans-serif">'+(i+1)+'</text></g>'
     +'<foreignObject x="'+(lx-108)+'" y="'+(by-182)+'" width="216" height="72"><div xmlns="http://www.w3.org/1999/xhtml" class="xw-sl"><span>'+esc(label)+'</span></div></foreignObject></g>';
  }
  function stationSVG(i,label,bx,by,sx,sy){   // estación: andén junto a la vía, casita iluminada, cartel y bandera numerada
    var c=['#d98c5f','#c9a36b','#b7795a','#cf9a6a'][i%4];
    return '<g class="xw-st" tabindex="0" role="button" aria-label="Estación '+(i+1)+': '+esc(label)+'" style="cursor:pointer">'
     +'<ellipse class="xw-ring" cx="'+sx+'" cy="'+(sy-24)+'" rx="96" ry="22" fill="url(#xwGlow)"/>'
     +'<rect x="'+(sx-76)+'" y="'+(sy-40)+'" width="152" height="22" rx="3" fill="#8a6a4a" stroke="#4b3622" stroke-width="2"/><rect x="'+(sx-76)+'" y="'+(sy-40)+'" width="152" height="7" rx="3" fill="#f4f8ff" opacity=".9"/>'
     +'<g transform="translate('+bx+' '+by+')"><ellipse cx="5" cy="8" rx="52" ry="10" fill="rgba(0,10,40,.4)"/><rect x="-40" y="-34" width="80" height="40" fill="'+c+'"/><rect x="-40" y="-34" width="80" height="6" fill="rgba(0,0,0,.15)"/>'
     +'<polygon points="-50,-34 0,-76 50,-34" fill="#9a2f3a"/><polygon points="-50,-34 0,-76 0,-34" fill="#b73845"/><path d="M-50 -34 L0 -76 L50 -34 L42 -34 L0 -66 L-42 -34Z" fill="#fff"/>'
     +'<rect x="-30" y="-24" width="16" height="16" fill="#ffd978" class="xw-win"/><rect x="14" y="-24" width="16" height="16" fill="#ffd978" class="xw-win" style="animation-delay:.9s"/><rect x="-7" y="-22" width="14" height="28" rx="2" fill="#5b3a21"/>'
     +'<rect x="24" y="-90" width="10" height="22" fill="#6b3a2a"/><circle class="xw-ch" cx="29" cy="-96" r="6" fill="#fff"/><circle class="xw-ch" style="animation-delay:1.5s" cx="29" cy="-96" r="5" fill="#fff"/></g>'
     +'<g transform="translate('+(sx-70)+' '+(sy-42)+')"><rect x="-2" y="-54" width="4" height="54" fill="#2a2c3a"/><circle cy="-58" r="26" fill="url(#xwGlow)" class="xw-tw"/><circle cy="-58" r="5" fill="#fff1b0"/></g>'
     +'<g transform="translate('+(sx+70)+' '+(sy-42)+')"><rect x="-2" y="-54" width="4" height="54" fill="#2a2c3a"/><circle cy="-58" r="26" fill="url(#xwGlow)" class="xw-tw" style="animation-delay:.8s"/><circle cy="-58" r="5" fill="#fff1b0"/></g>'
     +'<g class="xw-flag" transform="translate('+(bx+58)+' '+(by-8)+')"><rect x="-1.5" y="-62" width="3" height="62" fill="#d9dbe6"/><circle cy="-70" r="14" fill="#c62a38" stroke="#ffe08a" stroke-width="2.5"/><text y="-65" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="Inter,system-ui,sans-serif">'+(i+1)+'</text></g>'
     +'<foreignObject x="'+(bx-86)+'" y="'+(by-142)+'" width="172" height="52"><div xmlns="http://www.w3.org/1999/xhtml" class="xw-sl"><span>'+esc(label)+'</span></div></foreignObject></g>';
  }
  function locoSVG(){
    return '<g><polygon points="62,-8 360,-84 360,84 62,8" fill="url(#xwBeam)" class="xw-beam"/><ellipse cx="2" cy="9" rx="64" ry="21" fill="rgba(0,10,40,.4)"/>'
     +'<rect x="-58" y="-18" width="116" height="36" rx="13" fill="url(#xwL)" stroke="#ffe08a" stroke-width="2"/><rect x="-6" y="-13" width="54" height="9" rx="4" fill="rgba(255,255,255,.28)"/><rect x="14" y="-18" width="5" height="36" fill="#ffe08a"/><rect x="-24" y="-18" width="4" height="36" fill="#ffe08a" opacity=".8"/>'
     +'<rect x="-58" y="-20" width="34" height="40" rx="8" fill="#7a1620" stroke="#ffe08a" stroke-width="2"/><path d="M-56 -18 q9 -7 18 -1 q8 -6 14 1z M-52 12 q8 6 18 0 q6 5 10 0" fill="#f4f8ff"/>'
     +'<rect x="-50" y="16" width="12" height="4" fill="#ffd978" class="xw-win"/><rect x="-50" y="-20" width="12" height="4" fill="#ffd978" class="xw-win"/><rect x="2" y="17" width="30" height="3" fill="#ffd978" class="xw-win"/><rect x="2" y="-20" width="30" height="3" fill="#ffd978" class="xw-win"/>'
     +'<circle cx="36" r="9" fill="#1e2030" stroke="#ffe08a" stroke-width="3"/><circle cx="8" r="7" fill="#ffe08a"/><circle cx="62" r="7" fill="#fff6c4"/><circle cx="62" r="18" fill="url(#xwGlow)" class="xw-tw"/>'
     +'<polygon points="58,-15 76,0 58,15" fill="#6b3a2a"/></g>';
  }
  function wagonSVG(k){
    var col=['xwK0','xwK1','xwK2'][k%3];
    return '<g><ellipse cx="2" cy="8" rx="40" ry="17" fill="rgba(0,10,40,.4)"/><rect x="-38" y="-16" width="76" height="32" rx="7" fill="url(#'+col+')" stroke="rgba(255,255,255,.35)" stroke-width="2"/>'
     +'<rect x="-31" y="-12" width="62" height="24" rx="5" fill="rgba(255,255,255,.14)"/><ellipse cx="-14" cy="-3" rx="13" ry="5" fill="#f4f8ff"/><ellipse cx="14" cy="4" rx="12" ry="5" fill="#f4f8ff"/><ellipse cx="22" cy="-6" rx="7" ry="3" fill="#f4f8ff"/>'
     +'<rect x="-32" y="16" width="64" height="3" fill="#ffd978" class="xw-win"/><rect x="-32" y="-19" width="64" height="3" fill="#ffd978" class="xw-win" style="animation-delay:.6s"/><rect x="38" y="-3" width="9" height="6" fill="#8f979e"/></g>';
  }
  function defsSVG(){
    return '<defs><linearGradient id="xwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050a24"/><stop offset=".6" stop-color="#1a2a6c"/><stop offset="1" stop-color="#5a3f95"/></linearGradient>'
     +'<linearGradient id="xwGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c74b4"/><stop offset=".45" stop-color="#7f98cb"/><stop offset="1" stop-color="#a9bfe6"/></linearGradient>'
     +'<radialGradient id="xwVg" cx=".5" cy=".55" r=".75"><stop offset=".55" stop-color="#050a24" stop-opacity="0"/><stop offset="1" stop-color="#050a24" stop-opacity=".72"/></radialGradient>'
     +'<radialGradient id="xwGlow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset=".4" stop-color="#ffd35e" stop-opacity=".32"/><stop offset="1" stop-color="#ffd35e" stop-opacity="0"/></radialGradient>'
     +'<radialGradient id="xwMoon"><stop offset="0" stop-color="#fffdf0" stop-opacity=".95"/><stop offset=".35" stop-color="#fff2c4" stop-opacity=".25"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/></radialGradient>'
     +'<linearGradient id="xwAu1" x1="0" x2="1"><stop offset="0" stop-color="#3df2b4" stop-opacity="0"/><stop offset=".3" stop-color="#3df2b4" stop-opacity=".6"/><stop offset=".7" stop-color="#6aa8ff" stop-opacity=".5"/><stop offset="1" stop-color="#b66bff" stop-opacity="0"/></linearGradient>'
     +'<linearGradient id="xwL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0505c"/><stop offset=".5" stop-color="#c62a38"/><stop offset="1" stop-color="#8f1a26"/></linearGradient>'
     +'<linearGradient id="xwK0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25a766"/><stop offset="1" stop-color="#0c6a3b"/></linearGradient>'
     +'<linearGradient id="xwK1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5424f"/><stop offset="1" stop-color="#9c1d2a"/></linearGradient>'
     +'<linearGradient id="xwK2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1c04a"/><stop offset="1" stop-color="#bb831b"/></linearGradient>'
     +'<linearGradient id="xwBeam" x1="0" x2="1"><stop offset="0" stop-color="#fff3b8" stop-opacity=".7"/><stop offset="1" stop-color="#fff3b8" stop-opacity="0"/></linearGradient>'
     +'<linearGradient id="xwIce" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#6fa4d6"/></linearGradient>'
     +'<filter id="xwBl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="16"/></filter></defs>';
  }
  function crp(P){var d='M'+P[0][0].toFixed(1)+' '+P[0][1].toFixed(1);for(var i=0;i<P.length-1;i++){var p0=P[i-1]||P[i],p1=P[i],p2=P[i+1],p3=P[i+2]||p2;
    d+=' C'+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+' '+(p1[1]+(p2[1]-p0[1])/6).toFixed(1)+' '+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+' '+(p2[1]-(p3[1]-p1[1])/6).toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1)}return d}
  function ridge(x0,x1,base,amp,seed,col){var R=rng(seed),d='M'+x0+' '+(base+400);for(var x=x0;x<=x1;x+=70){d+=' L'+x+' '+(base-R()*amp-(Math.sin(x/260)+1)*amp*.35).toFixed(0)}return '<path d="'+d+' L'+x1+' '+(base+400)+'Z" fill="'+col+'"/>'}
  function santaFace(){return '<svg class="xw-san" viewBox="0 0 300 330" aria-hidden="true"><defs><radialGradient id="xwFace" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffe0c4"/><stop offset="1" stop-color="#e29e78"/></radialGradient></defs>'
    +'<circle cx="150" cy="150" r="140" fill="url(#xwGlow)"/><ellipse cx="150" cy="300" rx="120" ry="60" fill="#c41f2c"/><circle cx="82" cy="190" r="34" fill="#f1f4fb"/><circle cx="218" cy="190" r="34" fill="#f1f4fb"/>'
    +'<ellipse cx="150" cy="140" rx="62" ry="68" fill="url(#xwFace)"/><circle cx="116" cy="172" r="26" fill="#fff"/><circle cx="184" cy="172" r="26" fill="#fff"/><circle cx="150" cy="215" r="48" fill="#f7f9fe"/><circle cx="108" cy="204" r="34" fill="#f7f9fe"/><circle cx="192" cy="204" r="34" fill="#f7f9fe"/><circle cx="150" cy="262" r="40" fill="#f1f4fb"/>'
    +'<path d="M126 196 Q150 222 174 196 Q150 206 126 196Z" fill="#8a1a26"/><circle cx="150" cy="158" r="14" fill="#ee9a7a"/>'
    +'<ellipse cx="124" cy="138" rx="6" ry="7" fill="#1b2340"/><ellipse cx="176" cy="138" rx="6" ry="7" fill="#1b2340"/><circle cx="126" cy="135" r="2.4" fill="#fff"/><circle cx="178" cy="135" r="2.4" fill="#fff"/>'
    +'<path d="M104 122 q20 -14 36 -2 M160 120 q16 -12 36 2" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/>'
    +'<path d="M84 98 Q86 30 150 22 Q214 30 216 98Z" fill="#c8212e"/><path d="M196 36 Q250 30 262 92 Q268 128 248 156" stroke="#c8212e" stroke-width="38" stroke-linecap="round" fill="none"/>'
    +'<circle cx="248" cy="160" r="19" fill="#fff"/><rect x="80" y="86" width="140" height="24" rx="12" fill="#fff"/></svg>'}
  function world(){
    [].forEach.call(document.querySelectorAll('.sub[data-tren]'),function(sub){
      var nav=sub.querySelector('.snav2');if(!nav||sub.querySelector('.xw'))return;
      var bs=[].slice.call(nav.querySelectorAll('.sbtn')),n=bs.length;if(n<2)return;
      var edit=sub.getAttribute('data-tren')==='2',H=1000,R=rng(11);
      var title=sub.getAttribute('data-it')||'Navidad en Presidencia',subt=sub.getAttribute('data-is')||'',telon=false;
      try{if(!document.getElementById('xwFont')){var lk=document.createElement('link');lk.id='xwFont';lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap';document.head.appendChild(lk)}}catch(e){}
      var V=xwVert();
      try{if(sessionStorage.getItem('xwNoIntro')){sessionStorage.removeItem('xwNoIntro');sub.setAttribute('data-intro','0')}}catch(e){}
      if(!V){
      // estaciones en zigzag (cresta / valle) y carrilera que pasa por todas
      var sp=410,x0=620,W=x0*2+(n-1)*sp,ST=[];for(var i=0;i<n;i++)ST.push([x0+i*sp,i%2?610:790]);
      var P=[[x0-sp-700,ST[0][1]+70],[x0-sp,ST[1][1]]].concat(ST).concat([[x0+(n-1)*sp+sp,ST[n-2][1]],[x0+(n-1)*sp+sp+700,ST[n-1][1]-70]]);
      var pd=crp(P),HZ=300;
      var DEFS=defsSVG().replace('id="xwGr" x1="0" y1="0" x2="0" y2="1"','id="xwGr" gradientUnits="userSpaceOnUse" x1="0" y1="'+HZ+'" x2="0" y2="1100"'),o='';
      // fondo con paralaje: cielo (casi fijo), montañas lejanas y cercanas
      var sky='<rect x="-300" y="-700" width="2900" height="1100" fill="url(#xwSky)"/>';
      for(i=0;i<170;i++)sky+='<circle class="xw-tw" style="animation-delay:'+(R()*3).toFixed(2)+'s;animation-duration:'+(1.6+R()*3).toFixed(1)+'s" cx="'+(R()*2400).toFixed(0)+'" cy="'+(R()*330-20).toFixed(0)+'" r="'+(R()*1.6+.4).toFixed(1)+'" fill="#fff"/>';
      sky+='<g class="xw-au" filter="url(#xwBl)"><path d="M-100 150 C250 40 520 220 820 110 S1300 40 1700 160 S2100 100 2500 180 L2500 290 C2100 220 1800 320 1500 240 S1000 300 700 260 S200 300 -100 250Z" fill="url(#xwAu1)"/></g>'
         +'<circle cx="1180" cy="190" r="190" fill="url(#xwMoon)"/><circle cx="1180" cy="190" r="56" fill="#fff8dc"/><circle cx="1163" cy="178" r="9" fill="#eadfae" opacity=".7"/><circle cx="1198" cy="204" r="7" fill="#eadfae" opacity=".7"/>';
      var par=[[sky,.97],[ridge(-200,2900,330,150,3,'#26376f'),.6],[ridge(-200,3200,372,95,5,'#1e2c5c'),.4]];
      o+='<rect x="-3000" y="'+HZ+'" width="'+(W+6000)+'" height="1300" fill="url(#xwGr)"/>';
      for(i=0;i<Math.round(W/36);i++){o+='<ellipse cx="'+(R()*W).toFixed(0)+'" cy="'+(HZ+30+R()*700).toFixed(0)+'" rx="'+(40+R()*100).toFixed(0)+'" ry="'+(6+R()*12).toFixed(0)+'" fill="#e9f1ff" opacity="'+(.1+R()*.14).toFixed(2)+'"/>'}
      var LAKE=[W*.5+205,960,260,46];
      o+='<ellipse cx="'+LAKE[0]+'" cy="'+LAKE[1]+'" rx="'+LAKE[2]+'" ry="'+LAKE[3]+'" fill="url(#xwIce)" opacity=".88" stroke="#e9f4ff" stroke-width="3"/><path d="M'+(LAKE[0]-120)+' '+(LAKE[1]-4)+' q44 -10 90 0 M'+(LAKE[0]+30)+' '+(LAKE[1]+8)+' q50 -12 100 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>';
      o+='<path id="xwTrackP" d="'+pd+'" fill="none"/><g class="xw-trk">'
        +'<use href="#xwTrackP" stroke="#2a2a4a" stroke-width="40" fill="none" opacity=".4" transform="translate(0 9)"/>'
        +'<use href="#xwTrackP" stroke="#6b4a2e" stroke-width="30" stroke-dasharray="7 11" fill="none"/>'
        +'<use href="#xwTrackP" stroke="#dfe5f5" stroke-width="22" fill="none"/>'
        +'<use href="#xwTrackP" stroke="#2c2640" stroke-width="15" fill="none"/></g>';
      var tmp=document.createElementNS(NS,'path');tmp.setAttribute('d',pd);
      var len=tmp.getTotalLength(),PP=[],sArc=[];
      for(var q=0;q<=len;q+=14){var pt=tmp.getPointAtLength(q);PP.push([pt.x,pt.y])}
      ST.forEach(function(s){var best=0,bd=1e9;for(var q=0;q<=len;q+=3){var pt=tmp.getPointAtLength(q),dd=(pt.x-s[0])*(pt.x-s[0])+(pt.y-s[1])*(pt.y-s[1]);if(dd<bd){bd=dd;best=q}}sArc.push(best)});
      function near(x,y,r){for(var k=0;k<PP.length;k++){var ddx=PP[k][0]-x,ddy=PP[k][1]-y;if(ddx*ddx+ddy*ddy<r*r)return true}return false}
      function nearSt(x,y){for(var k=0;k<n;k++){var bx=ST[k][0],by=ST[k][1];if(Math.abs(x-bx)<135&&y>by-250&&y<by+60)return true}return false}
      var trees=[],ntr=Math.min(520,Math.round(W/7.5));
      for(i=0;i<ntr*2&&trees.length<ntr;i++){var tx=-200+R()*(W+400),ty=HZ+30+R()*760;
        if(near(tx,ty,120)||nearSt(tx,ty)||(Math.pow((tx-LAKE[0])/(LAKE[2]+40),2)+Math.pow((ty-LAKE[1])/(LAKE[3]+30),2)<1)||(tx>W-480&&ty>760))continue;
        trees.push([tx,ty,.62+((ty-HZ)/760)*.8+R()*.15,R()<.5?1:2,R()<.16])}
      trees.sort(function(a,b){return a[1]-b[1]});
      var cot='';for(i=0;i<Math.round(W/330);i++){var cx0=300+i*330+R()*120,cy0=HZ+70+R()*80;if(!near(cx0,cy0,80)&&!nearSt(cx0,cy0))cot+=cottage(cx0,cy0,.85+R()*.2,['#d98c5f','#c9a36b','#b7795a','#cf9a6a'][i%4])}
      var treeBack=trees.filter(function(t){return t[1]<700}).map(function(t,k){return pineS(t[0],t[1],t[2],t[3],t[4],k)}).join('');
      o+=cot+treeBack;
      var stG='';ST.forEach(function(s,k){stG+=stationSVG(k,bs[k].textContent.trim(),s[0],s[1]-52,s[0],s[1])});
      o+='<g class="xw-sts">'+stG+'</g>';var BK=o;o='';
      o+=trees.filter(function(t){return t[1]>=700}).map(function(t,k){return pineS(t[0],t[1],t[2],t[3],t[4],k+50)}).join('');
      o+=bigTree(W-300,900,1.15)+gift(W-380,930,38,30,'#d63a49')+gift(W-345,938,30,24,'#1f9a5c')+gift(W-410,940,26,22,'#3b6fd6')+snowman(260,930)+snowman(W-120,860)+snowman(W*.5-300,980);
      var VBW=W+1600;
      function layerSVG(cls,inner){return '<svg class="xw-lay '+cls+'" viewBox="-800 -700 '+VBW+' 2200" preserveAspectRatio="none" aria-hidden="true">'+inner+'</svg>'}
      var LAYS=layerSVG('xw-l0',par[0][0])+layerSVG('xw-l1',par[1][0])+layerSVG('xw-l2',par[2][0])+layerSVG('xw-l3 xw-bk',BK)+layerSVG('xw-l4','<g class="xw-train"></g><g class="xw-smoke"></g><g class="xw-crew"></g>')+layerSVG('xw-l5',o);
      var LF=[.97,.6,.4,0,0,0];
      }else{
      /* ── Versión vertical (celular / tablet en retrato): la carrilera baja en serpentina y la cámara desciende ── */
      var CXV=500,AV=110,spv=470,y0=540,HZ=300,ST=[];for(var i=0;i<n;i++)ST.push([CXV+(i%2?-AV:AV),y0+i*spv]);
      var LEND=ST[n-1][1],sl=ST[n-1][0]>CXV?1:-1;
      var P=[[1750,y0-120],[CXV+AV+260,y0-90]].concat(ST).concat([[CXV-sl*AV,LEND+spv],[CXV+sl*40,LEND+spv+700]]);
      var pd=crp(P),W=1000;
      var DEFS=defsSVG().replace('id="xwGr" x1="0" y1="0" x2="0" y2="1"','id="xwGr" gradientUnits="userSpaceOnUse" x1="0" y1="'+HZ+'" x2="0" y2="'+(LEND+700)+'"'),o='';
      var sky='<rect x="-1200" y="-1200" width="3600" height="1600" fill="url(#xwSky)"/><rect x="-1200" y="399" width="3600" height="4000" fill="#5a3f95"/>';
      for(i=0;i<150;i++)sky+='<circle class="xw-tw" style="animation-delay:'+(R()*3).toFixed(2)+'s;animation-duration:'+(1.6+R()*3).toFixed(1)+'s" cx="'+(R()*2000-500).toFixed(0)+'" cy="'+(R()*800-480).toFixed(0)+'" r="'+(R()*1.6+.5).toFixed(1)+'" fill="#fff"/>';
      sky+='<g class="xw-au" filter="url(#xwBl)"><g transform="translate(-360 -40) scale(.75 .9)"><path d="M-100 150 C250 40 520 220 820 110 S1300 40 1700 160 S2100 100 2500 180 L2500 290 C2100 220 1800 320 1500 240 S1000 300 700 260 S200 300 -100 250Z" fill="url(#xwAu1)"/></g></g>'
         +'<circle cx="'+(CXV+170)+'" cy="150" r="150" fill="url(#xwMoon)"/><circle cx="'+(CXV+170)+'" cy="150" r="44" fill="#fff8dc"/><circle cx="'+(CXV+157)+'" cy="141" r="7" fill="#eadfae" opacity=".7"/><circle cx="'+(CXV+184)+'" cy="161" r="5.5" fill="#eadfae" opacity=".7"/>';
      var par=[[sky,.97],[ridge(-800,1800,330,150,3,'#26376f'),.6],[ridge(-800,1800,372,95,5,'#1e2c5c'),.4]];
      o+='<rect x="-2000" y="'+HZ+'" width="5000" height="'+(LEND+3000)+'" fill="url(#xwGr)"/>';
      for(i=0;i<Math.round((LEND+500)/14);i++){o+='<ellipse cx="'+(R()*2000-500).toFixed(0)+'" cy="'+(HZ+30+R()*(LEND+800-HZ)).toFixed(0)+'" rx="'+(40+R()*100).toFixed(0)+'" ry="'+(6+R()*12).toFixed(0)+'" fill="#e9f1ff" opacity="'+(.1+R()*.14).toFixed(2)+'"/>'}
      var kL=Math.max(0,Math.min(2,n-2)),sL=ST[kL][0]>CXV?1:-1,LAKE=[CXV-sL*235,ST[kL][1]+250,100,44];
      o+='<ellipse cx="'+LAKE[0]+'" cy="'+LAKE[1]+'" rx="'+LAKE[2]+'" ry="'+LAKE[3]+'" fill="url(#xwIce)" opacity=".88" stroke="#e9f4ff" stroke-width="3"/><path d="M'+(LAKE[0]-60)+' '+(LAKE[1]-4)+' q34 -9 70 0 M'+(LAKE[0]+5)+' '+(LAKE[1]+10)+' q36 -10 72 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>';
      o+='<path id="xwTrackP" d="'+pd+'" fill="none"/><g class="xw-trk">'
        +'<use href="#xwTrackP" stroke="#2a2a4a" stroke-width="40" fill="none" opacity=".4" transform="translate(0 9)"/>'
        +'<use href="#xwTrackP" stroke="#6b4a2e" stroke-width="30" stroke-dasharray="7 11" fill="none"/>'
        +'<use href="#xwTrackP" stroke="#dfe5f5" stroke-width="22" fill="none"/>'
        +'<use href="#xwTrackP" stroke="#2c2640" stroke-width="15" fill="none"/></g>';
      var tmp=document.createElementNS(NS,'path');tmp.setAttribute('d',pd);
      var len=tmp.getTotalLength(),PP=[],sArc=[],sAng=[];
      for(var q=0;q<=len;q+=14){var pt=tmp.getPointAtLength(q);PP.push([pt.x,pt.y])}
      ST.forEach(function(s){var best=0,bd=1e9;for(var q=0;q<=len;q+=3){var pt=tmp.getPointAtLength(q),dd=(pt.x-s[0])*(pt.x-s[0])+(pt.y-s[1])*(pt.y-s[1]);if(dd<bd){bd=dd;best=q}}sArc.push(best);var a1=tmp.getPointAtLength(Math.max(0,best-4)),a2=tmp.getPointAtLength(Math.min(len,best+4));sAng.push(Math.atan2(a2.y-a1.y,a2.x-a1.x))});
      var nearV=function(x,y,r){for(var k=0;k<PP.length;k++){var ddx=PP[k][0]-x,ddy=PP[k][1]-y;if(ddx*ddx+ddy*ddy<r*r)return true}return false};
      var nearStV=function(x,y){for(var k=0;k<n;k++){var s=ST[k][0]>CXV?1:-1,a=ST[k][0]-s*340,b=ST[k][0]+s*50;if(x>Math.min(a,b)&&x<Math.max(a,b)&&y>ST[k][1]-260&&y<ST[k][1]+95)return true}return false};
      var frontV=function(x,y){for(var k=0;k<PP.length;k++){if(Math.abs(PP[k][0]-x)<70&&PP[k][1]<y-10&&PP[k][1]>y-160)return true}return false};
      var trees=[],ntr=Math.min(640,Math.round((LEND+700)/6.5));
      for(i=0;i<ntr*3&&trees.length<ntr;i++){var tx=CXV+(R()-.5)*1400,ty=HZ+25+R()*(LEND+760-HZ);
        if(nearV(tx,ty,105)||nearStV(tx,ty)||(Math.pow((tx-LAKE[0])/(LAKE[2]+40),2)+Math.pow((ty-LAKE[1])/(LAKE[3]+40),2)<1)||(ty>LEND+250&&Math.abs(tx-(CXV+sl*150))<130&&ty<LEND+520))continue;
        trees.push([tx,ty,(.72+R()*.34)*(.62+.38*Math.min(1,(ty-HZ)/320)),R()<.5?1:2,R()<.16])}
      trees.sort(function(a,b){return a[1]-b[1]});
      var cot='';for(i=0;i<Math.round(LEND/300);i++){var cx0=CXV+(i%2?-1:1)*(215+R()*200),cy0=HZ+60+R()*(LEND+400-HZ);if(!nearV(cx0,cy0,95)&&!nearStV(cx0,cy0))cot+=cottage(cx0.toFixed(0),cy0.toFixed(0),(.85+R()*.2).toFixed(2),['#d98c5f','#c9a36b','#b7795a','#cf9a6a'][i%4])}
      var fr=trees.map(function(t){return frontV(t[0],t[1])});
      o+=cot+trees.filter(function(t,k){return !fr[k]}).map(function(t,k){return pineS(t[0],t[1],t[2],t[3],t[4],k)}).join('');
      var stG='';ST.forEach(function(s,k){stG+=stationSVGv(k,bs[k].textContent.trim(),s[0],s[1],s[0]>CXV?1:-1,sAng[k])});
      o+='<g class="xw-sts">'+stG+'</g>';var BK=o;o='';
      o+=trees.filter(function(t,k){return fr[k]}).map(function(t,k){return pineS(t[0],t[1],t[2],t[3],t[4],k+50)}).join('');
      var bt=CXV+sl*150,sm=[];[0,3,5].forEach(function(k){if(k<n-1){var s=ST[k][0]>CXV?1:-1;sm.push(snowman(ST[k][0]+s*110,ST[k][1]+150))}});
      o+=bigTree(bt,LEND+430,.95)+gift(bt-sl*80,LEND+455,38,30,'#d63a49')+gift(bt+sl*85,LEND+460,30,24,'#1f9a5c')+gift(bt-sl*45,LEND+472,26,22,'#3b6fd6')+sm.join('');
      var OXV=700,OYV=900,VBWV=2400,VBHV=[3600,3600,3600,LEND+1700,LEND+1700,LEND+1700];
      var layerSVG=function(cls,inner,h){return '<svg class="xw-lay '+cls+'" viewBox="'+(-OXV)+' '+(-OYV)+' '+VBWV+' '+h+'" preserveAspectRatio="none" aria-hidden="true">'+inner+'</svg>'};
      var LAYS=layerSVG('xw-l0',par[0][0],VBHV[0])+layerSVG('xw-l1',par[1][0],VBHV[1])+layerSVG('xw-l2',par[2][0],VBHV[2])+layerSVG('xw-l3 xw-bk',BK,VBHV[3])+layerSVG('xw-l4','<g class="xw-train"></g><g class="xw-smoke"></g><g class="xw-crew"></g>',VBHV[4])+layerSVG('xw-l5',o,VBHV[5]);
      var LF=[.97,.6,.4,0,0,0],VBW=VBWV;
      }
      var el=document.createElement('div');el.className=V?'xw xw-v':'xw';
      el.innerHTML='<div class="xw-vp" role="group" aria-label="Mapa del tren de la Navidad"><div class="xw-sc"><svg class="xw-defs" width="0" height="0" aria-hidden="true">'+DEFS+'</svg>'+LAYS+'<canvas class="xw-cv"></canvas></div></div><div class="xw-vg"></div>'
        +'<div class="xw-ttl"><small>Oficina de Talento Humano</small><b>'+esc(title)+'</b>'+(subt?'<span>'+esc(subt)+'</span>':'')+'</div>'
        +'<div class="xw-cuenta"><b class="xw-num">0</b><span>de '+n+' estaciones</span><div class="xw-bar"><i></i></div><div class="xw-bt"><button type="button" class="xw-b xw-act" aria-expanded="false">🎁 Actividades</button><button type="button" class="xw-b xw-ex">'+(edit?'⛶ Pantalla completa':'✕ Salir de la Navidad')+'</button></div></div><div class="xw-menu" role="menu">'+bs.map(function(b,k){return '<button type="button" class="xw-mi" role="menuitem" data-k="'+k+'"><i>'+(k+1)+'</i><span>'+esc(b.textContent.trim())+'</span><em>⭐</em></button>'}).join('')+'</div>'
        +'<section class="xw-card" aria-live="polite"><h2></h2><p></p><div class="xw-row"><button type="button" class="xw-b xw-pri xw-enter">Entrar</button><button type="button" class="xw-b xw-cl">Cerrar</button></div></section>'
        +'<div class="xw-prompt"><button type="button" class="xw-b xw-pri xw-go"></button></div>'
        +'<div class="xw-desl" aria-hidden="true"><i>⌄<br>⌄</i>Desliza para explorar</div><nav class="xw-ui" aria-label="Controles del tren"><button type="button" class="xw-b xw-pv" aria-label="Estación anterior">◀</button><button type="button" class="xw-b xw-play">▶ Recorrido</button><button type="button" class="xw-b xw-nx" aria-label="Estación siguiente">▶</button><button type="button" class="xw-b xw-zi" aria-label="Acercar">+</button><button type="button" class="xw-b xw-zo" aria-label="Alejar">−</button></nav>'
        +(telon&&!edit?'<div class="xw-tel"><div class="xw-tcen">'+santaFace()+'<h2>'+esc(title)+'</h2><p>'+esc(subt||'Una carrilera, siete estaciones')+'</p></div><div class="xw-tl i"></div><div class="xw-tl d"></div><div class="xw-valla"></div><div class="xw-cartel"><button type="button" class="xw-open">Abrir el telón</button><button type="button" class="sec xw-skip">Saltar la introducción</button></div></div>':'');
      sub.insertBefore(el,sub.firstChild);
      [].forEach.call(sub.querySelectorAll('.sub2'),function(s2,k){var h=document.createElement('div');h.className='xw-pnh';h.innerHTML='<span>Estación '+(k+1)+' de '+n+'</span><b>'+esc(bs[k]?bs[k].textContent.trim():'')+'</b><button type="button" class="xw-x">✕ Volver al mapa</button>';s2.insertBefore(h,s2.firstChild)});
      var svg=el,lays=[].slice.call(el.querySelectorAll('.xw-lay')),lastS=0,vp=el.querySelector('.xw-vp'),sc=el.querySelector('.xw-sc'),trainG=svg.querySelector('.xw-train'),smokeG=svg.querySelector('.xw-smoke'),crewG=svg.querySelector('.xw-crew'),
          play=el.querySelector('.xw-play'),card=el.querySelector('.xw-card'),goB=el.querySelector('.xw-go'),sts=[].slice.call(svg.querySelectorAll('.xw-st')),track=svg.querySelector('#xwTrackP'),
          numE=el.querySelector('.xw-num'),barE=el.querySelector('.xw-bar i'),tel=el.querySelector('.xw-tel');
      var offs=[0,86,162,238],pcs=[];
      for(i=3;i>=0;i--){var g=document.createElementNS(NS,'g');g.innerHTML=i===0?locoSVG():wagonSVG(i);trainG.appendChild(g);pcs[i]=g}
      var crew=[];
      [[0,'🎅',34,-6,-6],[1,'🦌',26,-16,-2],[1,'🦌',26,14,-2],[2,'🧝',26,0,-4],[3,'🎁',24,0,-2]].forEach(function(c){var t=document.createElementNS(NS,'text');t.setAttribute('font-size',c[2]);t.setAttribute('text-anchor','middle');t.setAttribute('class','xw-em');t.textContent=c[1];crewG.appendChild(t);crew.push({t:t,p:c[0],dx:c[3],dy:c[4]})});
      var cur=0,headS=0,moving=false,mv=null,vis=true,intro=!RM,introWait=false,t0=0,playing=0,timer=0,full=false,seenFull=false,parts=[],lastSp=0,visited={},nv=0,
          cam={x:ST[0][0],y:600,z:1,fx:ST[0][0]},drag=null,userCam=0;
      function tgt(i){return sArc[i]+22}
      function startS(){return Math.max(0,sArc[0]-900)}
      function pose(s){s=Math.max(0,Math.min(len-2,s));var p=track.getPointAtLength(s),p2=track.getPointAtLength(s+2);return {x:p.x,y:p.y,a:Math.atan2(p2.y-p.y,p2.x-p.x)}}
      function descr(k){var s2=sub.querySelectorAll('.sub2')[k];if(!s2)return '';var e=[].slice.call(s2.querySelectorAll('p,.callout,.note,li')).filter(function(x){return !x.closest('.xw-pnh')&&(x.textContent||'').trim().length>24})[0];var t=e?e.textContent.trim().replace(/\s+/g,' '):'';return t.length>170?t.slice(0,167)+'…':t}
      function setSel(i){cur=i;if(typeof mi!=='undefined')mi.forEach(function(m,k){m.classList.toggle('on',k===i)});sts.forEach(function(s,k){s.classList.toggle('on',k===i)});if(!bs[i].classList.contains('on'))bs[i].click()}
      function showCard(){var k=cur;card.querySelector('h2').textContent=bs[k].textContent.trim();card.querySelector('p').textContent=descr(k)||'Estación '+(k+1)+' de '+n;el.classList.add('xw-cardon')}
      function hideCard(){el.classList.remove('xw-cardon','xw-promptOn')}
      function openPanel(){if(!full)return;hideCard();sub.classList.remove('xw-closed');sub.classList.add('xw-open');if(!visited[cur]){visited[cur]=1;nv++;sts[cur].classList.add('v');mi[cur]&&mi[cur].classList.add('v');numE.textContent=nv;barE.style.width=(nv/n*100)+'%'}}
      function closePanel(){sub.classList.add('xw-closed');sub.classList.remove('xw-open')}
      function drive(i,user){
        i=Math.max(0,Math.min(n-1,i));if(moving||intro||introWait)return;deslOff();userCam=0;
        if(i===cur){setSel(i);if(full){if(playing||!user)openPanel();else{showCard();el.classList.add('xw-promptOn')}}else bs[i].click();return}
        closePanel();hideCard();setSel(i);moving=true;
        var dist=Math.abs(tgt(i)-headS);mv={from:headS,to:tgt(i),t:performance.now(),d:RM?1:Math.max(1800,Math.min(4600,dist*2.2))};
        if(user)stopPlay()}
      function arrive(){moving=false;mv=null;setTimeout(function(){deslOn(12000)},650);if(full){if(playing)setTimeout(openPanel,600);else{showCard();goB.textContent='Entrar a «'+bs[cur].textContent.trim()+'»';el.classList.add('xw-promptOn')}}}
      var desl=el.querySelector('.xw-desl'),deslT=0,deslV=0;try{deslV=!!sessionStorage.getItem('xwDeslOk')}catch(e){}
      function deslOff(){if(!desl)return;clearTimeout(deslT);desl.classList.remove('on')}
      function deslOk(){deslOff();if(deslV)return;deslV=1;try{sessionStorage.setItem('xwDeslOk','1')}catch(e){}}
      function deslOn(ms){if(!V||!desl||deslV||!full||moving||intro||playing||sub.classList.contains('xw-open'))return;
        var r=el.getBoundingClientRect(),low=r.height;['.xw-card','.xw-prompt','.xw-ui'].forEach(function(q){var x=el.querySelector(q);if(!x)return;var b=x.getBoundingClientRect(),cs=getComputedStyle(x);if(b.height&&cs.display!=='none'&&cs.visibility!=='hidden'&&(q==='.xw-ui'||el.classList.contains(q==='.xw-card'?'xw-cardon':'xw-promptOn')))low=Math.min(low,b.top-r.top)});
        desl.style.top=Math.max(150,low-desl.offsetHeight-14)+'px';desl.classList.add('on');clearTimeout(deslT);if(ms)deslT=setTimeout(deslOff,ms)}
      function stopPlay(){playing=0;clearTimeout(timer);play.textContent='▶ Recorrido'}
      function nextAuto(){if(!playing)return;if(cur>=n-1){stopPlay();return}drive(cur+1);timer=setTimeout(nextAuto,9500)}
      play.addEventListener('click',function(){deslOff();if(playing){stopPlay();return}playing=1;play.textContent='❚❚ Detener';hideCard();if(cur>=n-1){drive(0)}else closePanel();timer=setTimeout(nextAuto,cur>=n-1?5200:900)});
      el.querySelector('.xw-pv').addEventListener('click',function(){stopPlay();drive(cur-1,true)});
      el.querySelector('.xw-nx').addEventListener('click',function(){stopPlay();drive(cur+1,true)});
      el.querySelector('.xw-zi').addEventListener('click',function(){cam.z=Math.min(1.9,cam.z*1.25)});
      el.querySelector('.xw-zo').addEventListener('click',function(){cam.z=Math.max(.6,cam.z/1.25)});
      var menu=el.querySelector('.xw-menu'),actB=el.querySelector('.xw-act'),mi=[].slice.call(menu.querySelectorAll('.xw-mi'));
      function menuTo(o){el.classList.toggle('xw-menuOn',o);actB.setAttribute('aria-expanded',o?'true':'false')}
      actB.addEventListener('click',function(e){e.stopPropagation();menuTo(!el.classList.contains('xw-menuOn'))});
      mi.forEach(function(m,k){m.addEventListener('click',function(e){e.stopPropagation();menuTo(false);stopPlay();if(!full&&!edit)return;drive(k,true)})});
      el.addEventListener('click',function(e){if(!e.target.closest('.xw-menu,.xw-act'))menuTo(false)});
      goB.addEventListener('click',openPanel);el.querySelector('.xw-enter').addEventListener('click',openPanel);el.querySelector('.xw-cl').addEventListener('click',function(){hideCard();setTimeout(function(){deslOn(0)},450)});
      sts.forEach(function(s,k){s.addEventListener('click',function(e){if(drag&&drag.moved)return;e.stopPropagation();drive(k,true)});s.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();drive(k,true)}})});
      [].forEach.call(sub.querySelectorAll('.xw-x'),function(b){b.addEventListener('click',function(){stopPlay();closePanel();showCard();el.classList.add('xw-promptOn');goB.textContent='Entrar a «'+bs[cur].textContent.trim()+'»'})});
      document.addEventListener('keydown',function(e){if(!full||(!sub.classList.contains('on')&&!edit))return;var open=sub.classList.contains('xw-open');if(e.key==='Escape'){if(el.classList.contains('xw-menuOn'))menuTo(false);else if(open)closePanel();else exit()}else if(e.key==='ArrowRight'&&!open){stopPlay();drive(cur+1,true)}else if(e.key==='ArrowLeft'&&!open){stopPlay();drive(cur-1,true)}else if(e.key==='Enter'&&!open&&el.classList.contains('xw-promptOn')){openPanel()}});
      // arrastrar para mirar alrededor
      vp.addEventListener('pointerdown',function(e){if(e.button>0)return;drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false,id:e.pointerId}});
      window.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)+Math.abs(dy)<7)return;drag.moved=true;deslOk();userCam=1;sc.classList.add('xw-grab');var k=vb.w/vp.clientWidth;if(V){cam.x=Math.max(CXV-220,Math.min(CXV+220,drag.cx-dx*k));cam.y=Math.max(0,Math.min(LEND+500,drag.cy-dy*k))}else{cam.x=Math.max(300,Math.min(W-300,drag.cx-dx*k));cam.y=Math.max(480,Math.min(700,drag.cy-dy*k))}});
      window.addEventListener('pointerup',function(){if(!drag)return;sc.classList.remove('xw-grab');var d=drag;setTimeout(function(){if(drag===d)drag=null},0)});
      // telón
      function abrirTelon(skip){if(!tel)return;tel.classList.add('abre');setTimeout(function(){tel.remove();tel=null;introWait=false;t0=0;intro=true},skip?60:4200);if(skip)tel.classList.add('rapido')}
      if(tel){el.querySelector('.xw-open').addEventListener('click',function(){abrirTelon(false)});el.querySelector('.xw-skip').addEventListener('click',function(){abrirTelon(true)})}
      function enter(){if(full)return;full=true;sub.classList.add('xw-full','xw-closed');sub.classList.remove('xw-open');document.documentElement.classList.add('xw-lock');
        if(edit)el.querySelector('.xw-ex').textContent='✕ Cerrar pantalla completa';
        setSel(cur);size();userCam=0;if(!seenFull&&!RM){seenFull=true;intro=true;introWait=true;t0=0;headS=startS();var wn=0;setTimeout(function w(){var xi=document.getElementById('xmIntro'),hid=xi&&(getComputedStyle(xi).display==='none'||getComputedStyle(xi).visibility==='hidden');if(xi&&!hid&&++wn<70)return setTimeout(w,200);introWait=false;t0=0;intro=true},250)}else{intro=false;if(!moving)headS=tgt(cur)}
        if(!introWait&&!moving&&!intro){setTimeout(function(){deslOn(12000)},650);showCard();el.classList.add('xw-promptOn');goB.textContent='Entrar a «'+bs[cur].textContent.trim()+'»'}}
      function exit(){if(!full)return;stopPlay();full=false;hideCard();sub.classList.remove('xw-full','xw-closed','xw-open');document.documentElement.classList.remove('xw-lock');
        if(edit){el.querySelector('.xw-ex').textContent='⛶ Pantalla completa';size();return}
        var sn=sub.closest('.panel')&&sub.closest('.panel').querySelector('.subnav'),other=sn&&[].slice.call(sn.querySelectorAll('.sbtn')).filter(function(b){return b.getAttribute('data-s')!==sub.getAttribute('data-sub')})[0];
        if(other)other.click();else{var home=document.querySelector('.tab[data-t="inicio"]')||document.querySelector('.tab');if(home)home.click()}}
      el.querySelector('.xw-ex').addEventListener('click',function(){full?exit():enter()});
      if(!edit){
        var pan=sub.closest('.panel');
        function sync2(){var on=sub.classList.contains('on')&&(!pan||pan.classList.contains('active'));
          if(on&&!full)enter();
          else if(!on&&full){full=false;stopPlay();hideCard();sub.classList.remove('xw-full','xw-closed','xw-open');document.documentElement.classList.remove('xw-lock')}}
        var mo=new MutationObserver(sync2);mo.observe(sub,{attributes:true,attributeFilter:['class']});if(pan)mo.observe(pan,{attributes:true,attributeFilter:['class']});
        if(sub.classList.contains('on'))setTimeout(sync2,60)}
      // nieve
      var cv=el.querySelector('.xw-cv'),cx=cv.getContext('2d'),fl=[],dpr=Math.min(2,devicePixelRatio||1),cw=0,ch=0,vb={x:0,y:0,w:1440,h:900};
      function rs(){cw=cv.width=sc.clientWidth*dpr;ch=cv.height=sc.clientHeight*dpr}
      function size(){rs()}
      for(var f=0;f<170;f++)fl.push({x:Math.random(),y:Math.random(),r:.5+Math.random()*2.6,v:.0007+Math.random()*.0022,d:Math.random()*6.28,l:Math.random()<.35?1:0});
      function ease(u){return u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2}
      function frame(t){
        requestAnimationFrame(frame);
        if((!vis&&!full)||document.hidden||(!full&&!edit&&!sub.classList.contains('on')))return;
        if(!t0)t0=t;var tt=(t-t0)/1000;
        if(introWait){headS=startS()}
        else if(intro){var u=Math.min(1,tt/4.4);headS=startS()+(tgt(0)-startS())*(1-Math.pow(1-u,3));if(u>=1){intro=false;headS=tgt(0);setSel(0);if(full){setTimeout(function(){deslOn(12000)},650);showCard();goB.textContent='Entrar a «'+bs[0].textContent.trim()+'»';el.classList.add('xw-promptOn')}}}
        else if(mv){var u2=Math.min(1,(t-mv.t)/mv.d);headS=mv.from+(mv.to-mv.from)*ease(u2);if(u2>=1){headS=mv.to;arrive()}}
        var run=(intro&&!introWait)||moving,bob=run?Math.sin(tt*18)*.9:0;
        for(var k=0;k<4;k++){var ps=pose(headS-offs[k]);pcs[k].setAttribute('transform','translate('+ps.x.toFixed(1)+' '+(ps.y+(k?bob*(k%2?1:-1):bob)).toFixed(1)+') rotate('+(ps.a*180/Math.PI).toFixed(2)+')');pcs[k]._p=ps}
        var hop=(!run&&!RM)?Math.abs(Math.sin(tt*3))*3:0;
        crew.forEach(function(c){var ps=pcs[c.p]._p;c.t.setAttribute('x',(ps.x+c.dx).toFixed(1));c.t.setAttribute('y',(ps.y+c.dy+9-hop).toFixed(1))});
        if(run&&!RM&&t-lastSp>110){lastSp=t;var l0=pcs[0]._p,cxp=l0.x+Math.cos(l0.a)*36,cyp=l0.y+Math.sin(l0.a)*36;var c=document.createElementNS(NS,'circle');c.setAttribute('fill','#fff');c.setAttribute('r','7');smokeG.appendChild(c);parts.push({c:c,x:cxp,y:cyp,vx:(Math.random()-.5)*.5-.2,vy:-.9-Math.random()*.5,l:1})}
        for(var q=parts.length-1;q>=0;q--){var pp=parts[q];pp.x+=pp.vx;pp.y+=pp.vy;pp.l-=.012;if(pp.l<=0){pp.c.remove();parts.splice(q,1);continue}pp.c.setAttribute('cx',pp.x.toFixed(1));pp.c.setAttribute('cy',pp.y.toFixed(1));pp.c.setAttribute('r',(7+(1-pp.l)*20).toFixed(1));pp.c.setAttribute('opacity',(pp.l*.6).toFixed(2))}
        // cámara: sigue al tren; en reposo, encuadra la estación
        if(V){   // cámara vertical: ancho fijo en unidades del mundo, baja siguiendo al tren
          var vw=Math.max(540,vp.clientWidth/1.1)/cam.z,vh=vw*vp.clientHeight/Math.max(1,vp.clientWidth);
          if(!userCam){var S0=vp.clientWidth/vw,ty;if(run||moving)ty=pcs[0]._p.y+vh*.1;else{   // en reposo: la estación queda entre la cabecera y la tarjeta
            var tB=el.querySelector('.xw-ttl'),cB=el.querySelector('.xw-cuenta'),top=Math.max(tB.offsetTop+tB.offsetHeight,cB.offsetTop+cB.offsetHeight)+6,
                bot=el.classList.contains('xw-cardon')?card.offsetTop:vp.clientHeight-90,fpx=(top+bot)/2;if(bot-top<215*S0)fpx=top+108*S0;ty=ST[cur][1]-65-fpx/S0+vh/2}
            cam.y+=(ty-cam.y)*(RM?1:.06);cam.x+=(CXV-cam.x)*(RM?1:.06)}
          var cyy=Math.max(vh/2-250,Math.min(LEND+700-vh/2,cam.y)),cxx=cam.x;
          vb.x=cxx-vw/2;vb.y=cyy-vh/2;vb.w=vw;vb.h=vh;var S=vp.clientWidth/vw;
          if(Math.abs(S-lastS)>.002){lastS=S;lays.forEach(function(l,k){l.style.width=(VBWV*S).toFixed(0)+'px';l.style.height=(VBHV[k]*S).toFixed(0)+'px'})}
          for(var pi=0;pi<lays.length;pi++)lays[pi].style.transform='translate3d('+(-(OXV+vb.x)*S).toFixed(1)+'px,'+(-(OYV+(1-LF[pi])*vb.y)*S).toFixed(1)+'px,0)';
        }else{
        var asp=Math.max(.3,vp.clientWidth/Math.max(1,vp.clientHeight)),vh=900/cam.z,vw=vh*asp;
        if(!userCam){var hx=pcs[0]._p.x+Math.cos(pcs[0]._p.a)*60,tx=(run||moving)?hx-40:ST[cur][0]+ (vw<900?0:60);cam.x+=(tx-cam.x)*(RM?1:.06);cam.y+=((run||moving?pcs[0]._p.y-90:620)-cam.y)*.04}
        var cxx=Math.max(vw/2-200,Math.min(W-vw/2+200,cam.x)),cyy=Math.max(vh/2-60,Math.min(1060-vh/2,cam.y));
        vb.x=cxx-vw/2;vb.y=cyy-vh/2;vb.w=vw;vb.h=vh;var S=vp.clientHeight/vh;
        if(Math.abs(S-lastS)>.002){lastS=S;lays.forEach(function(l){l.style.width=(VBW*S).toFixed(0)+'px';l.style.height=(2200*S).toFixed(0)+'px'})}
        for(var pi=0;pi<lays.length;pi++)lays[pi].style.transform='translate3d('+(-(800+(1-LF[pi])*vb.x)*S).toFixed(1)+'px,'+(-(700+vb.y)*S).toFixed(1)+'px,0)';
        }
        if(!RM){if(!cw)rs();cx.clearRect(0,0,cw,ch);for(var i2=0;i2<fl.length;i2++){var p=fl[i2];p.y+=p.v*(p.l?1.5:1);p.d+=.01;p.x+=Math.sin(p.d)*.0007;if(p.y>1.02){p.y=-.02;p.x=Math.random()}if(p.x<0)p.x=1;if(p.x>1)p.x=0;cx.beginPath();cx.fillStyle='rgba(255,255,255,'+(p.l?.95:.6)+')';cx.arc(p.x*cw,p.y*ch,p.r*(p.l?1.5:1)*dpr,0,6.28);cx.fill()}}
      }
      var first=0;bs.forEach(function(b,i){if(b.classList.contains('on'))first=i});cur=first;headS=tgt(cur);sts[cur].classList.add('on');cam.x=ST[cur][0];if(V){cam.x=CXV;cam.y=ST[cur][1]}
      closePanel();size();window.addEventListener('resize',size);
      if('IntersectionObserver' in window){new IntersectionObserver(function(en){var was=vis;vis=en[0].isIntersecting;if(!vis)stopPlay();else if(!was&&intro)t0=0},{threshold:.01}).observe(el)}
      var fly=document.createElement('div');fly.className='xw-fly';fly.setAttribute('aria-hidden','true');fly.innerHTML='<svg viewBox="0 0 300 80" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(255 0)"><ellipse cx="0" cy="40" rx="16" ry="7"/><path d="M12 36 L22 26 L30 28 L27 33 L19 38Z"/><path d="M-10 46 L-14 62 M-4 47 L-6 62 M8 47 L12 62 M14 46 L19 60" stroke-width="2.4" fill="none"/><path d="M26 27 L24 15 M24 15 L19 11 M24 15 L29 10 M29 28 L31 17 M31 17 L36 14" stroke-width="1.8" fill="none"/></g><g transform="translate(215 0)"><ellipse cx="0" cy="40" rx="16" ry="7"/><path d="M12 36 L22 26 L30 28 L27 33 L19 38Z"/><path d="M-10 46 L-14 62 M-4 47 L-6 62 M8 47 L12 62 M14 46 L19 60" stroke-width="2.4" fill="none"/><path d="M26 27 L24 15 M24 15 L19 11 M24 15 L29 10 M29 28 L31 17 M31 17 L36 14" stroke-width="1.8" fill="none"/></g><g transform="translate(175 0)"><ellipse cx="0" cy="40" rx="16" ry="7"/><path d="M12 36 L22 26 L30 28 L27 33 L19 38Z"/><path d="M-10 46 L-14 62 M-4 47 L-6 62 M8 47 L12 62 M14 46 L19 60" stroke-width="2.4" fill="none"/><path d="M26 27 L24 15 M24 15 L19 11 M24 15 L29 10 M29 28 L31 17 M31 17 L36 14" stroke-width="1.8" fill="none"/></g><path d="M170 42 Q120 48 100 52" stroke-width="1.6" fill="none"/><path d="M30 54 Q30 66 46 66 L100 66 Q112 66 110 52 L108 44 L38 44Z"/><path d="M22 70 Q40 74 112 72 Q122 70 124 60" stroke-width="3.2" fill="none"/><circle cx="82" cy="32" r="8"/><path d="M75 28 Q80 14 92 22 L90 28Z"/><circle cx="94" cy="22" r="3"/><ellipse cx="52" cy="36" rx="16" ry="12"/></g></svg>';el.appendChild(fly);
      function volar(){if(!RM&&vis&&(full||edit)&&!sub.classList.contains('xw-open')&&!introWait&&!intro){fly.style.top=(1+Math.random()*7)+'%';fly.classList.remove('go');void fly.offsetWidth;fly.classList.add('go')}setTimeout(volar,18000+Math.random()*14000)}
      setTimeout(volar,7000);
      // al pulsar un sub-botón (editor o fuera del mapa) el tren también se mueve
      var mo2=new MutationObserver(function(){var k=bs.findIndex(function(b){return b.classList.contains('on')});if(k>=0&&k!==cur&&!moving&&!intro&&!introWait){closePanel();hideCard();setSel(k);moving=true;var d=Math.abs(tgt(k)-headS);mv={from:headS,to:tgt(k),t:performance.now(),d:RM?1:Math.max(1800,Math.min(4600,d*2.2))}}});
      bs.forEach(function(b){mo2.observe(b,{attributes:true,attributeFilter:['class']})});
      requestAnimationFrame(frame);setTimeout(size,300);
      var rtV=0;window.addEventListener('resize',function(){clearTimeout(rtV);rtV=setTimeout(function(){if(xwVert()!==V){try{sessionStorage.setItem('xwNoIntro','1')}catch(e){}location.reload()}},400)});
      if(RM){intro=false}
    });
  }
  world();
})();
;
/* Fotos que no cargan: se ocultan para no mostrar un recuadro roto y se avisa en la consola qué archivo falta */
document.addEventListener('error',function(e){var im=e.target;if(!im||im.tagName!=='IMG'||!im.closest('.sub2'))return;var f=im.closest('figure')||im;if(f.classList&&(f.classList.contains('xw-ph')||f.classList.contains('xw-keep'))){f.classList.add('xw-ph-no');im.style.visibility='hidden'}else f.style.display='none';try{console.warn('Imagen no encontrada: '+im.getAttribute('src'))}catch(x){}},true);

;/* Cronograma «Expreso Navideño · Súbete a la agenda de diciembre» (textos tal cual la pieza de Comunicación Interna) */
(function(){

 function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 [].forEach.call(document.querySelectorAll('.sub[data-tren] .xw'),function(xw){var src=xw.parentNode.querySelector('.xw-crono-src');if(!src)return;var SP;try{SP=JSON.parse(src.getAttribute('data-spec'))}catch(e){return}var CRONO=SP.i||[];
 var bt=xw.querySelector('.xw-bt'),act=xw.querySelector('.xw-act');if(!bt)return;
 var b=document.createElement('button');b.type='button';b.className='xw-b xw-cro';b.setAttribute('aria-haspopup','dialog');b.textContent='🗓️ Cronograma';
 if(act&&act.nextSibling)bt.insertBefore(b,act.nextSibling);else bt.appendChild(b);
 var ov=document.createElement('div');ov.className='xw-crono';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label',(SP.t||'Cronograma')+': '+(SP.s||''));
 ov.innerHTML='<div class="xw-cbox"><header class="xw-chd"><div><h2>'+esc(SP.t||'Cronograma')+'</h2><p>'+esc(SP.s||'')+'</p></div><button type="button" class="xw-cx">✕ Volver al mapa</button></header><ol class="xw-cl2">'
  +CRONO.map(function(c,k){return '<li><i aria-hidden="true">'+(k?'🎁':'🚂')+'</i><div><b>'+esc(c[0])+'</b>'+esc(c[1])+'</div></li>'}).join('')
  +'</ol><p class="xw-cft">'+esc(SP.f||'')+'</p></div>';
 xw.appendChild(ov);
 function open(){var pl=xw.querySelector('.xw-play');if(pl&&/Detener/.test(pl.textContent))pl.click();xw.classList.remove('xw-menuOn');ov.classList.add('on');ov.querySelector('.xw-cbox').scrollTop=0;ov.querySelector('.xw-cx').focus()}
 function close(){ov.classList.remove('on');b.focus()}
 b.addEventListener('click',function(e){e.stopPropagation();open()});
 ov.addEventListener('click',function(e){if(e.target===ov||e.target.closest('.xw-cx'))close()});
 ov.addEventListener('pointerdown',function(e){e.stopPropagation()});
 document.addEventListener('keydown',function(e){if(!ov.classList.contains('on'))return;if(e.key==='Escape'){close()}if(/^(Escape|ArrowLeft|ArrowRight|Enter)$/.test(e.key)&&!(e.key==='Enter'&&e.target.closest&&e.target.closest('.xw-cx'))){e.stopImmediatePropagation();if(e.key!=='Enter')e.preventDefault()}},true);
 });
})();
;/* Ventana modal para las tarjetas «Abrir ↗» (.xw-pp-go): muestra el contenido de su .xw-pp-src */
(function(){
 var m=document.createElement('div');m.id='xwPP';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
 m.innerHTML='<div class="rp-box"><div class="rp-hd"><b></b><button type="button" class="rp-x" aria-label="Cerrar">✕</button></div><div class="rp-bd"></div></div>';
 document.body.appendChild(m);var last=null;
 function open(card){var src=card.parentNode.querySelector('.xw-pp-src');if(!src)return;last=card;
  m.querySelector('.rp-hd b').textContent=src.getAttribute('data-title')||'';m.setAttribute('aria-label',src.getAttribute('data-title')||'');
  m.classList.toggle('g',src.getAttribute('data-size')==='grande');
  var bd=m.querySelector('.rp-bd');bd.innerHTML=src.innerHTML;bd.scrollTop=0;m.querySelector('.rp-box').scrollTop=0;
  [].forEach.call(bd.querySelectorAll('[data-r]'),function(x){x.classList.add('in')});m.classList.add('on');m.querySelector('.rp-x').focus()}
 function close(){m.classList.remove('on');m.querySelector('.rp-bd').innerHTML='';if(last)try{last.focus()}catch(e){}}
 document.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('.xw-pp-go');if(c&&!m.contains(c)){e.preventDefault();open(c)}});
 document.addEventListener('keydown',function(e){var c=e.target.closest&&e.target.closest('.xw-pp-go');if(c&&(e.key==='Enter'||e.key===' ')&&!m.classList.contains('on')){e.preventDefault();e.stopImmediatePropagation();open(c)}},true);
 m.addEventListener('click',function(e){if(e.target===m||e.target.closest('.rp-x'))close()});
 document.addEventListener('keydown',function(e){if(!m.classList.contains('on'))return;if(/^(Escape|ArrowLeft|ArrowRight)$/.test(e.key)){e.stopImmediatePropagation();e.preventDefault();if(e.key==='Escape')close()}},true);
})();

;/* Calendario de novenas: mes / semana / día */
(function(){
 var MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
     MC=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],
     DS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],DOW=['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'];
 function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function P(d){var a=d.split('-');return new Date(+a[0],+a[1]-1,+a[2])}
 function K(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
 function add(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
 function mon(d){var w=(d.getDay()+6)%7;return add(d,-w)}
 [].forEach.call(document.querySelectorAll('.xw-cal'),function(el){
  var sp;try{sp=JSON.parse(el.getAttribute('data-spec'))}catch(e){return}
  var ev=(sp.ev||[]).slice().sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0}),by={};
  ev.forEach(function(e){var d=P(e.d),f=P(e.e||e.d);for(;d<=f;d=add(d,1))(by[K(d)]=by[K(d)]||[]).push(e)});
  var m0=sp.mes?P(sp.mes+'-01'):(ev[0]?P(ev[0].d):new Date()),view='mes',cur=ev[0]?P(ev[0].d):m0;cur=new Date(cur);var month=new Date(m0.getFullYear(),m0.getMonth(),1);
  el.innerHTML='<div class="xw-cbar"><div class="xw-cvw" role="group" aria-label="Vista"><button type="button" data-v="mes">Mes</button><button type="button" data-v="semana">Semana</button><button type="button" data-v="dia">Día</button></div><div class="xw-cnav"><button type="button" class="pv" aria-label="Anterior">‹</button><b aria-live="polite"></b><button type="button" class="nx" aria-label="Siguiente">›</button></div></div><div class="xw-cwrap"><div class="xw-cmain"></div><div class="xw-clist"></div></div>';
  var main=el.querySelector('.xw-cmain'),list=el.querySelector('.xw-clist'),lab=el.querySelector('.xw-cnav b');
  function item(e){var d=P(e.d);return '<li><b>'+d.getDate()+' '+MC[d.getMonth()]+'</b><div><strong>'+esc(e.t)+'</strong>'+(e.x?'<p>'+esc(e.x)+'</p>':'')+(e.c?'<small>'+esc(e.c)+'</small>':'')+'</div></li>'}
  function inRange(a,b){return ev.filter(function(e){var d=P(e.d);return d>=a&&d<=b})}
  function render(){
   [].forEach.call(el.querySelectorAll('.xw-cvw button'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===view);b.setAttribute('aria-pressed',b.getAttribute('data-v')===view)});
   el.classList.toggle('xw-cday-v',view==='dia');var o='',L=[],t='';
   if(view==='mes'){
    var y=month.getFullYear(),mo=month.getMonth(),first=new Date(y,mo,1),last=new Date(y,mo+1,0),st=mon(first);
    lab.textContent=MES[mo]+' '+y;o='<div class="xw-cgrid">'+DOW.map(function(d){return '<div class="xw-cdow">'+d+'</div>'}).join('');
    for(var d=st;d<=last||((d.getDay()+6)%7)!==0;d=add(d,1)){var k=K(d),es=by[k]||[],out=d.getMonth()!==mo;
     o+='<button type="button" class="xw-cday'+(out?' out':'')+(es.length?' has':'')+'" data-d="'+k+'"'+(out?' tabindex="-1" aria-hidden="true"':' aria-label="'+d.getDate()+' de '+MES[mo]+(es.length?': '+esc(es.map(function(e){return e.t}).join(', ')):'')+'"')+'><span>'+d.getDate()+'</span>'+es.map(function(e){return '<i class="xw-chip">'+esc(e.t)+'</i>'}).join('')+'</button>'}
    o+='</div>';L=inRange(first,last);t='Eventos de '+MES[mo];
   }else if(view==='semana'){
    var a=mon(cur),b=add(a,6);lab.textContent=a.getDate()+' '+MC[a.getMonth()]+' – '+b.getDate()+' '+MC[b.getMonth()]+' '+b.getFullYear();
    o='<div class="xw-cgrid xw-cweek">'+DOW.map(function(d){return '<div class="xw-cdow">'+d+'</div>'}).join('');
    for(var q=0;q<7;q++){var dd=add(a,q),es2=by[K(dd)]||[];o+='<div class="xw-cday'+(es2.length?' has':'')+'"><span>'+DS[dd.getDay()].slice(0,3)+' '+dd.getDate()+'</span>'+(es2.length?es2.map(function(e){return '<i class="xw-chip">'+esc(e.t)+'</i>'}).join(''):'<em>Sin novena</em>')+'</div>'}
    o+='</div>';L=inRange(a,b);t='Eventos de la semana';
   }else{
    lab.textContent=DS[cur.getDay()]+' '+cur.getDate()+' de '+MES[cur.getMonth()];var es3=by[K(cur)]||[];
    o=es3.length?'<div class="xw-clist"><ol>'+es3.map(item).join('')+'</ol></div>':'<div class="xw-cempty">No hay novena este día.</div>';L=[];t='';
   }
   main.innerHTML=o;list.innerHTML=view==='dia'?'':(L.length?'<h4>'+t+'</h4><ol>'+L.map(item).join('')+'</ol>':'<div class="xw-cempty">No hay novenas en este periodo.</div>');
   list.style.display=view==='dia'?'none':'';
  }
  el.querySelector('.xw-cvw').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;view=b.getAttribute('data-v');if(view==='mes')month=new Date(cur.getFullYear(),cur.getMonth(),1);render()});
  el.querySelector('.pv').addEventListener('click',function(){step(-1)});el.querySelector('.nx').addEventListener('click',function(){step(1)});
  function step(n){if(view==='mes'){month=new Date(month.getFullYear(),month.getMonth()+n,1);cur=new Date(month)}else if(view==='semana')cur=add(cur,7*n);else cur=add(cur,n);render()}
  main.addEventListener('click',function(e){var c=e.target.closest('.xw-cday[data-d]');if(!c||c.classList.contains('out'))return;cur=P(c.getAttribute('data-d'));view='dia';render()});
  render();
 });
})();

