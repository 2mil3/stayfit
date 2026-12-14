(()=>{
 const host=document.querySelector('.unfold'),cv=host.querySelector('canvas'),ctx=cv.getContext('2d',{alpha:false});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const frames=[],first=55,last=344,CUT=258;
 let position=first,target=first,raf=0,previous=0,visible=false,active=0;
 let holdUntil=0,wasEnd=false;
 const queue=reduced?[344]:Array.from({length:last-first+1},(_,i)=>first+i);
 function pump(){
  while(active<6&&queue.length){
   const idx=queue.shift(),img=new Image();active++;
   img.src='assets/scene_solo/s'+String(idx).padStart(4,'0')+'.webp';
   img.decode().then(()=>{frames[idx]=img;schedule()}).catch(()=>{}).finally(()=>{active--;pump()});
  }
 }
 const clamp=x=>Math.max(0,Math.min(1,x));
 const stops=[[0,55],[.12,90],[.27,108],[.41,135],[.57,176],[.65,204],[.73,234],[.80,255],[.82,258],[.89,275],[.96,305],[1,344]];
 function measure(){
   const r=host.getBoundingClientRect();
   visible=r.top<innerHeight&&r.bottom>0;
   const span=Math.max(1,r.height-innerHeight*3.1);
   const p=clamp(-r.top/span);
   if(p>=.995){
     if(!wasEnd){wasEnd=true;holdUntil=performance.now()+650;}
   }else{
     wasEnd=false;holdUntil=0;
   }
   const i=stops.findIndex(([x],idx)=>idx>0&&x>=p);
   const [x,a]=stops[i-1],[y,b]=stops[i];
   target=reduced?344:a+(b-a)*(p-x)/(y-x);
   if(!visible||reduced)position=target;
   schedule();
 }
 // Absorb trailing wheel flicks right when arriving at the final coat-revealed scene
 addEventListener('wheel',e=>{
   if(e.deltaY<=0||reduced)return;
   const r=host.getBoundingClientRect();
   const span=Math.max(1,r.height-innerHeight*3.1);
   const p=-r.top/span;
   if(p>=.995&&r.bottom>innerHeight+20&&performance.now()<holdUntil){
     e.preventDefault();
   }
 },{passive:false});
 function schedule(){if(visible&&!raf)raf=requestAnimationFrame(render)}
 function render(t){
  raf=0;if(!visible)return;
  const dt=Math.min(40,t-previous||16);previous=t;
  const diff=target-position;
  const next=Math.abs(diff)<.02?target:position+Math.sign(diff)*Math.min(dt*.13,Math.abs(diff)*(1-Math.exp(-dt/115)));
  let lo=Math.floor(next),hi=Math.ceil(next);
  if(!frames[lo]||!frames[hi]){
    if(active||queue.length){
      queue.sort((a,b)=>Math.abs(a-next)-Math.abs(b-next));return;
    }
    while(lo>=first&&!frames[lo])lo--;
    while(hi<=last&&!frames[hi])hi++;
    if(!frames[lo]||!frames[hi])return;
  }
  position=next;
  // Crisp hard cut across exterior->interior transition (frame 257->258) without ghost blending
  if(lo<CUT&&hi>=CUT){
    const pick=position>=CUT-.5?hi:lo;
    ctx.drawImage(frames[pick],0,0,cv.width,cv.height);
  }else{
    ctx.drawImage(frames[lo],0,0,cv.width,cv.height);
    if(hi!==lo){ctx.globalAlpha=(position-lo)/(hi-lo);ctx.drawImage(frames[hi],0,0,cv.width,cv.height);ctx.globalAlpha=1}
  }
  host.style.setProperty('--progress',(position-first)/(last-first));
  if(position!==target)schedule();
 }
 const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){io.disconnect();pump()}},{rootMargin:'180% 0px'});
 io.observe(host);addEventListener('scroll',measure,{passive:true});addEventListener('resize',measure);measure();
})();
