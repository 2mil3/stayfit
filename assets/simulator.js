// "피팅룸 사용해 보기" — 손님 시점(1인칭) 7단계 클릭 시뮬레이터 (교환함 인터록 포함)
// 행동 버튼을 누르면 장면이 바뀌거나 그 구간 영상이 재생되고, 끝나면 다음 단계가 열린다.
(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"); if (!stage) return;
  const scenes = [...stage.querySelectorAll(".scene")];
  const stepper = $("stepper"), pK = $("pK"), pTitle = $("pTitle"), pDesc = $("pDesc");
  const pHint = $("pHint"), pActions = $("pActions"), toastEl = $("toast"), nextBtn = $("next"), prevBtn = $("prev");
  const cabStatus = $("cabStatus"), outside = $("outside"), viewToggle = $("viewToggle"), viewTag = $("viewTag");
  const done = new Set();
  let cur = 0;
  let token = 0; // 단계가 바뀌면 이전 단계의 재생 완료 콜백을 무시

  const scene = () => scenes[cur];
  const toast = (msg, kind = "ok") => { toastEl.className = "toast show " + kind; toastEl.textContent = msg; };
  const hint = (t, ok = false) => { pHint.textContent = t; pHint.classList.toggle("done", ok); };
  // 단계를 마치면 다음 단계 화살표가 열린다 (점을 눌러 설명을 더 볼 수 있게 자동으로 넘기지 않음)
  const complete = () => {
    done.add(cur); nextBtn.disabled = false; renderStepper();
    if (cur === steps.length - 1) { hint("체험 끝 · 처음부터 다시 해 볼 수 있어요", true); return; }
    hint("완료 · 오른쪽 아래 화살표로 다음 단계로 가요", true);
  };
  // spot: 이 행동과 관련된 화면 속 점(callouts.js SPOTS의 id). 그 점이 빨갛게 표시된다
  const btn = (label, cls, fn, spot) => {
    const b = document.createElement("button"); b.className = "btn " + (cls || ""); b.textContent = label;
    if (spot) b.dataset.spot = spot;
    b.addEventListener("click", () => fn(b)); pActions.appendChild(b); return b;
  };
  const shake = (b) => { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); };

  // 설명 선(callouts.js)에 지금 보이는 화면을 알린다. key: 레이어 이름(a, b, hang, cab …) / start·end(영상 처음·끝) / null(지우기)
  const emit = (key) => stage.dispatchEvent(new CustomEvent("sim:callouts", { detail: { step: cur, key } }));

  // 장면 안의 레이어 전환 (data-v)
  const show = (v) => { scene().querySelectorAll(".pov").forEach((el) => el.classList.toggle("on", el.dataset.v === v)); emit(v); };
  const tag = (t) => { viewTag.textContent = t; };

  // 영상 구간 재생: 끝나면 마지막 프레임에서 멈추고 onEnd 호출
  const play = (video, onEnd) => {
    const my = token;
    video.preload = "auto"; video.currentTime = 0; emit(null);
    video.onended = () => { if (my === token) { emit("end"); onEnd && onEnd(); } };
    const p = video.play();
    if (p && p.catch) p.catch(() => { if (my === token) onEnd && onEnd(); }); // 재생이 막히면 바로 다음으로
  };
  const resetVideos = () => scenes.forEach((sc) => sc.querySelectorAll("video").forEach((v) => {
    v.onended = null; v.pause(); if (v.readyState) v.currentTime = 0;
  }));
  const clip = (sel = "video") => scene().querySelector(sel);

  // 밖에서 보기(3인칭) 전환
  const setOutside = (on) => {
    stage.classList.toggle("out", on);
    viewToggle.setAttribute("aria-pressed", on);
    viewToggle.textContent = on ? "손님 시점으로" : "밖에서 보기";
    tag(on ? "밖에서 본 모습" : "손님 시점");
  };
  viewToggle.addEventListener("click", () => setOutside(!stage.classList.contains("out")));

  // 교환함 상태
  const cab = { staff: "open", guest: "closed", lamp: false };
  const showCab = (s) => { $("cabView").querySelectorAll("img").forEach((im) => im.classList.toggle("on", im.dataset.s === s)); emit(s === "staff" ? "cab" : "cab-closed"); };
  const renderCab = () => {
    $("stStaff").innerHTML = `직원 쪽 셔터<b>${cab.staff === "open" ? "열림" : "닫힘 · 잠김"}</b>`;
    const guestTxt = cab.guest === "open" ? "열림" : cab.staff === "open" ? "잠김" : "열 수 있음";
    $("stGuest").innerHTML = `피팅룸 쪽 셔터<b>${guestTxt}</b>`;
    $("stGuest").classList.toggle("locked", guestTxt === "잠김");
    $("stLamp").innerHTML = `도착등<b>${cab.lamp ? "켜짐" : "꺼짐"}</b>`;
    $("stLamp").classList.toggle("on", cab.lamp);
  };

  const steps = [
    { k: "STEP 1 · 예약", h: "키오스크 패드에 니트 태그를 대 보세요", t: "키오스크에서 입어 볼 옷을 스캔하고 방을 예약해요",
      d: "줄을 서는 대신 번호를 받습니다.", e: "Scan the items and book a room at the kiosk.",
      setup() { show("a");
        btn("태그 대고 예약하기", "", (b) => { b.disabled = true; show("b");
          toast("예약 접수 · 방이 준비되면 알림이 와요. 매장을 둘러보세요."); complete(); }, "pad"); } },
    { k: "STEP 2 · 알림", h: "휴대폰에 온 알림을 열어 보세요", t: "매장을 둘러보다 입장 알림을 받아요",
      d: "방이 준비되면 휴대폰으로 방 번호와 입장 QR이 옵니다.", e: "Get a notification when the room is ready.",
      setup() { show("a");
        btn("알림 열기", "", (b) => { b.disabled = true; show("b");
          toast("지금 입장하세요 · A2 피팅룸 · 입장 QR이 준비됐어요."); complete(); }, "wait"); } },
    { k: "STEP 3 · 입장", h: "문 옆 리더기에 입장 QR을 대 보세요", t: "문 옆 리더기에 QR을 대면 문이 열려요",
      d: "들어온 뒤에는 결제까지 이 방을 나가지 않습니다.", e: "Tap the entry QR on the reader beside the door.",
      setup() {
        btn("QR 대기", "", (b) => { b.disabled = true;
          play(clip(), () => { toast("A2 문이 열렸어요. 이제 방 안에서 모두 해결해요."); complete(); }); }, "reader"); } },
    { k: "STEP 4 · 사이즈 요청", h: "거울 화면에서 맞는 사이즈를 골라 보세요", t: "작으면 거울에서 바로 다른 사이즈를 눌러요",
      d: "입어 본 M이 작아요. 거울 화면에서 다른 사이즈를 골라 보세요.", e: "Request a different size on the smart mirror.",
      setup() {
        const bs = [];
        const lock = () => bs.forEach((x) => { x.disabled = true; });
        bs.push(btn("S", "ghost size", (b) => { shake(b); toast("M도 작았어요. 더 큰 사이즈를 골라 보세요.", "warn"); }, "mirror"));
        bs.push(btn("M · 지금 입은 옷", "ghost size", (b) => { shake(b); toast("지금 입고 있는 사이즈예요.", "warn"); }, "mirror"));
        bs.push(btn("L 요청", "size", () => { lock();
          play(clip(), () => { toast("L 사이즈를 요청했어요. 직원이 통로 쪽에서 교환함에 넣어요."); complete(); }); }, "mirror"));
      } },
    { k: "STEP 5 · 교환함", h: "입어 본 M을 교환함에 걸고 셔터를 닫아 보세요", t: "한쪽 셔터가 잠겨야 반대쪽 셔터가 열려요",
      d: "입어 본 M을 교환함에 걸고 문을 닫으면, 벽 너머에서 직원이 L을 넣어요.", e: "The opposite door opens only once the first door is closed and locked.",
      setup() {
        Object.assign(cab, { staff: "closed", guest: "open", lamp: false });
        show("hang"); tag("손님 시점");
        const hangB = btn("M 걸고 문 닫기", "", (b) => { b.disabled = true;
          play(clip('[data-v="hang"]'), () => {
            // 벽 너머(단면)로 전환: 직원 쪽 셔터 열림 → 피팅룸 쪽은 잠김
            Object.assign(cab, { staff: "open", guest: "closed", lamp: false });
            show("cab"); showCab("staff"); tag("벽 너머 · 직원 통로 쪽"); renderCab(); cabStatus.hidden = false;
            pDesc.innerHTML = "직원이 통로 쪽 셔터로 L을 걸었어요. 피팅룸 쪽 셔터를 먼저 열어 보세요." +
              '<span class="en">The opposite door opens only once the first door is closed and locked.</span>';
            hint("벽 너머 직원이 L을 걸었어요. 피팅룸 쪽 셔터를 먼저 열어 보세요");
            hangB.remove(); interlock();
          });
        }, "hang");
        const interlock = () => {
          const closeB = btn("직원 쪽 셔터 닫기 · 잠금", "ghost", () => {
            cab.staff = "closed"; cab.lamp = true; showCab("closed"); renderCab(); closeB.disabled = true;
            toast("양쪽 셔터가 닫히고 도착등이 켜졌어요. 이제 피팅룸 쪽 셔터를 열 수 있어요.");
            hint("이제 피팅룸 쪽 셔터를 열어 L을 꺼내 보세요");
          }, "staff");
          btn("피팅룸 쪽 셔터 열기", "", (b) => {
            if (cab.staff === "open") { shake(b); toast("직원 쪽 셔터가 열려 있는 동안 피팅룸 쪽 셔터는 잠겨 있어요.", "warn"); return; }
            b.disabled = true; cab.guest = "open"; renderCab();
            show("take"); tag("손님 시점");
            play(clip('[data-v="take"]'), () => {
              cab.lamp = false; renderCab();
              toast("L 니트를 꺼냈어요. 직원과 마주치지 않고 옷만 오갔어요."); complete();
            });
          }, "guest");
        };
      } },
    { k: "STEP 6 · 결제", h: "거울 옆 단말에 카드를 대 보세요", t: "거울 옆 단말에서 바로 결제해요",
      d: "계산대 줄 없이, 입어 본 그 자리에서 끝냅니다.", e: "Pay at the terminal beside the mirror.",
      setup() { btn("카드 대기", "", (b) => { b.disabled = true;
        play(clip(), () => { toast("결제 완료 · 새 상품을 준비하고 있어요 · 출구 수령 카운터 P04"); complete(); }); }, "terminal"); } },
    { k: "STEP 7 · 수령", h: "카운터 직원에게 수령 QR을 보여 주세요", t: "나가는 길에 수령 QR을 보여 주고 받아요",
      d: "입어 본 옷은 교환함에 걸어 두고, 포장된 새 상품만 들고 나갑니다.", e: "Show your pickup QR at the exit counter.",
      setup() { $("qrCard").classList.remove("show");
        btn("수령 QR 보여주기", "", (b) => { b.disabled = true; $("qrCard").classList.add("show");
          toast("P04 수령 완료. 쇼핑백 하나만 들고 나가요."); complete(); }, "screen"); } },
  ];

  function renderStepper() {
    stepper.innerHTML = "";
    steps.forEach((s, i) => {
      const b = document.createElement("button");
      b.setAttribute("role", "tab"); b.setAttribute("aria-label",s.k); b.setAttribute("aria-selected", i === cur);
      b.className = (i === cur ? "current " : "") + (done.has(i) ? "done" : "");
      b.innerHTML = `<i>${done.has(i) && i !== cur ? "✓" : i + 1}</i><span>${s.k.split("· ")[1]}</span>`;
      b.addEventListener("click", () => go(i));
      stepper.appendChild(b);
    });
  }

  function go(i) {
    token++; resetVideos(); nextBtn.classList.remove("counting");
    cur = Math.max(0, Math.min(steps.length - 1, i));
    const s = steps[cur];
    scenes.forEach((sc) => sc.classList.toggle("on", +sc.dataset.step === cur));
    // 밖에서 보기: 3인칭 컷이 있는 단계에서만
    const out = scene().dataset.out;
    setOutside(false);
    viewToggle.hidden = !out; outside.hidden = !out;
    if (out) outside.src = out;
    tag("손님 시점");
    pK.textContent = s.k; pTitle.textContent = s.t;
    pDesc.innerHTML = `${s.d}<span class="en">${s.e}</span>`;
    hint(s.h);
    pActions.innerHTML = ""; toastEl.className = "toast"; toastEl.textContent = "";
    cabStatus.hidden = true;
    s.setup();
    const layer = scene().querySelector(".pov.on");
    emit(layer && layer.dataset.v ? layer.dataset.v : "start");
    prevBtn.disabled = cur === 0;
    const last = cur === steps.length - 1;
    nextBtn.textContent = last ? "처음부터 다시 ↺" : "다음 단계 →";
    nextBtn.disabled = !done.has(cur);
    renderStepper();
  }

  nextBtn.addEventListener("click", () => {
    if (cur === steps.length - 1) { done.clear(); go(0); } else go(cur + 1);
  });
  prevBtn.addEventListener("click", () => go(cur - 1));

  // ── 전체화면 ──
  // Fullscreen API가 되면 진짜 전체화면, 안 되면(iPhone Safari 등) 화면을 덮는 고정 레이어로 대신한다.
  const app = $("simApp"), fsToggle = $("fsToggle"), fsStart = $("fsStart");
  const isFull = () => app.classList.contains("full");
  const setFullUI = (on) => {
    app.classList.toggle("full", on);
    document.body.classList.toggle("sim-full", on);
    setTimeout(() => checkImmersed(), 50); // 초기화 뒤에만 불리므로 안전
    fsToggle.textContent = on ? "✕ 전체화면 닫기" : "전체화면";
    fsToggle.setAttribute("aria-label", on ? "전체화면 닫기" : "전체화면");
  };
  const enterFull = () => {
    setFullUI(true);
    const req = app.requestFullscreen || app.webkitRequestFullscreen;
    if (req) { try { const p = req.call(app); if (p && p.catch) p.catch(() => {}); } catch (e) { /* 고정 레이어로 유지 */ } }
  };
  const exitFull = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    setFullUI(false);
  };
  fsToggle.addEventListener("click", () => (isFull() ? exitFull() : enterFull()));
  // PC 가로 화면: 섹션 자체가 화면을 꽉 채우는 몰입형. 시작 버튼은 그 화면으로 스크롤한다.
  const DESK = matchMedia("(min-width: 961px) and (orientation: landscape)");
  const labelStart = () => { if (fsStart) fsStart.textContent = DESK.matches ? "체험 화면 열기 ↓" : "전체화면으로 체험하기"; };
  labelStart(); DESK.addEventListener("change", labelStart);
  if (fsStart) fsStart.addEventListener("click", () => {
    if (DESK.matches) scrollTo({ top: scrollY + (app.parentElement.id === "simPin" ? app.parentElement : app).getBoundingClientRect().top, behavior: "smooth" });
    else enterFull();
  });

  // 화면을 거의 덮으면 "몰입 상태": 사이트 메뉴를 숨기고 ← → 키로 단계 이동
  let immersed = false;
  const checkImmersed = () => {
    const r = app.getBoundingClientRect(), vh = innerHeight;
    const on = DESK.matches && !isFull() && r.top <= vh * 0.12 && r.bottom >= vh * 0.88;
    if (on !== immersed) { immersed = on; document.body.classList.toggle("sim-in", on); }
  };
  // 스크롤은 사용자 입력만 따른다(끌어당기기 없음). 고정 구간(.sim-pin sticky)은 CSS가 맡고, 여기서는 몰입 상태만 갱신
  addEventListener("scroll", checkImmersed, { passive: true });
  addEventListener("resize", checkImmersed);
  checkImmersed(); // 스크롤이 없는 Embed(iframe)에서도 처음부터 몰입 상태로
  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) => document.addEventListener(ev, () => {
    if (!(document.fullscreenElement || document.webkitFullscreenElement) && isFull()) setFullUI(false);
  }));
  document.addEventListener("keydown", (e) => {
    if (!isFull() && !immersed) return;
    if (/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    if (e.key === "Escape") { if (isFull()) exitFull(); }
    else if (e.key === "ArrowRight" && !nextBtn.disabled) nextBtn.click();
    else if (e.key === "ArrowLeft" && !prevBtn.disabled) prevBtn.click();
  });

  go(0);
})();
