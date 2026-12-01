(()=>{
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- colour maths (OKLab) ---------- */
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4, gam=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055;
function toLab(hex){const [r,g,b]=[1,3,5].map(i=>lin(parseInt(hex.slice(i,i+2),16)/255));
const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function fromLab([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
return '#'+[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>Math.round(clamp(gam(clamp(c,0,1)),0,1)*255).toString(16).padStart(2,'0')).join('')}
const toLch=h=>{const [L,a,b]=toLab(h);return [L,Math.hypot(a,b),Math.atan2(b,a)]};
const fromLch=([L,C,H])=>fromLab([L,C*Math.cos(H),C*Math.sin(H)]);
function mix(x,y,t){const p=toLch(x),q=toLch(y);let d=q[2]-p[2];if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
if(p[1]<.03)return fromLch([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,q[2]]);if(q[1]<.03)d=0;
return fromLch([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+d*t])}
const dist=(x,y)=>{const p=toLab(x),q=toLab(y);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
function hsl(h,s,l){s/=100;l/=100;const f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)}
const NAMES=[['Cherry','#d2143a'],['Coral','#ff6f61'],['Mango','#ffa62b'],['Mustard','#e3b505'],['Lemon','#fff44f'],['Lime','#a4de02'],['Forest','#1f7a3a'],['Mint','#98f5c9'],['Teal','#0f9d92'],['Sky','#6ec6ff'],['Ocean','#1565c0'],['Indigo','#3f37c9'],['Grape','#7b2cbf'],['Lavender','#c8a2ff'],['Magenta','#e0218a'],['Bubblegum','#ff9ecb'],['Caramel','#a9754f'],['Cocoa','#5a3825'],['Cloud','#f2f2f5'],['Stone','#8d8d99'],['Midnight','#141233'],['Peach','#ffcba4']];
const nameOf=h=>NAMES.reduce((a,n)=>dist(h,n[1])<dist(h,a[1])?n:a)[0];
const ink=h=>toLab(h)[0]>.68?'#0d0b1a':'#ffffff';

/* ---------- sound (all synthesised) ---------- */
let ac,sfxOn=true,musOn=false,musTimer;
const ctx=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}return ac};
function tone(f,dur=.15,type='sine',vol=.18,delay=0,to){const a=ctx();if(!a)return;const t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.05)}
const S={tap:()=>tone(520,.08,'triangle',.12),pop:()=>tone(300,.18,'sine',.25,0,900),
pick:h=>{const f=220*2**((((toLch(h)[2]/(2*Math.PI))+1)%1)*1.6);tone(f,.35,'triangle',.18);tone(f*1.5,.3,'sine',.08,.05)},
good:()=>[523,659,784].forEach((f,i)=>tone(f,.25,'triangle',.16,i*.08)),bad:()=>tone(220,.35,'sawtooth',.1,0,90),
tick:()=>tone(1100,.05,'square',.05),whoosh:()=>tone(120,.45,'sine',.14,0,700),
win:()=>[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.3,'triangle',.15,i*.11))};
const play=(n,x)=>{if(sfxOn)S[n](x)};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
$('#bSfx').onclick=e=>{sfxOn=!sfxOn;e.currentTarget.textContent=sfxOn?'🔊 Sound':'🔇 Muted';e.currentTarget.setAttribute('aria-pressed',sfxOn);play('pop')};
$('#bMus').onclick=e=>{musOn=!musOn;e.currentTarget.textContent=musOn?'🎵 Music on':'🎵 Music off';e.currentTarget.setAttribute('aria-pressed',musOn);clearInterval(musTimer);
if(musOn){ctx();let i=0;const seq=[262,330,392,494,440,392,330,294];const step=()=>{const f=seq[i%8];tone(f,1.1,'sine',.05);if(i%4===0)tone(f/2,2,'sine',.06);i++};step();musTimer=setInterval(step,550)}};

