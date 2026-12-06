/* Animación sutil de fondo detrás del contenedor. Cada sección trae la suya (data-fa del panel): red, neuronal, malla, ondas, pulsos, líneas, hexágonos.
   Se pausa si la pestaña no se ve, cambia con un fundido al pasar de sección y respeta «reducir movimiento». */
(function(){
  try{
    var cv=document.createElement('canvas');cv.id='rsNet';cv.setAttribute('aria-hidden','true');document.body.insertBefore(cv,document.body.firstChild);
    var cx=cv.getContext('2d');if(!cx)return;
    var W=0,H=0,D=1,raf=0,col=[27,58,107],cs=col.join(','),mode='red',want='red',reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
    var P=[],NN=null,PL=[];
    var R=Math.random;
    function rgba(a){return 'rgba('+cs+','+a.toFixed(3)+')'}
    function color(){
      var st=getComputedStyle(document.documentElement),v=(st.getPropertyValue('--head')||st.getPropertyValue('--rv')||'').trim();
      var dark=document.documentElement.getAttribute('data-theme')==='dark',m=/^#([0-9a-f]{6})$/i.exec(v);
      if(dark)col=[170,196,240];else if(m){var n=parseInt(m[1],16);col=[n>>16&255,n>>8&255,n&255]}else col=[27,58,107];
      cs=col.join(',');
    }
    function build(){
      var n=Math.max(28,Math.min(90,Math.round(W*H/17000)));P=[];
      for(var i=0;i<n;i++)P.push({x:R()*W,y:R()*H,vx:(R()-.5)*.28,vy:(R()-.5)*.28,r:1+R()*1.4});
      /* red neuronal: capas de nodos de lado a lado, con pulsos que viajan por las conexiones */
      var L=Math.max(4,Math.min(7,Math.round(W/220))),layers=[];
      for(var l=0;l<L;l++){var k=3+Math.floor(R()*4),arr=[];for(var j=0;j<k;j++)arr.push({x:W*(.04+.92*l/(L-1)),y:H*(.12+.76*(j+.5)/k)+(R()-.5)*30,ph:R()*6.28});layers.push(arr)}
      var ed=[];for(l=0;l<L-1;l++)for(var a=0;a<layers[l].length;a++)for(var b=0;b<layers[l+1].length;b++)if(R()<.7)ed.push([layers[l][a],layers[l+1][b]]);
      PL=[];for(i=0;i<Math.min(26,ed.length);i++)PL.push({e:ed[Math.floor(R()*ed.length)],t:R(),s:.12+R()*.2});
      NN={layers:layers,ed:ed};
    }
    function size(){D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cx.setTransform(D,0,0,D,0,0);build()}
    var draw={
      red:function(){
        var L=150,i,j,a,b,dx,dy,d;
        for(i=0;i<P.length;i++){a=P[i];
          if(!reduce){a.x+=a.vx;a.y+=a.vy;if(a.x<-10)a.x=W+10;else if(a.x>W+10)a.x=-10;if(a.y<-10)a.y=H+10;else if(a.y>H+10)a.y=-10}
          for(j=i+1;j<P.length;j++){b=P[j];dx=a.x-b.x;dy=a.y-b.y;d=dx*dx+dy*dy;
            if(d<L*L){cx.strokeStyle=rgba(.2*(1-Math.sqrt(d)/L));cx.lineWidth=1;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}}
          cx.fillStyle=rgba(.38);cx.beginPath();cx.arc(a.x,a.y,a.r,0,6.2832);cx.fill()}
      },
      neuronal:function(t){
        var i,e,n,p;cx.lineWidth=1;
        for(i=0;i<NN.ed.length;i++){e=NN.ed[i];cx.strokeStyle=rgba(.09);cx.beginPath();cx.moveTo(e[0].x,e[0].y+Math.sin(t*.6+e[0].ph)*6);cx.lineTo(e[1].x,e[1].y+Math.sin(t*.6+e[1].ph)*6);cx.stroke()}
        NN.layers.forEach(function(ly){ly.forEach(function(n){var y=n.y+Math.sin(t*.6+n.ph)*6,g=.22+.12*Math.sin(t*1.1+n.ph);cx.fillStyle=rgba(g);cx.beginPath();cx.arc(n.x,y,3.2,0,6.2832);cx.fill();cx.strokeStyle=rgba(.16);cx.beginPath();cx.arc(n.x,y,7,0,6.2832);cx.stroke()})});
        for(i=0;i<PL.length;i++){p=PL[i];if(!reduce){p.t+=p.s/60;if(p.t>1){p.t=0;p.e=NN.ed[Math.floor(R()*NN.ed.length)]}}
          var a=p.e[0],b=p.e[1],x=a.x+(b.x-a.x)*p.t,y=a.y+(b.y-a.y)*p.t+Math.sin(t*.6+a.ph)*6*(1-p.t)+Math.sin(t*.6+b.ph)*6*p.t;
          cx.fillStyle=rgba(.5*Math.sin(p.t*3.14));cx.beginPath();cx.arc(x,y,2.2,0,6.2832);cx.fill()}
      },
      malla:function(t){
        var s=58,cols=Math.ceil(W/s)+2,rows=Math.ceil(H/s)+2,i,j,pts=[];
        for(j=0;j<rows;j++){pts[j]=[];for(i=0;i<cols;i++){var x=i*s-s/2,y=j*s-s/2;pts[j][i]=[x+Math.sin(t*.5+y*.012+i*.3)*9,y+Math.cos(t*.45+x*.012+j*.3)*9]}}
        cx.lineWidth=1;cx.strokeStyle=rgba(.11);cx.beginPath();
        for(j=0;j<rows;j++){cx.moveTo(pts[j][0][0],pts[j][0][1]);for(i=1;i<cols;i++)cx.lineTo(pts[j][i][0],pts[j][i][1])}
        for(i=0;i<cols;i++){cx.moveTo(pts[0][i][0],pts[0][i][1]);for(j=1;j<rows;j++)cx.lineTo(pts[j][i][0],pts[j][i][1])}
        cx.stroke();cx.fillStyle=rgba(.26);
        for(j=0;j<rows;j+=1)for(i=0;i<cols;i+=1){if((i+j)%2)continue;cx.beginPath();cx.arc(pts[j][i][0],pts[j][i][1],1.5,0,6.2832);cx.fill()}
      },
      ondas:function(t){
        var k,x,n=7;cx.lineWidth=1.2;
        for(k=0;k<n;k++){var y0=H*(.12+.76*k/(n-1)),am=14+k*3.5,f=.006+k*.0007,sp=.35+k*.05;
          cx.strokeStyle=rgba(.15+.08*Math.sin(k+t*.3));cx.beginPath();
          for(x=0;x<=W+12;x+=12){var y=y0+Math.sin(x*f+t*sp+k)*am+Math.sin(x*f*2.3-t*sp*.7)*am*.35;x?cx.lineTo(x,y):cx.moveTo(x,y)}cx.stroke()}
      },
      pulsos:function(t){
        var src=[[W*.14,H*.78],[W*.86,H*.24],[W*.55,H*.95]],i,k;cx.lineWidth=1.2;
        for(i=0;i<src.length;i++)for(k=0;k<5;k++){var ph=((t*.07+k/5+i*.31)%1),r=ph*Math.max(W,H)*.55;cx.strokeStyle=rgba(.16*(1-ph));cx.beginPath();cx.arc(src[i][0],src[i][1],r,0,6.2832);cx.stroke()}
        cx.fillStyle=rgba(.3);for(i=0;i<src.length;i++){cx.beginPath();cx.arc(src[i][0],src[i][1],2.6,0,6.2832);cx.fill()}
      },
      lineas:function(t){
        var n=Math.ceil((W+H)/46),i,sl=.5,off=(t*14)%46;cx.lineWidth=1;
        for(i=-2;i<n;i++){var x=i*46+off-H*sl;cx.strokeStyle=rgba(.07+.06*Math.sin(i*.7+t*.35));cx.beginPath();cx.moveTo(x,H);cx.lineTo(x+H*sl*2,0);cx.stroke()}
        for(i=0;i<9;i++){var u=((t*.025*(1+i%3*.4)+i/9)%1),px=(i*163+40)%W,x2=px+(u-.5)*W*.3,y2=H*(1-u);cx.fillStyle=rgba(.34*Math.sin(u*3.14));cx.beginPath();cx.arc(x2,y2,2,0,6.2832);cx.fill()}
      },
      hexagonos:function(t){
        var r=34,w=Math.sqrt(3)*r,h=1.5*r,rows=Math.ceil(H/h)+2,cols=Math.ceil(W/w)+2,i,j,k;cx.lineWidth=1;
        for(j=-1;j<rows;j++)for(i=-1;i<cols;i++){var x=i*w+(j&1?w/2:0),y=j*h,v=Math.sin(t*.5+i*.5+j*.8)*Math.sin(t*.3-i*.3+j*.4);
          cx.strokeStyle=rgba(.07+.07*Math.max(0,v));cx.beginPath();
          for(k=0;k<6;k++){var an=Math.PI/180*(60*k-30);cx.lineTo(x+r*Math.cos(an),y+r*Math.sin(an))}cx.closePath();cx.stroke();
          if(v>.82){cx.fillStyle=rgba(.045);cx.fill()}}
      }
    };
    function pick(){var p=document.querySelector('.panel.active'),m=p&&p.getAttribute('data-fa');return draw[m]?m:(m==='ninguna'?'ninguna':'red')}
    var fade=0;
    function frame(){
      var t=performance.now()/1000;want=pick();
      if(want!==mode&&!fade){fade=1;cv.style.opacity=0;setTimeout(function(){mode=want;fade=0;cv.style.opacity=.9},450)}
      cx.clearRect(0,0,W,H);if(draw[mode])draw[mode](t);
      if(!reduce)raf=requestAnimationFrame(frame);
    }
    function go(){cancelAnimationFrame(raf);color();frame()}
    cv.style.transition='opacity .45s';cv.style.opacity=.9;
    size();go();
    addEventListener('resize',function(){size();if(reduce)frame()});
    document.addEventListener('visibilitychange',function(){if(document.hidden)cancelAnimationFrame(raf);else go()});
    new MutationObserver(function(){color();if(reduce){mode=pick();frame()}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-layout']});
    document.addEventListener('click',function(){if(reduce)setTimeout(function(){mode=pick();frame()},60)});
  }catch(e){}
})();
