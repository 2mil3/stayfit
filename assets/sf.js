// Stay & Fit page interactions (12/11): hero light + split title, magnetic CTAs, interlock toy, model/photo wipe, tilt.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ── hero: split title + pointer light/parallax ── */
  const hero = $(".hero");
  const h1 = $(".hero h1");
  if (h1 && !reduce) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach((c) => {
            if (c === " ") { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span"); s.className = "ch"; s.style.setProperty("--i", i++); s.textContent = c; s.setAttribute("aria-hidden", "true"); frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    walk(h1);
  }
  if (hero && fine && !reduce) {
    const img = $("img", hero);
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      hero.style.setProperty("--mx", x * 100 + "%"); hero.style.setProperty("--my", y * 100 + "%");
      img.style.transform = `translate(${(x - .5) * -16}px, ${(y - .5) * -10}px) scale(1.02)`;
    });
    hero.addEventListener("pointerleave", () => { img.style.transform = ""; });
  }

  /* ── magnetic buttons ── */
  if (fine && !reduce) {
    $$(".cta, .lk-btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  /* ── nav: current section ── */
  const links = $$(".nav ul a[href^='#']");
  const secs = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if (secs.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-45% 0px -50% 0px" });
    secs.forEach((s) => io.observe(s));
  }

  /* ── interlock toy ──
     Rule from the model: a shutter opens only when the other face is closed AND locked.
     Arrival light (blue) = garment in cabinet + both faces closed and locked. */
  const lk = $("#lk");
  if (lk) {
    const view = $(".lk-view", lk), led = $("#lkLed"), msg = $("#lkMsg");
    const barS = $("#barS"), barG = $("#barG"), dot = $("#lkDot");
    const bS = $("#bStaff"), bG = $("#bGuest"), bP = $("#bPut"), bT = $("#bTake"), bR = $("#bReset");
    const cS = $("#cStaff"), cG = $("#cGuest"), cL = $("#cLamp");
    const st = { staff: "open", guest: "closed", lockStaff: true, lockGuest: true, where: "corridor", busy: false };
    // staff starts open => staff face is not locked
    st.lockStaff = false;
    const say = (t, cls = "") => { msg.textContent = t; msg.className = "lk-msg " + cls; };
    const shake = (el) => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); };
    const ready = () => st.where === "cabinet" && st.staff === "closed" && st.lockStaff && st.guest === "closed" && st.lockGuest;

    const render = () => {
      barS.classList.toggle("open", st.staff === "open"); barS.classList.toggle("locked", st.staff === "closed" && st.lockStaff);
      barS.classList.toggle("lockingNow", st.staff === "closed" && !st.lockStaff);
      barG.classList.toggle("open", st.guest === "open"); barG.classList.toggle("locked", st.guest === "closed" && st.lockGuest);
      barG.classList.toggle("lockingNow", st.guest === "closed" && !st.lockGuest);
      view.classList.toggle("guest-open", st.guest === "open");
      view.classList.toggle("empty", st.guest === "open" && st.where !== "cabinet");
      dot.className = "lk-dot " + (st.where === "cabinet" ? "cab" : st.where === "guest" ? "guest" : "");
      const on = ready(); led.classList.toggle("on", on);
      cS.innerHTML = `직원 쪽 셔터<b>${st.staff === "open" ? "열림" : st.lockStaff ? "닫힘 · 잠김" : "닫히는 중…"}</b>`;
      cS.className = "lk-chip" + (st.staff === "closed" && st.lockStaff ? " ok" : "");
      cG.innerHTML = `피팅룸 쪽 셔터<b>${st.guest === "open" ? "열림" : st.lockGuest ? "닫힘 · 잠김" : "닫히는 중…"}</b>`;
      cG.className = "lk-chip" + (st.guest === "closed" && st.lockGuest ? " ok" : "");
      cL.innerHTML = `도착 표시등<b>${on ? "파랑 · 켜짐" : "꺼짐"}</b>`; cL.className = "lk-chip" + (on ? " blue" : "");
      bS.textContent = st.staff === "open" ? "직원 쪽 셔터 닫기" : "직원 쪽 셔터 열기";
      bG.textContent = st.guest === "open" ? "피팅룸 쪽 셔터 닫기" : "피팅룸 쪽 셔터 열기";
      bP.disabled = !(st.staff === "open" && st.where === "corridor");
      bT.disabled = !(st.guest === "open" && st.where === "cabinet");
      bR.hidden = st.where !== "guest";
    };
    const close = (side) => {
      st[side] = "closed"; const lockKey = side === "staff" ? "lockStaff" : "lockGuest"; st[lockKey] = false; render();
      setTimeout(() => { st[lockKey] = true; render();
        if (ready()) say("두 셔터가 닫히고 잠겼어요. 파란 도착등이 켜졌어요. 이제 피팅룸 쪽 셔터를 열 수 있어요.", "good");
        else say(side === "staff" ? "직원 쪽 셔터가 닫히고 잠겼어요. 이제 피팅룸 쪽을 열 수 있어요." : "피팅룸 쪽 셔터가 닫히고 잠겼어요. 이제 직원 쪽을 열 수 있어요.");
      }, reduce ? 20 : 750);
    };
    const tryOpen = (side, btn) => {
      const other = side === "staff" ? "guest" : "staff";
      const otherLocked = st[other] === "closed" && (other === "staff" ? st.lockStaff : st.lockGuest);
      if (!otherLocked) {
        shake(btn); shake(other === "staff" ? cS : cG);
        say(`${other === "staff" ? "직원" : "피팅룸"} 쪽 셔터가 ${st[other] === "open" ? "열려 있어서" : "아직 잠기는 중이라"} 열 수 없어요. 반대쪽이 닫히고 잠겨야 열립니다.`, "warn");
        return;
      }
      st[side] = "open"; if (side === "staff") st.lockStaff = false; else st.lockGuest = false; render();
      say(side === "staff" ? "직원 쪽이 열렸어요. 피팅룸 쪽은 잠겨 있어서 손님과 마주치지 않아요." : "피팅룸 쪽이 열렸어요. 직원 쪽은 잠겨 있어요.");
    };
    bS.addEventListener("click", () => (st.staff === "open" ? close("staff") : tryOpen("staff", bS)));
    bG.addEventListener("click", () => (st.guest === "open" ? close("guest") : tryOpen("guest", bG)));
    bP.addEventListener("click", () => { st.where = "cabinet"; render(); say("직원이 L 사이즈를 교환함에 걸었어요. 이제 직원 쪽 셔터를 닫아 보세요."); });
    bT.addEventListener("click", () => { st.where = "guest"; render(); say("손님이 L 사이즈를 꺼냈어요. 한 번도 직원과 마주치지 않았어요.", "good"); });
    bR.addEventListener("click", () => { Object.assign(st, { staff: "open", guest: "closed", lockStaff: false, lockGuest: true, where: "corridor" }); render(); say("처음 상태예요. 직원 쪽 셔터가 열려 있고 피팅룸 쪽은 잠겨 있어요."); });
    render(); say("직원 쪽 셔터가 열려 있어요. 먼저 「직원이 옷 넣기」를 눌러 보세요. 아니면 피팅룸 쪽 셔터를 바로 열어 보세요.");
  }

  /* ── model ↔ photo wipe ── */
  const pf = $("#pf");
  if (pf) {
    const range = $("input", pf), mI = $(".pf-model", pf), pI = $(".pf-photo", pf), note = $("#pfNote");
    const data = {
      A: ["외관", "문 위 레일과 조명, 손잡이, 오른쪽 QR 리더기의 위치"],
      B: ["분해도", "교환함 위치, 벽 코트 후크, 거울 선반 위 단말의 위치"],
      C: ["낮은 시점", "프로스트 거울, 흰 조명 막대, 오른쪽 교환함, 바구니의 위치"],
    };
    const set = (v) => pf.style.setProperty("--p", v + "%");
    range.addEventListener("input", () => set(range.value));
    $$(".pf-tab").forEach((t) => t.addEventListener("click", () => {
      $$(".pf-tab").forEach((x) => x.setAttribute("aria-selected", x === t ? "true" : "false"));
      const k = t.dataset.k; mI.src = `assets/model_${k}.jpg`; pI.src = `assets/photo_${k}.jpg`;
      note.innerHTML = `<b>${data[k][0]}</b> · 맞춰 볼 곳: ${data[k][1]}`;
    }));
    // intro sweep when first seen
    if (!reduce) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { io.disconnect();
        let t0 = null; const run = (t) => { t0 ??= t; const k = Math.min(1, (t - t0) / 1700);
          const v = 50 + Math.sin(k * Math.PI * 2) * 32 * (1 - k); set(v); range.value = v; if (k < 1) requestAnimationFrame(run); };
        requestAnimationFrame(run); } }, { threshold: .55 });
      io.observe(pf);
    }
  }

  /* ── tilt on detail figures ── */
  if (fine && !reduce) {
    $$(".detail figure").forEach((f) => {
      f.addEventListener("pointermove", (e) => {
        const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        f.style.transform = `perspective(800px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
      });
      f.addEventListener("pointerleave", () => { f.style.transform = ""; });
    });
  }
})();
