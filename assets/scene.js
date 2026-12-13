/* Stay & Fit scroll scene: 345 pre-rendered frames scrubbed by scroll, live captions, state HUD, clickable stop point. */
(() => {
  const N = 345, LAST = N - 1, CUT = 258, STOP = 322;
  const PATH = i => 'assets/scene/s' + String(i).padStart(4, '0') + '.webp';
  const $ = id => document.getElementById(id);
  const track = $('track'), cv = $('cv'), ctx = cv.getContext('2d', { alpha: false });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // chapters: [first frame, last frame, number, big word, small line, extra class]
  const CH = [
    [0, 0, '', '', '', ''],
    [4, 38, '01', '찍으면', 'QR로 예약을 확인합니다', ''],
    [46, 96, '02', '열린다', '갈아입고 나가지 않는 피팅룸', ''],
    [104, 176, '03', '벽 너머', '교환함 하나로 손님 쪽과 직원 쪽이 이어집니다', ''],
    [186, 240, '04', '새 사이즈', '직원이 밀어 넣는 동안 손님 쪽 셔터는 잠겨 있습니다', ''],
    [250, 300, '05', '도착', '직원 쪽이 닫히고 잠기면 파란 불이 켜집니다', 'arrive'],
    [STOP, LAST, '06', '그대로 입는다', '눌러서 안을 살펴보세요', ''],
  ];
  const rail = $('rail');
  CH.slice(1).forEach((c, i) => {
    const b = document.createElement('button'); b.setAttribute('aria-label', c[2] + ' ' + c[3]);
    b.innerHTML = '<i></i>'; b.onclick = () => goto(c[0] + 6); rail.appendChild(b);
  });

  // ---- load: every 3rd frame first so scrubbing works early, then the rest
  const imgs = new Array(N); let loaded = 0;
  const load = i => new Promise(res => {
    if (imgs[i]) return res();
    const im = new Image(); im.decoding = 'async'; im.src = PATH(i);
    im.onload = im.onerror = () => { imgs[i] = im; loaded++; $('loadBar').style.setProperty('--p', loaded / N); res(); };
  });
  const order = [...Array(N).keys()].sort((a, b) => (a % 3 - b % 3) || a - b);
  (async () => {
    const first = order.slice(0, Math.ceil(N / 3));
    for (let i = 0; i < first.length; i += 8) await Promise.all(first.slice(i, i + 8).map(load));
    $('loader').classList.add('done'); resize(); draw(true);
    const rest = order.slice(first.length);
    for (let i = 0; i < rest.length; i += 6) await Promise.all(rest.slice(i, i + 6).map(load));
  })();

  // ---- canvas
  let cw = 0, ch = 0, dpr = 1;
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1); cw = cv.clientWidth; ch = cv.clientHeight;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); draw(true);
  }
  addEventListener('resize', resize);
  const nearest = f => { for (let d = 0; d < N; d++) { const a = imgs[Math.max(0, f - d)], b = imgs[Math.min(LAST, f + d)]; if (a && a.naturalWidth) return a; if (b && b.naturalWidth) return b; } };
  let shown = -1;
  function draw(force) {
    const f = Math.round(cur); if (f === shown && !force) return; shown = f;
    const im = nearest(f); if (!im) return;
    const portrait = cw < ch, s = (portrait ? Math.min : Math.max)(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.fillStyle = '#100d0b'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  }

  // ---- scroll -> frame (smoothed, so a flick still glides)
  let target = 0, cur = 0;
  const range = () => track.offsetHeight - innerHeight;
  const frameAt = y => Math.max(0, Math.min(LAST, (y - track.offsetTop) / range() * LAST));
  function goto(f) { scrollTo({ top: track.offsetTop + f / LAST * range(), behavior: reduce ? 'auto' : 'smooth' }); }
  addEventListener('scroll', () => { target = frameAt(scrollY); }, { passive: true });

  // ---- UI state
  const cap = $('cap'), capNo = $('capNo'), capBig = $('capBig'), capSm = $('capSm');
  let chap = -1;
  function setChapter(k) {
    if (k === chap) return; chap = k;
    const c = CH[k] || CH[0];
    cap.classList.remove('on', 'arrive');
    [...rail.children].forEach((b, i) => b.classList.toggle('on', i === k - 1));
    if (!c[3]) return;
    requestAnimationFrame(() => {
      capNo.textContent = c[2]; capSm.textContent = c[4];
      capBig.innerHTML = [...c[3]].map((ch_, i) => ch_ === ' ' ? ' ' : '<span style="--i:' + i + '">' + ch_ + '</span>').join('');
      if (c[5]) cap.classList.add(c[5]);
      void cap.offsetWidth; cap.classList.add('on');
    });
  }
  const sCust = $('sCust'), sStaff = $('sStaff'), hud = $('hud'), flash = $('flash'), photo = $('photo'), intro = $('intro');
  const set = (el, open) => { el.textContent = open ? '열림' : '닫힘'; el.classList.toggle('open', open); };
  const clamp = t => Math.max(0, Math.min(1, t));
  let lastF = 0;
  function ui(f) {
    let k = 0; CH.forEach((c, i) => { if (f >= c[0] && f <= c[1]) k = i; }); setChapter(k);
    intro.style.opacity = clamp(1 - f / 10);
    hud.classList.toggle('on', f >= 100 && f < STOP);
    set(sStaff, f >= 194 && f < 244); set(sCust, f >= 290);
    // the cut through the shutter
    flash.style.opacity = reduce ? 0 : Math.max(0, 1 - Math.abs(f - CUT) / 4) * .78;
    // stop point
    const p = clamp((f - 322) / 18); photo.style.opacity = p; photo.classList.toggle('on', p > .9);
    $('tip').hidden = p < .95 || cardOpen;
    sfx(lastF, f); lastF = f;
  }

  // ---- stop point: hotspots
  const INFO = {
    led: ['파란 도착 표시등', '직원 쪽 셔터가 닫히고 잠긴 뒤에만 켜집니다. 켜지면 손님 쪽 셔터를 열 수 있습니다.'],
    coat: ['도착한 옷', '요청한 사이즈가 옷걸이째 걸려 도착합니다. 입고 있던 옷은 그대로 두면 됩니다.'],
    rod: ['앞뒤로 이어진 걸이봉', '봉이 교환함을 앞뒤로 관통합니다. 직원은 반대편에서 옷걸이를 그대로 밀어 넣습니다.'],
  };
  const card = $('card'); let cardOpen = false, openKey = null;
  function open(k, btn) {
    openKey = k; cardOpen = true;
    document.querySelectorAll('.hot').forEach(h => h.setAttribute('aria-expanded', h === btn));
    $('cardT').textContent = INFO[k][0]; $('cardP').textContent = INFO[k][1];
    card.hidden = false; requestAnimationFrame(() => card.classList.add('on')); $('tip').hidden = true; $('cardX').focus({ preventScroll: true });
    tone(k === 'led' ? 880 : 520, .18);
  }
  function close() {
    cardOpen = false; card.classList.remove('on'); setTimeout(() => { if (!cardOpen) card.hidden = true; }, 350);
    document.querySelectorAll('.hot').forEach(h => h.setAttribute('aria-expanded', 'false'));
  }
  document.querySelectorAll('.hot').forEach(b => b.addEventListener('click', () => (cardOpen && openKey === b.dataset.k) ? close() : open(b.dataset.k, b)));
  $('cardX').onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape' && cardOpen) close(); });

  // ---- sound: tiny synth, off until the visitor asks for it
  let ac = null, on = false;
  const mute = $('mute');
  mute.onclick = () => {
    on = !on; mute.setAttribute('aria-pressed', String(!on)); mute.textContent = on ? '소리 켜짐' : '소리 꺼짐';
    mute.setAttribute('aria-label', on ? '효과음 끄기' : '효과음 켜기');
    if (on && !ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (on && ac.state === 'suspended') ac.resume();
  };
  function tone(f0, dur, type = 'sine', vol = .12) {
    if (!on || !ac) return; const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f0; g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  }
  function burst(dur, vol = .1, hp = 800) {
    if (!on || !ac) return; const n = ac.sampleRate * dur, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
    s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start();
  }
  const cross = (a, b, x) => (a < x && b >= x) || (a > x && b <= x);
  function sfx(a, b) {
    if (!on || Math.abs(a - b) > 30) return;
    if (cross(a, b, 8)) { tone(1320, .2); tone(1760, .3); }
    if (cross(a, b, 72)) tone(90, .3, 'sine', .3);
    if (cross(a, b, 96)) { tone(70, .6, 'sine', .35); burst(.5, .08, 400); }
    for (const x of [190, 195, 240, 246]) if (cross(a, b, x)) burst(.06, .12, 2500);
    if (cross(a, b, 253)) tone(80, .4, 'sine', .35);
    if (cross(a, b, 262)) { tone(880, .6); setTimeout(() => tone(1318, .7), 160); }
  }

  // ---- loop
  let raf; const tick = () => {
    cur += (target - cur) * (reduce ? 1 : .14); if (Math.abs(target - cur) < .02) cur = target;
    draw(); ui(Math.round(cur)); raf = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) tick(); });
  target = frameAt(scrollY); cur = target; tick();
})();
