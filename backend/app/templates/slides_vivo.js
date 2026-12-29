
/* ── lo vivo: cifras que cuentan, filtros y selección de las alertas, resaltado en los gráficos ── */
(function(){var root=document.currentScript.parentNode;if(!root)return;
function fmt(n,d){var s=Math.abs(n).toFixed(d),p=s.split('.'),i=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');return (n<0?'-':'')+i+(p[1]?','+p[1]:'')}
function cnt(el){var to=parseFloat(el.getAttribute('data-to')),d=+el.getAttribute('data-dec')||0,suf=el.getAttribute('data-suf')||'';if(isNaN(to))return;
 if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion:reduce)').matches){el.textContent=fmt(to,d)+suf;return}
 var t0=null;function st(t){if(t0==null)t0=t;var p=Math.min(1,(t-t0)/1100),e=1-Math.pow(1-p,3);el.textContent=fmt(to*e,d)+suf;if(p<1)requestAnimationFrame(st);else el.textContent=fmt(to,d)+suf}
 el.textContent=fmt(0,d)+suf;requestAnimationFrame(st)}
function run(sec){[].forEach.call(sec.querySelectorAll('[data-to]'),function(el){if(el.closest('.al-d')&&!el.closest('.al-d.on'))return;cnt(el)})}
var obs=new MutationObserver(function(ms){ms.forEach(function(m){var s=m.target;if(s.classList&&s.classList.contains('s')&&s.classList.contains('on')&&m.oldValue!==null&&(' '+m.oldValue+' ').indexOf(' on ')<0)run(s)})});
[].forEach.call(root.querySelectorAll('.s'),function(s){obs.observe(s,{attributes:true,attributeFilter:['class'],attributeOldValue:true})});
var cur=root.querySelector('.s.on');if(cur)run(cur);
/* pieza suelta dentro de una página: si estaba oculta (otra pestaña, más abajo) la animación ya pasó; se repite cada vez que entra en pantalla */
if(window.parent!==window&&'IntersectionObserver' in window){var vis=false;new IntersectionObserver(function(es){var on=es[es.length-1].isIntersecting;
 if(on&&!vis){var c=root.querySelector('.s.on');if(c){c.classList.remove('on');void c.offsetWidth;c.classList.add('on')}}vis=on},{threshold:.15}).observe(document.documentElement)}
function sel(sec,i){[].forEach.call(sec.querySelectorAll('.al-row'),function(r){r.classList.toggle('on',r.getAttribute('data-i')===String(i))});
 [].forEach.call(sec.querySelectorAll('.al-d'),function(d){var on=d.getAttribute('data-i')===String(i);d.classList.remove('on');if(on){void d.offsetWidth;d.classList.add('on');[].forEach.call(d.querySelectorAll('[data-to]'),cnt)}})}
root.addEventListener('click',function(e){var f=e.target.closest('.al-f button');
 if(f){var sec=f.closest('.s'),n=f.getAttribute('data-n'),first=null,cur=sec.querySelector('.al-row.on');
  [].forEach.call(sec.querySelectorAll('.al-f button'),function(b){b.classList.toggle('on',b===f)});
  [].forEach.call(sec.querySelectorAll('.al-row'),function(r){var ok=n==='todas'||r.getAttribute('data-nivel')===n;r.hidden=!ok;if(ok&&!first)first=r});
  if(first&&(!cur||cur.hidden))sel(sec,first.getAttribute('data-i'));return}
 var r=e.target.closest('.al-row');if(r){sel(r.closest('.s'),r.getAttribute('data-i'))}});
root.addEventListener('mouseover',function(e){var k=e.target.closest&&e.target.closest('[data-k]');var g=k&&k.closest('.gwrap');if(g)g.setAttribute('data-hk',k.getAttribute('data-k'))});
root.addEventListener('mouseout',function(e){var g=e.target.closest&&e.target.closest('.gwrap');if(g&&!(e.relatedTarget&&g.contains(e.relatedTarget)))g.removeAttribute('data-hk')});
})();

