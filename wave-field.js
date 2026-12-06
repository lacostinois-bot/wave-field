{
const PATS=[['grid','Grid'],['lines','Lines'],['points','Points'],['circles','Circles'],['hex','Hexagons'],['rays','Rays'],['spiral','Spiral'],['tri','Triangles'],['cross','Crosses']];
const MODES=[['trans','Transverse'],['long','Along'],['orbit','Orbit']];
const ARR=[['cont','Continuous'],['front','Wavefront'],['pulse','Pulse']];
const NOTES={cont:'An endless wave train fills the plane.',front:'The wave enters from the source edge; ahead of the front the pattern is still.',pulse:'A single packet crosses the plane, then repeats.'};
const PRESETS=[
  ['auto','Theme',null],
  ['paper','Paper',['#fbfbf8','#121212','#ff3b1f']],
  ['night','Night',['#0c0c0d','#ecebe6','#ff3b1f']],
  ['blue','Blueprint',['#123a8c','#e8eefc','#ffd23f']],
  ['riso','Riso',['#f3f0ea','#2a4bd7','#ff5aa5']],
  ['moss','Moss',['#0f3d2e','#c8f2dc','#ffb000']],
  ['dusk','Dusk',['#ff6b3d','#1c0f2e','#ffe36b']],
  ['mono','Mono',['#ffffff','#000000','#000000']],
  ['pool','Pool',['#2ec4d6','#effdff','#0b5d9e']],
  ['deep','Deep end',['#0a4a73','#86e6f2','#ffffff']],
  ['lido','Lido tiles',['#e9f8fb','#1592c4','#ff6f3c']],
  ['lane','Lane rope',['#1fb4d2','#082f5c','#ffd23f']]];
const ASPECTS=[['stage','As shown'],['square','Square'],['wide','16:9']];
const SIZES=[[360,'Small'],[540,'Medium'],[800,'Large']];
const FPS=[[10,'10 fps'],[20,'20 fps'],[25,'25 fps']];
const SRC=[['plane','Plane wave'],['point','Point source']];
const DEF={pat:'grid',a:14,k:140,spd:0.5,dir:180,src:'plane',px:0,py:0,fade:false,mode:'trans',arr:'cont',den:28,lw:1.25,crest:false,ghost:false,pal:'auto',bg:'#fbfbf8',ink:'#121212',acc:'#ff3b1f',exA:'stage',exS:540,exF:20,exB:8,shut:0.6,ss:true,pdfP:'A4',pdfO:'portrait',frameFor:'gif'};
const PAGES=[['square','Square'],['A3','A3'],['A4','A4'],['A5','A5']];
const PAGE_MM={square:[210,210],A3:[297,420],A4:[210,297],A5:[148,210]};
const ORIS=[['portrait','Portrait'],['landscape','Landscape']];
const BLURS=[[1,'Off'],[4,'4'],[8,'8'],[16,'16']];
let S={...DEF};
try{const j=JSON.parse(localStorage.getItem('wavefield')||'null');if(j)S={...DEF,...j}}catch(e){}
const save=()=>{try{localStorage.setItem('wavefield',JSON.stringify(S))}catch(e){}};

const $=id=>document.getElementById(id);
const cv=$('cv'),ctx=cv.getContext('2d'),stage=$('stage');
let W=0,H=0,R=0,geo={lines:[],dots:[]},t=0,tf=0,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,last=performance.now(),busy=false;

function seg(el,list,key,num,after){
  el.innerHTML=list.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('');
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;S[key]=num?+b.dataset.v:b.dataset.v;after&&after();sync();});
}
seg($('patSeg'),PATS,'pat',0,()=>build());seg($('modeSeg'),MODES,'mode');seg($('arrSeg'),ARR,'arr',0,()=>{tf=0});
seg($('srcSeg'),SRC,'src',0,()=>{tf=0});
seg($('exAspect'),ASPECTS,'exA');seg($('exSize'),SIZES,'exS',1);seg($('exFps'),FPS,'exF',1);seg($('exBlur'),BLURS,'exB',1);
seg($('pdfPage'),PAGES,'pdfP');seg($('pdfOri'),ORIS,'pdfO');
// the dashed frame on the picture follows whichever export panel you last touched
for(const [id,v] of [['pdfGrp','pdf'],['exAspect','gif'],['exSize','gif'],['exFps','gif'],['exBlur','gif'],['exGo','gif']])$(id).addEventListener('pointerdown',()=>{if(S.frameFor!==v){S.frameFor=v;sync()}});

