(function(){
  document.querySelectorAll('[data-mn]').forEach(function(m){
    var nd=[].slice.call(m.querySelectorAll('.mn-nd')),dt=[].slice.call(m.querySelectorAll('.mn-d'));
    function show(i){nd.forEach(function(n,j){n.classList.toggle('on',i===j)});dt.forEach(function(d,j){d.classList.toggle('on',i===j)})}
    nd.forEach(function(n,i){
      n.addEventListener('mouseenter',function(){show(i)});n.addEventListener('focus',function(){show(i)});n.addEventListener('click',function(){show(i)});
      n.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();show(i)}});
    });
    show(0);
  });
})();
