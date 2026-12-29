window.addEventListener("message",function(e){var d=e.data;if(!d||!d.efr)return;var b=document.querySelector(d.efr==="next"?".nx":".pv");if(b)b.click()});window.addEventListener("keydown",function(e){if(document.querySelector("[data-editing]"))return;if(e.key==="ArrowRight"||e.key==="ArrowLeft"){document.querySelector(e.key==="ArrowRight"?".nx":".pv").click();e.preventDefault()}});/* pieza suelta: si algo no cabe en su zona (se corta), pide al marco que crezca hasta que quepa todo */
(function(){if(!document.body||document.body.getAttribute("data-solo")!=="1")return;var tries=0,last=0;
function falta(){var m=0,els=document.querySelectorAll(".st *"),n=Math.min(els.length,900);for(var i=0;i<n;i++){var el=els[i];if(el.scrollHeight<=el.clientHeight+3||el.clientHeight<20)continue;var o=getComputedStyle(el).overflowY;if(o==="hidden"||o==="clip"||o==="auto"||o==="scroll"){var d=el.scrollHeight-el.clientHeight;if(d>m)m=d}}return m}
function fit(){var m=falta();if(m<=3||tries>8)return;tries++;var h=Math.min(window.innerHeight+m*2+10,window.innerWidth*2.4);if(h<=last+4)return;last=h;try{parent.postMessage({rsFit:Math.ceil(h)},"*")}catch(e){}}
window.addEventListener("load",function(){setTimeout(fit,600);setTimeout(fit,1800)});window.addEventListener("resize",function(){setTimeout(fit,250)})})();

/* pieza suelta con «ajustar al contenido»: mide hasta dónde llega lo último y pide al informe ese alto exacto */
(function(){if(!document.body||document.body.getAttribute("data-ajustar")!=="1")return;var last=0,n=0;
function medir(){var s=document.querySelector(".s.on")||document.querySelector(".s");if(!s)return;var m=0,zs=s.querySelectorAll(".dz");for(var i=0;i<zs.length;i++){var b=zs[i].getBoundingClientRect().bottom;if(b>m)m=b}
if(!m)return;var pb=parseFloat(getComputedStyle(s).paddingBottom)||0;var h=Math.ceil(m+Math.max(pb,24)+4);if(Math.abs(h-last)<4||n>6)return;n++;last=h;try{parent.postMessage({rsH:h},"*")}catch(e){}}
window.addEventListener("load",function(){setTimeout(medir,300);setTimeout(medir,1200);setTimeout(medir,2500)});window.addEventListener("resize",function(){n=0;setTimeout(medir,200)})})();