/* ---------- geometry (centred coordinates) ---------- */
function line(x0,y0,x1,y1,step=4){const L=Math.hypot(x1-x0,y1-y0),n=Math.max(2,Math.ceil(L/step)),p=new Float32Array((n+1)*2);for(let i=0;i<=n;i++){p[i*2]=x0+(x1-x0)*i/n;p[i*2+1]=y0+(y1-y0)*i/n}return p}
function build(){
  const s=S.den,E=R+s*2,lines=[],dots=[],g0=-Math.ceil(E/s)*s;
  switch(S.pat){
    case 'grid':for(let v=g0;v<=E;v+=s){lines.push(line(-E,v,E,v),line(v,-E,v,E))}break;
    case 'lines':for(let v=g0;v<=E;v+=s)lines.push(line(-E,v,E,v));break;
    case 'points':for(let y=g0;y<=E;y+=s)for(let x=g0;x<=E;x+=s)dots.push(x,y);break;
    case 'hex':{ // honeycomb outlines: each hexagon draws its NE, E and SE edges so no edge is drawn twice
      const h=s*Math.sqrt(3)/2,rad=s/Math.sqrt(3),A=[-90,-30,30,90].map(d=>d*Math.PI/180);
      let r=0;
      for(let y=-Math.ceil(E/h)*h;y<=E+h;y+=h,r++)for(let x=-E-s-(r%2?s/2:0);x<=E+s;x+=s){
        const pts=[];
        for(let i=0;i<3;i++){const seg=line(x+Math.cos(A[i])*rad,y+Math.sin(A[i])*rad,x+Math.cos(A[i+1])*rad,y+Math.sin(A[i+1])*rad);for(let j=i?2:0;j<seg.length;j++)pts.push(seg[j])}
        lines.push(Float32Array.from(pts));
      }}break;
    case 'circles':for(let r=s;r<=E;r+=s){const n=Math.max(24,Math.ceil(2*Math.PI*r/4)),p=new Float32Array((n+1)*2);for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;p[i*2]=Math.cos(a)*r;p[i*2+1]=Math.sin(a)*r}lines.push(p)}break;
    case 'rays':{const n=Math.max(12,Math.round(2*Math.PI*160/s));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;lines.push(line(Math.cos(a)*s*0.6,Math.sin(a)*s*0.6,Math.cos(a)*E,Math.sin(a)*E))}}break;
    case 'spiral':{const pts=[];for(let th=0,r=0;r<E;){r=s*th/(2*Math.PI);pts.push(Math.cos(th)*r,Math.sin(th)*r);th+=Math.min(0.2,4/Math.max(r,1))}lines.push(Float32Array.from(pts))}break;
    case 'tri':{const h=s*Math.sqrt(3)/2;for(let v=-Math.ceil(E/h)*h;v<=E;v+=h)lines.push(line(-E,v,E,v));for(const ang of [60,120]){const a=ang*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;for(let o=-Math.ceil(E*1.2/h)*h;o<=E*1.2;o+=h)lines.push(line(nx*o-dx*E*1.5,ny*o-dy*E*1.5,nx*o+dx*E*1.5,ny*o+dy*E*1.5))}}break;
    case 'cross':{const c=s*0.22;for(let y=g0;y<=E;y+=s)for(let x=g0;x<=E;x+=s){lines.push(line(x-c,y,x+c,y,c/3),line(x,y-c,x,y+c,c/3))}}break;
  }
  geo={lines,dots};
}

/* ---------- wave ---------- */
let dx=1,dy=0,nx=0,ny=1,sf=0,cT=0,PX=0,PY=0;
const isPt=()=>S.src==='point';
// distance the wave has to travel across a w×h frame (plane: corner to corner along d; point: to farthest corner)
function reach(w,h){
  if(!isPt())return Math.hypot(w,h);
  const sx=S.px*W,sy=S.py*H;let m=0;
  for(const cx of [-w/2,w/2])for(const cy of [-h/2,h/2])m=Math.max(m,Math.hypot(cx-sx,cy-sy));
  return m;
}
function spanFor(w,h){return S.k*Math.ceil((reach(w,h)+S.k*3)/S.k)}   // whole number of wavelengths, so loops are seamless
function frame(w,h,tt,ttf){
  const th=S.dir*Math.PI/180,sx=Math.cos(th),sy=-Math.sin(th);
  dx=-sx;dy=-sy;nx=-dy;ny=dx;
  PX=S.px*W;PY=S.py*H;
  const v=S.k*S.spd,span=spanFor(w,h),start=isPt()?-S.k:-Math.hypot(w,h)/2-S.k;
  sf=start+((v*ttf)%span+span)%span;
  cT=tt;
}
function disp(x,y,out){
  let pd,ddx=dx,ddy=dy;
  if(isPt()){const qx=x-PX,qy=y-PY;pd=Math.hypot(qx,qy);if(pd>1e-6){ddx=qx/pd;ddy=qy/pd}else{ddx=0;ddy=0}}
  else pd=x*dx+y*dy;
  const nnx=-ddy,nny=ddx;
  let e=1;
  if(isPt()){e=Math.min(1,pd/(S.k*0.25));if(S.fade)e*=Math.min(1,Math.sqrt(S.k/Math.max(pd,1)))}
  if(S.arr==='front'){const q=(sf-pd)/(S.k*0.75);e*=q<=0?0:q>=1?1:q*q*(3-2*q)}
  else if(S.arr==='pulse'){const q=(pd-sf)/(S.k*0.55);e*=Math.exp(-(q*q))}
  const ph=2*Math.PI*(pd/S.k)-2*Math.PI*S.spd*cT;
  const u=S.a*e*Math.sin(ph);
  if(S.mode==='trans'){out[0]=x+u*nnx;out[1]=y+u*nny}
  else if(S.mode==='long'){out[0]=x+u*ddx;out[1]=y+u*ddy}
  else{const w=S.a*e*Math.cos(ph);out[0]=x+w*ddx+u*nnx;out[1]=y+w*ddy+u*nny}
}

