
(function(){var r=document.currentScript.parentNode;r.addEventListener('click',function(e){var x=e.target.closest('.at .r');if(!x)return;var on=x.classList.contains('open');[].forEach.call(r.querySelectorAll('.at .r'),function(y){y.classList.remove('open')});if(!on)x.classList.add('open')})})();

(function(){var r=document.currentScript.parentNode,lb=r.querySelector('.lb');if(!lb)return;r.addEventListener('click',function(e){if(e.target.closest('.cbtn'))lb.classList.add('on');else if(lb.classList.contains('on')&&(e.target.closest('.lb')))lb.classList.remove('on')})})();

(function(){var v=document.currentScript.parentNode;if(!v||v.getAttribute('data-done'))return;v.setAttribute('data-done','1');v.classList.add('js');
var S=[].slice.call(v.querySelectorAll('.s')),D=[].slice.call(v.querySelectorAll('.ds button')),C=v.querySelector('.nv .c'),k=0;
function fmt(n){return '$'+Math.round(n).toLocaleString('es-CO')}
function cnt(el,to){var t0=null,f=+el.getAttribute('data-cur')||0;function st(t){if(t0==null)t0=t;var p=Math.min(1,(t-t0)/700),e=1-Math.pow(1-p,3),x=f+(to-f)*e;el.textContent=fmt(x);el.setAttribute('data-cur',x);if(p<1)requestAnimationFrame(st);else{el.setAttribute('data-cur',to);el.classList.toggle('z',to===0)}}requestAnimationFrame(st)}
var sc='a';
function proj(){var rows=[].slice.call(v.querySelectorAll('.pj .row')),mx=0;rows.forEach(function(r){mx=Math.max(mx,+r.getAttribute('data-a'))});
 rows.forEach(function(r){var val=+r.getAttribute(sc==='a'?'data-a':'data-b'),el=r.querySelector('.v'),b=r.querySelector('.bg i');cnt(el,val);if(b)b.style.width=(val/mx*100)+'%'});
 [].forEach.call(v.querySelectorAll('.tg button'),function(b){b.classList.toggle('on',b.getAttribute('data-sc')===sc)})}
var SEG=[].map.call(v.querySelectorAll('.rs .it'),function(i){return +i.getAttribute('data-v')||0}),COL=[].map.call(v.querySelectorAll('.rs .it .n'),function(n){return n.style.background});
function donut(h){if(!v.querySelector('.dn'))return;var T=SEG.reduce(function(x,y){return x+y},0)||1,a=0,g=[];SEG.forEach(function(s,i){var p=s/T*100;g.push(COL[i]+' '+a+'% '+(a+p)+'%');a+=p});
 var d=v.querySelector('.dn');d.style.background='conic-gradient('+g.join(',')+')';
 [].forEach.call(v.querySelectorAll('.lgd em'),function(e,i){e.textContent=(SEG[i]/T*100).toFixed(1).replace('.',',')+' %'})}
function closeAll(){var x=v.querySelector('.xdet');if(x)x.classList.remove('on');var l=v.querySelector('.lb');if(l)l.classList.remove('on');[].forEach.call(v.querySelectorAll('.mo.open'),function(m){m.classList.remove('open')})}
function go(n){k=(n+S.length)%S.length;S.forEach(function(e,i){e.classList.remove('on');if(i===k){void e.offsetWidth;e.classList.add('on')}});D.forEach(function(e,i){e.classList.toggle('on',i===k)});C.textContent=(k+1)+' / '+S.length+' · '+S[k].getAttribute('data-t');
 closeAll()}
v.querySelector('.pv').addEventListener('click',function(){go(k-1)});v.querySelector('.nx').addEventListener('click',function(){go(k+1)});
D.forEach(function(e){e.addEventListener('click',function(){go(+e.getAttribute('data-i'))})});
v.addEventListener('click',function(e){var hn=e.target.closest('.hn');if(hn){var hi=hn.getAttribute('data-i'),hs=hn.closest('.s');[].forEach.call(hs.querySelectorAll('.hn'),function(x){x.classList.toggle('on',x===hn)});[].forEach.call(hs.querySelectorAll('.cn-d'),function(x){x.classList.toggle('on',x.getAttribute('data-i')===hi)});return}var bm=e.target.closest('.dm,.fc,.zbtn');if(bm){closeAll();var mo=v.querySelector('#'+bm.getAttribute('data-m'));if(mo)mo.classList.add('open');return}
 var mx=e.target.closest('.mo');if(mx&&(e.target===mx||e.target.closest('.x'))){mx.classList.remove('open');return}
 if(e.target.closest('.dbtn')){var d=v.querySelector('.xdet');[].forEach.call(d.querySelectorAll('.pj .v'),function(q){q.setAttribute('data-cur',0)});d.classList.add('on');proj();return}
 if(e.target.closest('.dx')){v.querySelector('.xdet').classList.remove('on');return}
 var g=e.target.closest('[data-go]');if(g){go(+g.getAttribute('data-go'));return}
 var p=e.target.closest('[data-ph]');if(p){var i=+p.getAttribute('data-ph');[].forEach.call(v.querySelectorAll('.ph4 button'),function(b,j){b.classList.toggle('on',j===i)});v.querySelector('.phd').textContent=p.getAttribute('data-t')||'';return}
 var t=e.target.closest('.tg button');if(t){sc=t.getAttribute('data-sc');proj();return}
 var r=e.target.closest('.pj .row:not(.tot)');if(r){r.classList.toggle('open')}});
[].forEach.call(v.querySelectorAll('.ph4 button'),function(b){b.addEventListener('mouseenter',function(){b.click()})});
[].forEach.call(v.querySelectorAll('.rs .it'),function(it){var i=+it.getAttribute('data-seg');it.addEventListener('mouseenter',function(){it.classList.add('hv');v.querySelector('.dn').style.transform='scale(1.04)';[].forEach.call(v.querySelectorAll('.lgd div'),function(d,j){d.style.opacity=j===i?1:.45})});it.addEventListener('mouseleave',function(){it.classList.remove('hv');v.querySelector('.dn').style.transform='';[].forEach.call(v.querySelectorAll('.lgd div'),function(d){d.style.opacity=1})})});
v.addEventListener('keydown',function(ev){var h=ev.target.closest&&ev.target.closest('.hn');if(h&&(ev.key==='Enter'||ev.key===' ')){h.dispatchEvent(new MouseEvent('click',{bubbles:true}));ev.preventDefault()}});
window.addEventListener('keydown',function(ev){if(!v.offsetParent||document.querySelector('[data-editing]'))return;if(ev.key==='Escape'){closeAll();return}if(ev.target&&ev.target.tagName==='INPUT')return;if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){go(k+(ev.key==='ArrowRight'?1:-1));ev.preventDefault();ev.stopImmediatePropagation()}},true);
var x0=null;v.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});v.addEventListener('touchend',function(e){if(x0==null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)go(k+(dx<0?1:-1));x0=null});
donut();go(0);window.__sl={go:go,get:function(){return k},open:function(id){closeAll();var m=v.querySelector('#'+id);if(m)m.classList.add('open')},modal:function(){var m=v.querySelector('.mo.open');return m?m.id:''}};
})();
