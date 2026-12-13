(() => {
  const one = s => document.querySelector(s);
  const poster=one('.poster');
  if(poster) {
    const frame=one('.poster-frame'), follow=one('.poster-follow');
    const images=[...frame.querySelectorAll('img')];
    const label=one('.poster-label'),count=one('.poster-count');
    let current=0,start=null;
    function select(index){
      const next=(index+images.length)%images.length;
      if(next===current)return;
      current=next;
      images.forEach((img,i)=>{
        img.classList.toggle('current',i===current);
        img.setAttribute('aria-hidden',i!==current);
      });
      label.textContent=images[current].dataset.label;
      count.textContent=String(current+1).padStart(2,'0')+' / 04';
      poster.style.setProperty('--progress',(current+1)/images.length);
    }
    const clamp=(n,hi)=>Math.max(0,Math.min(hi,n));
    function track(e){
      if(e.pointerType==='touch')return;
      const r=frame.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const u=clamp(x/r.width,1),v=clamp(y/r.height,1);
      select(Math.min(images.length-1,Math.floor(u*images.length)));
      const dx=x+follow.offsetWidth+26<r.width?18:-follow.offsetWidth-18;
      follow.style.transform='translate3d('+(x+dx)+'px,'+clamp(y-20,r.height-follow.offsetHeight-6)+'px,0)';
      frame.style.setProperty('--ry',((u-.5)*2.1)+'deg');
      frame.style.setProperty('--rx',((.5-v)*1.6)+'deg');
      frame.classList.add('tracking');
    }
    function reset(){frame.classList.remove('tracking');select(0)}
    frame.addEventListener('pointerenter',track);
    frame.addEventListener('pointermove',track);
    frame.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')reset()});
    poster.addEventListener('blur',reset);
    poster.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();frame.classList.remove('tracking');
      select(current+(e.key==='ArrowLeft'?-1:1));
    });
    frame.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
    frame.addEventListener('touchend',e=>{
      if(!start)return;
      const p=e.changedTouches[0],dx=p.clientX-start.clientX;
      if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(p.clientY-start.clientY)*1.4){
        e.preventDefault();select(current+(dx<0?1:-1));
      }
      start=null;
    },{passive:false});
    one('#copyMail').onclick=async e=>{
      const b=e.currentTarget, address='mingyu5521@naver.com';
      try { await navigator.clipboard.writeText(address); b.textContent='복사 완료'; }
      catch { const r=document.createRange(); r.selectNodeContents(b.previousElementSibling); r.setEnd(b.previousElementSibling.firstChild,address.length); const selection=getSelection();selection.removeAllRanges();selection.addRange(r);b.textContent='선택한 주소 복사하기'; }
      setTimeout(()=>b.textContent='주소 복사',2400);
    };
  }
  if(!one('#menu'))return;
  const nav=one('#nav'),menu=one('#menu');
  function expand(v){menu.setAttribute('aria-expanded',v);nav.classList.toggle('expanded',v);menu.textContent=v?'닫기':'메뉴'}
  menu.onclick=()=>expand(!nav.classList.contains('expanded'));
  document.addEventListener('click',e=>{if(e.target!==menu)expand(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(nav.classList.contains('expanded')){expand(false);menu.focus()}
      const active=one('.spot[aria-expanded="true"]');
      if(active){active.click();active.focus()}
    }
  });
  const plan=one('#plan');
  const info=one('#planInfo');
  function updateInfo(){
    const active=plan.querySelector('[aria-expanded="true"]');
    info.replaceChildren();
    if(active){
      const el=document.getElementById(active.dataset.card);
      info.textContent=el.querySelector('h4').textContent+' · '+el.lastChild.textContent;
    } else info.textContent='번호를 눌러 옷이 오가는 길을 살펴보세요.';
  }
  new MutationObserver(updateInfo).observe(plan,{attributes:true,attributeFilter:['aria-expanded'],subtree:true});
  const compare=one('.pf-tabs');
  compare.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const buttons=[...compare.children];
    const next=buttons[(buttons.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length];
    next.click();next.focus();
  };
})();