/* ---------- colours ---------- */
let C={bg:'#fbfbf8',ink:'#121212',acc:'#ff3b1f',ghost:'#e2e1db'};
const hex2=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const toHex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const mix=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
function cssColorHex(name){const p=document.createElement('i');p.style.color=`var(${name})`;stage.appendChild(p);const m=getComputedStyle(p).color.match(/[\d.]+/g)||[0,0,0];p.remove();return toHex(m.slice(0,3).map(Number))}
function colors(){
  if(S.pal==='auto'){C.bg=cssColorHex('--bg');C.ink=cssColorHex('--ink');C.acc=cssColorHex('--acc')}
  else{C.bg=S.bg;C.ink=S.ink;C.acc=S.acc}
  C.ghost=toHex(mix(hex2(C.bg),hex2(C.ink),0.16));
  $('cBg').value=C.bg;$('cInk').value=C.ink;$('cAcc').value=C.acc;
}

/* ---------- drawing (shared by screen and export) ---------- */
function draw(c,o){ // o: {w,h,r,sc,t,tf}
  frame(o.w,o.h,o.t,o.tf);
  c.setTransform(o.sc,0,0,o.sc,0,0);
  c.fillStyle=C.bg;c.fillRect(0,0,o.w,o.h);
  c.translate(o.w/2,o.h/2);
  const R2=o.r,p2=[0,0];
  if(S.crest&&S.a>0){
    c.strokeStyle=C.acc;c.globalAlpha=.3;c.lineWidth=1;c.setLineDash([3,5]);
    const shift=S.k*S.spd*o.t%S.k,pt=isPt(),far=pt?reach(o.w,o.h):R2;
    const crest=q=>{c.beginPath();if(pt)c.arc(PX,PY,q,0,Math.PI*2);else{c.moveTo(dx*q-nx*R2,dy*q-ny*R2);c.lineTo(dx*q+nx*R2,dy*q+ny*R2)}c.stroke()};
    for(let p=pt?-S.k:-Math.ceil(R2/S.k)*S.k-S.k;p<=far+S.k;p+=S.k){
      const q=p+S.k/4+shift;
      if(pt&&q<=0)continue;
      if(S.arr==='front'&&q>sf)continue;
      if(S.arr==='pulse'&&Math.abs(q-sf)>S.k*1.2)continue;
      crest(q);
    }
    c.setLineDash([]);
    if(S.arr!=='cont'&&(!pt||sf>0)){c.globalAlpha=.6;crest(sf)}
    c.globalAlpha=1;
  }
  if(S.ghost){
    c.strokeStyle=C.ghost;c.fillStyle=C.ghost;c.lineWidth=1;c.beginPath();
    for(const p of geo.lines){c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
    c.stroke();
    const g=geo.dots;for(let i=0;i<g.length;i+=2)c.fillRect(g[i]-1,g[i+1]-1,2,2);
  }
  c.strokeStyle=C.ink;c.fillStyle=C.ink;c.lineWidth=S.lw;c.lineJoin='round';c.lineCap='round';
  c.beginPath();
  for(const p of geo.lines){disp(p[0],p[1],p2);c.moveTo(p2[0],p2[1]);for(let i=2;i<p.length;i+=2){disp(p[i],p[i+1],p2);c.lineTo(p2[0],p2[1])}}
  c.stroke();
  const g=geo.dots,rr=Math.max(1.2,S.lw*1.4);
  c.beginPath();
  for(let i=0;i<g.length;i+=2){disp(g[i],g[i+1],p2);c.moveTo(p2[0]+rr,p2[1]);c.arc(p2[0],p2[1],rr,0,Math.PI*2)}
  c.fill();
}

function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(playing&&!busy){t+=dt;tf+=dt}
  draw(ctx,{w:W,h:H,r:R,sc:devicePixelRatio,t,tf});
  requestAnimationFrame(tick);
}
function resize(){
  const b=stage.getBoundingClientRect();W=b.width;H=b.height;
  cv.width=Math.round(W*devicePixelRatio);cv.height=Math.round(H*devicePixelRatio);
  const nR=Math.hypot(W,H)/2;if(Math.abs(nR-R)>1){R=nR;build()}
  sync();
}
const ro=new ResizeObserver(resize);ro.observe(stage);

