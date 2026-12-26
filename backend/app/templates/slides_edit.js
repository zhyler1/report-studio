
/* edición directa dentro de la diapositiva (solo en el editor) */
(function(){
var key='',ST=null,cur=null;
try{var fe=window.frameElement,bk=fe&&fe.closest('[data-bp]');key='rsSl:'+(bk?bk.getAttribute('data-bp'):'');ST=window.top.sessionStorage}catch(x){}
function save(){try{if(ST&&window.__sl)ST.setItem(key,JSON.stringify({k:window.__sl.get(),m:window.__sl.modal()}))}catch(x){}}
try{var v=ST&&JSON.parse(ST.getItem(key)||'null');if(v&&window.__sl){window.__sl.go(v.k||0);if(v.m)window.__sl.open(v.m)}}catch(x){}
document.addEventListener('click',function(){setTimeout(save,60)},true);
document.addEventListener('keydown',function(){setTimeout(save,60)},true);
var hint=document.createElement('div');hint.className='sl-hint';hint.textContent='Doble clic sobre un texto para editarlo · Enter guarda · Esc cancela';document.body.appendChild(hint);setTimeout(function(){hint.remove()},7000);
function piece(t){var raw=t.getAttribute('data-raw')||'',pi=t.getAttribute('data-pi');if(pi==null)return raw;var sep=t.getAttribute('data-sep'),a=(sep==='line'?raw.split('\n'):raw.split(/\n\s*\n/)).filter(function(x){return x.trim()});return (a[+pi]||'').trim()}
function end(ok){if(!cur)return;var t=cur.el,c=cur;cur=null;t.removeEventListener('blur',c.b);t.removeEventListener('keydown',c.k);
 var val=(t.innerText||'').replace(/\n+$/,'');t.removeAttribute('data-editing');t.removeAttribute('contenteditable');
 if(!ok||val===c.val){t.innerHTML=c.html;return}
 t.innerHTML=c.html;
 window.parent.postMessage({rsSlides:1,path:t.getAttribute('data-sp'),value:val,pi:t.getAttribute('data-pi'),sep:t.getAttribute('data-sep')},'*')}
function begin(t){var val=piece(t),c={el:t,html:t.innerHTML,val:val};
 c.b=function(){end(true)};c.k=function(ev){if(ev.key==='Escape'){ev.preventDefault();end(false)}else if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();end(true)}};
 cur=c;t.setAttribute('data-editing','');t.textContent=val;t.contentEditable='plaintext-only';if(t.contentEditable!=='plaintext-only')t.contentEditable='true';
 t.addEventListener('blur',c.b);t.addEventListener('keydown',c.k);t.focus();var r=document.createRange();r.selectNodeContents(t);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
document.addEventListener('dblclick',function(ev){var t=ev.target.closest&&ev.target.closest('[data-sp]');if(!t||cur)return;ev.preventDefault();ev.stopPropagation();begin(t)},true);
document.addEventListener('click',function(ev){var m=ev.target.closest&&ev.target.closest('[data-mos]');if(m){ev.preventDefault();ev.stopPropagation();window.parent.postMessage({rsSlides:1,mosaico:1},'*');return}
 var b=ev.target.closest&&ev.target.closest('[data-set]');
 if(b){ev.preventDefault();ev.stopPropagation();window.parent.postMessage({rsSlides:1,path:b.getAttribute('data-set'),value:b.getAttribute('data-val')},'*');return}
 var t=ev.target.closest&&ev.target.closest('.ph[data-sp]');if(t&&!cur){ev.preventDefault();ev.stopPropagation();begin(t)}},true);
})();