/* ---------- background + particles ---------- */
const bg=$('#bg'),bx=bg.getContext('2d'),fx=$('#fx'),px=fx.getContext('2d');let parts=[],glow=['#ff5d8f','#2ee6c5','#7b2cbf','#ffa62b'],mouse={x:.5,y:.5};
function size(){bg.width=innerWidth/4;bg.height=innerHeight/4;fx.width=innerWidth;fx.height=innerHeight}size();addEventListener('resize',size);
function burst(x,y,cols=glow,n=18){if(calm)return;for(let i=0;i<n;i++){const a=Math.random()*7,v=2+Math.random()*6;parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,r:3+Math.random()*6,c:cols[i%cols.length],l:1})}}
const confetti=cols=>{for(let i=0;i<7;i++)setTimeout(()=>burst(Math.random()*innerWidth,Math.random()*innerHeight*.5,cols,30),i*160)};
addEventListener('pointerdown',e=>{if(!e.target.closest('.sv,.hue,input'))burst(e.clientX,e.clientY,glow,7)});
addEventListener('pointermove',e=>{mouse={x:e.clientX/innerWidth,y:e.clientY/innerHeight};if(!calm&&e.pointerType==='mouse'&&Math.random()<.2)parts.push({x:e.clientX,y:e.clientY,vx:Math.random()-.5,vy:-Math.random(),r:3,c:glow[Math.random()*glow.length|0],l:.6})});
let T=0;function frame(){T+=calm?0:.004;const w=bg.width,h=bg.height;bx.clearRect(0,0,w,h);
glow.slice(0,4).forEach((c,i)=>{const x=w*(.5+.45*Math.sin(T*(1+i*.3)+i*2))+(mouse.x-.5)*20,y=h*(.5+.45*Math.cos(T*(.8+i*.2)+i))+(mouse.y-.5)*20,r=Math.max(w,h)*.42,g=bx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c+'55');g.addColorStop(1,c+'00');bx.fillStyle=g;bx.fillRect(0,0,w,h)});
px.clearRect(0,0,fx.width,fx.height);parts=parts.filter(p=>p.l>0);for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vy+=.14;p.l-=.018;px.globalAlpha=Math.max(p.l,0);px.fillStyle=p.c;px.beginPath();px.arc(p.x,p.y,p.r*Math.max(p.l,0),0,7);px.fill()}px.globalAlpha=1;requestAnimationFrame(frame)}frame();
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200)}


/* ---------- state ---------- */
let G={names:['Person 1','Person 2'],picks:[['#ff5d73','#ffb340','#7b3fe4'],['#12b5a5','#2f6bff','#f4e04d']],ratio:50,style:'Aurora',shape:'Phone',grain:25,label:true,seed:7241};
const isHex=h=>/^#[0-9a-f]{6}$/i.test(h);
try{const s=JSON.parse(localStorage.getItem('hue3'));if(s&&s.picks.flat().every(isHex))G=Object.assign(G,s)}catch(e){}
let saveT;const keep=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('hue3',JSON.stringify(G))}catch(e){}},300)};
const lift=h=>{const c=toLch(h);c[0]=Math.max(c[0],.68);return fromLch(c)};
const who=i=>G.names[i].trim()||'Person '+(i+1);

function palette(){const t=G.ratio/100;
const m=[0,1,2].map(i=>mix(G.picks[0][i],G.picks[1][i],t)).sort((x,y)=>toLab(x)[0]-toLab(y)[0]);const d=toLch(m[0]),q=toLch(m[2]);
return [fromLch([.22,Math.min(d[1],.07),d[2]]),...m,fromLch([.95,Math.min(q[1],.045),q[2]])]}
const ROLE=['deep','primary','secondary','accent','light'];