/* ---------- point source placement ---------- */
const rnd=v=>Math.round(v*100)/100;
function placeSrc(e){const b=cv.getBoundingClientRect();S.px=rnd(Math.max(-.5,Math.min(.5,(e.clientX-b.left)/b.width-.5)));S.py=rnd(Math.max(-.5,Math.min(.5,(e.clientY-b.top)/b.height-.5)));sync()}
cv.addEventListener('pointerdown',e=>{if(!isPt()||busy)return;cv.setPointerCapture(e.pointerId);placeSrc(e)});
cv.addEventListener('pointermove',e=>{if(cv.hasPointerCapture(e.pointerId))placeSrc(e)});
const POS=[[-.5,-.5,'Top left'],[0,-.5,'Top'],[.5,-.5,'Top right'],[-.5,0,'Left'],[0,0,'Centre'],[.5,0,'Right'],[-.5,.5,'Bottom left'],[0,.5,'Bottom'],[.5,.5,'Bottom right']];
$('posPad').innerHTML=POS.map(([x,y,l],i)=>`<button type="button" data-i="${i}" aria-label="${l}" title="${l}"></button>`).join('');
$('posPad').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;const p=POS[+b.dataset.i];S.px=p[0];S.py=p[1];tf=0;sync()});
for(const k of ['px','py'])$(k).addEventListener('input',e=>{S[k]=+e.target.value/100;sync()});
$('fade').addEventListener('change',e=>{S.fade=e.target.checked;sync()});
const compassName=a=>['E','ENE','NE','NNE','N','NNW','NW','WNW','W','WSW','SW','SSW','S','SSE','SE','ESE'][Math.round(a/22.5)%16];

/* ---------- colour controls ---------- */
$('swatches').innerHTML=PRESETS.map(([id,l,c])=>{const [b,i,a]=c||['var(--bg)','var(--ink)','var(--acc)'];return `<button type="button" data-v="${id}" style="background:${b};color:${i}" aria-label="${l} colours"><b style="background:${a}"></b><b style="background:${i}"></b><span>${l}</span></button>`}).join('');
$('swatches').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;S.pal=b.dataset.v;const p=PRESETS.find(x=>x[0]===S.pal);if(p[2])[S.bg,S.ink,S.acc]=p[2];colors();sync()});
for(const [id,key] of [['cBg','bg'],['cInk','ink'],['cAcc','acc']])$(id).addEventListener('input',e=>{if(S.pal==='auto'){S.bg=C.bg;S.ink=C.ink;S.acc=C.acc}S.pal='custom';S[key]=e.target.value;colors();sync()});

/* ---------- sliders & toggles ---------- */
const SL=[['dir','dir',v=>`${v}° <i>from ${compassName(v)}</i>`],['amp','a',v=>`<i>a</i>${v} px`],['per','k',v=>`<i>k</i>${v} px`],['spd','spd',v=>`${(+v).toFixed(2)} cycles/s`],['den','den',v=>`${v} px`],['lw','lw',v=>`${(+v).toFixed(2)} px`]];
for(const [id,key] of SL){$(id).addEventListener('input',e=>{S[key]=+e.target.value;if(key==='den')build();sync()})}
$('shut').addEventListener('input',e=>{S.shut=+e.target.value;sync()});
$('ss').addEventListener('change',e=>{S.ss=e.target.checked;sync()});
for(const k of ['crest','ghost'])$(k).addEventListener('change',e=>{S[k]=e.target.checked;sync()});
$('play').addEventListener('click',()=>{playing=!playing;sync()});
$('restart').addEventListener('click',()=>{tf=0;t=0});
$('reset').addEventListener('click',()=>{if(busy)return;S={...DEF};tf=0;t=0;build();colors();sync()});
document.addEventListener('keydown',e=>{if(e.key===' '&&!/INPUT|BUTTON/.test(e.target.tagName)){e.preventDefault();playing=!playing;sync()}});

/* ---------- export geometry ---------- */
function exportDims(){
  let lw=W,lh=H;
  if(S.exA==='square'){lw=lh=Math.min(W,H)}
  else if(S.exA==='wide'){if(W/H>16/9){lh=H;lw=H*16/9}else{lw=W;lh=W*9/16}}
  const sc=S.exS/Math.max(lw,lh);
  return {lw,lh,sc,pw:Math.round(lw*sc),ph:Math.round(lh*sc),r:Math.hypot(lw,lh)/2};
}
function loopPlan(){
  const d=exportDims();
  if(S.spd<=0||S.a<=0)return {...d,dur:0,n:1,fps:S.exF,note:'The wave is still, so this exports a single frame.'};
  let dur=S.arr==='cont'?1/S.spd:spanFor(d.lw,d.lh)/(S.k*S.spd);
  let fps=S.exF,n=Math.max(2,Math.round(dur*fps)),note='';
  const MAX=360;
  if(n>MAX){n=MAX;fps=n/dur;note=` Long loop, so frame rate drops to ${fps.toFixed(1)} fps.`}
  return {...d,dur,n,fps,note};
}

