// A deterministic dusk landscape. Only redraw when the viewport or mode changes.
function landscape(rest) {
 const canvas=document.getElementById('sky'), c=canvas.getContext('2d');
 const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio,2);
 canvas.width=w*k; canvas.height=h*k; c.scale(k,k);
 let seed=1057;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function gradient(a,b,colors){
    const g=c.createLinearGradient(0,a,0,b);
    colors.forEach(([n,color])=>g.addColorStop(n,color));return g;
 }
 function dot(x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 const horizon=h*.688;
 c.fillStyle=gradient(0,horizon,rest?[[0,'#080e23'],[.47,'#153457'],[.78,'#3b697e'],[1,'#93b7ad']]:
 [[0,'#0c1026'],[.35,'#242444'],[.65,'#534063'],[.85,'#aa656a'],[1,'#ffb476']]);
 c.fillRect(0,0,w,h);
 glow(w*.52,h*.56,w*.4,rest?'#538daf50':'#ff964445');
 for(let i=0;i<w*h/2400;i++){
   const x=rand()*w,y=rand()*h*.555,r=rand()**3*1.25+.32;
   c.globalAlpha=rand()*.65+.22;
   dot(x,y,r,'#fff2d6');
   if(r>1.43){glow(x,y,r*6,'#ffe7b37a');c.fillStyle='#ffe9c9';c.fillRect(x-.4,y-3.6,.8,7.2);c.fillRect(x-2.8,y-.4,5.6,.8)}
 }
 c.globalAlpha=1;
 // Crescent
 const mx=.803*w,my=.238*h,mr=Math.min(w,h)*.028;
 glow(mx,my,mr*4,'#ffeba929');
 c.save();c.translate(mx,my);c.rotate(-.43);
 c.beginPath();c.arc(0,0,mr,-1.27,1.27,true);c.bezierCurveTo(-mr*.71,mr*.6,-mr*.71,-mr*.6,mr*.296,-mr*.955);
 c.fillStyle='#fff0c1';c.shadowColor='#ffdd98';c.shadowBlur=14;c.fill();c.restore();
 function pine(x,y,height,color) {
   c.fillStyle=color;
   const width=height*(.135+.085*rand());
   c.beginPath();c.moveTo(x,y-height);
   for(const side of [1,-1]){
     c.moveTo(x,y-height);
     for(let j=1;j<=12;j++){
       const t=j/13, z=y-height*(1-t*.93);
       const b=side*width*(.13+.87*t)*(.75+.4*rand());
       c.lineTo(x+b*.54,z-height*.052);
       c.lineTo(x+b,z+height*rand()*.043);
       c.lineTo(x+b*.63,z+.006*height);
       c.lineTo(x+b*.38,z+height*.015);
     }
     c.lineTo(x,y-.13*height);c.closePath();
   }
   c.fill();c.fillRect(x-height*.016,y-height*.4,height*.032,height*.41);
 }
 function ridge(points,amplitude,color,trees=0,base=horizon+1){
   const H=x=>{
     const u=Math.min(.999999,Math.max(0,x/w))*(points.length-1),i=Math.floor(u);
     return h*(points[i]+(points[i+1]-points[i])*(u-i)+amplitude*(.55*sin(x/28)+.27*sin(x/11)+.13*sin(x/3.5)+rand()*.14));
   };
   const sin=Math.sin;
   c.fillStyle=color;c.beginPath();c.moveTo(0,base);
   for(let x=0;x<=w+2;x+=2)c.lineTo(x,H(x));
   c.lineTo(w,base);c.closePath();c.fill();
   if(trees)for(let x=0;x<w;x+=Math.max(1,trees*h*.055)){
      const height=h*trees*(.25+rand()**2*.91);
      pine(x,H(x)+height*.2,height,color);
   }
 }
 ridge([.54,.48,.54,.51,.57,.53,.52,.56,.47,.535,.46],.014,rest?'#355371':'#70506a');
 ridge([.535,.56,.59,.56,.61,.58,.57,.59,.55,.49,.5],.012,rest?'#293f60':'#503b58',.024);
 ridge([.57,.603,.63,.639,.665,.64,.65,.63,.586,.566,.56],.008,rest?'#1e314d':'#322b49',.047);
 c.fillStyle=gradient(horizon,h,[[0,rest?'#64869a':'#ae646b'],[.14,rest?'#384d6a':'#60415e'],[.51,'#191a34'],[1,'#0b0c1b']]);
 c.fillRect(0,horizon,w,h-horizon);
 for(let i=0;i<600;i++){
    const y=rand()**2*h*.27,x=rand()*w;
    c.fillStyle=rand()<.5?'#ffcdab26':'#17122942';c.fillRect(x,horizon+y,rand()*w*.035,.4+rand()*.9);
 }
 for(let side=0;side<2;side++){
   c.save();if(side){c.translate(w,0);c.scale(-1,1)}
   function bank(width,level,height,color){
      const shape=x=>level-height*(1-x/width)**1.37;
      c.beginPath();c.moveTo(0,level);c.lineTo(0,shape(0));
      for(let x=0;x<width;x+=3)c.lineTo(x,shape(x)+rand()*3);
      c.lineTo(width,level);c.closePath();c.fillStyle=color;c.fill();
      for(let x=0;x<width;x+=3+rand()*3){
          const z=(1-x/width);
          const treeH=(.022+z*(.04+rand()**2*.17))*h;
          pine(x,shape(x)+treeH*.14,treeH,color);
      }
   }
   bank(w*(side?.305:.34),h*.715,h*.103,'#1b1b32');
   bank(w*(side?.252:.22),h*.785,h*.076,'#101327');
   for(let j=0;j<14;j++){
      const x=rand()*w*.166;
      pine(x,h*.87,h*(.17+.34*rand())*(1-x/w/.30),'#0c1020');
   }
   pine(.034*w,h*.858,h*(side?.502:.585),'#0b0e1e');
   c.restore();
 }
 ridge([.748,.799,.838,.878,.89,.92,.88,.874,.84,.80,.752],.012,'#0b0e1e',0,h);
 for(let i=0;i<52;i++){
    const x=rand()*w,y=(.48+rand()*.43)*h;
    if(Math.abs(x-w/2)<h*.32)continue;
    const r=rand()*1.7+.42;c.globalAlpha=rand()*.64+.28;
    glow(x,y,8*r,'#ff9b31ad');dot(x,y,r,'#ffe099');
 }
 c.globalAlpha=1;
 const vignette=c.createRadialGradient(w/2,h*.45,h*.23,w/2,h*.45,Math.hypot(w*.53,h*.55));
 vignette.addColorStop(0,'#08081900');vignette.addColorStop(1,'#05051471');c.fillStyle=vignette;c.fillRect(0,0,w,h);
}
landscape(false);
window.addEventListener('resize',()=>landscape(document.body.classList.contains('rest')));
