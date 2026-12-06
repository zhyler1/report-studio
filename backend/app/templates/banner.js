/* Banner de sección: la foto se desplaza un poco con el mouse y las cifras numéricas cuentan hacia arriba al aparecer. */
(function(){
  document.querySelectorAll('.rs-bn').forEach(function(r){
    var bg=r.querySelector('.rs-bn-bg');
    if(bg)r.addEventListener('mousemove',function(e){var b=r.getBoundingClientRect();bg.style.translate=((e.clientX-b.left)/b.width-.5)*-26+'px '+((e.clientY-b.top)/b.height-.5)*-14+'px'});
    var done=0;
    function go(){
      if(done)return;done=1;
      r.querySelectorAll('[data-n]').forEach(function(n){
        var t=+n.getAttribute('data-n'),i=0,st=Math.max(1,Math.round(t/28));
        n.textContent=0;
        var h=setInterval(function(){i+=st;if(i>=t){i=t;clearInterval(h)}n.textContent=i},34);
      });
    }
    if('IntersectionObserver' in window)new IntersectionObserver(function(en){if(en[0].isIntersecting)go()},{threshold:.2}).observe(r);
  });
})();