/* ---------- colour pickers ---------- */
function toHsv(h){const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),v=Math.max(r,g,b),c=v-Math.min(r,g,b);let H=!c?0:v===r?(g-b)/c%6:v===g?(b-r)/c+2:(r-g)/c+4;return [(H*60+360)%360,v?c/v:0,v]}
function fromHsv(h,s,v){return '#'+[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')}).join('')}
const MOODS=[['Calm','#6fb7d6'],['Energy','#f0432c'],['Love','#e83e8c'],['Joy','#ffc531'],['Nature','#2f9e5b'],['Dreamy','#8059d6'],['Deep','#1d2a6b']];
function person(i){const el=document.createElement('div');el.className='card person';el.style.setProperty('--c',i?'var(--b)':'var(--a)');
el.innerHTML=`<input type="text" maxlength="14" aria-label="Person ${i+1} name"><div class="slots">${[0,1,2].map(k=>`<button class="slot" data-k="${k}" aria-pressed="${k===0}"></button>`).join('')}</div>
<div class="sv" tabindex="0" aria-label="Pick a shade with arrow keys"><span class="knob"></span></div><div class="hue" tabindex="0" aria-label="Pick a hue with arrow keys"><span class="knob"></span></div>
<div class="line">${MOODS.map(m=>`<button data-m="${m[1]}">${m[0]}</button>`).join('')}</div>
<div class="line"><input class="hex" maxlength="7" aria-label="Hex code" spellcheck="false"><button class="rand">🎲 Surprise</button></div>`;
const q=s=>el.querySelector(s),slots=[...el.querySelectorAll('.slot')],sv=q('.sv'),hu=q('.hue'),hex=q('.hex'),name=q('input[type=text]');
let k=0,hsv=toHsv(G.picks[i][0]),last=0;
function show(){const c=G.picks[i][k];slots.forEach((b,n)=>{const col=G.picks[i][n];b.style.background=col;b.style.color=ink(col);b.textContent=nameOf(col);b.setAttribute('aria-pressed',n===k);b.setAttribute('aria-label',`Colour ${n+1}: ${nameOf(col)}`)});
sv.style.background=`linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,${fromHsv(hsv[0],1,1)})`;
const a=sv.firstChild,b=hu.firstChild;a.style.left=hsv[1]*100+'%';a.style.top=(1-hsv[2])*100+'%';a.style.background=c;b.style.left=hsv[0]/360*100+'%';b.style.background=fromHsv(hsv[0],1,1);if(document.activeElement!==hex)hex.value=c}
function set(c,sync){G.picks[i][k]=c;if(sync)hsv=toHsv(c);show();update();if(performance.now()-last>110){last=performance.now();play('pick',c)}}
function drag(node,fn){const at=e=>{const r=node.getBoundingClientRect();fn(clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1))};node.onpointerdown=e=>{node.setPointerCapture(e.pointerId);at(e)};node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId))at(e)}}
drag(sv,(x,y)=>{hsv=[hsv[0],x,1-y];set(fromHsv(...hsv))});drag(hu,x=>{hsv=[x*359.9,Math.max(hsv[1],.15),Math.max(hsv[2],.2)];set(fromHsv(...hsv))});
const keys=(node,fn)=>node.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;e.preventDefault();fn(...d);set(fromHsv(...hsv))};
keys(sv,(x,y)=>hsv=[hsv[0],clamp(hsv[1]+x*.04,0,1),clamp(hsv[2]+y*.04,0,1)]);keys(hu,(x,y)=>hsv=[(hsv[0]+(x+y)*5+360)%360,hsv[1],hsv[2]]);
slots.forEach((b,n)=>b.onclick=()=>{k=n;hsv=toHsv(G.picks[i][k]);show();play('pick',G.picks[i][k])});
el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const h=toHsv(b.dataset.m);set(fromHsv((h[0]+(Math.random()-.5)*16+360)%360,h[1],h[2]),true);play('pop')});
hex.oninput=()=>{let v=hex.value.trim();if(v[0]!=='#')v='#'+v;if(isHex(v))set(v.toLowerCase(),true)};hex.onblur=show;
q('.rand').onclick=()=>{G.picks[i]=[0,1,2].map(n=>fromHsv((Math.random()*120+n*120)%360,.45+Math.random()*.5,.55+Math.random()*.45));hsv=toHsv(G.picks[i][k]);show();update();play('good');const r=q('.slots').getBoundingClientRect();burst(r.x+r.width/2,r.y+40,G.picks[i],30)};
name.value=G.names[i];name.oninput=()=>{G.names[i]=name.value;update()};
$('#duo').append(el);show()}