/* ---------- GIF encoder ---------- */
function buildPalette(){
  const bg=hex2(C.bg),ink=hex2(C.ink),acc=hex2(C.acc),out=[];
  const ramp=(a,b,n)=>{for(let i=0;i<n;i++)out.push(mix(a,b,i/(n-1)).map(Math.round))};
  ramp(bg,ink,128);ramp(bg,acc,72);ramp(ink,acc,40);ramp(mix(bg,ink,.5),acc,16);
  const pal=new Uint8Array(768);out.forEach((c,i)=>{pal[i*3]=c[0];pal[i*3+1]=c[1];pal[i*3+2]=c[2]});
  return {pal,list:out};
}
function makeQuant(list){
  const cache=new Int16Array(32768).fill(-1);
  return (r,g,b)=>{const key=(r>>3)<<10|(g>>3)<<5|(b>>3);let v=cache[key];if(v>=0)return v;
    let best=0,bd=1e9;for(let i=0;i<list.length;i++){const c=list[i],d=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2;if(d<bd){bd=d;best=i}}
    cache[key]=best;return best};
}
const codeTab=new Int32Array(1<<20),stamp=new Int32Array(1<<20);let gen=0;
function lzw(idx,out){
  const min=8,clear=256,eoi=257;let size=9,next=258,buf=0,nb=0;
  const bytes=[];
  const emit=c=>{buf|=c<<nb;nb+=size;while(nb>=8){bytes.push(buf&255);buf>>>=8;nb-=8}};
  gen++;emit(clear);
  let cur=idx[0];
  for(let i=1;i<idx.length;i++){
    const k=idx[i],key=cur<<8|k;
    if(stamp[key]===gen){cur=codeTab[key];continue}
    emit(cur);
    if(next===4096){emit(clear);size=9;next=258;gen++}
    else{if(next>=(1<<size))size++;stamp[key]=gen;codeTab[key]=next++}
    cur=k;
  }
  emit(cur);emit(eoi);if(nb>0)bytes.push(buf&255);
  out.push(min);
  for(let i=0;i<bytes.length;i+=255){const ch=bytes.slice(i,i+255);out.push(ch.length);for(const b of ch)out.push(b)}
  out.push(0);
}
const u16=(a,v)=>a.push(v&255,v>>8&255);

let lastBlob=null,lastUrl=null;
async function exportGif(){
  if(busy)return;busy=true;
  const P=loopPlan(),{pal,list}=buildPalette(),quant=makeQuant(list);
  const SS=S.ss?2:1,spf=P.n>1?S.exB:1;
  const big=document.createElement('canvas');big.width=P.pw*SS;big.height=P.ph*SS;
  const bc=big.getContext('2d');
  const oc=document.createElement('canvas');oc.width=P.pw;oc.height=P.ph;
  const oc2=oc.getContext('2d',{willReadFrequently:true});
  oc2.imageSmoothingEnabled=true;oc2.imageSmoothingQuality='high';
  const acc=new Float32Array(P.pw*P.ph*3);
  const head=[];
  for(const ch of 'GIF89a')head.push(ch.charCodeAt(0));
  u16(head,P.pw);u16(head,P.ph);head.push(0xF7,0,0);
  for(const v of pal)head.push(v);
  head.push(0x21,0xFF,0x0B);for(const ch of 'NETSCAPE2.0')head.push(ch.charCodeAt(0));head.push(3,1,0,0,0);
  const parts=[new Uint8Array(head)];
  const delay=P.n>1?Math.max(2,Math.round(100*P.dur/P.n)):0;
  const idx=new Uint8Array(P.pw*P.ph);
  $('exBar').style.display='block';$('exSave').hidden=true;$('exPrev').style.display='none';
  const bar=$('exBar').firstElementChild;
  let t0=performance.now();
  try{
    for(let f=0;f<P.n;f++){
      acc.fill(0);
      for(let s=0;s<spf;s++){
        // Processing-template style: sub-frames spread over the shutter angle
        const tt=P.n>1?(f+s*S.shut/spf)*P.dur/P.n:t;
        draw(bc,{w:P.lw,h:P.lh,r:P.r,sc:P.sc*SS,t:tt,tf:tt});
        oc2.setTransform(1,0,0,1,0,0);oc2.drawImage(big,0,0,P.pw,P.ph);
        const d=oc2.getImageData(0,0,P.pw,P.ph).data;
        for(let i=0,j=0,k=0;i<idx.length;i++,j+=4,k+=3){acc[k]+=d[j];acc[k+1]+=d[j+1];acc[k+2]+=d[j+2]}
        if(spf>1&&performance.now()-t0>60){$('exStat').textContent=`Rendering frame ${f+1} of ${P.n} (sample ${s+1}/${spf})…`;await new Promise(r=>setTimeout(r,0));t0=performance.now()}
      }
      const inv=1/spf;
      for(let i=0,k=0;i<idx.length;i++,k+=3)idx[i]=quant(acc[k]*inv+.5|0,acc[k+1]*inv+.5|0,acc[k+2]*inv+.5|0);
      const fr=[0x21,0xF9,4,0x04];u16(fr,delay);fr.push(0,0);
      fr.push(0x2C);u16(fr,0);u16(fr,0);u16(fr,P.pw);u16(fr,P.ph);fr.push(0);
      lzw(idx,fr);
      parts.push(new Uint8Array(fr));
      bar.style.width=((f+1)/P.n*100).toFixed(1)+'%';
      if(performance.now()-t0>40){$('exStat').textContent=`Rendering frame ${f+1} of ${P.n}…`;await new Promise(r=>setTimeout(r,0));t0=performance.now()}
    }
    parts.push(new Uint8Array([0x3B]));
    lastBlob=new Blob(parts,{type:'image/gif'});
    if(lastUrl)URL.revokeObjectURL(lastUrl);lastUrl=URL.createObjectURL(lastBlob);
    $('exImg').src=lastUrl;$('exPrev').style.display='block';
    $('exStat').textContent=`Ready: ${P.pw}×${P.ph}, ${P.n} frame${P.n>1?'s':''}, ${(lastBlob.size/1048576).toFixed(2)} MB.`;
    $('exSave').hidden=!canSave();
    if(!canSave())$('exStat').textContent+=' Saving is not available in this view; the preview above shows the result.';
  }catch(err){$('exStat').textContent='Export failed: '+(err&&err.message||err)}
  finally{busy=false;$('exBar').style.display='none';bar.style.width='0'}
}