/* ── piezas de interfaz: tabla, tablero, pestañas y lista de verificación ── */
(function(){var root=document.currentScript.parentNode;if(!root)return;
function val(td,nm){var t=td.textContent.trim();if(!nm)return t.toLowerCase();var n=parseFloat(t.replace(/\./g,'').replace(',','.').replace(/[^\d.\-]/g,''));return isNaN(n)?-Infinity:n}
function sortTb(th){var t=th.closest('table'),j=+th.getAttribute('data-j'),nm=th.classList.contains('nm'),asc=th.getAttribute('aria-sort')!=='ascending';
 [].forEach.call(t.querySelectorAll('th'),function(h){h.removeAttribute('aria-sort')});th.setAttribute('aria-sort',asc?'ascending':'descending');
 var tb=t.tBodies[0],rows=[].slice.call(tb.rows);rows.sort(function(a,b){var x=val(a.cells[j],nm),y=val(b.cells[j],nm);return (x<y?-1:x>y?1:0)*(asc?1:-1)});rows.forEach(function(r){tb.appendChild(r)})}
function filt(inp){var sec=inp.closest('.s'),q=inp.value.trim().toLowerCase(),n=0;
 [].forEach.call(sec.querySelectorAll('.tb-t tbody tr'),function(r){var ok=!q||r.textContent.toLowerCase().indexOf(q)>-1;r.hidden=!ok;if(ok)n++});
 var z=sec.querySelector('.tb-0');if(z)z.hidden=n>0}
function recount(sec){[].forEach.call(sec.querySelectorAll('.tk-col'),function(c){c.querySelector('.tk-n').textContent=c.querySelectorAll('.tk-c').length})}
function tab(sec,i){[].forEach.call(sec.querySelectorAll('.pt-b'),function(b){var on=b.getAttribute('data-i')===String(i);b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
 [].forEach.call(sec.querySelectorAll('.pt-d'),function(d){d.classList.remove('on');if(d.getAttribute('data-i')===String(i)){void d.offsetWidth;d.classList.add('on')}})}
function chk(r){var sec=r.closest('.s'),on=r.classList.toggle('on');r.setAttribute('aria-checked',on);
 var all=sec.querySelectorAll('.ck-r'),h=sec.querySelectorAll('.ck-r.on').length,pc=all.length?Math.round(h*100/all.length):0;
 sec.querySelector('.ck-n').textContent=h+' de '+all.length;sec.querySelector('.ck-pc').textContent=pc;var rv=sec.querySelector('.ck-p .rv');if(rv){rv.style.animation='none';rv.style.setProperty('--p',pc)}}
root.addEventListener('click',function(e){var t=e.target;
 var th=t.closest&&t.closest('.tb-t th');if(th){sortTb(th);return}
 var go=t.closest&&t.closest('.tk-go');if(go){var c=go.closest('.tk-c'),col=c.closest('.tk-col'),nx=col.nextElementSibling;if(nx){nx.querySelector('.tk-b').appendChild(c);recount(col.closest('.s'))}return}
 var pb=t.closest&&t.closest('.pt-b');if(pb){tab(pb.closest('.s'),pb.getAttribute('data-i'));return}
 var cr=t.closest&&t.closest('.ck-r');if(cr)chk(cr)});
root.addEventListener('input',function(e){if(e.target.matches&&e.target.matches('.tb-s input'))filt(e.target)});
root.addEventListener('keydown',function(e){var t=e.target;
 if(t.matches&&t.matches('.tb-t th')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();sortTb(t);return}
 if(t.matches&&t.matches('.pt-b')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();var bs=[].slice.call(t.parentNode.children),i=bs.indexOf(t)+(e.key==='ArrowDown'?1:-1);i=(i+bs.length)%bs.length;bs[i].focus();tab(t.closest('.s'),i)}});
})();

/* ── semáforo: cada toque cambia la luz y recalcula los contadores ── */
(function(){var root=document.currentScript.parentNode;if(!root)return;var O=['alto','medio','bajo'],T={alto:'Riesgo alto',medio:'Riesgo medio',bajo:'Riesgo bajo'};
root.addEventListener('click',function(e){var k=e.target.closest&&e.target.closest('.sm-k');if(!k)return;var sec=k.closest('.s'),n=O[(O.indexOf(k.getAttribute('data-nivel'))+1)%3];
 k.setAttribute('data-nivel',n);k.querySelector('.sm-n').textContent=T[n];
 [].forEach.call(sec.querySelectorAll('.sm-c'),function(c){c.querySelector('b').textContent=sec.querySelectorAll('.sm-k[data-nivel="'+c.getAttribute('data-n')+'"]').length})});
})();

/* ── antes y después (selector) y línea de tiempo (filtro por grupo) ── */
(function(){var root=document.currentScript.parentNode;if(!root)return;
root.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.ad-s button');
 if(b){var sec=b.closest('.s');sec.setAttribute('data-v',b.getAttribute('data-v'));[].forEach.call(sec.querySelectorAll('.ad-s button'),function(x){x.classList.toggle('on',x===b)});return}
 var f=e.target.closest&&e.target.closest('.ht-f button');
 if(f){var s2=f.closest('.s'),g=f.getAttribute('data-g');[].forEach.call(s2.querySelectorAll('.ht-f button'),function(x){x.classList.toggle('on',x===f)});
  [].forEach.call(s2.querySelectorAll('.ht-i'),function(i){var ok=!g||i.getAttribute('data-g')===g;i.hidden=!ok;if(ok){i.classList.remove('sel');void i.offsetWidth;i.classList.add('sel')}})}});
})();
