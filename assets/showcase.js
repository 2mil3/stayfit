(() => {
  // 0. Mobile menu toggle
  const menuBtn = document.getElementById('menu');
  const jumps = document.getElementById('jumps');
  if (menuBtn && jumps) {
    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      jumps.classList.toggle('open', !open);
    });
    jumps.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        menuBtn.setAttribute('aria-expanded', 'false');
        jumps.classList.remove('open');
      })
    );
  }

  // 1. #proof Tab Switcher (3D PBR Comparison <-> Orthographic CAD Blueprint)
  const proofTabs = document.querySelectorAll('.proof-tabs button');
  const bpPanel = document.getElementById('bpPanel');
  const proofHeadH2 = document.querySelector('#proof h2');
  const proofHeadP = document.getElementById('proofDesc');

  function setProofTab(tab) {
    const orbit = document.querySelector('#proof .orbit');
    const is3d = tab === '3d';
    proofTabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    if (orbit) orbit.hidden = !is3d;
    if (bpPanel) bpPanel.hidden = is3d;
    if (proofHeadH2 && proofHeadP) {
      if (is3d) {
        proofHeadH2.textContent = '부스를 돌려 보세요';
        proofHeadP.textContent = '부스를 상하좌우로 돌려 보고, 화살표를 밀어 모델과 렌더를 비교하세요.';
      } else {
        proofHeadH2.textContent = '치수와 인체공학 도면';
        proofHeadP.textContent = '레이어를 켜고 끄거나 도면 포인트를 눌러 실제 시공 치수와 동선 분리를 확인하세요.';
      }
    }
    if (is3d && orbit) window.dispatchEvent(new Event('resize'));
  }
  proofTabs.forEach(b => b.addEventListener('click', () => setProofTab(b.dataset.tab)));

  // Interactive Blueprint Layers & Hotspots
  document.querySelectorAll('.bp-layers button').forEach(btn => {
    btn.addEventListener('click', () => {
      const pressed = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', String(!pressed));
      const g = document.getElementById('layer-' + btn.dataset.layer);
      if (g) g.classList.toggle('off', pressed);
    });
  });

  const bpSpots = document.querySelectorAll('.bp-spot');
  const bpTitle = document.getElementById('bpTitle');
  const bpDesc = document.getElementById('bpDesc');
  const bpSpec = document.getElementById('bpSpec');
  const bpInfo = {
    door: ['오크 미닫이문 & 상부 레일', '문턱 없는 무단차 진입 구조와 상부 C채널 알루미늄 레일 · OPEN/IN USE 상태 LED', 'W 740 × H 2,100 × T 40 mm'],
    mirror: ['스마트 거울 & 세로 조명', '전면 600×1,800 거울 일체형 터치 UI · 좌우 3000K~5000K CRI 90+ 세로 광원', '600 × 1,800 mm · CRI 90+'],
    cabinet: ['양방향 인터록 교환함', '손님(앞)과 직원 통로(뒤)를 관통하는 더블 셔터 캐비닛 · 하부 65L 짐 바구니 분리', 'W 500 × D 380 × H 1,700 mm'],
    terminal: ['벽면 결제 단말 & 후크', '거울 좌측 팔 도달 범위(H 1,100 mm)에 선반형 단말과 의류 후크를 집중 배치', 'H 1,100 mm · NFC/IC'],
    bench: ['접이식 오크 벤치', '전면 벽 부착형 좌면 450 mm · 사용 안 할 때 휠체어 회전 반경(Ø1,200 mm) 확보', 'H 450 × D 340 mm'],
    corridor: ['후면 직원 전용 통로', '부스 뒤 1,100 mm 백스테이지 동선 · 부스별 상태 단말로 다중 부스 동시 응대', 'Corridor W 1,100 mm'],
  };
  bpSpots.forEach(sp => {
    sp.addEventListener('click', () => {
      bpSpots.forEach(s => s.classList.remove('active'));
      sp.classList.add('active');
      const d = bpInfo[sp.dataset.spot];
      if (d && bpTitle && bpDesc && bpSpec) {
        bpTitle.textContent = d[0];
        bpDesc.textContent = d[1];
        bpSpec.textContent = d[2];
      }
    });
  });

  // 2. LIVE DEMO A (Direct-on-Mirror Glass Touch & CRI 90+ Lighting) + Sync Hook to DEMO B
  let onSizeRequested = null;
  const mirrorDemo = document.getElementById('mirrorDemo');
  if (mirrorDemo) {
    const mirrorStage = document.getElementById('mirrorStage');
    const glassHeadline = document.getElementById('glassHeadline');
    const glassSub = document.getElementById('glassSub');
    const hudKelvin = document.getElementById('hudKelvin');
    const kelvinReadout = document.getElementById('kelvinReadout');
    const kelvinBtns = mirrorDemo.querySelectorAll('.kelvin-btns button, .glass-light-overlay button');
    const brightSlider = document.getElementById('brightSlider');
    const brightReadout = document.getElementById('brightReadout');
    const sizeBtns = mirrorDemo.querySelectorAll('.glass-sizes button');
    const pickPills = mirrorDemo.querySelectorAll('.size-pills button');
    const railBtns = mirrorDemo.querySelectorAll('.glass-rail button');
    const sizeReadout = document.getElementById('sizeReadout');
    const reqSizeLabel = document.getElementById('reqSizeLabel');
    const roomArriveLed = document.getElementById('roomArriveLed');
    const roomPayGlow = document.getElementById('roomPayGlow');
    const hudFitView = document.getElementById('hudFitView');
    const hudLightView = document.getElementById('hudLightView');
    const hudPayView = document.getElementById('hudPayView');
    const btnRequestSize = document.getElementById('btnRequestSize');
    const btnTogglePay = document.getElementById('btnTogglePay');

    const kelvinLabels = {
      '3000': '3000K Warm Evening',
      '4000': '4000K Natural Daylight',
      '5000': '5000K Crisp Office',
    };
    let selectedSize = 'L';
    let glassMode = 'size';
    let arriveTimer = 0;

    function spawnRipple(e) {
      if (!mirrorStage || !e || !e.clientX) return;
      const rect = mirrorStage.getBoundingClientRect();
      const r = document.createElement('span');
      r.className = 'touch-ripple';
      r.style.left = (e.clientX - rect.left) + 'px';
      r.style.top = (e.clientY - rect.top) + 'px';
      mirrorStage.appendChild(r);
      r.addEventListener('animationend', () => r.remove(), { once: true });
    }

    function setGlassMode(mode) {
      glassMode = mode;
      railBtns.forEach(b => b.classList.toggle('on', b.dataset.gmode === mode));
      if (hudFitView) hudFitView.hidden = mode !== 'size';
      if (hudLightView) hudLightView.hidden = mode !== 'light';
      if (hudPayView) hudPayView.hidden = mode !== 'pay';
      if (roomPayGlow) roomPayGlow.classList.toggle('on', mode === 'pay');
      if (btnTogglePay) {
        btnTogglePay.innerHTML = mode === 'pay'
          ? '피팅 거울 화면으로 돌아가기<span>Back to Mirror</span>'
          : '선반 단말 NFC 바로 결제 시연<span>수령 QR P04</span>';
      }
      if (mode === 'light' && glassHeadline) {
        glassHeadline.textContent = '조명 색온도를 거울에서 조절해 보세요';
      } else if (mode === 'pay' && glassHeadline) {
        glassHeadline.textContent = '결제가 완료되었어요';
      }
    }
    railBtns.forEach(b => b.addEventListener('click', e => {
      spawnRipple(e);
      setGlassMode(b.dataset.gmode);
    }));

    function setKelvin(k) {
      mirrorDemo.dataset.kelvin = k;
      kelvinBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      const kEl = document.getElementById('hudKelvin');
      if (kEl) kEl.textContent = `${k}K`;
      if (kelvinReadout) kelvinReadout.textContent = kelvinLabels[k] || `${k}K`;
    }
    kelvinBtns.forEach(b => b.addEventListener('click', e => {
      if (b.closest('.mirror-glass-ui')) spawnRipple(e);
      setKelvin(b.dataset.k);
    }));

    if (brightSlider) {
      brightSlider.addEventListener('input', () => {
        const val = Number(brightSlider.value);
        mirrorDemo.style.setProperty('--lit-b', String(val / 100));
        if (brightReadout) brightReadout.textContent = `${val}%`;
      });
    }

    function selectSize(sz) {
      if (sz === 'M') {
        if (glassHeadline) glassHeadline.textContent = 'M 사이즈를 착용 중이에요';
        if (sizeReadout) sizeReadout.textContent = 'M 착용 중 · 다른 사이즈 선택';
        return;
      }
      selectedSize = sz;
      if (reqSizeLabel) reqSizeLabel.textContent = `${sz} 사이즈 벽 너머 요청하기`;
      if (sizeReadout) sizeReadout.textContent = `${sz} 선택됨`;
      pickPills.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.pick === sz)));
      sizeBtns.forEach(b => {
        b.classList.toggle('selected', b.dataset.size === sz && !b.classList.contains('requested'));
        b.setAttribute('aria-pressed', String(b.dataset.size === sz));
      });
    }

    function requestSize(sz, e) {
      if (e) spawnRipple(e);
      if (sz === 'M') { selectSize('M'); return; }
      if (glassMode !== 'size') setGlassMode('size');
      selectSize(sz);
      clearTimeout(arriveTimer);
      sizeBtns.forEach(b => {
        const isReq = b.dataset.size === sz;
        b.classList.toggle('requested', isReq);
        b.classList.remove('selected');
      });
      if (roomArriveLed) roomArriveLed.classList.remove('on');
      if (glassHeadline) glassHeadline.textContent = `${sz} 사이즈를 가져올게요`;
      if (glassSub) glassSub.innerHTML = `약 2분 · 교환함에 파란 불이 켜져요 · <em id="hudKelvin">${mirrorDemo.dataset.kelvin}K</em>`;
      if (sizeReadout) sizeReadout.textContent = `${sz} 전달 중…`;
      if (onSizeRequested) onSizeRequested(sz);

      arriveTimer = setTimeout(() => {
        if (roomArriveLed) roomArriveLed.classList.add('on');
        if (glassHeadline) glassHeadline.textContent = `${sz} 사이즈가 도착했어요`;
        if (glassSub) glassSub.innerHTML = `오른쪽 교환함에 파란 불이 켜졌어요 · <em id="hudKelvin">${mirrorDemo.dataset.kelvin}K</em>`;
        if (sizeReadout) sizeReadout.textContent = `${sz} 도착 완료 · 파란등 ON`;
      }, 950);
    }

    // Touch directly on mirror glass -> immediately selects, updates red button, AND dispatches!
    sizeBtns.forEach(b => b.addEventListener('click', e => requestSize(b.dataset.size, e)));
    // Console size pills -> pick size & update red button label immediately
    pickPills.forEach(p => p.addEventListener('click', () => {
      if (glassMode !== 'size') setGlassMode('size');
      sizeBtns.forEach(b => b.classList.remove('requested'));
      selectSize(p.dataset.pick);
      if (glassHeadline) glassHeadline.textContent = `${p.dataset.pick} 사이즈를 선택했어요`;
    }));
    // Dynamic red primary button -> dispatches whichever size is currently selected!
    if (btnRequestSize) btnRequestSize.addEventListener('click', () => requestSize(selectedSize));
    if (btnTogglePay) btnTogglePay.addEventListener('click', () => setGlassMode(glassMode === 'pay' ? 'size' : 'pay'));
  }

  // 3. LIVE DEMO B: Isometric Interlock Anatomy Sync
  const isoFrame = document.getElementById('isoInterlockFrame');
  const syncBadge = document.getElementById('mechSyncBadge');
  onSizeRequested = sz => {
    if (syncBadge) syncBadge.textContent = `거울 연동됨 · SIZE ${sz} 인터록 시연 중`;
    if (isoFrame && isoFrame.contentWindow) {
      try { isoFrame.contentWindow.postMessage({ type: 'request', size: sz }, '*'); } catch (_) {}
    }
  };

  // 4. 50s Scenario Film + Synced Frontstage / Backstage Timeline
  const video = document.getElementById('flowVideo');
  const chBtns = document.querySelectorAll('.chapters button');
  const fTitle = document.getElementById('frontTitle');
  const fDesc = document.getElementById('frontDesc');
  const bTitle = document.getElementById('backTitle');
  const bDesc = document.getElementById('backDesc');

  const chapters = [
    { t: 0, ft: '키오스크 태그 스캔으로 피팅 예약', fd: '옷걸이 RFID 태그를 한 번 대면 품목·사이즈가 자동 등록되고 대기열에 접수됩니다.', bt: '실시간 부스 배정 & 품목 DB 동기화', bd: '가용 부스(mmWave 비어 있음 확인)와 고객 휴대폰 알림을 연결하고 착장 품목을 직원 단말에 미리 등록합니다.' },
    { t: 8, ft: '입장 알림 QR 스캔 후 무인 입장', fd: '호출 알림을 받고 부스 앞 매립형 QR 리더에 휴대폰을 대면 미닫이문이 열립니다.', bt: '입실 감지 & 상태 LED 자동 전환', bd: '60GHz mmWave 센서가 입실을 확인하면 문 위 상태바가 OPEN(화이트)에서 IN USE(주황)로 자동 전환됩니다.' },
    { t: 16, ft: '스마트 거울에서 다른 사이즈 요청', fd: '옷을 벗고 나갈 필요 없이 거울 화면에서 원하는 사이즈(L)를 한 번 터치합니다.', bt: '후면 통로 직원 단말 즉시 알림', bd: '부스 번호(A2)·요청 품목·사이즈가 직원 단말에 뜨고, 백스테이지 스톡에서 즉시 의류를 픽업합니다.' },
    { t: 25, ft: '파란 도착등 확인 후 교환함에서 수령', fd: '파란 불이 켜지면 피팅룸 쪽 셔터를 열어 새 옷을 꺼내고 입던 옷을 걸어 둡니다.', bt: '양방향 인터록 잠금 & 재고 인식', bd: '직원 쪽 셔터가 완전히 닫혀 잠겨야만 손님 쪽 잠금이 풀리며, 천판 RFID 안테나가 반납·수령을 기록합니다.' },
    { t: 36, ft: '부스 안 선반 단말에서 바로 결제', fd: '마음에 든 옷을 거울에서 확정하고 왼쪽 선반 단말에 카드·페이를 대 결제합니다.', bt: '결제 완료 → 출구 카운터 포장 지시', bd: '결제 신호가 출구 카운터로 전달되어 직원이 새 상품과 수령 바코드를 미리 준비합니다.' },
    { t: 43, ft: '출구 카운터에서 QR 제시 후 바로 수령', fd: '빈손으로 퇴장해 출구 수령 카운터에서 앱 QR을 보여 주고 새 옷이 담긴 쇼핑백을 받습니다.', bt: 'QR·바코드 대조 인계 & 부스 정리 알림', bd: '직원이 수령 QR과 봉투 바코드를 대조해 건네고, 퇴실이 감지된 부스에 정리 알림을 보냅니다.' },
  ];

  let activeCh = 0;
  function selectChapter(i, seek = false) {
    activeCh = i;
    const c = chapters[i];
    chBtns.forEach((b, idx) => b.setAttribute('aria-selected', String(idx === i)));
    if (fTitle) fTitle.textContent = c.ft;
    if (fDesc) fDesc.textContent = c.fd;
    if (bTitle) bTitle.textContent = c.bt;
    if (bDesc) bDesc.textContent = c.bd;
    if (seek && video) {
      video.currentTime = c.t;
      video.play().catch(() => {});
    }
  }
  chBtns.forEach((b, i) => b.addEventListener('click', () => selectChapter(i, true)));
  if (video) {
    video.addEventListener('timeupdate', () => {
      const ct = video.currentTime;
      let idx = 0;
      for (let i = chapters.length - 1; i >= 0; i--) {
        if (ct >= chapters[i].t) { idx = i; break; }
      }
      if (idx !== activeCh) selectChapter(idx, false);
    });
  }
  selectChapter(0, false);

  // 5. Interactive CMF Craft Inspector
  const cmfBtns = document.querySelectorAll('.cmf-swatch');
  const cmfName = document.getElementById('cmfName');
  const cmfWhy = document.getElementById('cmfWhy');
  const cmfSpec = document.getElementById('cmfSpec');
  const cmfData = [
    ['오크 무늬목 · Oak Veneer', '손이 가장 자주 닿는 미닫이문·교환함 셔터·벤치에 적용해 공간에 따뜻한 촉감을 더하고, 무광 오픈포어 마감으로 지문과 스크래치를 최소화했습니다.', '적용: 도어 · 교환함 · 벤치\n마감: 무광 오픈포어 우레탄'],
    ['패브릭 흡음 패널 · Acoustic Panel', '내·외부 3분할 벽체 모듈에 직조 패브릭 흡음재를 적용해 탈의 공간의 정숙함을 유지하고, 저반사 표면으로 의류 본연의 색감을 왜곡 없이 보여 줍니다.', '적용: 좌·우·후면 3분할 벽체\n특성: 흡음 · 저반사 패브릭'],
    ['테라조 바닥 · Terrazzo Floor', '1,500×1,500 mm 실내 바닥을 3×3 모듈 타일로 구성했습니다. 오염에 강하고 문턱 없는 무단차 구조로 누구나 매끄럽게 진입할 수 있습니다.', '적용: 실내 바닥 3×3 타일\n특성: 논슬립 · 무단차 진입'],
    ['헤어라인 스테인리스 · Brushed Steel', '교환함 행거봉, 셔터 가이드 레일, 의류 후크 등 하중과 마찰이 집중되는 하드웨어에 적용해 내구성과 정밀한 금속 디테일을 확보했습니다.', '적용: 행거봉 · 가이드 · 후크\n마감: SUS304 헤어라인'],
    ['블랙 분체도장 · Black Powder Coat', '상부 슬라이딩 레일, 그림자 걸레받이, QR 리더와 단말 하우징을 매트 블랙으로 통일해 시각적 간결함과 상태 LED 가독성을 극대화했습니다.', '적용: 상부 레일 · 단말 · 걸레받이\n마감: 매트 블랙 파우더코팅'],
    ['도착 표시등 · Arrival LED', '교환함 좌측 프레임에 매립한 선형 확산 LED입니다. 인터록 잠금이 확인되어 수령 가능할 때만 파란빛으로 점등되어 직관적으로 다음 행동을 이끕니다.', '적용: 교환함 좌측 세로 프레임\n광원: Blue 465nm / 3000K~5000K CRI90+'],
  ];
  function selectCmf(i) {
    cmfBtns.forEach((b, idx) => b.setAttribute('aria-selected', String(idx === i)));
    const d = cmfData[i];
    if (d && cmfName && cmfWhy && cmfSpec) {
      cmfName.textContent = d[0];
      cmfWhy.textContent = d[1];
      cmfSpec.textContent = d[2];
    }
  }
  cmfBtns.forEach((b, i) => {
    b.addEventListener('click', () => selectCmf(i));
    b.addEventListener('mouseenter', () => selectCmf(i));
  });
  selectCmf(0);
})();