/* ---------- wallpaper art ---------- */
const noise=document.createElement('canvas');noise.width=noise.height=220;{const n=noise.getContext('2d'),d=n.createImageData(220,220);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data.set([v,v,v,255],i)}n.putImageData(d,0,0)}
const STYLES=['Aurora','Silk','Dunes','Waves','Orbs','Bauhaus','Bloom','Rays'],SHAPES={Phone:[1080,1920],Desktop:[1920,1080],Square:[1440,1440],'4K':[3840,2160]};
function art(cv,style,label,p=palette()){const x=cv.getContext('2d'),W=cv.width,H=cv.height,M=Math.max(W,H),m=Math.min(W,H);let s=G.seed;
const R=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296};
const C=()=>p[1+(R()*4|0)];const dot=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,7);x.fill()};
const lg=(x0,y0,x1,y1,...c)=>{const g=x.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g};
const halo=(a,b,r,c,al='ee')=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c+al);g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)};
x.save();x.fillStyle=lg(0,0,W,H,p[0],mix(p[0],p[1],.5));x.fillRect(0,0,W,H);
if(style==='Aurora'){for(let i=0;i<8;i++)halo(R()*W,R()*H,M*(.2+R()*.3),i<4?p[i+1]:C());x.globalCompositeOperation='screen';for(let i=0;i<7;i++){x.save();x.translate(R()*W,H*(.2+R()*.6));x.rotate(-.5+R()*.35);x.scale(1,.14+R()*.12);halo(0,0,M*(.35+R()*.3),C(),'99');x.restore()}}
if(style==='Silk'){for(let i=0;i<7;i++){const y=H*(-.05+i*.17),a=C(),b=p[1+i%4],h=H*(.1+R()*.14),c1=(R()-.5)*H*.7,c2=(R()-.5)*H*.7;x.shadowColor='#0008';x.shadowBlur=m*.06;x.shadowOffsetY=m*.025;x.fillStyle=lg(0,y-h,W,y+h,a,b,mix(b,p[0],.55));x.beginPath();x.moveTo(-m*.1,y);x.bezierCurveTo(W*.3,y+c1,W*.7,y+c2,W*1.1,y+(R()-.5)*H*.3);x.lineTo(W*1.1,y+h);x.bezierCurveTo(W*.7,y+c2+h*1.8,W*.3,y+c1+h*.3,-m*.1,y+h);x.fill()}}
if(style==='Dunes'){x.fillStyle=lg(0,0,0,H*.75,mix(p[0],p[1],.4),p[2],p[3],p[4]);x.fillRect(0,0,W,H);const sx=W*(.25+R()*.5),sy=H*(.27+R()*.12);halo(sx,sy,m*.55,p[4],'aa');x.fillStyle=p[4];dot(sx,sy,m*.13);for(let i=0;i<6;i++){const y=H*(.5+i*.085),f=1+R()*2.2,ph=R()*7,a=H*(.025+R()*.045),c=mix(mix(p[3],p[1],i/5),p[0],i/5.5);x.fillStyle=lg(0,y-a,0,y+H*.25,c,mix(c,p[0],.5));x.beginPath();x.moveTo(0,H);for(let n=0;n<=120;n++){const u=n/120;x.lineTo(u*W,y+Math.sin(u*f*3.2+ph)*a+Math.sin(u*f*8+ph*2)*a*.25)}x.lineTo(W,H);x.fill()}x.fillStyle=p[4];for(let i=0;i<70;i++){x.globalAlpha=R()*.8;dot(R()*W,R()*H*.3,m*.0015*(1+R()*2))}}
if(style==='Waves'){for(let i=0;i<9;i++){const y=H*(.18+i*.095),a=H*(.02+R()*.055),f=1+R()*2,ph=R()*7,c=p[1+i%4];x.fillStyle=lg(0,y,0,y+H*.3,c,mix(c,p[0],.4));x.shadowColor='#0006';x.shadowBlur=m*.03;x.beginPath();x.moveTo(0,H);for(let n=0;n<=120;n++)x.lineTo(n/120*W,y+Math.sin(n/120*f*6.28+ph)*a);x.lineTo(W,H);x.fill()}x.fillStyle=p[4];dot(W*(.25+R()*.5),H*.11,m*.1)}
if(style==='Orbs'){for(let i=0;i<3;i++)halo(R()*W,R()*H,M*.5,p[1+i],'77');for(let i=0;i<30;i++){const a=R()*W,b=R()*H,r=m*(.025+R()*R()*.27),c=C(),g=x.createRadialGradient(a-r*.35,b-r*.4,r*.04,a,b,r);g.addColorStop(0,mix(c,'#ffffff',.55));g.addColorStop(.6,c);g.addColorStop(1,mix(c,p[0],.6));x.shadowColor='#0007';x.shadowBlur=r*.5;x.shadowOffsetY=r*.25;x.fillStyle=g;dot(a,b,r)}}
if(style==='Bauhaus'){const n=W>H?9:5,z=W/n;for(let j=0;j*z<H;j++)for(let i=0;i<n;i++){x.save();x.translate(i*z+z/2,j*z+z/2);x.beginPath();x.rect(-z/2,-z/2,z+1,z+1);x.clip();x.rotate((R()*4|0)*Math.PI/2);const a=p[R()*5|0];let b=p[R()*5|0];if(b===a)b=p[(p.indexOf(a)+2)%5];x.fillStyle=b;x.fillRect(-z,-z,z*2,z*2);x.fillStyle=a;x.beginPath();const k=R()*4|0;if(k===0){x.moveTo(-z/2,-z/2);x.arc(-z/2,-z/2,z,0,Math.PI/2)}else if(k===1)x.arc(0,0,z*.36,0,7);else if(k===2)x.arc(0,z/2,z/2,Math.PI,0);else{x.moveTo(-z/2,-z/2);x.lineTo(z/2,-z/2);x.lineTo(-z/2,z/2)}x.fill();x.restore()}}
if(style==='Bloom'){halo(W/2,H/2,M*.6,p[2],'66');[[.32,.36,1],[.68,.66,3],[.8,.18,2]].forEach(([u,v,c],k)=>{const S=k<2?1:.55;for(let ring=6;ring>0;ring--){const n=6+ring*2,r=m*.07*ring*S,off=R()*7,col=mix(p[c],p[4],(6-ring)/7);x.fillStyle=col;x.shadowColor='#0007';x.shadowBlur=m*.025;for(let i=0;i<n;i++){x.save();x.translate(W*u,H*v);x.rotate(off+i*6.283/n);x.globalAlpha=.88;x.beginPath();x.ellipse(r*.62,0,r*.52,r*.2,0,0,7);x.fill();x.restore()}}x.fillStyle=p[4];dot(W*u,H*v,m*.035*S)})}
if(style==='Rays'){const cx=W*(.3+R()*.4),cy=H*(.68+R()*.12),n=36,off=R();for(let i=0;i<n;i++){x.fillStyle=p[1+i%3];x.globalAlpha=.75;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,M*1.5,off+i/n*6.283,off+(i+.55+R()*.4)/n*6.283);x.fill()}x.globalAlpha=1;halo(cx,cy,M*.8,p[0],'88');for(let r=5;r>0;r--){x.fillStyle=r%2?p[4]:p[r===2?3:1];dot(cx,cy,m*.075*r)}}
x.restore();
if(G.grain){x.save();x.globalCompositeOperation='overlay';x.globalAlpha=G.grain/280;const k=Math.max(m/1080,.5);x.scale(k,k);x.fillStyle=x.createPattern(noise,'repeat');x.fillRect(0,0,W/k,H/k);x.restore()}
if(label){x.save();x.font=`700 ${Math.round(m*.032)}px Outfit,sans-serif`;x.textAlign='center';x.fillStyle='#fff';x.shadowColor='#000c';x.shadowBlur=m*.015;x.fillText(who(0)+'  ×  '+who(1),W/2,H-m*.055);x.restore()}}

