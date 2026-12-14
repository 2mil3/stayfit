// 공통: 스크롤 진행 바, 내비 배경, 등장 애니메이션, 평면도 핫스팟, 작업 목록 미리보기
(() => {
  const nav = document.getElementById("nav");
  const bar = document.getElementById("progress");
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("solid", scrollY > 40);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const hero = document.querySelector(".hero");
  if (hero) requestAnimationFrame(() => hero.classList.add("ready"));

  // 등장: 같은 줄(같은 부모)의 형제들끼리 순서대로 시간 차를 둔다 (01 → 02 → 03 → 04).
  // 안의 이미지가 아직 안 불러와졌으면 불러온 뒤(최대 0.8초 대기) 나타나게 해서 순서가 뒤바뀌지 않게 한다.
  const show = (el) => {
    // 자기와 앞 형제들의 이미지까지 기다린다: 앞 카드가 늦게 불러와져도 뒤 카드가 먼저 뜨지 않게
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const upto = sibs.slice(0, sibs.indexOf(el) + 1);
    const imgs = upto.flatMap((c) => [...c.querySelectorAll("img")]).filter((im) => !im.complete);
    if (!imgs.length) { el.classList.add("in"); return; }
    imgs.forEach((im) => { im.loading = "eager"; });
    let done = false;
    const go = () => { if (!done) { done = true; el.classList.add("in"); } };
    Promise.all(imgs.map((im) => new Promise((r) => { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); }))).then(go);
    setTimeout(go, 800);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    el.style.transitionDelay = sibs.indexOf(el) * 110 + "ms"; io.observe(el);
  });

  // 평면도 핫스팟
  const plan = document.getElementById("plan");
  if (plan) {
    const spots = plan.querySelectorAll(".spot");
    const closeAll = () => {
      spots.forEach((s) => s.setAttribute("aria-expanded", "false"));
      plan.querySelectorAll(".spot-card").forEach((c) => c.classList.remove("open"));
    };
    spots.forEach((s) => s.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const card = document.getElementById(s.dataset.card);
      const wasOpen = s.getAttribute("aria-expanded") === "true";
      closeAll(); if (wasOpen) return;
      s.setAttribute("aria-expanded", "true");
      const pr = plan.getBoundingClientRect(), sr = s.getBoundingClientRect();
      let x = sr.left - pr.left + 26, y = sr.top - pr.top - 10;
      if (x + 280 > pr.width) x = sr.left - pr.left - 280;
      if (y + 160 > pr.height) y = pr.height - 170;
      card.style.left = Math.max(8, x) + "px"; card.style.top = Math.max(8, y) + "px";
      card.classList.add("open");
    }));
    document.addEventListener("click", closeAll);
  }

  // 작업 목록: 마우스를 따라오는 미리보기
  const fp = document.getElementById("floatPreview");
  if (fp && matchMedia("(hover: hover)").matches) {
    const img = fp.querySelector("img");
    document.querySelectorAll("[data-preview]").forEach((row) => {
      row.addEventListener("mouseenter", () => { img.src = row.dataset.preview; fp.classList.add("show"); });
      row.addEventListener("mouseleave", () => fp.classList.remove("show"));
      row.addEventListener("mousemove", (e) => { fp.style.left = e.clientX + "px"; fp.style.top = e.clientY + "px"; });
    });
  }
})();
