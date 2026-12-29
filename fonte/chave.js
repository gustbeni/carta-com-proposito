/* 29/12: abertura "Chave do coração" (adicional: R$ 2,99, e R$ 1,99 na Premium): a mão de luz abre o cadeado em coração e a foto aparece batendo dentro dele.
   Só carrega para quem escolhe, vê o exemplo ou recebe uma carta com ela. O montar.py gera public/abertura/chave.js. Sons e foto de exemplo em public/abertura/. */
(()=>{
let ch,cv,g,O={},vivo=0;
let W,H,D,U,oy;            // U: px por unidade (tela = 260 unidades)
const TAU=Math.PI*2,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k;
const io=k=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,ou=k=>1-Math.pow(1-k,3),fx=(t,a,b)=>cl((t-a)/(b-a));
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
/* pontinho de luz */
const COR={q:'255,208,128',b:'255,250,236',o:'255,196,84',v:'255,48,66',a:'92,142,255',l:'255,140,40',r:'255,96,170'};
const SP={};for(const k in COR){const c=mk(28,28),x=c.getContext('2d'),r=x.createRadialGradient(14,14,0,14,14,14);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.13,`rgba(${COR[k]},1)`);r.addColorStop(.24,`rgba(${COR[k]},.42)`);r.addColorStop(.5,`rgba(${COR[k]},.1)`);r.addColorStop(1,`rgba(${COR[k]},0)`);x.fillStyle=r;x.fillRect(0,0,28,28);SP[k]=c}
const pt=(x,c,px,py,r,al)=>{if(al<=.01)return;x.globalAlpha=al>1?1:al;const s=r*8;x.drawImage(SP[c],px-s/2,py-s/2,s,s)};

/* ===== a mão: tubos em 3D cobertos de pontos (0,0 = onde os dedos seguram a chave) ===== */
const cat=(p,t)=>{const n=p.length-1,f=cl(t)*n,i=Math.min(n-1,f|0),u=f-i,a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(n,i+2)];
 return b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u))};
/* cada linha: x,y,z,raio no plano,raio na profundidade */
const POSES=[{
 braco:[[-150,128,-6,24,22],[-122,100,-5,23,20],[-101,80,-4,20,17]],
 palma:[[-108,87,-4,17,14],[-90,67,-2,18,13],[-73,40,0,25,14],[-60,12,0,28,14],[-51,-10,-2,25,12],[-47,-20,-3,19,9]],
 polegar:[[-78,48,8,13,12],[-54,40,13,13,12],[-31,30,15,10.5,10],[-12,16,13,9.5,9],[-1,5,9,8,8]],
 indicador:[[-47,-6,6,11,11],[-34,-22,9,10.5,10.5],[-10,-35,10,9.6,9.6],[7,-23,8,8.6,8.6],[5,-5,6,7.4,7.4]],
 medio:[[-52,-12,0,11,11],[-41,-36,2,10.5,10.5],[-18,-65,3,9.5,9.5],[4,-77,3,8.5,8.5],[21,-81,3,7,7]],
 anelar:[[-60,-8,-5,11,11],[-56,-36,-4,10.3,10.3],[-42,-73,-3,9.2,9.2],[-28,-92,-2,8.2,8.2],[-15,-103,-2,6.8,6.8]],
 minimo:[[-70,0,-9,10,10],[-73,-28,-9,9.4,9.4],[-70,-61,-8,8.3,8.3],[-63,-79,-7,7.4,7.4],[-56,-92,-7,6,6]]},{
 polegar:[[-78,48,8,13,12],[-54,45,13,13,12],[-30,42,15,10.5,10],[-9,35,13,9.5,9],[9,27,9,8,8]],
 indicador:[[-47,-6,6,11,11],[-33,-24,9,10.5,10.5],[-8,-46,10,9.6,9.6],[14,-54,8,8.6,8.6],[31,-56,6,7.4,7.4]],
 medio:[[-52,-12,0,11,11],[-42,-38,2,10.5,10.5],[-22,-73,3,9.5,9.5],[-3,-91,3,8.5,8.5],[12,-101,3,7,7]],
 anelar:[[-60,-8,-5,11,11],[-57,-38,-4,10.3,10.3],[-48,-78,-3,9.2,9.2],[-38,-100,-2,8.2,8.2],[-28,-114,-2,6.8,6.8]],
 minimo:[[-70,0,-9,10,10],[-74,-30,-9,9.4,9.4],[-76,-63,-8,8.3,8.3],[-73,-83,-7,7.4,7.4],[-69,-98,-7,6,6]]}];
POSES[1].braco=POSES[0].braco;POSES[1].palma=POSES[0].palma;
const ANEIS={braco:[11,34],palma:[30,44],polegar:[25,24],indicador:[28,24],medio:[29,24],anelar:[29,24],minimo:[26,22]};
/* os cálculos e os desenhos são feitos em pedacinhos (yield), para a tela nunca travar enquanto prepara */
function* fazerMao(P,out){
 const tubos={};
 for(const k in ANEIS){const [na]=ANEIS[k],L=[];for(let i=0;i<=na;i++){const t=i/na,c=cat(P[k],t),e=cat(P[k],Math.min(1,t+.01)),f=cat(P[k],Math.max(0,t-.01));
   let tx=e[0]-f[0],ty=e[1]-f[1],tz=e[2]-f[2];const m=Math.hypot(tx,ty,tz)||1;tx/=m;ty/=m;tz/=m;
   const dedo=k!=='braco'&&k!=='palma',q=dedo?fx(t,.86,1):0,ap=Math.sqrt(1-q*q*.96);L.push({c,tx,ty,tz,a:c[3]*ap,d:c[4]*ap})}tubos[k]=L}
 for(const k in ANEIS){const [na,nt]=ANEIS[k],L=tubos[k];
  for(let i=0;i<L.length;i++){if(i%3===2)yield;const o=L[i],m=Math.hypot(o.tx,o.ty)||1,nx=-o.ty/m,ny=o.tx/m;        // n1 no plano da tela; n2 = t x n1
   const bx=o.ty*0-o.tz*ny,by=o.tz*nx-o.tx*0,bz=o.tx*ny-o.ty*nx;
   for(let j=0;j<nt;j++){const th=(j+(i%2)*.5)/nt*TAU,co=Math.cos(th),si=Math.sin(th);
    const x=o.c[0]+o.a*co*nx+o.d*si*bx,y=o.c[1]+o.a*co*ny+o.d*si*by,z=o.c[2]+o.d*si*bz;
    const nz=(si/o.d*bz)/Math.hypot(co/o.a,si/o.d);let v=nz<-.02?0:1;
    if(v)for(const k2 in tubos){if(k2===k)continue;for(const s of tubos[k2]){const dx=x-s.c[0],dy=y-s.c[1],e=(dx*dx+dy*dy)/(s.a*s.a);if(e<.8&&s.c[2]+s.d*Math.sqrt(1-e)>z+.8){v=0;break}}if(!v)break}
    const rim=Math.pow(1-cl(nz),2.2);out.push([x,y,v*(.3+.75*rim),k==='braco'?1:0,i,j,k])}}}}
