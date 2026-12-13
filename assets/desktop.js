(() => {
  if (innerWidth < 961) return;
  const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const make = (tag, cls, text='') => Object.assign(document.createElement(tag),{className:cls,textContent:text});
  function button(label, fn, title=label) {
    const b=make('button','desk-btn',label);
    b.type='button'; b.title=title; b.setAttribute('aria-label',title); b.onclick=fn;
    return b;
  }
  const two=i=>String(i).padStart(2,'0');
  const cover=$('.cover');
  const destinations=all('#nav ul a[href^="#"]').map(a=>[document.querySelector(a.hash),a.textContent]).filter(([el])=>el);
  destinations.unshift([$('#top'),'첫 화면']);
  const menu=make('dialog','desk-jump');
  menu.setAttribute('aria-label','빠른 이동');
  const heading=make('div','desk-tools');
  heading.append(make('strong','','빠른 이동'),button('닫기 ×',()=>menu.close()));
  menu.append(heading);
  const move=i=>{
    if(menu.open) menu.close();
    const el=destinations[i][0];
    el.tabIndex=-1;el.focus({preventScroll:true});
    el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  destinations.forEach(([,name],i)=>{
    const b=button(name,()=>move(i));b.prepend(make('kbd','',String(i)));menu.append(b);
  });
  menu.append(make('p','','?  빠른 이동　·　J / K  다음 / 이전 섹션　·　Esc  닫기'));
  document.body.append(menu);
  const help=button('?',()=>menu.showModal(),'빠른 이동 및 단축키 (?)');help.classList.add('desk-help');
  const item=make('li','');item.append(help);$('#nav ul').append(item);
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||e.target.closest('input,textarea,select,video,[contenteditable=true]')||$('dialog[open]:not(.desk-jump),.sim-app.full')||document.fullscreenElement)return;
    if(e.key==='?'){e.preventDefault();menu.open?menu.close():menu.showModal();return}
    if(menu.open){
      if(/^\d$/.test(e.key)&&destinations[+e.key]){e.preventDefault();move(+e.key)}
      return;
    }
    if(!['j','k'].includes(e.key.toLowerCase()))return;
    const forward=e.key.toLowerCase()==='j';
    const coords=destinations.map(([el])=>el.getBoundingClientRect().top);
    const next=forward?coords.findIndex(y=>y>110):coords.findLastIndex(y=>y<35);
    if(next>=0){e.preventDefault();move(next)}
  });
  const slides=cover ? all('.cover img').map((im,i)=>[im.src,all('.views button')[i].textContent,im.alt])
    : all('.detail').map(el=>[el.querySelector('img').src,el.querySelector('h3').textContent,el.querySelector('p').textContent]);
  if(cover) slides.push(['assets/process.webp','설계 과정','Rhino에서 본 부스 입구와 실내 구조']);
  const viewer=make('dialog','desk-view');
  viewer.setAttribute('aria-label','프로젝트 사진 확대');
  const top=make('div','desk-tools'), stage=make('div','desk-stage'), pic=make('img','desk-pic'), caption=make('div','desk-caption');
  const label=make('strong',''), scale=make('span',''),strip=make('div','desk-strip');
  let which=0,level=1,x=0,y=0,grab;
  function paint(){
    const mx=Math.max(0,(pic.offsetWidth*level-stage.clientWidth)/2),my=Math.max(0,(pic.offsetHeight*level-stage.clientHeight)/2);
    x=Math.min(mx,Math.max(-mx,x));y=Math.min(my,Math.max(-my,y));
    pic.style.transform='translate('+x+'px,'+y+'px) scale('+level+')';
    scale.textContent=Math.round(level*100)+'%';
    stage.style.cursor=level>1?'grab':'zoom-in';
  }
  function zoom(to,cx=0,cy=0){
    const n=Math.min(3,Math.max(1,to));
    x=cx+(x-cx)*n/level;y=cy+(y-cy)*n/level;level=n;paint();
  }
  function show(i){
    which=(i+slides.length)%slides.length;
    const [src,title,note]=slides[which];
    label.textContent=two(which+1)+' / '+two(slides.length)+'　'+title;
    caption.textContent=note;pic.src=src;pic.alt=title;
    [...strip.children].forEach((b,k)=>b.setAttribute('aria-pressed',which===k));
    x=y=0;level=1;paint();
  }
  function open(i){viewer.showModal();show(i)}
  top.append(label,button('−',()=>zoom(level-.25),'축소'),scale,button('+',()=>zoom(level+.25),'확대'),button('원래 크기',()=>zoom(1)),button('닫기 ×',()=>viewer.close()));
  pic.draggable=false;pic.onload=paint;stage.append(pic);
  slides.forEach((s,i)=>strip.append(button(s[1],()=>show(i))));
  const bottom=make('div','desk-tools');
  bottom.append(button('←',()=>show(which-1),'이전 사진'),strip,button('→',()=>show(which+1),'다음 사진'),make('span','desk-tip','휠로 확대 · 드래그로 이동'));
  viewer.append(top,stage,caption,bottom);document.body.append(viewer);
  viewer.onkeydown=e=>{
    const keys={ArrowLeft:()=>show(which-1),ArrowRight:()=>show(which+1),'+':()=>zoom(level+.25),'=':()=>zoom(level+.25),'-':()=>zoom(level-.25),'0':()=>zoom(1)};
    if(!e.ctrlKey&&!e.metaKey&&Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
  };
  function zoomHere(e,n){
    const r=stage.getBoundingClientRect();zoom(n,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  }
  stage.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();zoomHere(e,level-Math.sign(e.deltaY)*.2)},{passive:false});
  stage.onpointerdown=e=>{
    if(e.button)return;
    stage.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,x,y];
  };
  stage.onpointermove=e=>{if(grab){x=grab[2]+e.clientX-grab[0];y=grab[3]+e.clientY-grab[1];paint()}};
  stage.onpointerup=e=>{
    if(grab&&Math.hypot(e.clientX-grab[0],e.clientY-grab[1])<5)zoomHere(e,level===1?2:1);
    grab=null;
  };
  stage.onpointercancel=()=>grab=null;viewer.onclose=()=>grab=null;
  addEventListener('resize',()=>{if(viewer.open)paint()});
  if(cover){
    const tabs=all('.views button'), current=()=>tabs.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    const choose=i=>tabs[(i+tabs.length)%tabs.length].click();
    const fig=cover.parentNode;fig.classList.add('desk-gallery');
    const bar=make('div','desk-overlay');
    bar.append(button('←',()=>choose(current()-1),'이전 사진'),button('→',()=>choose(current()+1),'다음 사진'),button('확대 ↗',()=>open(current())));
    fig.append(bar);
    const process=button('설계도 보기 ↗',()=>open(3));process.classList.add('desk-process');$('.views').append(process);
    $('.feature').onkeydown=e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();choose(current()+(e.key==='ArrowLeft'?-1:1));
        if(tabs.includes(e.target))tabs[current()].focus();
      }
    };
    let start,skip=false;
    cover.ondragstart=e=>e.preventDefault();
    cover.onpointerdown=e=>{if(!e.button){skip=false;start=e.clientX;cover.setPointerCapture(e.pointerId)}};
    cover.onpointerup=e=>{
      if(start!=null&&Math.abs(e.clientX-start)>36){skip=true;choose(current()+(e.clientX<start?1:-1))}
      start=null;
    };
    cover.onpointercancel=()=>start=null;
    cover.onclick=e=>{if(skip&&e.detail)e.preventDefault();skip=false};
    return;
  }
  all('.detail figure').forEach((fig,i)=>{
    const b=button('↗',()=>open(i),slides[i][1]+' 확대');b.classList.add('desk-detail');fig.append(b);
  });
  // The plan and the exploded view share one frame position.
  const fig=$('.structure .sf-fig'),jump=fig.querySelector('a'),img=jump.querySelector('img');
  const rail=make('input','desk-rail'), controls=make('div','desk-controls'),status=make('span','');
  const stepNames=['예약 확인','입장','부스 구조','직원 통로','도착 표시','옷 꺼내기'];
  const path=i=>'assets/scene/s'+String(i).padStart(4,'0')+'.webp';
  jump.replaceWith(img);img.draggable=false;img.classList.add('desk-scene');
  Object.assign(rail,{type:'range',min:0,max:344,value:135});
  rail.setAttribute('aria-label','부스 작동 과정');
  let timer,drag;
  function frame(i){
    rail.value=Math.round(i);
    const k=+rail.value, text=stepNames[[42,100,181,245,311,345].findIndex(end=>k<end)];
    img.src=path(k);img.alt='부스 작동 과정 · '+text;
    rail.setAttribute('aria-valuetext',text);status.textContent=text;
  }
  function stop(){clearInterval(timer);timer=null;play.textContent='▶ 재생'}
  const play=button('▶ 재생',()=>{
    if(timer){stop();return}
    frame(0);play.textContent='Ⅱ 정지';
    timer=setInterval(()=>{frame(+rail.value+1);if(+rail.value>=344)stop()},50);
  },'처음부터 재생 또는 정지');
  controls.append(play,rail,status);fig.insertBefore(controls,fig.querySelector('figcaption'));
  fig.querySelector('figcaption a').textContent='전체 장면 보기 ↗';fig.querySelector('figcaption').prepend('좌우로 드래그해 보세요　·　');
  status.textContent='부스 구조';img.title='좌우로 드래그해 부스를 살펴보세요';
  rail.oninput=()=>{stop();frame(rail.value)};
  const seek=e=>{const r=img.getBoundingClientRect();frame((e.clientX-r.left)/r.width*344)};
  img.onpointerdown=e=>{if(e.button)return;stop();drag=true;img.setPointerCapture(e.pointerId);seek(e)};
  img.onpointermove=e=>{if(drag)seek(e)};
  img.onlostpointercapture=()=>drag=false;
  const spots=all('#plan .spot');
  spots.forEach((b,i)=>{
    b.addEventListener('click',()=>{stop();frame(b.getAttribute('aria-expanded')==='true'?[11,84,323,210][i]:135)});
    b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const next=spots[(i+(e.key==='ArrowRight'?1:3))%4];next.focus();next.click();
    }};
  });
  new IntersectionObserver(([e])=>{if(!e.isIntersecting)stop()}).observe(fig);
  const movie=$('#watch video'),chapters=make('div','desk-chapters');
  const cuts=[[0,'예약'],[8,'입장 QR'],[12,'문 열기'],[14,'사이즈 요청'],[20,'옷 맡기기'],[26,'직원 교환'],[38,'새 옷 받기'],[44,'결제'],[48,'수령']];
  cuts.forEach(([t,title])=>{
    const b=button(title,()=>{movie.preload='auto';movie.currentTime=t;movie.play().catch(()=>{})});
    b.prepend(make('small','','00:'+two(t)));chapters.append(b);
  });
  movie.closest('.video-frame').after(chapters);
  function mark(){
    [...chapters.children].forEach((b,i)=>b.setAttribute('aria-current',movie.currentTime>=cuts[i][0]&&movie.currentTime<(cuts[i+1]?.[0]??Infinity)));
  }
  movie.addEventListener('timeupdate',mark);mark();
  const range=$('#pf input'), presets=make('div','desk-presets');
  range.addEventListener('input',()=>{
    $('.pf-tag.l').style.visibility=range.value<17?'hidden':'visible';
    $('.pf-tag.r').style.visibility=range.value>83?'hidden':'visible';
    $('#pf').classList.toggle('desk-end',+range.value===100||+range.value===0);
  });
  function set(v){range.value=v;range.dispatchEvent(new Event('input',{bubbles:true}))}
  for(const [s,v] of [['모델만',100],['반씩',50],['재질만',0]])presets.append(button(s,()=>set(v)));
  const row=make('div','desk-compare'),tabs=$('.pf-tabs');tabs.before(row);row.append(tabs,presets);
  const flick=button('누르고 비교',()=>{},'누르는 동안 모델과 재질을 번갈아 확인');
  let saved;
  function hold(){if(saved==null){saved=+range.value;set(saved>=50?0:100)}}
  function release(){if(saved!=null){set(saved);saved=null}}
  flick.onpointerdown=e=>{if(!e.button){flick.setPointerCapture(e.pointerId);hold()}};
  flick.onlostpointercapture=release;flick.onblur=release;
  flick.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();hold()}};
  flick.onkeyup=release;presets.append(flick);
})();