/* ---------- saving: Claude's download capability inside Claude, a normal download elsewhere ---------- */
let dl=null;
const inClaude=!!(window.claude&&window.claude.use);
const canSave=()=>!!dl||!inClaude;
async function saveFile(blob,name,statEl){
  if(dl){
    try{await dl.save({filename:name,data:blob});statEl.textContent='Saved '+name}
    catch(e){const c=e&&e.code;statEl.textContent=c==='declined'?'Save cancelled.':c==='rate_limited'?'A save prompt is already open; try again in a moment.':c==='host_unavailable'?'This app cannot save files; open the page in a browser to save it.':'Could not save the file here.'}
    return;
  }
  if(inClaude){statEl.textContent='Saving is not available in this view.';return}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);statEl.textContent='Saved '+name;
}
const gifName=()=>`wave-${S.pat}-${S.mode}-a${S.a}-k${S.k}-${isPt()?'point':S.dir+'deg'}.gif`;
$('exGo').addEventListener('click',exportGif);
$('exSave').addEventListener('click',()=>{if(lastBlob)saveFile(lastBlob,gifName(),$('exStat'))});
if(inClaude)window.claude.use('downloads').then(n=>{dl=n;if(lastBlob)$('exSave').hidden=!canSave()}).catch(()=>{});

/* ---------- PDF export: a canvas-like context that writes vector PDF operators ---------- */
class PdfCtx{
  constructor(PH){this.PH=PH;this.ops=[];this.path=[];this.a=1;this.e=0;this.f=0;this.has=false;
    this.strokeStyle='#000';this.fillStyle='#000';this.lineWidth=1;this.lineCap='butt';this.lineJoin='miter';this.globalAlpha=1;this.dash=[]}
  setTransform(a,b,c,d,e,f){this.a=a;this.e=e;this.f=f}
  translate(x,y){this.e+=this.a*x;this.f+=this.a*y}
  X(x){return (this.a*x+this.e).toFixed(2)}
  Y(y){return (this.PH-(this.a*y+this.f)).toFixed(2)}
  setLineDash(d){this.dash=d}
  beginPath(){this.path=[];this.has=false}
  moveTo(x,y){this.path.push(`${this.X(x)} ${this.Y(y)} m`);this.has=true;this.cx=x;this.cy=y}
  lineTo(x,y){if(!this.has)return this.moveTo(x,y);this.path.push(`${this.X(x)} ${this.Y(y)} l`);this.cx=x;this.cy=y}
  closePath(){this.path.push('h')}
  arc(x,y,r,a0,a1){
    const sx=x+r*Math.cos(a0),sy=y+r*Math.sin(a0);
    if(this.has)this.lineTo(sx,sy);else this.moveTo(sx,sy);
    let n=Math.max(1,Math.ceil(Math.abs(a1-a0)/(Math.PI/2))),st=(a1-a0)/n,kk=4/3*Math.tan(st/4);
    for(let i=0;i<n;i++){
      const t0=a0+i*st,t1=t0+st,c0=Math.cos(t0),s0=Math.sin(t0),c1=Math.cos(t1),s1=Math.sin(t1);
      this.path.push(`${this.X(x+r*(c0-kk*s0))} ${this.Y(y+r*(s0+kk*c0))} ${this.X(x+r*(c1+kk*s1))} ${this.Y(y+r*(s1-kk*c1))} ${this.X(x+r*c1)} ${this.Y(y+r*s1)} c`);
    }
    this.cx=x+r*Math.cos(a1);this.cy=y+r*Math.sin(a1);
  }
  rgb(col){const c=mix(hex2(C.bg),hex2(col),this.globalAlpha);return c.map(v=>(v/255).toFixed(3)).join(' ')}
  stroke(){
    if(!this.path.length)return;
    const caps={butt:0,round:1,square:2},joins={miter:0,round:1,bevel:2};
    this.ops.push(`${this.rgb(this.strokeStyle)} RG ${(this.lineWidth*this.a).toFixed(3)} w ${caps[this.lineCap]} J ${joins[this.lineJoin]} j [${this.dash.map(d=>(d*this.a).toFixed(2)).join(' ')}] 0 d`,...this.path,'S');
  }
  fill(){if(!this.path.length)return;this.ops.push(`${this.rgb(this.fillStyle)} rg`,...this.path,'f')}
  fillRect(x,y,w,h){this.ops.push(`${this.rgb(this.fillStyle)} rg ${this.X(x)} ${this.Y(y+h)} ${(w*this.a).toFixed(2)} ${(h*this.a).toFixed(2)} re f`)}
}
function pdfDims(){
  let [mw,mh]=PAGE_MM[S.pdfP];if(S.pdfO==='landscape'&&S.pdfP!=='square')[mw,mh]=[mh,mw];
  const PW=mw*72/25.4,PH=mh*72/25.4,ar=PW/PH;
  let lw,lh;if(W/H>ar){lh=H;lw=H*ar}else{lw=W;lh=W/ar}
  return {mw,mh,PW,PH,lw,lh,k:PW/lw};
}
async function exportPdf(){
  if(busy)return;
  const D=pdfDims(),c=new PdfCtx(D.PH);
  c.ops.push(`0 0 ${D.PW.toFixed(2)} ${D.PH.toFixed(2)} re W n`);
  draw(c,{w:D.lw,h:D.lh,r:Math.hypot(D.lw,D.lh)/2,sc:D.k,t,tf});
  const enc=new TextEncoder();
  let data=enc.encode(c.ops.join('\n')),filter='';
  if(window.CompressionStream){try{const s=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));data=new Uint8Array(await new Response(s).arrayBuffer());filter='/Filter /FlateDecode '}catch(e){}}
  const parts=[],offs=[];let pos=0;
  const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);pos+=b.length};
  add('%PDF-1.4\n');add(new Uint8Array([0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));
  const obj=(n,body)=>{offs[n]=pos;add(`${n} 0 obj\n`);if(typeof body==='string')add(body);else body();add('\nendobj\n')};
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${D.PW.toFixed(2)} ${D.PH.toFixed(2)}] /Contents 4 0 R /Resources << >> >>`);
  obj(4,()=>{add(`<< /Length ${data.length} ${filter}>>\nstream\n`);add(data);add('\nendstream')});
  obj(5,'<< /Title (Wave Field) /Creator (Wave Field) >>');
  const xref=pos;
  add('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(n=>String(offs[n]).padStart(10,'0')+' 00000 n \n').join(''));
  add(`trailer\n<< /Size 6 /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const blob=new Blob(parts,{type:'application/pdf'});
  const label=S.pdfP==='square'?'square':`${S.pdfP}-${S.pdfO}`;
  $('pdfStat').textContent=`Built ${label} PDF, ${(blob.size/1024).toFixed(0)} KB.`;
  await saveFile(blob,`wave-${S.pat}-${label}.pdf`,$('pdfStat'));
}
$('pdfGo').addEventListener('click',exportPdf);