const MAO=[[],[]];

/* ===== o coração da foto: mais largo e cheio que o cadeado, para mostrar melhor a foto ===== */
const GR=Array.from({length:720},(_,i)=>{const t=i/720*TAU,s=Math.sin(t);return[Math.sign(s)*Math.pow(Math.abs(s),2.35)*114,-(13*Math.cos(t)-4*Math.cos(2*t)-1.7*Math.cos(3*t)-.8*Math.cos(4*t))*7.55-13]});
/* pontos à mesma distância uns dos outros, numa linha paralela à borda (d = para fora) */
const paralela=(d,n)=>{const N=GR.length,P=[];for(let i=0;i<N;i++){const a=GR[(i+N-3)%N],b=GR[(i+3)%N],tx=b[0]-a[0],ty=b[1]-a[1],m=Math.hypot(tx,ty)||1;P.push([GR[i][0]+ty/m*d,GR[i][1]-tx/m*d])}
 dd=d*d*.865,V=d>0?P.filter(p=>{for(let i=0;i<N;i+=6){const a=GR[i][0]-p[0],b=GR[i][1]-p[1];if(a*a+b*b<=dd)return false}return true}):P,L=[0];for(let i=1;i<=V.length;i++){const a=V[i-1],b=V[i%V.length];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const o=[];let j=0;for(let i=0;i<n;i++){const s=L[V.length]*i/n;while(L[j+1]<s)j++;const a=V[j],b=V[(j+1)%V.length],k=(s-L[j])/((L[j+1]-L[j])||1);o.push([mix(a[0],b[0],k),mix(a[1],b[1],k)])}return o};
const grande=(x,d=0)=>{const P=d?paralela(d,300):GR;x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.closePath()};
/* ===== coração, cadeado e chave ===== */
const HX=t=>16*Math.pow(Math.sin(t),3),HY=t=>-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-2;
const heart=(x,k,cx=0,cy=0)=>{x.beginPath();for(let i=0;i<=90;i++){const t=i/90*TAU;x[i?'lineTo':'moveTo'](cx+HX(t)*k,cy+HY(t)*k)}x.closePath()};
const pol=(k)=>Array.from({length:120},(_,i)=>[HX(i/120*TAU)*k,HY(i/120*TAU)*k]);
const dentro=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
const dist=(p,x,y)=>{let m=1e9;for(const q of p)m=Math.min(m,Math.hypot(q[0]-x,q[1]-y));return m};
const contorno=(k,n)=>{const c=[],L=[0];let a=[HX(0)*k,HY(0)*k];const N=900;for(let i=1;i<=N;i++){const b=[HX(i/N*TAU)*k,HY(i/N*TAU)*k];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));a=b}
 let j=0;for(let i=0;i<n;i++){const s=L[N]*i/n;while(L[j+1]<s)j++;const t=j/N*TAU;c.push([HX(t)*k,HY(t)*k])}return c};
const KL=3,RACHA=[[-1,-60],[1,-14],[-6,-4],[6,6],[-4,17],[5,27],[0,60]];
const rx=y=>{for(let i=1;i<RACHA.length;i++)if(y<=RACHA[i][1]){const a=RACHA[i-1],b=RACHA[i];return mix(a[0],b[0],(y-a[1])/(b[1]-a[1]))}return 0};
const furo=(x,y,m=0)=>Math.hypot(x,y+5)<6.2+m||(y>-4&&y<14+m&&Math.abs(x)<2.6+(y+4)*.17+m);
const LOCK=[],ARCO=[];function* fazerLock(){const p=pol(KL);
 for(let r=-20;r<20;r++){if(r%4===0)yield;for(let c=-22;c<22;c++){let x=(c+(r%2?.5:0))*3.5,y=r*3.1;const q=Math.hypot(x,y)/60;x*=1+.12*(1-q);y*=1+.12*(1-q);   // leve volume
  if(!dentro(p,x,y)||furo(x,y,2.4))continue;const d=dist(p,x,y);if(d<2)continue;LOCK.push([x,y,.36+.5*Math.exp(-d/7)+rnd()*.22,'v',.95])}}
 contorno(KL,104).forEach(q=>LOCK.push([q[0],q[1],1,'v',1.25]));
 for(let i=0;i<26;i++){const a=mix(2.02,-5.16+TAU*0,i/25);const an=Math.PI*.5+.42+i/25*(TAU-.84);LOCK.push([Math.cos(an)*7.6,-5+Math.sin(an)*7.6,1,'r',.95])}
 for(let i=0;i<6;i++){const y=2.6+i*2.4,w=3.6+(y+4)*.17;LOCK.push([w,y,1,'r',.95],[-w,y,1,'r',.95])}
 for(let i=0;i<5;i++)LOCK.push([mix(-6,6,i/4),16,1,'r',.95]);
for(const r of [23,18.6,14.2])for(let i=0;i<=30;i++){const a=Math.PI+i/30*Math.PI;ARCO.push([Math.cos(a)*r,-43+Math.sin(a)*r*1.05,r===18.6?.45:1])}
for(const r of [23,18.6,14.2])for(let i=1;i<5;i++)for(const s of [-1,1])ARCO.push([s*r,-43+i*2.8,r===18.6?.45:.95])}

let S={};   // desenhos prontos (a tela só cola as imagens: leve)
function sprite(w,h,cx,cy,f){const c=mk(w*U*D,h*U*D),x=c.getContext('2d');x.scale(U*D,U*D);x.translate(cx,cy);x.globalCompositeOperation='lighter';f(x);return{c,w,h,cx,cy}}
const cola=(s,al=1)=>{g.globalAlpha=al;g.drawImage(s.c,-s.cx,-s.cy,s.w,s.h)};
const pontosMao=(x,k)=>{const A=MAO[0],B=MAO[1];for(let i=0;i<A.length;i++){const a=A[i],b=B[i],v=mix(a[2],b[2],k);if(v>.02)pt(x,a[3]?'a':'q',mix(a[0],b[0],k),mix(a[1],b[1],k),a[3]?1:.86,v)}};
function malha(x,M){x.lineWidth=.32;for(const c of [0,1]){x.beginPath();const ix={};M.forEach(p=>{if(p[2]>0)ix[p[6]+p[4]+'_'+p[5]]=p});
  M.forEach(p=>{if(p[2]<=0||p[3]!==c)return;const nt=ANEIS[p[6]][1];for(const q of [ix[p[6]+(p[4]+1)+'_'+p[5]],ix[p[6]+(p[4]+1)+'_'+((p[5]+(p[4]%2?1:nt-1))%nt)]])if(q){x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1])}});
  x.strokeStyle=c?'rgba(110,150,255,.3)':'rgba(255,196,110,.34)';x.stroke()}}