/* ---------- live updates ---------- */
const wall=$('#wall'),frameEl=$('#frame');
function drawWall(fade){const [w,h]=SHAPES[G.shape];const land=w>h;
const maxW=Math.min($('#view').clientWidth-20,land?560:w===h?460:320),cssW=Math.max(200,Math.min(maxW,(land?600:560)*w/h)),dpr=Math.min(devicePixelRatio||1,2);
if(fade&&!calm&&wall.width){const o=document.createElement('canvas');o.className='old';o.width=wall.width;o.height=wall.height;o.getContext('2d').drawImage(wall,0,0);frameEl.querySelectorAll('.old').forEach(e=>e.remove());frameEl.append(o);o.animate([{opacity:1},{opacity:0,transform:'scale(1.03)'}],{duration:450,fill:'forwards'}).onfinish=()=>o.remove()}
wall.width=Math.round(cssW*dpr);wall.height=Math.round(cssW*h/w*dpr);wall.style.width=cssW+'px';frameEl.classList.toggle('wide',land);art(wall,G.style,G.label)}
const thumbs={};function drawThumbs(){STYLES.forEach(n=>art(thumbs[n],n,false))}
function drawPalette(){const p=palette(),t=G.ratio/100;
$('#formula').querySelectorAll('.eq').forEach((e,i)=>{const a=G.picks[0][i],b=G.picks[1][i],c=mix(a,b,t),[v,r,l]=e.children;v.children[0].style.background=a;v.children[1].style.background=b;r.style.background=c;l.textContent=`${nameOf(a)} + ${nameOf(b)} = ${c.toUpperCase()}`});
$('#pal').querySelectorAll('button').forEach((b,i)=>{b.style.background=p[i];b.style.color=ink(p[i]);b.dataset.c=p[i];b.firstChild.textContent=nameOf(p[i]);b.lastChild.textContent=p[i].toUpperCase()});
$('#e0').textContent='◀ '+who(0);$('#e1').textContent=who(1)+' ▶';
const r=document.documentElement.style;r.setProperty('--a',lift(G.picks[0][0]));r.setProperty('--b',lift(G.picks[1][0]));glow=[G.picks[0][0],G.picks[1][0],p[2],p[3]]}
let raf=0,thumbT;function update(){keep();if(raf)return;raf=requestAnimationFrame(()=>{raf=0;drawPalette();drawWall();clearTimeout(thumbT);thumbT=setTimeout(drawThumbs,180)})}

