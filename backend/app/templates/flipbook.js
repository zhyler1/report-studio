(function(){
  var bar=document.getElementById('rvbar');if(!bar)return;
  var d=document,root=d.documentElement,flip=root.hasAttribute('data-flip');
  var tabs=[].slice.call(d.querySelectorAll('.tab')).filter(function(t){return !t.hasAttribute('hidden')});
  var r=bar.querySelector('input'),n=bar.querySelector('.rvn'),fs=bar.querySelector('button');
  function pad(x){return x<10?'0'+x:''+x}
  function cur(){for(var i=0;i<tabs.length;i++)if(tabs[i].classList.contains('active'))return i;return 0}
  var last=cur();
  function upd(){var i=cur();r.max=tabs.length;r.value=i+1;n.textContent=pad(i+1)+' / '+pad(tabs.length)}
  /* hoja que gira sobre la página nueva (solo en diseños sin pliego propio) */
  function leaf(){
    var p=d.querySelector('.panel.active');if(!p)return;
    var b=p.getBoundingClientRect(),back=root.getAttribute('data-dir')==='b',l=d.createElement('div');
    l.className='fbleaf'+(back?' b':'');
    l.style.cssText='left:'+b.left+'px;top:'+Math.max(b.top,0)+'px;width:'+b.width+'px;height:'+Math.min(b.height,innerHeight-Math.max(b.top,0))+'px';
    d.body.appendChild(l);setTimeout(function(){if(l.parentNode)l.parentNode.removeChild(l)},1000);
  }
  function onChange(){var i=cur();if(flip&&i!==last&&!matchMedia('(prefers-reduced-motion:reduce)').matches)leaf();last=i;upd()}
  r.addEventListener('input',function(){var t=tabs[(+r.value)-1];if(t)t.click()});
  fs.addEventListener('click',function(){
    var e=d.documentElement;
    try{if(d.fullscreenElement){d.exitFullscreen()}else if(e.requestFullscreen){e.requestFullscreen()}}catch(x){}
  });
  var tb=d.getElementById('tabs');
  if(tb&&window.MutationObserver)new MutationObserver(onChange).observe(tb,{subtree:true,attributes:true,attributeFilter:['class']});
  upd();
})();