function* preparar(){
 yield*bases();const S={};
 yield;S.mao=[];for(let i=0;i<=6;i++){yield;S.mao.push(sprite(215,235,165,124,x=>{const k=i/6;if(!i||i===6)malha(x,MAO[i?1:0]);else{const M=MAO[0].map((a,j)=>{const b=MAO[1][j];return[mix(a[0],b[0],k),mix(a[1],b[1],k),Math.min(a[2],b[2]),a[3],a[4],a[5],a[6]]});malha(x,M)}pontosMao(x,k)}))}
 const chave=x=>{ // chave de ouro: argola em coração, haste e dentes
  const gr=x.createLinearGradient(0,-12,0,12);gr.addColorStop(0,'#fff3c4');gr.addColorStop(.45,'#f0b93f');gr.addColorStop(1,'#a86a12');
  x.globalCompositeOperation='source-over';x.lineJoin=x.lineCap='round';x.shadowColor='rgba(255,180,60,.9)';x.shadowBlur=5*U*D;
  x.save();x.translate(-17,0);x.rotate(-Math.PI/2);x.strokeStyle=gr;x.lineWidth=3.6;heart(x,.86,0,1);x.stroke();x.restore();
  x.strokeStyle=gr;x.lineWidth=4;x.beginPath();x.moveTo(-3,0);x.lineTo(66,0);x.stroke();x.shadowBlur=0;
  x.fillStyle=gr;for(const [a,w,h] of [[-1,3.4,11],[5,2.4,8.4],[34,2.2,7.6],[62.5,3.6,6.4]]){x.beginPath();x.roundRect(a-w/2,-h/2,w,h,1);x.fill()}
  x.beginPath();x.moveTo(48,1);x.lineTo(48,13);x.lineTo(52,13);x.lineTo(52,8.6);x.lineTo(54.4,8.6);x.lineTo(54.4,14.4);x.lineTo(59.6,14.4);x.lineTo(59.6,1);x.closePath();x.fill();
  x.strokeStyle='rgba(255,250,225,.85)';x.lineWidth=.7;x.beginPath();x.moveTo(8,-1);x.lineTo(60,-1);x.stroke();
  x.globalCompositeOperation='lighter';for(let i=0;i<24;i++)pt(x,'o',2+i*2.7,-1.7,.62,.75);
  for(let i=0;i<34;i++){const t=i/34*TAU;pt(x,'o',-17+(HY(t)*.86+1),-(HX(t)*.86),.7,.9)}};
 yield;S.chave=sprite(118,60,45,30,chave);
 const metade=(lado,cor)=>sprite(130,130,65,72,x=>{
  const y0=-50;x.save();x.beginPath();x.moveTo(lado*70,-60);RACHA.forEach(q=>x.lineTo(q[0],q[1]));x.lineTo(lado*70,60);x.closePath();x.clip();
  x.globalCompositeOperation='source-over';heart(x,KL);const r=x.createRadialGradient(-12,-16,2,0,0,58);
  if(cor){r.addColorStop(0,'rgba(255,190,80,.75)');r.addColorStop(1,'rgba(190,60,10,.55)')}else{r.addColorStop(0,'rgba(190,14,34,.62)');r.addColorStop(1,'rgba(70,0,12,.55)')}
  x.fillStyle=r;x.fill();x.fillStyle='#120006';x.beginPath();x.arc(0,-5,6.2,0,TAU);x.fill();x.beginPath();x.moveTo(-2.6,-3);x.lineTo(2.6,-3);x.lineTo(5.6,15);x.lineTo(-5.6,15);x.closePath();x.fill();x.restore();
  x.globalCompositeOperation='lighter';LOCK.forEach(p=>{if((p[0]>rx(p[1])?1:-1)===lado)pt(x,cor?(p[3]==='r'?'b':'l'):p[3],p[0],p[1],p[4],p[2])});
  if(cor)for(let i=0;i<40;i++){const y=-14+i*1.45;if(y<45)pt(x,'b',rx(y)+lado*.6,y,.9,.95)}});
 yield;S.meia=[[],[]];for(const q of [0,1])for(const l of [-1,1]){S.meia[q].push(metade(l,q));yield}
 yield;S.arco=sprite(70,60,35,75,x=>ARCO.forEach(p=>pt(x,'o',p[0],p[1],.95,p[2])));
 yield;S.mini=sprite(70,66,35,33,x=>{const p=pol(1.55);for(let r=-10;r<10;r++)for(let c=-10;c<10;c++){const X=(c+(r%2?.5:0))*3,Y=r*2.7;if(dentro(p,X,Y))pt(x,'o',X,Y,.85,.5+rnd()*.4)}contorno(1.55,54).forEach(q=>pt(x,'o',q[0],q[1],1,1))});
 yield;S.brilho=(()=>{const c=mk(256,256),x=c.getContext('2d'),r=x.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,246,220,1)');r.addColorStop(.18,'rgba(255,190,110,.75)');r.addColorStop(.45,'rgba(255,80,120,.28)');r.addColorStop(1,'rgba(255,60,120,0)');x.fillStyle=r;x.fillRect(0,0,256,256);return c})();S.brilho0=S.brilho;
 yield;S.cor={};for(const k of ['r','o','b'])S.cor[k]=sprite(8,8,4,4,x=>{x.globalCompositeOperation='source-over';x.fillStyle=`rgb(${COR[k]})`;heart(x,.22);x.fill()});
 yield;S.moldura=sprite(260,GA+44,130,22-GT,moldura);yield;S.raios=raios();yield;S.onda=sprite(264,GA+44,132,22-GT,x=>{grande(x,5);x.lineJoin='round';x.strokeStyle='rgba(255,205,120,.16)';x.lineWidth=9;x.stroke();x.strokeStyle='rgba(255,220,150,.3)';x.lineWidth=4;x.stroke();x.strokeStyle='rgba(255,246,216,.9)';x.lineWidth=.9;x.stroke()});yield;S.estrela=estrela();
 yield;S.halo=(()=>{const c=mk(300*U*D,300*U*D),x=c.getContext('2d');x.scale(U*D,U*D);x.translate(150,150);x.globalCompositeOperation='lighter';x.beginPath();x.rect(-150,-150,300,300);grandeFora(x);x.clip('evenodd');x.globalAlpha=.8;x.drawImage(S.brilho0,-185,-170,370,340);x.globalAlpha=.7;x.drawImage(S.raios,-215,-215,430,430);x.globalAlpha=1;x.globalCompositeOperation='destination-in';const q=x.createRadialGradient(0,0,95,0,0,149);q.addColorStop(0,'#000');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(-150,-150,300,300);return c})();
 yield;yield;S.borda=[0,1].map(n=>sprite(264,GA+44,132,22-GT,x=>VOO.forEach((v,i)=>{if(i%2===n)pt(x,'o',v.p[0],v.p[1],v.z*.95,v.p[2])})));

 yield;yield*cidade();yield;return S}
/* céu, cidade e água (uma imagem só) */
let fundo;const CIDY=.755;
function* cidade(){const fu=mk(W*D,H*D),x=fu.getContext('2d');x.scale(D,D);sd=21;const y0=H*CIDY;
 const c=x.createLinearGradient(0,0,0,y0);c.addColorStop(0,'#02030a');c.addColorStop(.6,'#070a18');c.addColorStop(1,'#1a1a2e');x.fillStyle=c;x.fillRect(0,0,W,H);
 x.fillStyle='#fff';for(let i=0;i<70;i++){x.globalAlpha=.12+rnd()*.35;const r=rnd()*.9+.3;x.fillRect(rnd()*W,rnd()*y0*.85,r,r)}x.globalAlpha=1;
 const pr=(esc,cor,luz)=>{let X=-10;while(X<W+10){const w=(9+rnd()*17)*U*.9,h=(10+Math.pow(rnd(),2.2)*52)*U*esc;x.fillStyle=cor;x.fillRect(X,y0-h,w,h);if(rnd()>.72)x.fillRect(X+w*.45,y0-h-7*U,1.2,7*U);
   for(let yy=y0-h+4;yy<y0-3;yy+=3.6)for(let xx=X+2.5;xx<X+w-2.5;xx+=3.4)if(rnd()<luz){x.globalAlpha=.25+rnd()*.7;x.fillStyle=['#ffd58a','#ffe9c0','#ffb35c','#bcd0ff'][rnd()*4|0];x.fillRect(xx,yy,1.5,1.7)}x.globalAlpha=1;X+=w+rnd()*3}};
 yield;pr(1.05,'#0d1020',.16);yield;pr(.62,'#080a15',.36);
 for(let i=0;i<46;i++){x.globalAlpha=.8;const s=4+rnd()*6;x.drawImage(SP[['o','l','b','o','v'][rnd()*5|0]],rnd()*W-s,y0-2-s-rnd()*3,s*2,s*2)}x.globalAlpha=1;
 yield;const a=mk(W*D,(H-y0)*D),z=a.getContext('2d');z.fillStyle='#04060e';z.fillRect(0,0,a.width,a.height);z.save();z.translate(0,a.height*1.05);z.scale(1,-1.05);z.globalAlpha=.55;for(let i=-9;i<10;i++){yield;z.globalAlpha=.13;z.globalCompositeOperation='lighter';z.drawImage(fu,0,(y0-(H-y0)*.62)*D,W*D,(H-y0)*.62*D,Math.sin(i*2.3)*.7*D,i*2.2*D,W*D,a.height)}z.restore();
 const e=z.createLinearGradient(0,0,0,a.height);e.addColorStop(0,'rgba(3,5,12,.18)');e.addColorStop(1,'rgba(2,3,9,.9)');z.fillStyle=e;z.fillRect(0,0,a.width,a.height);
 z.fillStyle='rgba(2,3,9,.5)';for(let yy=0;yy<a.height;yy+=(2+yy/a.height*4)*D)z.fillRect(0,yy,a.width,(.8+rnd())*D);
 x.drawImage(a,0,y0,W,H-y0);fundo=fu}
/* foto dentro do coração */
let img=null,fc;
function fotoCoracao(){fc=null;const tem=img&&img.naturalWidth;if(!tem&&img&&!img.falhou)return;const L=236,A=GA+8,cy=GT-4;fc=sprite(L,A,L/2,-cy,x=>{x.globalCompositeOperation='source-over';grande(x);x.save();x.clip();
 if(tem){const p=Array.isArray(O.pos)?O.pos:[50,30,100],q=Math.max(L/img.naturalWidth,A/img.naturalHeight)*p[2]/100,w=img.naturalWidth*q,h=img.naturalHeight*q;x.drawImage(img,-L/2-(w-L)*p[0]/100,cy-(h-A)*p[1]/100,w,h)}
 else{const f=x.createRadialGradient(-20,-40,10,0,0,150);f.addColorStop(0,'#a3142f');f.addColorStop(1,'#3a0212');x.fillStyle=f;x.fillRect(-L/2,cy,L,A);x.fillStyle='#ffe3a0';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(255,190,80,.8)';x.shadowBlur=14*U*D;x.font='600 96px "Q Bonito","Playfair Display",Georgia,serif';x.fillText((O.nome||'').trim().charAt(0).toUpperCase(),0,-6);x.shadowBlur=0}
 const v=x.createRadialGradient(0,-6,70,0,0,150);v.addColorStop(0,'rgba(30,5,0,0)');v.addColorStop(1,'rgba(30,6,0,.42)');x.fillStyle=v;x.fillRect(-L/2,cy,L,A);x.restore();
 x.lineJoin='round';grande(x);x.strokeStyle='rgba(20,6,0,.55)';x.lineWidth=5;x.save();x.clip();x.stroke();x.restore()})}
const grandeFora=x=>{GR.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.closePath()};
const GT=Math.min(...GR.map(p=>p[1])),GB=Math.max(...GR.map(p=>p[1])),GA=GB-GT;
/* moldura de ouro polido com pedrinhas de luz */
function moldura(x){const ouro=(a,b)=>{const q=x.createLinearGradient(-100,-110,90,110);[[0,'#8a5a14'],[.1,'#fff6d2'],[.2,'#d99f33'],[.34,'#8f5c12'],[.46,'#ffe9a8'],[.54,'#fffdf0'],[.62,'#e2ab40'],[.78,'#7d4d0e'],[.9,'#ffeeb8'],[1,'#a06c1c']].forEach(c=>q.addColorStop(c[0],c[1]));return q};
 x.globalCompositeOperation='source-over';x.lineJoin='round';
 grande(x,1.9);x.shadowColor='rgba(255,196,92,.95)';x.shadowBlur=9*U*D;x.strokeStyle=ouro();x.lineWidth=5.4;x.stroke();x.shadowBlur=0;
 grande(x,1.9);x.strokeStyle='rgba(70,36,4,.55)';x.lineWidth=2.9;x.stroke();
 grande(x,4.3);x.strokeStyle='rgba(255,248,218,.95)';x.lineWidth=.55;x.stroke();grande(x,-.5);x.strokeStyle='rgba(255,240,190,.95)';x.lineWidth=.6;x.stroke();
 x.globalCompositeOperation='lighter';paralela(1.9,150).forEach((p,i)=>{pt(x,'b',p[0],p[1],i%5?.95:1.5,1);if(i%5===0)pt(x,'q',p[0],p[1],2.6,.55)})}
const estrela=()=>{const c=mk(96,96),x=c.getContext('2d');x.translate(48,48);x.globalCompositeOperation='lighter';const f=(w,h,al)=>{const q=x.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(255,255,255,${al})`);q.addColorStop(.35,`rgba(255,226,160,${al*.5})`);q.addColorStop(1,'rgba(255,200,110,0)');x.save();x.scale(w,h);x.fillStyle=q;x.beginPath();x.arc(0,0,1,0,TAU);x.fill();x.restore()};f(46,1.7,1);f(1.7,46,1);f(16,16,.55);x.rotate(Math.PI/4);f(20,1.1,.7);f(1.1,20,.7);return c};
const raios=()=>{const c=mk(512,512),x=c.getContext('2d');x.translate(256,256);x.globalCompositeOperation='lighter';sd=99;for(let i=0;i<44;i++){const a=i/44*TAU+rnd()*.1,w=.012+rnd()*.035,l=170+rnd()*86,q=x.createRadialGradient(0,0,70,0,0,l);q.addColorStop(0,'rgba(255,214,140,0)');q.addColorStop(.3,'rgba(255,214,140,.36)');q.addColorStop(1,'rgba(255,190,110,0)');x.fillStyle=q;x.globalAlpha=.115;for(let j=1;j<10;j++){x.beginPath();x.moveTo(0,0);x.arc(0,0,l,a-w*j*.2,a+w*j*.2);x.fill()}}return c};
/* ===== luzes soltas ===== */
let BORDA,PISTA,GLI,PO,VOO,FAG,NUV,CIN,base=0;
/* contas que não dependem do tamanho da tela: uma vez só */
function* bases(){if(base)return;MAO[0].length=MAO[1].length=LOCK.length=ARCO.length=0;yield*fazerMao(POSES[0],MAO[0]);yield*fazerMao(POSES[1],MAO[1]);yield*fazerLock();
yield;BORDA=[...paralela(1.9,130).map(p=>[...p,1]),...paralela(8.2,120).map((p,i)=>[...p,i%2?.95:.5]),...paralela(12.6,64).map(p=>[...p,.5])];
yield;PISTA=paralela(1.9,400);GLI=Array.from({length:13},(_,i)=>({p:paralela(i%3?1.9:8.2,130)[(i*47+9)%130],f:i*.61,v:.42+(i%4)*.07,z:13+(i*7%5)*3.4}));
yield;PO=Array.from({length:30},()=>({x:(rnd()-.5)*236,y:rnd(),v:.05+rnd()*.07,f:rnd()*TAU,z:.6+rnd()*.7}));
yield;VOO=BORDA.map((p,i)=>{const a=rnd()*TAU,v=30+rnd()*95;return{p,ox:Math.cos(a)*v,oy:Math.sin(a)*v*.9,at:rnd()*.55,f:rnd()*TAU,c:i%4?'r':'o',z:.9+rnd()*.7}});
yield;FAG=Array.from({length:110},(_,i)=>{const a=rnd()*TAU,v=40+rnd()*150;return{vx:Math.cos(a)*v,vy:Math.sin(a)*v-26,d:1.4+rnd()*2.2,c:['r','o','b','r'][i%4],z:.8+rnd()*1,h:i%3===0}});
yield;NUV=Array.from({length:620},()=>[rnd(),rnd()*.62,rnd()*TAU,rnd()]);
yield;CIN=Array.from({length:46},()=>MAO[0][rnd()*MAO[0].length|0]).filter(p=>p[2]>0);
base=1}
/* ===== som ===== */
/* uma trilha só, já no tempo do desenho: chave, giro, clac do cadeado, coração, foto */
const PASTA='/abertura/',ARQ=['abre.mp3','chave.mp3','bate.wav'],bytes={};
let ac=null,saida=null,fontes=[],bufs=[],g0=null;
const pega=n=>bytes[n]||(bytes[n]=fetch(PASTA+n).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete bytes[n];return null}));
function preparaSom(a){if(ac||!a)return;ac=a;saida=ac.createGain();saida.connect(ac.destination);const v=vivo;ARQ.forEach((n,i)=>pega(n).then(b=>{if(b&&v===vivo)ac.decodeAudioData(b.slice(0),x=>{if(v===vivo)bufs[i]=x},()=>{})}))}
function toca(qual){if(!ac)return;const ini=agora(),v0=vivo,vai=()=>{if(v0!==vivo||!ac)return;const b=bufs[qual],d=agora()-ini;if(!b){if(d<4)setTimeout(vai,60);return}if(d>b.duration-1||(!qual&&tq))return;
  const f=ac.createBufferSource(),v=ac.createGain();f.buffer=b;f.connect(v).connect(saida);f.start(0,d);fontes.push(f);if(!qual)g0=v;
  else if(bufs[2]){const q=ac.currentTime+BATE-d,w=ac.createGain(),e=ac.createBufferSource();e.buffer=bufs[2];e.loop=true;w.gain.setValueAtTime(1,q);w.gain.setValueAtTime(1,q+9);w.gain.linearRampToValueAtTime(.4,q+15);e.connect(w).connect(saida);e.start(q);fontes.push(e)}};
 try{const r=ac.resume();r&&r.then?r.then(vai,()=>{}):vai()}catch(e){}}
function som(){if(g0){g0.gain.setTargetAtTime(0,ac.currentTime,.25);g0=null}toca(1)}
/* tum-tum: mesmo compasso no desenho e no som */
const BATE=5,PASSO=1.15,golpe=u=>u<0?0:u/.075*Math.exp(1-u/.075),pulso=T=>{if(T<BATE||solto===2)return 0;const u=(T-BATE)%PASSO;return Math.min(1.1,golpe(u)+.62*golpe(u-.28))};
/* ===== quadro a quadro ===== */
const LX=203,FIM=6.4;let nb=-1,t0=0,tq=0,pronto=false,toque=null,feito=false;
/* celular fraco, já com o coração aberto: a batida vira só um aumento da camada pronta (quase de graça) e as luzinhas são redesenhadas 1 a cada 4 quadros */
let solto=0,nqd=0;
function batida(T){const s=solto;solto=1;const pu=pulso(T);if(!s){if(pu>.03||T<6.2){solto=0;return false}cv.style.transformOrigin=`${130*U}px ${oy+16*U}px`;cv.style.willChange='transform'}cv.style.transform=`scale(${(1+pu*.055).toFixed(4)})`;return nqd++%4>0}
function quadro(ag){
 if(LIM<2&&tq&&ag-tq>6.2){if(batida(ag-tq))return;if(solto)solto=2}
 const t=ag-t0,T=tq?ag-tq:-1;g.setTransform(D,0,0,D,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
 const LY=oy;
 g.setTransform(D*U,0,0,D*U,0,0);const Y=LY/U,YH=H/U,TOPO=Y+16+GT-28;g.globalCompositeOperation='lighter';
 const monta=io(fx(t,.35,2.1)),flut=Math.sin(t*1.3)*1.6;
 const ent=T<0?0:io(fx(T,.1,1.12)),gira=T<0?0:io(fx(T,1.22,1.72)),abre=T<0?0:fx(T,1.72,2.15),sep=T<0?0:ou(fx(T,2.05,3.5)),sai=T<0?0:io(fx(T,2.15,3.5));
 /* clarão na cidade e na água */
 if(abre){const f=Math.max(0,1-fx(T,1.8,5.2)*(LIM<2?1:.72))*abre;if(f>.01){g.globalAlpha=.5*f;g.drawImage(S.brilho,130-190,YH*CIDY-52,380,170)}}
 /* nuvem de luzes que forma tudo no começo */
 if(t<2.6){const M=MAO[0],n=NUV.length;for(let i=0;i<n;i++){const q=NUV[i],k=io(fx(t,.1+q[3]*.6,1.35+q[3]*.75));let a,b,c;if(i%3){const p=M[(i*37)%M.length];if(!p[2])continue;a=80+p[0];b=Y+p[1]+flut;c=p[3]?'a':'q'}else{const p=LOCK[(i*13)%LOCK.length];a=LX+p[0];b=Y+p[1];c=p[3]}
   pt(g,c,mix(q[0]*260,a,k)+Math.sin(q[2]+t*3)*3*(1-k),mix(q[1]*YH,b,k),1.05,fx(t,0,.5)*(1-fx(t,1.9,2.6)))}}
 const forma=fx(t,1.35,2.35);
 const px=mix(80,LX-62,ent)-sai*150,py=Y+flut*(1-ent)-sai*-26;
 /* cadeado */
 const somem=1-fx(T,2.9,3.6);
 if(forma&&somem>0){const quente=fx(T,1.7,2.1),tr=T>1.2&&T<2.05?Math.sin(T*70)*1.1*fx(T,1.2,1.7):0,pu=1+Math.sin(t*2.2)*.012;
  for(const l of [0,1]){const s=l?1:-1;g.save();g.translate(LX+tr+s*sep*(l?34:58),Y+sep*8);g.rotate(s*sep*.32);g.scale(pu*(1-sep*.12),pu);if(quente<1)cola(S.meia[0][l],forma*(1-quente)*somem);if(quente>0)cola(S.meia[1][l],quente*somem);g.restore()}
  g.save();g.translate(LX+tr+15,Y-sep*46);g.rotate(sep*.7);g.translate(-15,-fx(T,1.72,1.95)*7);cola(S.arco,forma*(1-fx(T,2.5,3.1)));g.restore()}
 /* chave */
 if(forma){const voa=io(fx(T,2.5,4.0)),vira=fx(T,3.55,4.05),kx=mix(mix(80,LX-62,ent),130,voa),ky=mix(Y+flut*(1-ent),TOPO,voa);
  if(vira<1){g.save();g.translate(kx,ky);g.rotate(-voa*Math.PI*2.5);g.scale(1-voa*.35,mix(1,1,0)*(Math.abs(Math.cos(gira*Math.PI))*.94+.06)*(gira>.5&&voa<.5?-1:1));g.globalCompositeOperation='source-over';cola(S.chave,forma*(1-vira));g.restore();g.globalCompositeOperation='lighter'}
  if(vira>0){g.save();g.translate(130,TOPO+Math.sin(t*1.6)*1.4);g.scale(Math.cos((1-ou(fx(T,3.6,4.9)))*Math.PI*1.5),1);const s=.42+.16*ou(vira);g.scale(s,s);cola(S.mini,vira);g.restore()}}
 /* mão */
 const mv=1-fx(T,3.05,3.55);if(forma&&mv>0){g.save();g.translate(px,py);g.rotate(Math.sin(gira*Math.PI*.5)*.13*(1-sai));const ab=io(fx(T,2.02,2.5));
  const q=ab*6,i0=Math.min(5,q|0),f1=q-i0,al=forma*mv;if(f1<.99)cola(S.mao[i0],al*(1-f1));if(f1>.01)cola(S.mao[i0+1],al*f1);
  if(T<0)CIN.forEach((p,i)=>{const b=Math.sin(t*3+i*1.7);if(b>.55)pt(g,'b',p[0],p[1],1.5,(b-.55)*2*forma)});g.restore()}
 /* explosão */
 if(T>1.7){const f=fx(T,1.7,2.12)*(1-fx(T,2.12,3.1)),r=60+150*ou(fx(T,1.7,2.9));g.globalAlpha=f;g.drawImage(S.brilho,LX-r,Y-r,r*2,r*2);
  if(T>1.95)for(let i=0;i<FAG.length;i+=LIM<2?2:1){const p=FAG[i],q=T-1.95,k=q/p.d;if(k>=1)continue;const e=(1-Math.exp(-q*2.1))/2.1,X=LX+p.vx*e*1.5,YY=Y+p.vy*e*1.5+q*q*7;
    if(p.h){const z=.6*p.z;g.globalAlpha=(1-k)*.95;g.drawImage(S.cor[p.c].c,X-4*z,YY-4*z,8*z,8*z);continue}pt(g,p.c,X,YY,p.z*1.15,1-k)}}
 /* o coração grande e a foto */
 if(T>1.95){const FY=Y+16,fo=fx(T,3.5,4.8),pu=pulso(T),bt=1+pu*.055,fraco=LIM<2,cheio=fx(T,3.6,4.35);
  if(fo>0){const e=ou(fo),k=mix(.62,1,e)*bt;
   const lu=fx(T,3.4,4.3),es=1+Math.max(0,1-fx(T,3.9,5.4))*.8;
   g.save();g.translate(130,FY);g.globalAlpha=Math.min(1,lu*(.55*es+.45*pu));if(fraco){g.globalAlpha=Math.min(1,lu*(.6*es+.4*pu));g.drawImage(S.halo,-150,-150,300,300)}else{const z=1+pu*.12;g.drawImage(S.brilho,-185*z,-170*z,370*z,340*z)}
   if(!fraco){g.save();g.rotate(T*.05);g.globalAlpha=Math.min(1,lu*(.42*es+.5*pu));g.drawImage(S.raios,-215,-215,430,430);g.restore()}
   g.globalCompositeOperation='source-over';g.scale(k,k);if(fc)cola(fc,cheio);
   if(fc){const b=fx(T,3.55,4.0)*(1-fx(T,4.0,5.0))*.7;g.globalCompositeOperation='lighter';if(b>0){g.globalAlpha=b;grande(g);g.fillStyle='rgba(255,226,170,.8)';g.fill()}
    /* reflexo de vidro passando na foto */
    const q=T<5?-1:((T-5)%6)/1.5;if(q>=0&&q<1){g.save();grande(g);g.clip();g.rotate(.42);const X=mix(-190,190,io(q)),l=g.createLinearGradient(X-30,0,X+30,0);l.addColorStop(0,'rgba(255,240,205,0)');l.addColorStop(.5,'rgba(255,246,222,.34)');l.addColorStop(1,'rgba(255,240,205,0)');g.globalAlpha=1;g.fillStyle=l;g.fillRect(X-30,-190,60,380);g.restore()}}
   g.globalCompositeOperation='source-over';cola(S.moldura,fx(T,3.9,4.6));g.globalCompositeOperation='lighter';
   /* duas luzes correndo pela moldura */
   if(T>4.3){const al=fx(T,4.3,4.9),n=PISTA.length;for(let c=0;c<2;c++)for(let i=0;i<16;i+=fraco?2:1){const p=PISTA[((Math.floor((T*.17+c*.5)*n)-i*3)%n+n)%n];pt(g,'b',p[0],p[1],2*(1-i/17)+.25,al*(1-i/16)*.62)}
    for(const e of fraco?GLI.slice(0,6):GLI){const b=Math.max(0,Math.sin((T*e.v+e.f)*TAU*.8));if(b>.3){const z=e.z*(b-.3)*1.45;g.globalAlpha=al*Math.min(1,(b-.3)*1.9+pu*.3);g.drawImage(S.estrela,e.p[0]-z,e.p[1]-z,z*2,z*2)}}}
   g.restore()}
  if(T>4.2){const al=fx(T,4.2,5.2);for(let i=0;i<PO.length;i+=fraco?2:1){const p=PO[i],y=1-((p.y+T*p.v)%1);pt(g,'o',130+p.x+Math.sin(T+p.f)*5,FY-135+y*290,p.z,al*Math.sin(y*Math.PI)*(.45+.4*Math.sin(T*2.5+p.f)))}}
  /* a cada batida um contorno de luz se abre e some */
  if(T>BATE){const u=((T-BATE)%PASSO)/.85;if(u<(fraco?.45:1)){const z=bt+ou(u)*.2;g.save();g.translate(130,FY);g.scale(z,z);cola(S.onda,(1-u)*(1-u)*.8);g.restore()}
   if(tq&&!window.__t){const n=Math.floor((T-BATE)/PASSO);if(n!==nb){nb=n;if(n<8)try{navigator.vibrate&&navigator.vibrate([28,240,18])}catch(e){}}}}
  if(T>4.5){g.save();g.translate(130,FY);g.scale(bt,bt);S.borda.forEach((b,i)=>cola(b,.72+.28*Math.sin(t*2.4+i*2.6)));g.restore()}
  else for(let i=0;i<VOO.length;i+=fraco&&T<4?2:1){const v=VOO[i],q=T-1.95,e=(1-Math.exp(-q*2.4)),k=io(fx(T,2.5+v.at,3.7+v.at)),X=mix(LX+v.ox*e,130+v.p[0]*bt,k),YY=mix(Y+v.oy*e,FY+v.p[1]*bt,k)-Math.sin(k*Math.PI)*8;
   pt(g,k>.6?'o':v.c,X,YY,v.z*(k<1?1.05:.95),(k<1?1:.85)*v.p[2]*fx(T,1.95,2.1))}}
 /* onda do toque */
 if(toque&&T>=0&&T<.8){const k=T/.8;g.globalAlpha=(1-k)*.9;g.strokeStyle='#ffe3a0';g.lineWidth=1.4*(1-k)+.2;g.beginPath();g.arc(toque[0],toque[1],4+ou(k)*34,0,TAU);g.stroke()}
 g.globalAlpha=1;
 if(!pronto&&t>2.3){pronto=true;ch.classList.add('pronto')}
 if(T>4.7&&!feito){feito=true;ch.classList.add('fim');const v=vivo;setTimeout(()=>{if(v===vivo)ch.classList.add('livre')},1700)}}
let obra=0,aoPronto=null;
function medir(){solto=0;cv.style.transform='';W=ch.clientWidth;H=ch.clientHeight;D=Math.min(LIM,devicePixelRatio||1);U=W/260;if(200*U>H*.42)U=H*.42/200;cv.width=W*D;cv.height=H*D;oy=Math.max(H*.355,(-GT+32)*U);
 ch.querySelector('.chv-frase').style.top=Math.min(H*.83,oy+(16+GB+19)*U)+'px';ch.querySelector('.chv-dica').style.top=oy+84*U+'px';
 /* desenha no máximo uns 6 ms por vez e devolve a tela */
 const o=++obra,v=vivo,it=preparar(),anda=()=>{if(o!==obra||v!==vivo)return;const f=performance.now()+6;let q;do q=it.next();while(!q.done&&performance.now()<f);if(!q.done)return void setTimeout(anda,4);S=q.value;const z=ch.querySelector('.chv-ceu');z.width=fundo.width;z.height=fundo.height;z.getContext('2d').drawImage(fundo,0,0);fundo=null;/* a cidade fica parada numa camada só dela */fotoCoracao();ult=0;if(aoPronto){const c=aoPronto;aoPronto=null;c()}};anda()}
/* celular fraco: menos pontos de tela, sem refazer os desenhos */
function alivia(){LIM=LIM>1.25?1.25:1;D=Math.min(LIM,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;ult=soma=nq=0}
let LIM=2,ult=0,soma=0,nq=0; // celular fraco: desenha com menos pontos de tela, sozinho
let saltou=0,sumiu=0; // tempo com a tela apagada ou em outro app não conta
const agora=()=>window.__t!=null?window.__t:performance.now()/1000-saltou;
const vis=()=>{if(document.hidden){if(!sumiu)sumiu=performance.now();try{ac&&ac.suspend()}catch(e){}}else if(sumiu){saltou+=(performance.now()-sumiu)/1000;sumiu=0;ult=0;try{ac&&ac.resume()}catch(e){}}};
const muda=()=>{if(ch&&ch.clientWidth&&(ch.clientWidth!==W||Math.abs(ch.clientHeight-H)>90))medir()};
function loop(v){if(v!==vivo)return;const n=performance.now();if(LIM>1&&ult){const d=n-ult;if(d<200&&++nq>8){soma+=d;if(nq===32){if(soma/24>(LIM>1.25?20.5:30))alivia();else soma=0,nq=8}}}ult=n;quadro(agora());requestAnimationFrame(()=>loop(v))}
const lim=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CSS=`.chv-w{position:absolute;inset:0;z-index:5;background:#03040a;opacity:0;visibility:hidden;transition:opacity .7s ease}.chv-w.on{opacity:1;visibility:visible}.chv-w.sai{opacity:0;pointer-events:none}
.chv{position:absolute;inset:0;max-width:520px;margin:auto;overflow:hidden;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.chv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.chv-dica{position:absolute;left:0;right:0;top:61%;text-align:center;color:#ffeec4;opacity:0;transition:opacity .7s;pointer-events:none;padding:0 26px}
.chv-dica b{display:block;font:600 25px/1.25 "Q Bonito","Playfair Display",Georgia,serif;color:#ffe3a0;text-shadow:0 0 18px rgba(255,190,80,.55),0 2px 8px #000}
.chv-dica span{display:inline-block;margin-top:9px;font:400 14.5px/1.3 "DM Sans",system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 1px 6px #000;animation:chvP 1.9s ease-in-out infinite}
@keyframes chvP{50%{opacity:.5;transform:translateY(2px)}}
.pronto .chv-dica{opacity:1}.tocou .chv-dica{opacity:0!important;transition-duration:.3s}
.chv-frase{position:absolute;left:0;right:0;text-align:center;pointer-events:none;padding:0 22px;font:600 29px/1.22 "Q Bonito","Playfair Display",Georgia,serif;color:#ffe6a8;text-shadow:0 0 16px rgba(255,190,80,.6),0 2px 10px #000}
.chv-frase.longa{font-size:24px}
.chv-frase i{font-style:normal;opacity:0;display:inline-block;transform:translateY(8px);transition:opacity .5s,transform .5s;max-width:100%;overflow-wrap:anywhere}
.fim .chv-frase i{opacity:1;transform:none}
.chv-cont{position:absolute;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translate(-50%,14px);opacity:0;pointer-events:none;transition:.6s;border:1px solid rgba(255,220,150,.55);background:linear-gradient(180deg,#f7dc97,#d9a441);color:#3a2205;font:600 16px "DM Sans",system-ui,sans-serif;border-radius:99px;padding:14px 32px;white-space:nowrap;cursor:pointer}
.chv-nota{position:absolute;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom,0px));margin:0;padding:0 24px;text-align:center;pointer-events:none;font:400 13px/1.35 "DM Sans",system-ui,sans-serif;color:rgba(255,238,205,.85);text-shadow:0 1px 5px #000}
.livre .chv-cont{opacity:1;transform:translate(-50%,0);pointer-events:auto}
@media (prefers-reduced-motion:reduce){.chv-dica span{animation:none}}`;
let cx=null;
/* o = { foto, nome, dica, frase:[linha 1, linha 2], botao, onFim, calmo } */
function montar(host,o){
 fechar(true);O=o||{};
 if(!document.getElementById('chvCss')){const s=document.createElement('style');s.id='chvCss';s.textContent=CSS;document.head.appendChild(s)}
 const v=++vivo;cx=document.createElement('div');cx.className='chv-w';
 cx.innerHTML=`<div class="chv" data-sem-som role="button" aria-label="Toque para abrir o coração"><canvas class="chv-ceu"></canvas><canvas class="chv-g"></canvas><div class="chv-dica"><b>Você tem a chave<br>do meu coração</b><span>Toque na tela para abrir</span></div><div class="chv-frase"></div>${O.nota?`<p class="chv-nota">${lim(O.nota)}</p>`:""}<button type="button" class="chv-cont">${lim(O.botao||'Continuar')}</button></div>`;
 host.appendChild(cx);ch=cx.firstChild;cv=ch.querySelector('.chv-g');g=cv.getContext('2d');
 const fr=ch.querySelector('.chv-frase'),F=O.frase||[];fr.innerHTML=F.map(l=>l.split(' ').map(w=>`<i>${lim(w)}</i>`).join(' ')).join('<br>');fr.classList.toggle('longa',F.some(l=>l.length>20));
 fr.querySelectorAll('i').forEach((e,i)=>e.style.transitionDelay=i*.13+'s');
 S={};aoPronto=null;nb=-1;tq=solto=nqd=0;pronto=feito=false;toque=null;nq=soma=ult=0;bufs=[];fontes=[];g0=null;ac=null;
 ARQ.forEach(pega);
 img=new Image();img.onload=()=>{if(v===vivo&&S.moldura)fotoCoracao()};img.onerror=()=>{if(v!==vivo)return;img.falhou=true;if(S.moldura)fotoCoracao()};
 if(O.foto)img.src=O.foto;else img.falhou=true;
 medir();
 ch.addEventListener('pointerdown',e=>{if(e.target.closest('.chv-cont')||!pronto||tq)return;const b=ch.getBoundingClientRect();toque=[(e.clientX-b.left)/U,(e.clientY-b.top)/U];tq=agora()-(O.calmo?4.6:0);ch.classList.add('tocou');if(!O.calmo)som();try{navigator.vibrate&&navigator.vibrate(18);O.calmo||setTimeout(()=>v===vivo&&navigator.vibrate&&navigator.vibrate([20,50,40]),1700)}catch(x){}});
 ch.querySelector('.chv-cont').addEventListener('click',()=>{const f=O.onFim;O.onFim=null;if(f)f()});
 addEventListener('resize',muda);document.addEventListener('visibilitychange',vis);
 return{som:preparaSom,aoFim(f){O.onFim=f},comecar(){if(v!==vivo)return;saltou=sumiu=0;cx.classList.add('on');const vai=()=>{if(v!==vivo)return;t0=agora();toca(0);loop(v)};if(S.moldura)vai();else aoPronto=vai},fechar:j=>{if(v===vivo)fechar(j)}}}
function fechar(ja){if(!cx)return;const c=cx,s=saida,a=ac,F=fontes;cx=null;fontes=[];removeEventListener('resize',muda);document.removeEventListener('visibilitychange',vis);
 if(s&&a)try{s.gain.setTargetAtTime(0,a.currentTime,ja?.03:.22)}catch(e){}
 setTimeout(()=>{F.forEach(f=>{try{f.stop()}catch(e){}});try{a&&a.close()}catch(e){}},ja?160:1300);
 ac=saida=null;
 const v=vivo,limpa=()=>{if(vivo===v)vivo++;c.remove();if(!cx){S={};fundo=fc=img=null}};
 if(ja)limpa();else{c.classList.add('sai');setTimeout(limpa,750)}}
/* adianta as contas com a página parada, para abrir na hora */
let quente=0;function aquece(){if(quente||base)return;quente=bases();const anda=()=>{if(base||cx)return void(quente=0);const f=performance.now()+4;let q;do q=quente.next();while(!q.done&&performance.now()<f);if(!q.done)setTimeout(anda,16);else quente=0};setTimeout(anda,200)}
window.ChaveCoracao={montar,aquece,quadro:t=>quadro(t)};
})();
