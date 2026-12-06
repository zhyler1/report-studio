(function(){
  if(document.querySelector('[data-bp]'))return;   // en el editor se ven todas las casillas
  function kids(p){return [].slice.call(p.children).filter(function(c){return !c.matches('.ptitle,.pgbg,.ptl,.slot,.hpg,script,style')})}
  function build(p){
    var g=[[]];kids(p).forEach(function(k){if(k.classList.contains('hjs'))g.push([]);else g[g.length-1].push(k)});
    g=g.filter(function(x){return x.length});
    if(g.length<2)return;
    var st={g:g,i:0,p:p},bar=document.createElement('div');bar.className='hpg';
    bar.innerHTML='<button type="button" class="hp" aria-label="Hoja anterior"><span>‹</span></button><span class="hn"></span><span class="dots">'+g.map(function(){return '<i></i>'}).join('')+'</span><button type="button" class="hn2" aria-label="Hoja siguiente"><span>›</span></button>';
    bar.querySelector('.hp').onclick=function(){go(st,-1)};bar.querySelector('.hn2').onclick=function(){go(st,1)};
    var f0=kids(p)[0];if(f0)p.insertBefore(bar,f0);else p.appendChild(bar);st.bar=bar;p._hj=st;show(st,0,true);
    new MutationObserver(function(){
      if(p.classList.contains('active')){if(!st.was){st.was=1;show(st,document.documentElement.getAttribute('data-dir')==='b'?g.length-1:0,true)}}else st.was=0;
    }).observe(p,{attributes:true,attributeFilter:['class']});
    st.was=p.classList.contains('active');
  }
  function show(st,i,quiet){
    st.i=i;st.g.forEach(function(x,j){x.forEach(function(k){k.classList.toggle('hj-off',j!==i)})});
    st.bar.querySelector('.hn').textContent='Hoja '+(i+1)+' de '+st.g.length;
    st.bar.querySelector('.hp').disabled=i===0;st.bar.querySelector('.hn2').disabled=i===st.g.length-1;
    [].forEach.call(st.bar.querySelectorAll('.dots i'),function(d,j){d.classList.toggle('on',j===i)});
    if(quiet)return;
    var sup=document.documentElement.getAttribute('data-layout')==='superejecutivo',r=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(!r){
      if(sup&&st.p.getAnimations){st.p.getAnimations({subtree:true}).forEach(function(a){if(a.animationName==='rvf'||a.animationName==='rvb'){a.cancel();a.play()}})}
      else st.g[i].forEach(function(k){if(k.animate)k.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease'})});
    }
    var t=st.p.getBoundingClientRect().top+window.scrollY-80;if(window.scrollY>t)window.scrollTo({top:Math.max(0,t),behavior:'smooth'});
  }
  function go(st,d){var i=st.i+d;if(i<0||i>=st.g.length)return false;show(st,i);return true}
  function act(){var p=document.querySelector('.panel.active');return p&&p._hj}
  function step(d,e){var st=act();if(st&&go(st,d)){e.stopImmediatePropagation();e.preventDefault();return true}return false}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#next,#prev');if(b)step(b.id==='next'?1:-1,e)},true);
  document.addEventListener('keydown',function(e){var t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;if(!document.getElementById('intro').classList.contains('gone'))return;if(e.key==='ArrowRight')step(1,e);else if(e.key==='ArrowLeft')step(-1,e)},true);
  function init(){document.querySelectorAll('.panel').forEach(build)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
