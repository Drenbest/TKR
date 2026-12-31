const $=id=>document.getElementById(id);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const angka=$('angka'),a=angka.getContext('2d'),fx=$('fx'),f=fx.getContext('2d');
let W=0,H=0,gap=1,dots=[],sparks=[],mx=-999,my=-999;

function saiz(cv,ctx,w,h){const d=devicePixelRatio||1;cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
function bina(){
  saiz(fx,f,innerWidth,innerHeight);
  const baru=angka.clientWidth,sama=baru===W;
  W=baru;H=W*.38;gap=W/62;saiz(angka,a,W,H);
  if(sama)return;
  const o=document.createElement('canvas');o.width=W;o.height=H;
  const q=o.getContext('2d');
  q.font=`700 ${W*.36}px "Chakra Petch",sans-serif`;q.textAlign='center';q.textBaseline='middle';
  q.fillText('2027',W/2,H/2);
  const data=q.getImageData(0,0,o.width,o.height).data;
  dots=[];
  for(let y=gap/2;y<o.height;y+=gap)for(let x=gap/2;x<o.width;x+=gap)
    if(data[((y|0)*o.width+(x|0))*4+3]>128)
      dots.push({tx:x,ty:y,x:calm?x:Math.random()*W,y:calm?y:Math.random()*H,vx:0,vy:0});
}
function boom(px=Math.random()*innerWidth,py=Math.random()*innerHeight*.6){
  const k=['#ffb300','#ff4fc3','#00bcd4','#2ecc71'][Math.random()*4|0];
  for(let i=0;i<50;i++){const s=1+Math.random()*4,t=i/50*6.283;sparks.push({x:px,y:py,vx:Math.cos(t)*s,vy:Math.sin(t)*s,l:1,k})}
}
function lukis(){
  a.clearRect(0,0,W,H);
  const g=a.createLinearGradient(0,0,W,0);g.addColorStop(0,css('--a'));g.addColorStop(1,css('--b'));
  a.fillStyle=a.strokeStyle=g;
  for(const p of dots){
    const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);
    if(d>0&&d<50){p.vx+=dx/d*2;p.vy+=dy/d*2}
    p.vx=(p.vx+(p.tx-p.x)*.02)*.87;p.vy=(p.vy+(p.ty-p.y)*.02)*.87;
    p.x+=p.vx;p.y+=p.vy;
    a.beginPath();a.arc(p.x,p.y,gap*.26,0,7);a.fill();
  }
  a.globalAlpha=.55;a.beginPath();
  const had=(gap*1.5)**2;
  dots.forEach((p,i)=>{for(let j=i+1;j<dots.length;j++){const r=dots[j];if((p.x-r.x)**2+(p.y-r.y)**2<had){a.moveTo(p.x,p.y);a.lineTo(r.x,r.y)}}});
  a.stroke();a.globalAlpha=1;
  f.clearRect(0,0,innerWidth,innerHeight);
  sparks=sparks.filter(s=>s.l>0);
  f.lineWidth=2.5;
  for(const s of sparks){
    s.x+=s.vx;s.y+=s.vy;s.vy+=.04;s.vx*=.98;s.l-=.014;
    f.globalAlpha=Math.max(s.l,0);f.strokeStyle=s.k;f.beginPath();f.moveTo(s.x-s.vx*3,s.y-s.vy*3);f.lineTo(s.x,s.y);f.stroke();
  }
  requestAnimationFrame(lukis);
}

const peranti=[
  ['🖥️','Kejayaan','Semoga pelajaran dan kerjaya terus naik taraf tanpa downtime.',70,60],
  ['💻','Kesihatan','Semoga badan sentiasa sihat, uptime 100% sepanjang tahun.',330,60],
  ['📱','Rezeki','Semoga rezeki masuk selaju fiber optik.',70,250],
  ['🖨️','Perpaduan','Semoga kita kekal erat dalam satu rangkaian.',330,250]];
