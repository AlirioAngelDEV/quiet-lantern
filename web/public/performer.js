// Ember's stage. All positions are in the original 768-unit lantern coordinate space.
function createEmberRenderer(canvas,lamp){
const c=canvas.getContext('2d');
const {sin,cos,PI,abs,min,max}=Math, tau=2*PI;
const cl=x=>min(1,max(0,x)),smooth=x=>cl(x)**2*(3-2*cl(x));
const mix=(a,b,f)=>a+(b-a)*f;
const gold='#ffc573',cream='#fff0c8',ink='#301412',night='#242444',rose='#ff7460';
const sides=[-1,1];
function group(x,y,r,z,fn,h=z){
 c.save();c.translate(x,y);c.rotate(r);c.scale(z,h);fn();c.restore();
}
function alpha(a,fn){if(a<=0)return;c.save();c.globalAlpha*=cl(a);fn();c.restore()}
function path(p,f,s,l=2){
 const v=typeof p==='string'?new Path2D(p):p;
 if(f){c.fillStyle=f;c.fill(v)}
 if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke(v)}
}
function line(p,s,l=2){path(p,null,s,l)}
function oval(x,y,w,h,f,s,l,r=0){let p=new Path2D();p.ellipse(x,y,w,h,r,0,tau);path(p,f,s,l)}
function box(x,y,w,h,r,f,s,l){const p=new Path2D();p.roundRect(x,y,w,h,r);path(p,f,s,l)}
function stops(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function grad(y,h,...colors){return stops(c.createLinearGradient(0,y,0,y+h),colors)}
function rad(x,y,r,...colors){return stops(c.createRadialGradient(x,y,0,x,y,r),colors)}
function glow(x,y,r,f){oval(x,y,r,r,rad(x,y,r,f,f.slice(0,7)+'00'))}
function shine(x,y,r,f=cream){
 group(x,y,0,r,()=>path('M0 -1Q.12 -.13 .78 0Q.12 .13 0 1Q-.12 .13 -.78 0Q-.12 -.13 0 -1',f));
}
function rgb(a,b,v){return 'rgb('+a.map((k,i)=>Math.round(mix(k,b[i],v))).join(',')+')'}
function puff(x,y,r=1,angle=0,grey=0){
 group(x,y,angle,r,()=>{
  oval(0,0,20,24,rad(-8,-11,39,rgb([255,193,145],[221,181,160],grey),rgb([255,133,98],[170,136,137],grey),rgb([224,85,54],[114,91,105],grey)));
  oval(-8,-13,5,3,'#fffada49',null,0,-.55);
 });
}
function ember(x,y,r,p=1){
 alpha(p,()=>{glow(x,y,r*4,'#ff6a2199');oval(x,y,r*.84,r,rad(x,y,r,'#ffffe4','#ffcb53','#ff7122'))});
}
function body(p,t){
 const a=p.grey, b=p.hot;
 const tipX=66+10*sin(t*2.6-1.6)+6*sin(t*4.2-3.1)+3*sin(t*6.8-4);
 const tipY=-126-4*sin(3.66*t-2.2)-3*sin(2.1*t-1)+p.hat*47+p.chef*34;
 const ear=5*sin(3.8*t),side=4*sin(3.3*t-.5);
 const d='M-116 -12 Q-101 -38 '+(-112+ear)+' '+(-68+side)+' Q-110 -73 -81 -42 C-44 -61 '+(tipX-45)+' '+(tipY+3)+' '+tipX+' '+tipY+' C'+(tipX+9)+' '+(tipY-2)+' '+(tipX-42)+' -87 90 -38 Q99 -52 '+(107+side)+' '+(-54-ear)+' Q116 -47 112 -6 C148 119 27 113 -27 107 Q-139 102 -116 -12Z';
 const shape=new Path2D(d);

 path(shape,grad(-127,242,rgb([255,79,56],[81,69,85],a),rgb([255,117,91],[108,90,102],a),rgb([255,193,125],[166,130,122],a),rgb([255,179,104],[191,142,121],a),rgb([255,103,76],[168,112,101],a)));
 c.save();c.clip(shape);
 glow(-44,28,133,'#ffedaa43');
 glow(-74,-57,75,'#ffffff2b');
 glow(88,-39,50,'#fff5ff68');
 glow(99,95,88,'#ed4e311d');
 alpha(b,()=>{glow(-27,18,176,'#ffed77d9');glow(44,-50,89,'#ffb12388')});
 line(shape,'#ffedc846',4);
 line('M-108 -31Q-109 -46 -111 -64 M-94 -26Q-78 -47 -34 -71','#fffaf431',3);
 c.restore();
 glow(-74,58,16,'#ffb96823');
 p.tip=[tipX,tipY];
}
function face(p,t){
 const f=p.turn;
 if(f>.66)return;
 group(-10+p.gx*8+91*f,23+p.gy*5,0,1-f,()=>{
 for(const s of sides){
  const x=s*44,eye=1-max(p.closed,s<0?p.wink||0:0);
  oval(x+s*24,20,13,7,grad(12,16,'#ff9677','#f16458','#ed593ec7'),null,0,s*.14);
  oval(x+s*23-4,17,5,1.8,'#fff0c832');
  group(x,0,0,1,()=>{
   if(p.dizzy){
    line('M1 0C11 -1 4 -11 -4 -6C-18 2 -2 19 10 8C23 -6 3 -23 -12 -12',ink,4);
   }else if(p.squint){
    line('M'+(-s*10)+' -9L'+(s*7)+' 0L'+(-s*10)+' 8',ink,5);
   }else if(eye<.16){
    line(p.sleep?'M-12 -3 Q-1 12 12 -3':'M-12 3 Q0 -7 12 3',ink,4.4);
   }else{
    group(p.gx*5,p.gy*3,0,1,()=>{
     oval(0,0,12.4,16.3,grad(-16,32,'#4d2015','#160e17','#1c1115','#633118'),ink,1.5);
     oval(-3,-6,4.3,5.5,'#fff7e6',null,0,.4);oval(5,6,2.1,2.1,'#ffffee');
     if(p.stars)shine(0,0,11);
    },eye);
   }
   if(abs(p.brow)>.04)alpha(abs(p.brow)*1.6,()=>group(1,-23,0,s,()=>line('M-9 '+(p.brow*5)+'Q-1 -3 8 '+(-p.brow*6),ink,3.8),1));
  });
 }
 group(0,15,0,1,()=>{
  if(p.o>.1){oval(0,2,6+6*p.o,3+13*p.o,ink);oval(0,5+p.o*5,4+4*p.o,2+3*p.o,'#f77b66')}
  else line('M-14 '+(-4*p.smile)+' Q0 '+(p.smile*18)+' 14 '+(-4*p.smile),ink,5);
 });
 },1);
}
function nightcap(t,swing){
 path('M-108 -51Q-108 -103 -48 -119Q37 -149 88 -97Q125 -70 109 -36Q77 -81 38 -83L-98 -35Z',grad(-139,110,'#515176','#29284d','#13142e'), '#151634',3);
 for(let [x,y,z] of [[-60,-91,9],[-6,-108,7],[38,-101,10],[82,-78,6],[-84,-74,4]])shine(x,y,z,gold);
 group(101,-67,swing,1,()=>{
  line('M-2 0 Q13 6 14 29',night,13);
  oval(14,32,19,19,rad(8,24,31,'#fff7ba','#f7af48','#ac542a'));
 });
 path('M-114 -35C-118 -77 -13 -110 93 -64Q110 -55 98 -35C42 -64 -62 -75 -100 -29Q-111 -23 -114 -35Z',grad(-91,67,'#686897','#3d4069','#1a1b37'),'#21213d',2);
}
function blanket(h,t){
 group(0,h,0,1,()=>{
  path('M-143 24Q-134 -32 -93 -22Q-27 -5 26 -20Q100 -48 139 18L148 134Q38 142 -149 133Z',grad(-28,138,'#444a7e','#26294b','#19182f'));
  for(let i=0;i<4;i++){line('M'+(-100+64*i)+' 5q18 48 -5 100','#ffffff0a',15);shine(-102+68*i,78+12*sin(i),7,gold)}
  line('M-138 16Q-122 -32 -77 -16Q-20 1 32 -17Q96 -50 135 12',gold,9);
  for(const [x,y,r] of [[-112,6,10],[-54,21,6],[8,11,7],[86,0,11],[48,25,5],[-5,52,9],[120,45,7]])shine(x,y,r,gold);
 });
}
function book(p,t,paper=false){
 const h=paper?65:53;
 const edge=paper?'#bcaa98':'#bd803f',back=paper?'#e1d6bb':'#184244';
 group(0,81+p.bookY,p.bookR,p.book,()=>{
  for(const s of sides)group(0,0,0,s,()=>{
    path('M0 -19 Q39 -43 80 -42 L80 29 Q36 26 0 45Z',grad(-40,84,'#fff4cf','#d6ae77','#ffdfb5'),edge,2);
    for(let i=0;i<3;i++)line('M3 '+(-17+i*3)+' Q35 '+(-35+i*2)+' 79 '+(-38+i*2),edge,1);
    path('M0 -8 Q42 -30 84 -31L80 38 Q34 36 0 48Z',grad(-31,84,back,paper?'#fff5e0':'#235859',paper?'#c3af9d':'#0a222a'),edge,2);
    if(paper){
     box(11,-5,61,6,1,'#8e7c6b');box(12,6,25,19,1,'#b3a08d');
     for(let i=0;i<5;i++)line('M43 '+(6+i*5)+'h26','#a6937c',2);
    }else{
     line('M8 -5 Q41 -22 76 -23L73 31Q39 29 8 39Z','#cba369',1.8);
     shine(42,8,11,'#e1ba76');
    }
  },1);
  line('M0 -9V46',paper?'#b59e88':'#93532c',5);
 });
}
function glasses(p){
 group(-10+p.gx*8,22+p.gy*5,0,p.glass,()=>{
  for(const s of sides){
   line('M'+s*84+' 0l'+s*27+' -8','#19121a',9);
   oval(s*47,0,40,39,'#fff8ed11','#150e13',9);
   line('M'+(s*47-29)+' -15q8 -17 23 -18','#fffbed77',3);
   line('M'+(s*47-37)+' -20q20 -31 57 -18','#754735',2);
  }
  line('M-7 0Q0 -8 7 0','#19121a',8);
 });
}
function ash(x,y,q,k=14){
 for(let i=0;i<k;i++){
  const u=cl((q-i/k*.38)/.62),r=2+i%4;
  if(u===0||u===1)continue;
  const X=x+sin(i*31.7)*(12+47*u)+20*u,Y=y-(25+i%5*11)*u+sin(i)*10;
  group(X,Y,i+u*5,1-u,()=>{
   if(u<.5)glow(0,0,11,'#ff9b2898');
   box(-r,-r,r*1.6,r,1,u<.23?'#fff4a8':u<.44?'#ff8b38':'#9f8584');
  });
 }
}
function popcorn(x,y,r){
 group(x,y,x*.03,r,()=>{
  for(let [a,b] of [[-5,-3],[5,-6],[2,4]])oval(a,b,8,8,rad(a-3,b-4,12,'#fffce2','#ffda86','#b67233'));
 });
}
function consolePad(x,y,r=0){
 group(x,y,r,1,()=>{
  box(-69,-31,138,63,18,grad(-32,68,'#ff8b69','#ed4832','#a62226'),'#86282a',3);
  box(-36,-25,72,48,8,'#bb372c');shine(0,0,15,gold);
  box(-61,-3,19,7,1,ink);box(-55,-9,7,19,1,ink);oval(49,4,5,5,ink);oval(57,-6,5,5,ink);
 });
}
function chair(z){
 group(0,118,0,z,()=>{
  for(const s of sides){
   line('M'+s*119+' -136L'+s*68+' 5M'+s*55+' -53L'+s*116+' 6','#7f482b',13);
   line('M'+s*120+' -136L'+s*70+' 5M'+s*55+' -54L'+s*117+' 5','#e59c5b',5);
   oval(s*99,-27,6,6,gold);
  }
  path('M-118 -134H118L82 -45H-82Z',grad(-134,89,'#446855','#182f30'),'#8ea68a',2);
  box(-103,-49,206,18,6,'#35594c','#cca56c');
 });
}
function clock(x,y,r){
 group(x,y,r,1,()=>{
  box(-12,-27,24,54,8,'#863d26');oval(0,0,20,20,cream,'#b76a34',6);
  oval(0,0,19,19,null,'#ffcc6d',3);
  line('M-6 -9L0 0L9 -4',ink,2.5);
 });
}
function cap(){
 path('M-73 -55L-75 -83C-113 -92 -97 -125 -65 -121C-51 -147 -13 -140 -7 -115C28 -115 28 -82 -6 -76L-5 -54Z',grad(-132,77,'#fffdf3','#ffebc5','#d2986e'),'#d2a27e');
 line('M-68 -72L-12 -70','#c38e6c',4);
}
function paint(scene,time,clockTime,pointer,focusProgress){
 const {id,d}=scene, t=min(d,max(0,time));
 const on=(start,end)=>smooth((t-start)/(end-start));
 const at=(a,b,c,d)=>on(a,b)*(1-on(c,d));
 const pulse=(a,b,e)=>at(a,b,b,e);
 
 const live=at(0,.35,d-.34,d);
 const wave=sin(clockTime*tau/4-.5),flicker=sin(clockTime*4.6-.41);
 const p={x:2*sin(t*2),y:431-6*wave,w:1-.014*wave,h:1+.019*wave,angle:.014*sin(t*2-.5),
  gx:0,gy:0,brow:0,closed:max(at(1.82,1.92,1.96,2.1),at(5.27,5.36,5.38,5.52),at(5.63,5.71,5.75,5.86),at(9.85,9.98,10.05,10.25)),
  smile:1,o:0,grey:0,hot:0,turn:0,foot:0,book:0,bookY:0,bookR:0,glass:0,hat:0,chef:0,blanket:0,
  l:[-92,72,.5],r:[87,72,-.55],feet:1,arms:1,sparks:1,shade:0};
 let behind=[],front=[],above=[],aura=[],under=[],after=[];
 let s,h,j,u,v;

 function hold(x,y,z){p.l=[mix(-92,-x,z),mix(72,y,z),.4];p.r=[mix(87,x,z),mix(72,y,z),-.4]}
 function tired(g){p.grey=g;p.y+=16*g;p.w-=.05*g;p.h-=.09*g;p.closed=max(p.closed,.54*g);p.smile=1-1.6*g;p.sparks=1-g}
 function doze(z){p.sleep=true;p.closed=max(p.closed,z);p.y+=16*z;p.h-=.13*z;p.angle-=.1*z;p.sparks=1-z;p.smile=.8}
 function cover(z){p.book=z;p.glass=z;p.bookY=38*(1-z);hold(81,78,z);p.gy=.91*z}

 switch(id){
 case 'idle': break;
 case 'sleep': doze(1);p.hat=1;p.sparks=0;break;
 case 'light':{
  const wind=pulse(0,.52,1.04),flare=pulse(.49,1.06,2.93),settle=pulse(1.14,1.51,2.3);
  p.hot=cl(.38*on(.55,1.3)+.79*flare);
  p.w+=wind*.048+flare*.15-settle*.055;
  p.h-=wind*.115+flare*.015;
  p.y+=17*wind-5*flare+4*settle;
  p.closed=wind;p.stars=flare>.4;p.o=flare*.92;
  hold(114,29,flare);p.sparks=0;
  aura.push(()=>{for(let i=0;i<7;i++){
   const k=cl((t-.8-i*.076)/1.22);
   ember(384+(i%2?1:-1)*(104+56*k),426+38*cos(i*9)-109*k,2+i%3,sin(k*PI));
  }});
  break;
 }
 case 'read':case 'guilty':{
  const fake=id==='guilty', start=fake?2.89:.38;
  const z=at(start,start+.59,fake?7:8.04,fake?7.63:8.68);
  cover(z);
  p.bookR=.047*sin(2*t)*z;
  p.glass=at(start+.38,start+.84,fake?7.19:8.39,fake?7.6:8.97);
  const x=(t-start+10)%(fake?.91:1.75)/(fake?.91:1.75);
  p.gx=(smooth(x/.86)-smooth((x-.86)/.14)-.5)*1.32*z;
  p.angle+=z*(.04*p.gx+.02*sin(t*4));
  if(fake){
   const watch=at(.08,.72,2.36,2.95);
   p.gx+=watch*(1-2*on(1.53,1.82));p.gy+=watch*.88;p.o=pulse(1.2,1.56,2.8);
   p.r=[mix(p.r[0],54,watch),mix(p.r[1],40,watch),-.8];p.brow=-watch;
   above.push(()=>group(p.r[0],p.r[1],-.3,watch,()=>clock(0,0,.24)));
  }else{
   const realise=at(6.51,7.26,8.17,8.66);
   p.burn=on(7.23,8.55);p.melt=on(8.06,8.91);
   if(t>7.23){p.book=1;p.glass=1;p.bookY=0}
   p.gx=mix(p.gx,1,realise);p.smile-=1.52*realise;p.brow=-realise*.83;
   p.o=at(8.57,8.97,9.86,10.44);p.gy-=.53*pulse(8.88,9.5,10.57);
   p.gx+=pulse(10,10.32,10.94)*.85;
   p.closed=max(p.closed,pulse(10.49,10.59,10.76));p.angle+=.135*pulse(10.4,11.02,11.63);
   if(t>7.93)hold(81,73,at(7.93,8.05,9.81,10.87));
   above.push(()=>{
    for(const [a,b,x,y] of [[5,8.67,80,54],[6.58,8.98,75,0]]){
     const u=cl((t-a)/(b-a)),X=a===5?84-182*p.burn:77-175*p.melt,Y=y+7*sin(15*u);
     alpha(sin(u*PI),()=>{
      glow(X,Y,27,'#ff7608e0');line('M'+(X-6)+' '+(Y+3)+'q3 -11 8 -4l5 -9','#fff47d',3);
      for(let k=0;k<8;k++){const r=(t*1.35+.17*k)%1;ember(X+14*sin(k*2+r),Y-r*48,2.6*(1-r),1-r)}
     });
    }
    ash(18,62,(t-8)/1.69,23);ash(21,3,(t-8.5)/1.59,16);
   });
  }
  break;
 }
 case 'lift':{
  s=at(.15,.83,8.53,9.35);
  const effort=at(.84,1.77,3.83,4.14), triumph=at(3.92,4.59,5.95,6.51),fall=at(6.07,6.92,7.7,8.78);
  p.y+=18*effort+21*fall;p.h-=.15*effort+.21*triumph+.1*fall;p.w+=.106*effort+.061*triumph-.18*fall;
  p.angle+=fall*1.49+.024*effort*sin(36*t);p.x+=fall*47;
  p.squint=effort>.23;p.smile-=1.39*effort;p.o=triumph;p.stars=triumph>.56;p.closed=max(p.closed,fall);
  h=mix(525,347,triumph)+1.2*sin(31*t)*effort-9*pulse(6.51,6.63,6.91);
  const grab=at(.52,1.2,5.99,6.31);
  hold(59,(h-p.y)/p.h,grab);
  front.push(()=>alpha(grab*triumph,()=>{
   for (const sign of sides){
    const y=(h-p.y)/p.h;
    const arm='M'+(sign*86)+' 9 Q'+(sign*100)+' -31 '+(sign*59)+' '+y;
    line(arm,'#d96946',29);line(arm,grad(y,-y+18,'#ffb27b','#ff9762','#ffbc80'),25);
   }
  }));
  after.push(()=>group(384,h,0,s,()=>{
    box(-151,-8,302,16,6,grad(-8,16,'#111329','#b2bdcc','#434251','#161627'));
    for(const sign of sides)for(let k=0;k<2;k++){
     const x=sign*(107+k*23),r=37-k*7;
     box(x-11,-r,22,2*r,8,grad(-r,2*r,'#797593','#242139','#38394a','#10121c'),'#161223',3);
     line('M'+(x-6)+' '+(-r+10)+'v13','#b4b1bd',2);
    }
    for(const sign of sides)alpha(grab,()=>puff(sign*59,1,.87));
  }));
  p.arms=1-grab;
  break;
 }
 case 'pop':{
  s=at(.16,.76,9.71,10.73);j=at(3.95,4.23,5.33,6.47);
  p.chef=at(.14,.81,4,4.9);p.h-=.095*s;p.angle+=.14*pulse(.89,3.64,4.12);p.x+=13*s;p.y+=10*s;
  p.gy=at(.4,1.15,4,4.22)-at(4.2,4.62,5.77,6.55)-at(7,7.63,8.76,9.25);
  p.o=j;p.brow=.87*at(1,1.8,3.68,4.02)-.86*at(6.1,7,9,10);p.smile-=1.37*at(.6,1.9,3.8,4.11);
  p.l=[-92,68-40*j,.34];p.r=[91,70-50*j,-.5];
  front.push(()=>group(-44,87,0,s,()=>{
   path('M-54 -20L-45 21Q-42 33 -23 33H29Q46 31 48 10L53 -20Z',grad(-20,52,'#ff7945','#be3726','#6b1c22'),gold,2);
   oval(0,-20,54,10,'#541e13',gold,4);shine(0,7,13,gold);
   group(-47-23*j,-28-12*on(1.42,3.77)+61*on(4.1,5.22),-on(.8,2.7)*.44-on(3.97,4.86)*2.57,.96,()=>{
    oval(37,-15,9,8,gold);path('M-3 0 Q38 -30 80 0Z','#da3827',gold,3);
   });
  }));
  above.push(()=>{
   group(55-60*on(3.98,4.9),-19*on(4,4.68),.14+.56*on(4,4.61),p.chef,cap);
   for(let i=0;i<7;i++){
    const u=cl((t-3.84-.22*i)/1.47);
    if(u>0&&u<1)popcorn(-44+sin(i*3.71)*96*sin(PI*u),63-(119+i*13)*sin(PI*u),.85*sin(PI*u)**.22);
   }
   for(let i=0;i<6;i++)popcorn(-38+sin(i*6.92)*33-22,60-i*2.7,s*on(4.6+i*.31,5.7+i*.29)*.87);
   const v=on(8.48,9.57);
   popcorn(mix(p.tip[0],-46,v),mix(p.tip[1]+3,64,v),at(6.08,6.51,9.34,9.77));
  });break;
 }
 case 'spark':{
  s=at(0,.6,3.77,4.38);const r=1.5*t;
  p.x+=s*sin(r)*38;p.y+=s*14*cos(r);p.angle+=s*sin(r)*.28+at(4,4.31,6.4,8.1)*.34*sin(4*t);
  p.w-=.1*live;p.h-=.12*live;
  p.r=[93+19*s,72-88*s,-.6];p.gx=s*sin(r+.72);p.gy=-.8*s;
  p.dizzy=t>4.22&&t<6.91;p.o=at(4,4.42,6.65,7.23);
  p.closed=max(p.closed,pulse(6.93,7.04,7.23),pulse(7.37,7.49,7.65));
  aura.push(()=>{
   const x=mix(384+145*sin(r+.72),516,on(3.58,4.35)),y=mix(390+53*cos(r+.72),341,on(3.59,4.35));
   alpha(at(0,.49,6.1,7.1),()=>{glow(x,y,24,'#ff8b18e5');shine(x,y,10)});
  });break;
 }
 case 'tired':{
  const fade=on(0,9.64)*(1-on(12.45,15.71)),yawn=pulse(3.85,5.05,6.48),sleep=on(12.22,13.4);
  tired(fade);p.h-=sleep*.046;p.y+=sleep*4;
  p.closed=max(p.closed,.74*yawn,sleep);p.sleep=sleep>.5;
  p.o=yawn;p.smile=mix(p.smile,.71,sleep);
  p.gy=at(6.4,7.26,11.8,12.41);p.angle+=.1*yawn-.18*sleep;
  p.r=[87-61*yawn,72-9*yawn,-.5];p.hat=on(9.18,10.59);
  p.hot=sleep*.28;p.sparks=1-on(0,6.5);
  hold(108,-46,at(8.94,9.89,10.78,11.97));
  if(t>4&&t<6.5)p.r=[87-61*yawn,72-14*yawn,-.64];
  break;
 }
 case 'look':case 'pet':case 'tap':{
  const touch=id==='pet', click=id==='tap',r=at(.22,.97,2.71,3.66);
  p.gx=r*pointer.x;p.gy=r*pointer.y;
  p.angle+=r*(touch?.18:.13*pointer.x);p.x+=p.gx*9;
  if(click){
   const prep=pulse(.21,.41,.61), jump=pulse(.43,.78,1.19),land=pulse(1.05,1.28,1.66);
   p.angle-=.09*jump;p.y+=12*prep+12*land-28*jump;p.w+=.11*(prep+land)-.065*jump;p.h-=.12*(prep+land)+.17*jump;
   hold(116,28,jump);p.o=jump;p.closed=prep;p.stars=jump>.55;p.gx=p.gy=0;
  }else if(touch){
   p.closed=max(p.closed,r);p.hot=.65*r;p.y+=5*r*sin(6*t);p.h-=r*.037;
  }
  break;
 }
 case 'sulk':{
  const fold=at(.04,.44,2.34,2.72);
  p.turn=at(.66,1.14,1.92,2.78);p.w-=.29*sin(PI*p.turn);
  p.brow=at(.04,.33,1.86,2.24);p.smile-=1.9*p.brow;
  p.gx=at(2.03,2.34,2.62,3);p.angle+=p.turn*.075;
  hold(16,71,fold);p.arms=1-p.turn;
  p.l[2]=mix(.5,1.08,fold);p.r[2]=-p.l[2];p.r[1]-=fold*8;
  front.push(()=>alpha(fold*(1-p.turn),()=>{line('M-68 57Q-60 97 23 64','#ff946e',25);line('M68 57Q60 89 -23 63','#ffb17a',24)}));break;
 }
 case 'hide':{
  const move=on(.62,1.23),q=1-on(2.69,3.68);
  p.gy=1-on(.29,.64);p.brow=-.53*at(.28,.64,2.93,3.49);p.o=pulse(.36,.57,.99);
  p.angle+=.12*move*q;p.closed=pulse(2.4,2.5,2.66);
  p.r=[89+28*move*q,69,-.55];p.arms=1-move*q;p.gx=-.45*at(1.54,1.81,2.1,2.41);
  const pad=()=>group(98*move,77-38*move,move*1.18,q,()=>consolePad(0,0));
  if(move<.7)front.push(pad);else behind.push(pad);
  break;
 }
 case 'wave':{
  s=at(.15,.65,1.92,2.72);p.angle-=.08*s;p.o=s*.7;
  p.r=[113+16*sin(t*8)*s,72-84*s,-.55+s*(.7*sin(t*8)+.3)];break;
 }
 case 'point':{
  s=at(0,.46,4.26,4.96);cover(s);const k=at(1.51,2.03,3.14,3.69);
  p.bookR=-.39*k;p.gy+=.27*k;p.gx=-.57*at(1,1.41,3,3.7);
  p.l=[-84-18*k,70+14*k+6*sin(8*t)*k,.13];
  above.push(()=>alpha(k,()=>{line('M-102 88v22','#ffa476',12);shine(-102,126,9*k)}));break;
 }
 case 'cocoa':{
  s=at(.07,.88,6.1,7.06);h=at(1.94,2.72,3.54,4.29);
  p.gy=s*.68;p.closed=max(p.closed,h);p.o=at(.82,1.26,1.6,2.36);
  p.angle-=.1*at(4.85,5.32,6.6,7.77);
  hold(51,81-34*h,s);u=pulse(6.11,6.8,7.77);p.l=[p.l[0]+69*u,p.l[1]-30*u,.51];
  front.push(()=>group(0,79-34*h,.05,s,()=>{
    oval(45,0,20,19,null,'#8badc5',10);
    path('M-42 -24Q-43 33 -23 34L22 34Q43 30 42 -24Z',grad(-24,58,'#def6f9','#81a9c5','#3c567d'),cream,2);
    oval(0,-24,42,10,'#753528',cream,4);shine(0,6,12);
    for(let i=0;i<2;i++){
     let u=(t*.57+.45*i)%1;
     alpha(sin(u*PI)*.5*(1-h),()=>line('M'+(-17+i*23)+' '+(-30-u*30)+'q-10 -7 0 -16t-1 -13','#ffeedc',3));
    }
  }));
  above.push(()=>alpha(at(3.43,3.83,6.33,6.81),()=>{
   for(let i=-1;i<=1;i++)oval(-11+i*12,32+abs(i)*2,10,5,'#fff6df');
  }));break;
 }
 case 'play':{
  s=at(.13,.74,5.9,6.78);j=at(3.69,4.17,5.22,5.98);
  p.gy=s-j;p.brow=.62*(s-j);p.o=j;p.stars=j>.51;p.angle+=.032*sin(t*9)*s-.106*j;
  hold(66,78,s);p.l[1]-=101*j;p.l[0]-=36*j;
  front.push(()=>group(21*j,78+2*sin(16*t)*s,.15*j,s,()=>consolePad(0,0)));
  above.push(()=>alpha(j,()=>{shine(-119,-45,10);shine(-95,-58,6)}));break;
 }
 case 'zen':{
  s=at(.16,1.38,6.85,7.86);u=pulse(4.39,4.67,5.12);v=pulse(5.43,5.7,6.27);
  p.closed=max(p.closed,s);p.y-=14*s;p.h-=.135*s;
  p.angle-=.17*(u+v);p.smile-=.73*at(2.42,3.1,4.6,5.12);p.o=.6*v;p.sparks=0;
  hold(109,79,s);p.foot=s;
  above.push(()=>ember(136-78*at(1.44,4.32,5.67,7.61),22+20*sin(t*2.51),5,at(.91,2.17,5.91,7.23)));break;
 }
 case 'nap':{
  s=at(.24,1.55,7.57,8.94);doze(s);p.hat=at(.32,1.2,5.98,6.56);
  p.angle-=.13*s;p.y+=s*(6+4*sin(2*t));hold(57,81,s);
  front.push(()=>group(0,96,.045,s,()=>{
    box(-106,-25,212,59,25,grad(-21,56,'#ead3ee','#a58ec7','#5c507b'),'#8474ac',2);
    for(const i of sides)oval(91*i,-7,21,26,grad(-29,48,'#eed5f1','#8979a7'));
  }));
  above.push(()=>{
   const r=at(1.82,5.97,5.98,6.13);
   if(r>0){oval(-34-27*r,35-24*r,29*r,29*r,rad(-52,3,44,'#ffffff11','#d7ecff42','#c2d6ffa3'),'#fff3df',1);oval(-28-40*r,6,5*r,3*r,'#fffdf3')}
   const f=pulse(5.98,6.13,6.54);
   for(let i=0;i<6;i++)alpha(f,()=>shine(-62+33*cos(i*1.05),12+33*sin(i*1.05),4*f));
  });break;
 }
 case 'yoga':{
  s=at(.19,.89,7.08,7.85);j=at(3.38,4.54,6.21,7.55);
  p.y+=17*j-7*s;p.w-=.13*s;p.h-=.116*s;p.angle+=.1*sin(t*5)*s+.45*pulse(2.06,3.46,4.42)+1.4*j;
  p.x+=36*j;p.foot=at(1,2.1,5.6,6.88);p.o=pulse(3.45,4.49,5.32);p.closed=max(p.closed,at(.65,1.42,2.91,3.31),at(5.22,5.64,6.38,7.03));
  hold(124,0,s-j*.46);
  under.push(()=>group(384,540,0,s,()=>{
    box(-146,0,274,16,7,grad(0,16,'#7ec4b8','#326558'));oval(132,-4,18,19,'#64a497','#30575b',3);
    oval(132,-4,9,10,'#254e56','#a6dbc7',2);
  }));break;
 }
 case 'dance':{
  s=at(.22,1.08,6.89,7.81);const r=5.45*t;
  p.closed=max(p.closed,s);p.o=s*.76;p.angle+=.19*sin(r)*s;p.x+=11*s*sin(r-.55);
  p.y-=abs(sin(r))*9*s;p.h-=.142*s;hold(111,42,s);p.l[1]+=17*sin(r)*s;p.r[1]-=17*sin(r)*s;
  p.foot=sin(r-.98)*s;
  front.push(()=>group(0,0,-.055*sin(r-.42)*s,s,()=>{
   line('M-121 13C-150 -161 141 -164 119 13','#171834',22);
   line('M-121 13C-150 -161 141 -164 119 13',gold,3);
   for(const i of sides){oval(i*117,13,28,47,grad(-33,91,'#63668a','#262644','#111123'),gold,4);shine(i*122,14,13,gold)}
  }));break;
 }
 case 'wake':{
  const open=at(.29,1.11,1.78,2.41),hide=at(1.97,2.78,4.54,5.64),sit=on(4.92,6.04);
  const slap=pulse(6.21,6.42,6.73)+pulse(6.82,7,7.31);
  p.hat=1-on(5.37,6.07);p.blanket=1-on(5.03,5.92);p.closed=cl(1-sit-.58*open-.49*hide+slap);
  p.wink=1-sit;p.gy=open;p.smile=.4+.53*sit;p.o=pulse(4.91,5.44,5.91);
  p.y+=17*(1-sit);p.h-=.13*(1-sit);p.angle-=.09*(1-sit);p.brow=.65*at(6.23,6.66,7.36,8);
  hold(73,40,at(5.94,6.38,7.05,7.96));p.w-=.04*slap;p.sparks=sit;
  p.arms=sit;
  after.push(()=>{group(384,427,0,p.blanket,()=>blanket(83-45*hide,t));
   group(462,477-50*hide,-.1+sin(t*5)*.24,at(2.81,3.16,4.32,4.79),()=>puff(0,0));
  });break;
 }
 case 'pause':{
  const sign=at(.06,.45,1.97,2.36),sit=on(2.43,3.37),watch=at(6.77,7.51,8.61,9.37),fold=on(9.71,10.36);
  p.y+=sit*16;p.h-=sit*.12;p.foot=sit;p.smile-=fold*1.9;p.gx=-pulse(4.32,4.94,5.39)+pulse(5.4,5.85,6.6)+watch;p.gy=.91*watch;
  p.l=[-92-15*sign,72-43*sign,.44];p.r=[87-42*watch,72-23*watch,-.41];
  p.brow=fold-.82*watch;p.foot+=.57*(pulse(10.49,10.71,10.93)+pulse(11.13,11.31,11.52));
  if(fold>0){hold(16,65,fold);p.l[2]=1.06;p.r[2]=-1.06;p.r[1]-=8*fold}
  behind.push(()=>group(-108,37,-.12,sign,()=>{
   line('M0 16V-58',gold,7);oval(0,-81,35,35,night,gold,5);
   for(let i of sides)box(i*9-4,-97,8,31,2,cream);
  }));
  above.push(()=>group(p.r[0],p.r[1],0,watch,()=>clock(0,0,-.41)));
  break;
 }
 case 'paper':case 'resume':{
  const jump=id==='resume',seat=jump?1-on(.67,1.93):on(0,1.04),sleep=jump?1-on(.07,.29):on(5.63,7.68);
  doze(sleep);p.h-=.24*seat;p.w-=.16*seat;p.y+=seat*(-9-5*sleep);
  if(seat>.9)p.y=mix(p.y,415+17*sleep+1.6*wave,(seat-.9)*10);
  p.foot=seat;p.gy=seat;p.gx=seat*(1-sleep)*sin(3*t)*.71;
  p.o=sleep*.27;
  p.book=jump?1-on(.44,1.18):on(.94,1.78);p.paper=true;
  p.bookY=-19*(1-sleep)+15*sleep;p.bookR=sleep*.13+sin(2*t)*.046;
  hold(83,78+p.bookY,p.book);p.sparks=1-seat;
  if(jump){
   const j=pulse(.06,.41,1.16);p.y-=32*j;p.o=max(p.o,j);p.brow=-j;p.bookR+=1.36*j;p.bookY-=22*j;
   p.angle+=.28*pulse(.92,1.22,2.06);p.x-=32*j;hold(122,-18,j);
  }
  under.push(()=>group(384+73*seat*(jump?1-seat:0),431,jump?.84*(1-seat):0,1,()=>chair(seat)));
  break;
 }
 case 'cancel':{
  const shrug=at(.54,.91,1.09,1.53),dust=pulse(1.42,1.73,2)+pulse(1.95,2.14,2.43);
  p.gy=at(0,.14,.57,.87)+dust*.75;p.gx=-sin(PI*on(0,.56))-.62*dust;p.o=pulse(0,.38,.76);
  p.brow=-shrug;p.angle+=.093*shrug-.127*dust;hold(112,29,shrug);
  p.l=[p.l[0]+68*dust,p.l[1]-24*dust,1.12*dust];p.sparks=on(2.2,2.87);
  above.push(()=>{ash(-54,71,(t-1.6)/.65,7);ash(-36,70,(t-2.06)/.61,4)});
  break;
 }
 default: throw Error('Unknown scene '+id);
 }
 if(focusProgress!==null&&id!=='light'){
   p.hot=cl(p.hot+.36*(1-focusProgress));
 }
 c.setTransform(canvas.width/768,0,0,canvas.height/768,0,0);
 c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='round';
 c.clearRect(0,0,768,768);
 const warm=.84+.08*wave+.045*flicker-.43*p.grey+.75*p.hot;
 alpha(.5*warm,()=>glow(384,434,233,'#ff8845a3'));
 c.drawImage(lamp,0,0,768,768);
 group(384,573,0,1,()=>glow(0,0,114,'#ff731ac4'),.13);
 under.forEach(fn=>fn());
 group(p.x+384,p.y,p.angle,p.w,()=>{
  behind.forEach(fn=>fn());
  for(const s of sides){
    const high=p.foot*s;
    puff(s*(42+abs(high)*10),104-abs(high)*8-15*max(0,high-1),.98,s*(1.46-high*.6),p.grey);
  }
  body(p,clockTime);face(p,t);
  if(p.hat>0)group((id==='nap'?104:id==='wake'?82:0)*(1-p.hat),-50*(1-p.hat),.37*(1-p.hat),p.hat,()=>nightcap(t,.2*sin(t*4.31)-p.angle));
  function scorch(k,x,y,fn){
   if(!k)return fn();
   if(k>=1)return;
   c.save();
   const mask=new Path2D();mask.moveTo(-162,-100);
   for(let v=-100;v<155;v+=3)mask.lineTo(x-k*y+3*sin(v*.39+t*3)+2*cos(v*.83),v);
   mask.lineTo(-162,155);mask.closePath();c.clip(mask);fn();c.restore();
  }
  if(p.glass>0)scorch(p.melt,102,211,()=>glasses(p));
  if(p.book>.01)scorch(p.burn,87,185,()=>book(p,t,p.paper));
  front.forEach(fn=>fn());
  alpha(p.arms,()=>{
   for(const [x,y,a] of [p.l,p.r])puff(x,y,1,a,p.grey);
  });
  above.forEach(fn=>fn());
  if(p.sparks>.05&&!p.hat&&!p.chef&&!p.dizzy){
   for(const [seed,s] of [[.35,1],[.57,-1],[2.67,1],[3.93,-1],[4.32,-1],[6.68,1],[7.91,-1],[10.78,1]]){
    const u=(t-seed)/.79;
    if(u<0||u>=1)continue;
    const [x,y]=p.tip;
    ember(x+s*(13*u+14*sin(2*u)),y-24*u,3.8-2.2*u,sin(PI*u)*p.sparks);
   }
  }
 },p.h);
 aura.forEach(fn=>fn());after.forEach(fn=>fn());
 // The canopy and front rim occlude independent props, without moving the lantern.
 c.drawImage(lamp,0,0,lamp.naturalWidth,281*lamp.naturalHeight/768,0,0,768,281);
 c.drawImage(lamp,0,569*lamp.naturalHeight/768,lamp.naturalWidth,199*lamp.naturalHeight/768,0,569,768,199);
 c.globalCompositeOperation='lighter';
 alpha(warm*.54,()=>{glow(384,446,273,'#ff843421');glow(384,559,97,'#ff672549')});
 c.globalCompositeOperation='source-over';
}

return (frame,now,pointer,progress)=>{
  const ambient=frame.id==='idle'||frame.id==='sleep';
  paint({id:frame.id,d:ambient?12:duration[frame.id]},ambient?now%12:frame.t,now,pointer,progress);
};
}