/* ---------- blend animation ---------- */
let busy=false;function blend(){if(busy)return;busy=true;play('whoosh');buzz(40);const p=palette(),go=()=>{$('#result').scrollIntoView({block:'start'});busy=false};
if(calm){go();return}const c=$('#merge'),x=c.getContext('2d');c.hidden=false;c.width=innerWidth;c.height=innerHeight;const W=c.width,H=c.height,m=Math.min(W,H),all=G.picks.flat(),t0=performance.now();let boom=false;
[0,1,2,3,4,5].forEach(i=>setTimeout(()=>play('pick',all[i]),i*170));
(function step(now){const t=clamp((now-t0)/2000,0,1);x.clearRect(0,0,W,H);x.globalCompositeOperation='source-over';x.globalAlpha=Math.min(1,t*5,(1-t)*4);x.fillStyle='#0c0a17';x.fillRect(0,0,W,H);x.globalCompositeOperation='screen';
if(t<.72){const u=t/.72,rad=m*.42*(1-u*u*u);all.forEach((col,i)=>{const side=i<3?0:Math.PI,a=side+(i%3-1)*.7+u*u*8,cx=W/2+Math.cos(a)*rad,cy=H/2+Math.sin(a)*rad,r=m*(.12+u*.1),g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,col);g.addColorStop(.6,col+'cc');g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)})}
else{if(!boom){boom=true;play('win');for(let i=0;i<4;i++)burst(W/2,H/2,p.slice(1),30)}const u=(t-.72)/.28;[...p].reverse().forEach((col,i)=>{x.globalCompositeOperation='source-over';x.fillStyle=col;x.beginPath();x.arc(W/2,H/2,m*(.5-i*.085)*(1-Math.pow(1-u,3))*1.1,0,7);x.fill()})}
x.globalAlpha=1;if(t<1)requestAnimationFrame(step);else{c.hidden=true;go()}})(t0)}

/* ---------- export ---------- */
function copy(text,msg){const fail=()=>toast("Couldn't copy the colour code");try{navigator.clipboard.writeText(text).then(()=>{toast(msg);play('good')},fail)}catch(e){fail()}}
let dl=null,viewer=false;
if(window.claude&&window.claude.use){viewer=true;window.claude.use('downloads').then(d=>dl=d,()=>{})}
async function save(filename,data){try{if(viewer){if(!dl)return toast('Download is not available here');await dl.save({filename,data})}else{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}play('win');toast('Wallpaper saved 🎉');confetti(palette().slice(1))}catch(e){toast(e&&e.code==='declined'?'Download cancelled':'Download failed. Please try again')}}
const big=()=>{const c=document.createElement('canvas');[c.width,c.height]=SHAPES[G.shape];art(c,G.style,G.label);return c};