const node=(x,y,ikon,nama)=>`<circle cx="${x}" cy="${y}" r="36"/><text x="${x}" y="${y+10}" style="font-size:28px">${ikon}</text><text x="${x}" y="${y+54}">${nama}</text>`;
$('topo').innerHTML=peranti.map(p=>`<line x1="200" y1="160" x2="${p[3]}" y2="${p[4]}"/>`).join('')
  +node(200,160,'🗄️','Server TKR')
  +peranti.map(p=>`<g tabindex="0" role="button" aria-label="${p[1]}">${node(p[3],p[4],p[0],p[1])}</g>`).join('')
  +'<circle class="paket" r="9"/>';
const paket=document.querySelector('.paket');
document.querySelectorAll('#topo g').forEach((el,i)=>{
  const [,nama,ayat,x,y]=peranti[i];
  const hantar=()=>{
    $('ucap').textContent='Menghantar paket...';
    paket.animate([{transform:'translate(200px,160px)',opacity:1},{transform:`translate(${x}px,${y}px)`,opacity:1}],700).onfinish=()=>{
      $('ucap').textContent=`${nama}: ${ayat}`;
      const r=el.getBoundingClientRect();boom(r.x+r.width/2,r.y+r.height/3);
    };
  };
  el.onclick=hantar;
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hantar()}};
});

let sudah=false,masa=[];
const video=$('video');
function tutup(){
  masa.forEach(clearTimeout);video.pause();
  $('tirai').hidden=true;
  dots.forEach(p=>{p.x=Math.random()*W;p.y=Math.random()*H});
}
// ms = masa sebelum video dimainkan
function tayang(ms){
  masa.forEach(clearTimeout);masa=[];video.pause();
  const lepas=(d,fn)=>masa.push(setTimeout(fn,d));
  $('tirai').hidden=false;$('kapsyen').hidden=false;$('kira').hidden=false;
  video.hidden=true;$('bunyi').hidden=true;$('kira').textContent='';
  for(let n=Math.ceil(ms/1000);n>0;n--)lepas(ms-n*1000,()=>$('kira').textContent=n);
  lepas(ms,()=>{
    $('kapsyen').hidden=true;$('kira').hidden=true;video.hidden=false;
    video.currentTime=0;video.muted=false;
    // Pelayar mungkin sekat bunyi automatik: main senyap dan tunjuk butang
    video.play().catch(()=>{video.muted=true;$('bunyi').hidden=false;video.play().catch(()=>{video.controls=true})});
  });
}
video.onended=()=>masa.push(setTimeout(tutup,3000));
$('bunyi').onclick=()=>{video.muted=false;video.currentTime=0;video.play();$('bunyi').hidden=true};
$('ulang').onclick=()=>tayang(3000);
$('tutup').onclick=tutup;

const tamat=new Date('2027-01-01T00:00:00+08:00');
function tick(){
  const s=Math.max(0,Math.ceil((tamat-Date.now())/1000));
  $('cd').innerHTML=[['Hari',s/86400|0],['Jam',s/3600%24|0],['Minit',s/60%60|0],['Saat',s%60]]
    .map(([n,v])=>`<div><b>${String(v).padStart(2,'0')}</b>${n}</div>`).join('');
  const ms=tamat-Date.now();
  if(!sudah&&ms<=10000){sudah=true;tayang(Math.max(ms,0))}
  if(!s&&!calm)boom();
}
$('leds').innerHTML=Array.from({length:16},()=>`<i style="animation-delay:-${Math.random()*2}s"></i>`).join('');
angka.onpointermove=e=>{mx=e.offsetX;my=e.offsetY};
angka.onpointerleave=angka.onpointercancel=()=>{mx=my=-999};
angka.onpointerdown=()=>dots.forEach(p=>{p.vx+=(Math.random()-.5)*30;p.vy+=(Math.random()-.5)*30});
$('btn').onclick=()=>{for(let i=0;i<7;i++)setTimeout(boom,i*200)};
addEventListener('resize',bina);
tick();setInterval(tick,1000);
if(!calm)setInterval(boom,4000);
const mula=()=>{bina();lukis()};
document.fonts.load('700 100px "Chakra Petch"').then(mula,mula);
