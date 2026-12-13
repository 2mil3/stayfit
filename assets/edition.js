(() => {
  const one = s => document.querySelector(s);
  if(one('.cover')) {
    const photos = [...document.querySelectorAll('.cover img')];
    const views = [...document.querySelectorAll('.views button')];
    const descriptions = ['사이즈를 바꿀 때도 방을 나갈 필요가 없는 피팅룸.', '거울에서 사이즈를 고르면 옆 교환함에 옷이 도착합니다.', '방과 직원 통로 사이, 옷만 오가는 양방향 교환함입니다.'];
    let current = 0, start;
    function show(i) {
      current = (i + views.length) % views.length;
      views.forEach((button,k) => {
        button.setAttribute('aria-pressed', k === current);
        photos[k].classList.toggle('active', k === current);photos[k].setAttribute('aria-hidden',k!==current);
      });
      one('#caption').textContent = descriptions[current];
    }
    show(0);
    views.forEach((button,k) => button.onclick = () => show(k));
    const cover = one('.cover');
    cover.addEventListener('touchstart', e => { start=e.touches[0]; }, {passive:true});
    cover.addEventListener('touchend', e => {
      if(!start) return;
      const p=e.changedTouches[0],dx=p.clientX-start.clientX;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(p.clientY-start.clientY)*1.4) {
        e.preventDefault(); show(current + (dx<0 ? 1 : -1));
      }
      start=null;
    });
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
