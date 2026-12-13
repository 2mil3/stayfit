// 체험 시뮬레이터 핫스팟(설명 점)
// simulator.js 의 #stage CustomEvent("sim:callouts", { detail: { step, key } }) 를 받아
// 설명하려는 요소 위에 그라데이션 점을 띄운다. 점을 누르면 설명 카드가 열리고,
// 그 요소로 할 수 있는 행동(예: 태그 대기)이 있으면 카드 안에 화살표 버튼으로 나온다.
// 행동 버튼의 원본은 #pActions 에 있고(data-spot 으로 점과 연결), 카드의 버튼은 그것을 대신 눌러 준다.
// 점이 화면 밖으로 잘려 나가면 원래 버튼(#pActions)이 다시 보인다.
(() => {
  const SPOTS = {
    "0:a": [
      { id: "pad", x: 0.58, y: 0.85, t: "태그 인식 패드", d: "입어 볼 옷의 태그를 대면 목록에 담겨요" },
      { id: "kiosk", x: 0.555, y: 0.24, t: "예약 키오스크", d: "옷 확인 → 사이즈 → 예약. 줄 대신 번호를 받아요" },
    ],
    "0:b": [
      { id: "booked", x: 0.555, y: 0.36, t: "예약 접수", d: "방이 준비되면 앱으로 알려 줘요" },
    ],
    "1:a": [
      { id: "wait", x: 0.605, y: 0.40, t: "대기 화면", d: "매장을 둘러보는 동안 순서를 기다려요" },
    ],
    "1:b": [
      { id: "entry", x: 0.605, y: 0.42, t: "입장 알림", d: "방 번호 A2와 입장 QR이 와요" },
    ],
    "2:start": [
      { id: "reader", x: 0.62, y: 0.27, t: "QR 리더기", d: "입장 QR을 대면 예약한 방의 문이 열려요" },
    ],
    "2:end": [
      { id: "door", x: 0.47, y: 0.55, t: "문 열림", d: "초록불이 켜지면 들어가요 · 결제까지 이 방 안에서" },
    ],
    "3:start": [
      { id: "mirror", x: 0.47, y: 0.60, t: "스마트 거울", d: "입은 옷을 인식해요. 작으면 여기서 다른 사이즈를 요청해요" },
    ],
    "3:end": [
      { id: "mirror-done", x: 0.47, y: 0.60, t: "사이즈 요청 완료", d: "직원이 통로 쪽에서 교환함에 L을 넣어요" },
    ],
    "4:hang": [
      { id: "hang", x: 0.57, y: 0.21, t: "교환함", d: "입어 본 옷을 걸고 문을 닫아요" },
    ],
    "4:cab": [
      { id: "staff", x: 0.18, y: 0.38, t: "직원 쪽 셔터", d: "열려 있는 동안 피팅룸 쪽 셔터은 잠겨요" },
      { id: "lamp", x: 0.73, y: 0.10, t: "도착등", d: "옷이 오면 파랗게 켜져요" },
      { id: "guest", x: 0.74, y: 0.36, t: "피팅룸 쪽 셔터", d: "반대쪽이 닫히고 잠겨야 열려요" },
    ],
    "4:cab-closed": [
      { id: "lamp", x: 0.67, y: 0.09, t: "도착등 켜짐", d: "새 사이즈가 도착했어요" },
      { id: "guest", x: 0.70, y: 0.36, t: "피팅룸 쪽 셔터", d: "이제 열 수 있어요" },
    ],
    "5:start": [
      { id: "terminal", x: 0.17, y: 0.81, t: "결제 단말", d: "계산대 줄 없이 방 안에서 바로 결제해요" },
    ],
    "6:start": [
      { id: "screen", x: 0.292, y: 0.33, t: "수령 카운터", d: "준비된 주문 번호가 떠요. 수령 QR을 보여 주세요" },
      { id: "bag", x: 0.64, y: 0.56, t: "포장된 새 상품", d: "입어 본 옷은 방에 두고 새 상품만 들고 나가요" },
    ],
  };

  // 설명 카드가 가리면 안 되는 중요한 부분(그림 속 화면·사람·손·글씨). 원본 이미지 기준 [x1, y1, x2, y2] 비율
  const KEEP = {
    "0:a": [[0.52, 0.06, 0.79, 0.95]],
    "0:b": [[0.52, 0.06, 0.79, 0.95]],
    "1:a": [[0.43, 0.22, 0.65, 0.75]],
    "1:b": [[0.43, 0.22, 0.65, 0.75]],
    "2:start": [[0.59, 0.24, 0.66, 0.48], [0.64, 0.26, 1.0, 0.86]],
    "2:end": [[0.59, 0.24, 0.80, 0.60]],
    "3:start": [[0.33, 0.18, 0.60, 0.53]],
    "3:end": [[0.33, 0.18, 0.60, 0.53]],
    "4:hang": [[0.41, 0.30, 0.66, 0.92], [0.62, 0.35, 1.0, 0.90]],
    "4:cab": [[0, 0, 1, 1]],
    "4:cab-closed": [[0, 0, 1, 1]],
    "5:start": [[0.33, 0.17, 0.60, 0.42], [0.08, 0.69, 0.40, 0.95]],
    "6:start": [[0.14, 0.10, 0.30, 0.55], [0.45, 0.14, 0.78, 0.92], [0.62, 0.26, 1.0, 0.58]],
  };

  // 미디어 원본 크기 기본값 (로드 전 0일 때 사용)
  const FALLBACK_SIZE = {
    "4:cab": [496, 900],
    "4:cab-closed": [496, 900],
  };
  const fallbackFor = (id) => FALLBACK_SIZE[id] || (/^(0|1|6):/.test(id) ? [1600, 904] : [1280, 720]);

  const SHOW_DELAY = 300;
  const CARD_GAP = 26;
  const SAFE = 16;

  const stage = document.getElementById("stage");
  const pActions = document.getElementById("pActions");
  if (!stage) return;
  const app = stage.closest(".sim-app") || stage;

  const root = document.createElement("div");
  root.className = "callouts";
  const anchorEl = document.getElementById("viewTag");
  if (anchorEl && anchorEl.parentNode === stage) stage.insertBefore(root, anchorEl);
  else stage.appendChild(root);

  let currentId = null, currentStep = null, currentKey = null;
  let drawTimer = 0;
  let visibleIds = new Set();
  let openId = null;
  const dots = new Map(); // spot id -> { el, item, px, py }
  let card = null;
  let keepRects = []; // 화면 좌표로 바꾼 KEEP
  const DOT_R = 22;

  // 스테이지 위에 떠 있는 글씨·버튼(단계 표시, 안내 문구, 토스트 등) 영역
  const uiRects = () => {
    const sr = stage.getBoundingClientRect();
    const els = app.querySelectorAll(".stepper, .panel .k, .panel h3, .panel .hint, .panel .toast.show, .panel .status:not([hidden]), .next-row, .view-tag, .view-toggle:not([hidden]), .fs-toggle, .cab-labels");
    const out = [];
    els.forEach((el) => {
      if (el.closest(".callouts")) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden") return;
      const x1 = r.left - sr.left, y1 = r.top - sr.top, x2 = x1 + r.width, y2 = y1 + r.height;
      if (x2 < 0 || y2 < 0 || x1 > sr.width || y1 > sr.height) return; // 스테이지 밖(아래 패널 등)
      out.push([x1, y1, x2, y2]);
    });
    return out;
  };
  const overlapArea = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

  // 점이 글씨·버튼과 겹치면 가장 가까운 빈자리로 살짝 옮긴다
  const nudgeDot = (px, py, rects, W, H) => {
    const pad = 8;
    for (let k = 0; k < 4; k++) {
      const hit = rects.find((r) => px + DOT_R + pad > r[0] && px - DOT_R - pad < r[2] && py + DOT_R + pad > r[1] && py - DOT_R - pad < r[3]);
      if (!hit) break;
      const c = [
        [hit[0] - DOT_R - pad, py], [hit[2] + DOT_R + pad, py],
        [px, hit[1] - DOT_R - pad], [px, hit[3] + DOT_R + pad],
      ].filter(([x, y]) => x > DOT_R && x < W - DOT_R && y > DOT_R && y < H - DOT_R);
      if (!c.length) break;
      c.sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py));
      [px, py] = c[0];
    }
    return [px, py];
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const getMediaEl = (step, key) => {
    if (step === 4 && key === "cab") return document.querySelector('#cabView img[data-s="staff"]');
    if (step === 4 && key === "cab-closed") return document.querySelector('#cabView img[data-s="closed"]');
    const sc = stage.querySelector(`.scene[data-step="${step}"]`);
    if (!sc) return null;
    if (key === "a" || key === "b") return sc.querySelector(`img[data-v="${key}"]`);
    if (step === 4 && key === "hang") return sc.querySelector('video[data-v="hang"]');
    if (step === 6) return sc.querySelector("img.pov");
    return sc.querySelector("video") || sc.querySelector("img.pov");
  };

  const mediaSize = (el, id) => {
    let w = 0, h = 0;
    if (el) { w = el.tagName === "VIDEO" ? el.videoWidth : el.naturalWidth; h = el.tagName === "VIDEO" ? el.videoHeight : el.naturalHeight; }
    if (!w || !h) [w, h] = fallbackFor(id);
    return { w, h };
  };

  // 지금 쓸 수 있는(비활성 아닌) 원본 행동 버튼
  const liveButtons = (spotId) => pActions
    ? [...pActions.querySelectorAll("button")].filter((b) => !b.disabled && (!spotId || b.dataset.spot === spotId))
    : [];

  // 행동은 장면 아래 버튼(#pActions)이 맡는다. 점은 설명 전용이고,
  // 지금 행동과 관련된 요소의 점만 빨갛게 표시해 "어디를 하는 건지" 알려 준다.
  const updateHost = () => {
    dots.forEach((d, id) => d.el.classList.toggle("act", liveButtons(id).length > 0));
  };

  const closeCard = () => {
    openId = null;
    if (card) { card.remove(); card = null; }
    dots.forEach((d) => d.el.classList.remove("open"));
  };

  const placeCard = () => {
    const d = openId && dots.get(openId);
    if (!d || !card) return;
    const W = stage.clientWidth, H = stage.clientHeight;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const ui = uiRects();
    // 피할 것: 그림 속 중요한 부분(KEEP) + 떠 있는 글씨·버튼 + 다른 점
    const avoid = [
      ...keepRects.map((r) => ({ r, w: 5 })),
      ...ui.map((r) => ({ r: [r[0] - 8, r[1] - 8, r[2] + 8, r[3] + 8], w: 8 })),
      ...[...dots.values()].map((o) => ({ r: [o.px - DOT_R, o.py - DOT_R, o.px + DOT_R, o.py + DOT_R], w: 8 })),
    ];
    // 후보: 점의 오른쪽·왼쪽·위·아래, 그리고 중요한 부분의 바깥 가장자리
    const xs = [d.px + CARD_GAP, d.px - CARD_GAP - cw, d.px - cw / 2];
    const ys = [d.py - ch / 2, d.py - CARD_GAP - ch, d.py + CARD_GAP, d.py - ch + 30, d.py - 30];
    keepRects.forEach((r) => { xs.push(r[2] + 14, r[0] - 14 - cw); ys.push(r[1] - 14 - ch, r[3] + 14); });
    ui.forEach((r) => { ys.push(r[1] - 16 - ch); });
    let best = null;
    for (const x0 of xs) for (const y0 of ys) {
      const x = clamp(x0, SAFE, Math.max(SAFE, W - SAFE - cw));
      const y = clamp(y0, SAFE, Math.max(SAFE, H - SAFE - ch));
      const box = [x, y, x + cw, y + ch];
      if (box[0] <= d.px + DOT_R && box[2] >= d.px - DOT_R && box[1] <= d.py + DOT_R && box[3] >= d.py - DOT_R) continue; // 자기 점을 덮지 않게
      const cover = avoid.reduce((a, o) => a + overlapArea(box, o.r) * o.w, 0);
      const cx = x + cw / 2, cy = y + ch / 2;
      const score = cover + Math.hypot(cx - d.px, cy - d.py) * 120; // 덜 가리는 곳 우선, 비슷하면 점에 가까운 곳
      if (!best || score < best.score) best = { x, y, score };
    }
    if (!best) best = { x: clamp(d.px + CARD_GAP, SAFE, W - SAFE - cw), y: clamp(d.py - ch / 2, SAFE, H - SAFE - ch) };
    card.style.setProperty("--x", `${best.x.toFixed(1)}px`);
    card.style.setProperty("--y", `${best.y.toFixed(1)}px`);
    card.classList.toggle("from-left", best.x + cw / 2 < d.px);
  };

  const openCard = (id) => {
    const d = dots.get(id);
    if (!d) return;
    closeCard();
    openId = id;
    d.el.classList.add("open");
    card = document.createElement("div");
    card.className = "hs-card";
    card.setAttribute("role", "note");
    card.setAttribute("aria-label", d.item.t);
    const t = document.createElement("div"); t.className = "hs-t"; t.textContent = d.item.t;
    const p = document.createElement("div"); p.className = "hs-d"; p.textContent = d.item.d;
    card.append(t, p);
    root.appendChild(card);
    placeCard();
    requestAnimationFrame(() => card && card.classList.add("show"));
  };

  const wipe = () => {
    closeCard();
    root.innerHTML = "";
    dots.clear();
    visibleIds = new Set();
    root.classList.remove("co-show");
  };

  const render = (step, key, keepOpen) => {
    const id = `${step}:${key}`;
    const items = SPOTS[id];
    const W = stage.clientWidth, H = stage.clientHeight;
    const reopen = keepOpen ? openId : null;
    wipe();
    if (!items || !items.length || W <= 0 || H <= 0) { updateHost(); return; }
    const el = getMediaEl(step, key);
    if (!el) { updateHost(); return; }
    const isVideo = el.tagName === "VIDEO";
    if ((isVideo && !el.videoWidth) || (!isVideo && !el.naturalWidth)) {
      el.addEventListener(isVideo ? "loadedmetadata" : "load", () => { if (currentId === id) render(step, key, true); }, { once: true });
    }
    const { w, h } = mediaSize(el, id);
    const fit = getComputedStyle(el).objectFit || "cover";
    const s = fit === "contain" ? Math.min(W / w, H / h) : Math.max(W / w, H / h);
    const ox = (W - w * s) / 2, oy = (H - h * s) / 2;
    keepRects = (KEEP[id] || []).map(([a, b, c, e]) => [ox + a * w * s, oy + b * h * s, ox + c * w * s, oy + e * h * s]);
    const ui = uiRects();

    items.forEach((item, i) => {
      let px = ox + item.x * w * s, py = oy + item.y * h * s;
      if (px < 10 || px > W - 10 || py < 10 || py > H - 10) return;
      [px, py] = nudgeDot(px, py, ui, W, H);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hs-dot";
      b.setAttribute("aria-label", `${item.t} 설명 보기`);
      b.style.setProperty("--x", `${px.toFixed(1)}px`);
      b.style.setProperty("--y", `${py.toFixed(1)}px`);
      b.style.setProperty("--delay", `${i * 120}ms`);
      b.addEventListener("click", (e) => { e.stopPropagation(); openId === item.id ? closeCard() : openCard(item.id); });
      root.appendChild(b);
      dots.set(item.id, { el: b, item, px, py });
      visibleIds.add(item.id);
    });
    updateHost();
    requestAnimationFrame(() => root.classList.add("co-show"));
    if (reopen && dots.has(reopen)) openCard(reopen);
  };

  stage.addEventListener("sim:callouts", (ev) => {
    const { step, key } = ev.detail || {};
    const nextId = key ? `${step}:${key}` : null;
    if (nextId === currentId) return;
    currentId = nextId; currentStep = step; currentKey = key;
    clearTimeout(drawTimer);
    wipe();
    updateHost();
    if (!nextId || !SPOTS[nextId]) return;
    drawTimer = setTimeout(() => { if (currentId === nextId) render(step, key, false); }, SHOW_DELAY);
  });

  // 카드 밖을 누르면 닫기
  stage.addEventListener("click", (e) => { if (card && !card.contains(e.target)) closeCard(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && card) closeCard(); });

  // 행동 버튼이 생기거나 바뀌면 점 상태와 아래 버튼 표시를 다시 맞춘다
  if (pActions && typeof MutationObserver !== "undefined") {
    new MutationObserver(updateHost).observe(pActions, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
  }

  const relayout = () => { if (currentId && SPOTS[currentId] && root.childElementCount) render(currentStep, currentKey, true); };
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(relayout).observe(stage);
  window.addEventListener("resize", relayout, { passive: true });
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => setTimeout(relayout, 60)));
})();