/* ---------- SVG export: same page sizes, same drawing code ---------- */
class SvgCtx{
  constructor(){this.out=[];this.d=[];this.a=1;this.e=0;this.f=0;this.has=false;
    this.strokeStyle='#000';this.fillStyle='#000';this.lineWidth=1;this.lineCap='butt';this.lineJoin='miter';this.globalAlpha=1;this.dash=[]}
  setTransform(a,b,c,d,e,f){this.a=a;this.e=e;this.f=f}
  translate(x,y){this.e+=this.a*x;this.f+=this.a*y}
  P(x,y){return `${+(this.a*x+this.e).toFixed(2)} ${+(this.a*y+this.f).toFixed(2)}`}
  setLineDash(d){this.dash=d}
  beginPath(){this.d=[];this.has=false}
  moveTo(x,y){this.d.push('M'+this.P(x,y));this.has=true}
  lineTo(x,y){if(!this.has)return this.moveTo(x,y);this.d.push('L'+this.P(x,y))}
  closePath(){this.d.push('Z')}
  arc(x,y,r,a0,a1){
    const sx=x+r*Math.cos(a0),sy=y+r*Math.sin(a0),R=+(r*this.a).toFixed(2);
    if(this.has)this.lineTo(sx,sy);else this.moveTo(sx,sy);
    if(Math.abs(a1-a0)>=Math.PI*2-1e-9){ // full circle as two half arcs
      const mx=x-r*Math.cos(a0),my=y-r*Math.sin(a0);
      this.d.push(`A${R} ${R} 0 1 1 ${this.P(mx,my)}`,`A${R} ${R} 0 1 1 ${this.P(sx,sy)}`);
    }else this.d.push(`A${R} ${R} 0 ${Math.abs(a1-a0)>Math.PI?1:0} 1 ${this.P(x+r*Math.cos(a1),y+r*Math.sin(a1))}`);
  }
  op(){return this.globalAlpha<1?` opacity="${this.globalAlpha}"`:''}
  stroke(){
    if(!this.d.length)return;
    const dash=this.dash.length?` stroke-dasharray="${this.dash.map(v=>+(v*this.a).toFixed(2)).join(' ')}"`:'';
    this.out.push(`<path d="${this.d.join('')}" fill="none" stroke="${this.strokeStyle}" stroke-width="${+(this.lineWidth*this.a).toFixed(3)}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}"${dash}${this.op()}/>`);
  }
  fill(){if(!this.d.length)return;this.out.push(`<path d="${this.d.join('')}" fill="${this.fillStyle}"${this.op()}/>`)}
  fillRect(x,y,w,h){this.out.push(`<rect x="${+(this.a*x+this.e).toFixed(2)}" y="${+(this.a*y+this.f).toFixed(2)}" width="${+(w*this.a).toFixed(2)}" height="${+(h*this.a).toFixed(2)}" fill="${this.fillStyle}"${this.op()}/>`)}
}
async function exportSvg(){
  if(busy)return;
  const D=pdfDims(),c=new SvgCtx(),PW=+D.PW.toFixed(2),PH=+D.PH.toFixed(2);
  draw(c,{w:D.lw,h:D.lh,r:Math.hypot(D.lw,D.lh)/2,sc:D.k,t,tf});
  const svg=`<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${D.mw}mm" height="${D.mh}mm" viewBox="0 0 ${PW} ${PH}">\n<title>Wave Field</title>\n<defs><clipPath id="page"><rect width="${PW}" height="${PH}"/></clipPath></defs>\n<g clip-path="url(#page)">\n${c.out.join('\n')}\n</g>\n</svg>\n`;
  const blob=new Blob([svg],{type:'image/svg+xml'});
  const label=S.pdfP==='square'?'square':`${S.pdfP}-${S.pdfO}`;
  $('pdfStat').textContent=`Built ${label} SVG, ${(blob.size/1024).toFixed(0)} KB.`;
  await saveFile(blob,`wave-${S.pat}-${label}.svg`,$('pdfStat'));
}
$('svgGo').addEventListener('click',exportSvg);

