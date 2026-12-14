(() => {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const photo=$('.fullPhoto');
for(const part of ['shell','door','room']){
 const layer=photo.cloneNode(false);layer.alt='';layer.className='material '+part;
 photo.before(layer);
}
// Project the outlines onto the exact 960 × 542 coordinate plane of the installed booth.
const svg=$('#draft'), strokes=[];
function line(d,start,duration,width=1,fill='none'){
 const p=document.createElementNS(svg.namespaceURI,'path');
 for(const [key,value] of Object.entries({d,fill,stroke:'currentColor','stroke-width':width,'stroke-linejoin':'round'}))p.setAttribute(key,value);
 svg.append(p);const length=p.getTotalLength()+1;
 p.style.strokeDasharray=length;p.style.strokeDashoffset=length;
 p.style.fillOpacity=0;strokes.push({p,start,duration,length,fill,prev:-1});
}
// Perspective construction, matched to the installed booth in hero_A.
const pale='#dbe4ff',paper='#f1f4ff',blue='#2148ff';
function guide(d,t){
 line(d,t,850,.48);
 strokes.at(-1).p.setAttribute('stroke-opacity','.45');
}
guide('M51 558L907 436',20);
guide('M67 398L545 552',75);
guide('M76 21L831 135',120);
guide('M49 207L398 -7',160);
guide('M357 -6L351 543M600 -5L603 542',230);
guide('M246 39L241 496M173 477L859 405',280);
guide('M149 -21L768 100M533 451L803 493',320);
for(const [x,y] of [[241,454],[351,490],[602,466],[245,89],[356,19],[600,66]]){
 line('M'+(x-6)+' '+y+'h12m-6 -6v12',480,330,.78);
}
line('M241 454L352 490L602 466L486 440Z',410,700,1.25,pale);
line('M241 454L245 89L356 19L352 490Z',550,970,1.3,pale);
line('M245 89L248 91L356 23M315 45L311 477M280 69L276 465',940,690,.62);
line('M352 490L356 19L600 66L602 466L581 468L580 109L366 76L363 489Z',660,1060,1.25,paper);
line('M356 23L597 69L599 465M368 23L368 66M590 65L592 466M363 77L359 488',980,780,.74);
line('M363 489L366 76L580 109L581 468L570 462L570 115L370 83L368 487Z',1050,600,.86,pale);
line('M371 83L570 115V462L370 421Z',1100,610,.76,paper);
line('M536 110L536 444M485 437L570 452V462L485 446Z',1300,530,.8,pale);
line('M485 446L570 462L581 468L484 478Z',1380,430,.74);
line('M364 488L366 77L486 96L485 477Z',1170,820,1.25,'#b7c8ff');
for(let i=0;i<38;i++){
 const t=(i+1)/39;
 line('M'+(366+120*t)+' '+(78+t*19)+'L'+(364+121*t)+' '+(487-t*11),1530+i*14,410,.29);
}
line('M356 65L590 100L580 109L357 76Z',1230,560,1,blue);
line('M358 73L580 106M500 89L565 99',1660,420,1.6);
strokes.at(-1).p.setAttribute('stroke',paper);
line('M482 270L485 270V305L482 301Z M479 276H484 M479 297H484',1830,390,1,blue);
line('M583 235L591 236V257L583 256Z',1920,310,.85,blue);
line('M585 239H589V245H585Z M585 252H589',2130,200,.65,paper);
strokes.at(-1).p.setAttribute('stroke',paper);
for(let i=0;i<26;i++){
 const t=(i+1)/27;
 line('M'+(244-3*t)+' '+(92+t*360)+'L'+(355-4*t)+' '+(24+t*463),1450+20*i,480,.23);
 strokes.at(-1).p.setAttribute('stroke-opacity','.54');
}
line('M242 456L351 492L484 479',2010,490,1.4);
function ink(ms){
 for(const s of strokes){
   const f=Math.min(1,Math.max(0,(ms-s.start)/s.duration));
   if(f===s.prev)continue;
   s.prev=f;s.p.style.strokeDashoffset=s.length*(1-f)**2;
   if(s.fill!=='none')s.p.style.fillOpacity=Math.max(0,2*f-1);
 }
}
const gallery=$('.exhibit'),stage=$('.stage'),slides=all('.slide'),bars=all('.timeline i');
const durations=[4000,3500,2800,2800],play=$('#play');
let index=0,elapsed=0,running=!reduce.matches,visible=false,raf=0,previous=0;
function paint(){
 if(index===0)ink(reduce.matches?3000:elapsed);
 bars[index].style.setProperty('--fill',running?elapsed/durations[index]:1);
}
function choose(n){
 const old=index;
 index=(n+slides.length)%slides.length;elapsed=0;
 stage.classList.toggle('develop',old===0&&index===1);
 slides.forEach((s,i)=>{
   s.classList.toggle('active',i===index);
   s.setAttribute('aria-hidden',i!==index);
   bars[i].style.setProperty('--fill',i<index?1:0);
 });
 $('#sceneName').textContent=slides[index].dataset.name;
 $('#number').textContent=(index+1)+' of '+slides.length;
 if(index===0&&!running)elapsed=2650;
 paint();
}
function tick(now){
 elapsed+=Math.min(90,now-previous);previous=now;
 if(elapsed>=durations[index]){
   const next=slides[(index+1)%4].querySelector('img');
   if(!next||(next.complete&&next.naturalWidth))choose(index+1);else elapsed=durations[index];
 }
 paint();raf=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(raf);
 if(visible&&running&&!document.hidden){previous=performance.now();raf=requestAnimationFrame(tick)}
 stage.classList.toggle('paused',!running||!visible||document.hidden);
 play.title=running?'Pause':'Play';
 play.setAttribute('aria-label',play.title);
 play.querySelector('path').setAttribute('d',running?'M6 4H10V20H6ZM14 4H18V20H14Z':'M6 3L21 12L6 21Z');
}
function shift(d){running=false;choose(index+d);sync();stage.classList.remove('paused')}
$('#prev').onclick=()=>shift(-1);$('#next').onclick=()=>shift(1);
play.onclick=()=>{
 running=!running;
 if(running&&index===0&&elapsed>=2600)elapsed=0;
 sync();
};
gallery.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}
};
let touch;
stage.addEventListener('touchstart',e=>touch=e.touches[0],{passive:true});
stage.addEventListener('touchend',e=>{
 if(!touch)return;
 const p=e.changedTouches[0],dx=p.clientX-touch.clientX;
 if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(p.clientY-touch.clientY)*1.4){
   e.preventDefault();shift(dx>0?-1:1);
 }
 touch=null;
},{passive:false});
choose(0);sync();
new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.32;sync()},{threshold:[0,.32]}).observe(stage);
document.addEventListener('visibilitychange',sync);
reduce.addEventListener('change',()=>{running=!reduce.matches;choose(index);sync()});
$('#copyMail').onclick=async e=>{
 const b=e.currentTarget,a=b.previousElementSibling;
 try{await navigator.clipboard.writeText(a.textContent);b.textContent='Copied'}
 catch{const r=document.createRange();r.selectNodeContents(a);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Press Ctrl + C'}
 setTimeout(()=>b.textContent='Copy email',2200);
};
})();