/* ---------- wire up ---------- */
person(0);person(1);
$('#formula').innerHTML=[0,1,2].map(()=>'<div class="eq"><div class="venn"><i></i><i></i></div><div class="result"></div><small></small></div>').join('');
$('#pal').innerHTML=ROLE.map(()=>'<button><b></b><span></span></button>').join('');
$('#pal').querySelectorAll('button').forEach(b=>b.onclick=()=>{play('pick',b.dataset.c);copy(b.dataset.c,b.dataset.c.toUpperCase()+' copied')});
STYLES.forEach(n=>{const b=document.createElement('button');b.className='opt';b.setAttribute('aria-pressed',G.style===n);const c=document.createElement('canvas');c.width=150;c.height=200;thumbs[n]=c;b.append(c,n);b.onclick=()=>{G.style=n;press('#styles',b);play('pop');keep();drawWall(true)};$('#styles').append(b)});
function press(box,btn){document.querySelectorAll(box+' button').forEach(o=>o.setAttribute('aria-pressed',o===btn))}
Object.keys(SHAPES).forEach(n=>{const b=document.createElement('button');b.className='opt';b.textContent=n;b.setAttribute('aria-pressed',G.shape===n);b.onclick=()=>{G.shape=n;press('#shapes',b);play('pop');keep();drawWall(true)};$('#shapes').append(b)});
$('#grain').value=G.grain;$('#grain').oninput=e=>{G.grain=+e.target.value;update()};
$('#ratio').value=G.ratio;$('#ratio').oninput=e=>{G.ratio=+e.target.value;if(G.ratio%4===0)play('tick');update()};
$('#names').setAttribute('aria-pressed',G.label);$('#names').onclick=e=>{G.label=!G.label;e.currentTarget.setAttribute('aria-pressed',G.label);play('tap');keep();drawWall(true)};
$('#new').onclick=()=>{G.seed=Math.random()*1e9|0;play('pop');keep();drawWall(true);drawThumbs()};
$('#blend').onclick=blend;
$('#png').onclick=()=>{play('tap');big().toBlob(b=>b?save('huetogether-wallpaper.png',b):toast("Couldn't create this size. Choose a smaller one"),'image/png')};
const full=$('#full');const open=()=>{play('whoosh');full.replaceChildren(big());full.hidden=false};const close=()=>{full.hidden=true;play('tap')};
wall.onclick=open;wall.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};full.onclick=close;addEventListener('keydown',e=>{if(e.key==='Escape'&&!full.hidden)close()});
$('#view').onpointermove=e=>{if(calm||e.pointerType!=='mouse')return;const r=e.currentTarget.getBoundingClientRect();frameEl.style.transform=`rotateY(${((e.clientX-r.left)/r.width-.5)*12}deg) rotateX(${-((e.clientY-r.top)/r.height-.5)*8}deg)`};
$('#view').onpointerleave=()=>frameEl.style.transform='';
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(drawWall,150)});
drawPalette();drawWall();drawThumbs();document.fonts&&document.fonts.ready.then(()=>drawWall());
/* ---------- intro playground ---------- */
{const intro=$('#intro'),cv=$('#play'),x=cv.getContext('2d'),wrap=$('.wrap');
let W,H,orbs=[],rings=[],held=null,on=false,leaving=false,last=performance.now(),cool=0,id=0;
const base=()=>clamp(Math.min(W,H)*.1,34,78);
function fit(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0)}
function spawn(){const cols=G.picks.flat();orbs=cols.map((c,i)=>{const a=i/6*6.283-1.57,tx=W/2+Math.cos(a)*W*.37,ty=H/2+Math.sin(a)*H*.38;return {c,r:base()*(.85+(i%3)*.15),x:calm?tx:W/2+Math.cos(a)*W,y:calm?ty:H/2+Math.sin(a)*H,tx,ty,vx:0,vy:0,p:i*1.7,s:1}})}
function pointer(e){return {x:e.clientX,y:e.clientY}}
cv.onpointerdown=e=>{const m=pointer(e);held=[...orbs].reverse().find(o=>Math.hypot(o.x-m.x,o.y-m.y)<o.r*1.2)||null;cv.setPointerCapture(e.pointerId);
if(held){held.mx=m.x;held.my=m.y;held.s=1.3;cv.classList.add('drag');play('pick',held.c)}
else{rings.push({...m,r:10,l:1,c:orbs[id++%6].c});play('pop');orbs.forEach(o=>{const dx=o.x-m.x,dy=o.y-m.y,d=Math.hypot(dx,dy)||1,f=Math.min(1400/d,14);o.vx+=dx/d*f;o.vy+=dy/d*f})}};
cv.onpointermove=e=>{if(held){const m=pointer(e);held.mx=m.x;held.my=m.y}};
cv.onpointerup=cv.onpointercancel=()=>{if(held){held.tx=clamp(held.x,held.r,W-held.r);held.ty=clamp(held.y,held.r,H-held.r);held=null}cv.classList.remove('drag')};
function meet(a,b){const c=mix(a.c,b.c,.5),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,el=document.createElement('span');el.textContent=`${nameOf(a.c)} + ${nameOf(b.c)} = ${nameOf(c)} ${c.toUpperCase()}`;el.style.borderColor=c;$('#mixed').replaceChildren(el);
rings.push({x:mx,y:my,r:20,l:1,c},{x:mx,y:my,r:2,l:1,c:'#ffffff'});burst(mx,my,[a.c,b.c,c],36);play('good');buzz(35);a.s=b.s=1.35}
function tick(now){if(!on)return;const dt=Math.min((now-last)/16.7,3);last=now;const t=now/1000;
x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.globalCompositeOperation='screen';
for(const o of orbs){if(o===held){o.x+=(o.mx-o.x)*Math.min(.35*dt,1);o.y+=(o.my-o.y)*Math.min(.35*dt,1);o.vx=o.vy=0}
else if(!calm){const gx=leaving?W/2:o.tx+Math.sin(t*.7+o.p)*34,gy=leaving?H/2:o.ty+Math.cos(t*.9+o.p)*28,k=leaving?.02:.006;o.vx=(o.vx+(gx-o.x)*k*dt)*Math.pow(.9,dt);o.vy=(o.vy+(gy-o.y)*k*dt)*Math.pow(.9,dt);o.x+=o.vx*dt;o.y+=o.vy*dt}
o.s+=(1-o.s)*.08*dt;const r=o.r*o.s*(calm?1:1+Math.sin(t*2+o.p)*.05),g=x.createRadialGradient(o.x,o.y,0,o.x,o.y,r*1.9);g.addColorStop(0,o.c);g.addColorStop(.48,o.c+'ee');g.addColorStop(.58,o.c+'55');g.addColorStop(1,o.c+'00');x.fillStyle=g;x.beginPath();x.arc(o.x,o.y,r*1.9,0,7);x.fill()}
if(held&&now>cool){const hit=orbs.find(o=>o!==held&&Math.hypot(o.x-held.x,o.y-held.y)<(o.r+held.r)*.6);if(hit&&hit!==held.last){held.last=hit;cool=now+500;meet(held,hit)}else if(!hit)held.last=null}
rings=rings.filter(g=>g.l>0);for(const g of rings){g.r+=9*dt;g.l-=.022*dt;x.globalAlpha=Math.max(g.l,0);x.strokeStyle=g.c;x.lineWidth=3+g.l*5;x.beginPath();x.arc(g.x,g.y,g.r,0,7);x.stroke()}x.globalAlpha=1;
requestAnimationFrame(tick)}
function showIntro(){intro.hidden=false;leaving=false;wrap.inert=true;wrap.classList.remove('enter');document.body.style.overflow='hidden';scrollTo({top:0,behavior:'instant'});$('#mixed').replaceChildren();fit();spawn();intro.getBoundingClientRect();intro.classList.remove('leave');if(!on){on=true;last=performance.now();requestAnimationFrame(tick)}}
$('#enter').onclick=()=>{if(leaving)return;leaving=true;held=null;play('whoosh');buzz(40);const six=G.picks.flat();
setTimeout(()=>{play('win');burst(W/2,H/2,six,60);intro.classList.add('leave');wrap.inert=false;wrap.classList.add('enter');document.body.style.overflow=''},calm?0:550);
setTimeout(()=>{intro.hidden=true;on=false},calm?50:1500);setTimeout(()=>wrap.classList.remove('enter'),2800)};
$('#replay').onclick=()=>{play('whoosh');showIntro()};
addEventListener('resize',()=>{if(on){fit();spawn()}});
showIntro()}
})();