/* ---------- sync ---------- */
function sync(){
  for(const [id,key,f] of SL){$(id).value=S[key];$(id+'O').innerHTML=f(S[key])}
  for(const [el,key] of [[$('patSeg'),'pat'],[$('modeSeg'),'mode'],[$('arrSeg'),'arr'],[$('exAspect'),'exA'],[$('exSize'),'exS'],[$('exFps'),'exF'],[$('exBlur'),'exB'],[$('swatches'),'pal'],[$('pdfPage'),'pdfP'],[$('pdfOri'),'pdfO']])
    for(const b of el.children)b.setAttribute('aria-pressed',String(b.dataset.v===String(S[key])));
  for(const b of $('srcSeg').children)b.setAttribute('aria-pressed',String(b.dataset.v===S.src));
  for(const k of ['crest','ghost','fade','ss'])$(k).checked=S[k];
  $('shut').value=S.shut;$('shutO').textContent=S.shut.toFixed(2)+(S.shut>1?' (overlapping)':'');$('shutBox').hidden=S.exB<=1;
  for(const k of ['px','py']){const v=Math.round(S[k]*100);$(k).value=v;$(k+'O').textContent=(v>0?'+':'')+v}
  for(const b of $('posPad').children){const p=POS[+b.dataset.i];b.setAttribute('aria-pressed',String(p[0]===S.px&&p[1]===S.py))}
  $('dirBox').hidden=isPt();$('ptBox').hidden=!isPt();stage.classList.toggle('pt',isPt());
  $('arrNote').textContent=NOTES[S.arr];
  $('tagPat').textContent=PATS.find(p=>p[0]===S.pat)[1].toLowerCase();
  $('play').textContent=playing?'Pause':'Play';
  $('readout').textContent=isPt()?`u = a·sin(2π|r − r₀|/k − 2πft)   a=${S.a}  k=${S.k}  f=${S.spd.toFixed(2)}`:`u = a·sin(2π(r·d̂)/k − 2πft)   a=${S.a}  k=${S.k}  f=${S.spd.toFixed(2)}  θ=${S.dir}°`;
  if(W){
    const P=loopPlan();
    $('exInfo').textContent=P.n>1?`${P.pw}×${P.ph} px · one seamless loop of ${P.dur.toFixed(2)} s · ${P.n} frames${S.exB>1?` × ${S.exB} samples = ${P.n*S.exB} renders`:''}.${P.note}`:`${P.pw}×${P.ph} px. ${P.note}`;
    const D=pdfDims(),sq=S.pdfP==='square';
    for(const b of $('pdfOri').children)b.disabled=sq;
    $('pdfInfo').textContent=`${D.mw} × ${D.mh} mm${sq?'':', '+S.pdfO}. Captures the moment on screen as editable vector lines, as PDF or SVG; pause first to pick it. The dashed box shows the page area.`;
    const fr=$('frame'),F=S.frameFor==='pdf'?{lw:D.lw,lh:D.lh}:P;
    if(S.frameFor!=='pdf'&&S.exA==='stage'){fr.style.display='none'}else{fr.style.display='block';fr.style.width=F.lw+'px';fr.style.height=F.lh+'px';fr.style.left=(W-F.lw)/2+'px';fr.style.top=(H-F.lh)/2+'px'}
  }
  save();
}

new MutationObserver(()=>{if(S.pal==='auto')colors()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(S.pal==='auto')colors()});
resize();colors();build();sync();requestAnimationFrame(tick);
}
