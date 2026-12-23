// Teams Swipe: Answer Your Boss & Decline Annoying Clients
(() => {
  // ---- Config ----
  const ORG_DURATION_MS = 10000;   // 10s memorization
  const GAME_DURATION_MS = 30000;  // 30s gameplay
  const SWIPE_THRESHOLD = 82;      // px to commit swipe
  const SWIPE_VELOCITY = 0.48;     // px/ms quick flick commit

  // Phase schedule (0-10s warm-up, 10-20s speed reduced 20%, 20-30s speed reduced 20%)
  const PHASES = [
    { id: 1, label: "WARM-UP",      endSec: 10, spawnMs: 2150, maxActive: 2, burstMin: 1, burstMax: 1, ttlMs: 4600, barClass: "" },
    { id: 2, label: "SPEEDING UP!", endSec: 20, spawnMs: 1200, maxActive: 4, burstMin: 1, burstMax: 2, ttlMs: 3175, barClass: "phase-2-bar" },
    { id: 3, label: "ULTRA SPEED!", endSec: 30, spawnMs: 765,  maxActive: 6, burstMin: 2, burstMax: 3, ttlMs: 2305, barClass: "phase-3-bar" }
  ];

  // Fixed hexagon labels (headers ONLY — no calculation explanations shown)
  const HEX_LABELS = [
    "Teamwork",
    "Trusted Teammember",
    "Client Relationship",
    "Client engagement",
    "Attitude",
    "Detail minded"
  ];

  // ---- DOM ----
  const screenIntro  = document.getElementById("screenIntro");
  const screenOrg    = document.getElementById("screenOrg");
  const screenGame   = document.getElementById("screenGame");
  const screenResult = document.getElementById("screenResult");

  const muteBtn           = document.getElementById("muteBtn");
  const playerNameInput   = document.getElementById("playerNameInput");
  const startBtn          = document.getElementById("startBtn");

  const orgCountdownNum     = document.getElementById("orgCountdownNum");
  const orgCountdownFill    = document.getElementById("orgCountdownFill");
  const playerHeaderAvatar  = document.getElementById("playerHeaderAvatar");
  const playerHeaderName    = document.getElementById("playerHeaderName");
  const worksWithPlayerName = document.getElementById("worksWithPlayerName");
  const orgChain            = document.getElementById("orgChain");
  const reasonableList      = document.getElementById("reasonableList");
  const annoyingList        = document.getElementById("annoyingList");

  const gameTimer     = document.getElementById("gameTimer");
  const gameScore     = document.getElementById("gameScore");
  const phaseBadge    = document.getElementById("phaseBadge");
  const gameTimeFill  = document.getElementById("gameTimeFill");
  const gameStage     = document.getElementById("gameStage");
  const toastLayer    = document.getElementById("toastLayer");
  const feedbackLayer = document.getElementById("feedbackLayer");
  const phaseFlash    = document.getElementById("phaseFlash");

  const resultPlayerName = document.getElementById("resultPlayerName");
  const resultTitle      = document.getElementById("resultTitle");
  const finalScoreValue  = document.getElementById("finalScoreValue");
  const statCorrect      = document.getElementById("statCorrect");
  const statWrong        = document.getElementById("statWrong");
  const statMissed       = document.getElementById("statMissed");
  const hexagonCanvas    = document.getElementById("hexagonCanvas");
  const playAgainBtn     = document.getElementById("playAgainBtn");
  const shareStoryBtn    = document.getElementById("shareStoryBtn");
  const shareFeedback    = document.getElementById("shareFeedback");

  // ---- State ----
  let playerName = "Player";
  let roster = []; // 8 people: 1 head, 1 director, 3 reasonable, 3 annoying
  let orgTimerId = null;
  let orgStartTime = 0;
  let lastOrgTickSec = 10;

  let gameRafId = null;
  let gameStartTime = 0;
  let nextSpawnTime = 0;
  let currentPhaseId = 1;
  let score = 0;
  let zCounter = 10;
  let activeToasts = [];
  let gameRunning = false;
  let lastSenderId = null;
  let slotCursor = 0;

  let stats = null;
  let lastHexScores = [0, 0, 0, 0, 0, 0];

  // Restore saved player name
  try {
    const saved = localStorage.getItem("teamsSwipePlayerName");
    if (saved) playerNameInput.value = saved;
  } catch (_) {}

  // ---- Helpers ----
  function showScreen(el) {
    [screenIntro, screenOrg, screenGame, screenResult].forEach(s => s.classList.remove("active"));
    el.classList.add("active");
  }

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "TM";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function resetStats() {
    stats = {
      correct: 0,
      wrong: 0,
      missed: 0,
      bossTotal: 0,
      bossCorrect: 0,
      bossSpeedSum: 0,
      bossAnswered: 0,
      clientTotal: 0,
      clientCorrect: 0,
      clientSpeedSum: 0,
      clientAnswered: 0,
      allTotal: 0,
      allCorrect: 0,
      allSpeedSum: 0,
      allAnswered: 0
    };
  }

  // ---- Roster Generation ----
  function generateRoster() {
    const pickedNames = shuffle(window.NAME_POOL).slice(0, 10);
    const pickedColors = shuffle(window.AVATAR_COLORS).slice(0, 10);

    const makePerson = (idx, roleKey, roleLabel, deptLabel, expectedAction, isBoss) => ({
      id: idx,
      name: pickedNames[idx],
      initials: getInitials(pickedNames[idx]),
      color: pickedColors[idx],
      avatar: window.getAvatarUri(pickedNames[idx], pickedColors[idx]),
      roleKey,
      roleLabel,
      deptLabel,
      expectedAction, // "right" | "left"
      isBoss
    });

    roster = [
      makePerson(0, "boss_head",         "Department Head",      "Executive Management", "right", true),
      makePerson(1, "boss_director",     "Transaction Director", "Deal Desk",            "right", true),
      makePerson(2, "reasonable_client", "Reasonable Client",    "Client Partner",       "right", false),
      makePerson(3, "reasonable_client", "Reasonable Client",    "Client Partner",       "right", false),
      makePerson(4, "reasonable_client", "Reasonable Client",    "Client Partner",       "right", false),
      makePerson(5, "reasonable_client", "Reasonable Client",    "Client Partner",       "right", false),
      makePerson(6, "annoying_client",   "Annoying Client",      "Client Account",       "left",  false),
      makePerson(7, "annoying_client",   "Annoying Client",      "Client Account",       "left",  false),
      makePerson(8, "annoying_client",   "Annoying Client",      "Client Account",       "left",  false),
      makePerson(9, "annoying_client",   "Annoying Client",      "Client Account",       "left",  false)
    ];
  }

  // ---- Screen 2: Org Chart ----
  function renderOrgChart() {
    const playerAvatar = window.getAvatarUri(playerName, "#6264a7");
    playerHeaderName.textContent = playerName;
    playerHeaderAvatar.innerHTML = `<img src="${playerAvatar}" alt="${escapeHtml(playerName)}" />`;
    worksWithPlayerName.textContent = playerName;

    const head = roster[0];
    const director = roster[1];
    const reasonable = roster.slice(2, 6);
    const annoying = roster.slice(6, 10);

    orgChain.innerHTML = `
      <div class="org-node">
        <div class="avatar-md" style="background:${head.color}"><img src="${head.avatar}" alt="${escapeHtml(head.name)}" /></div>
        <div class="org-node-info">
          <div class="org-node-name">${escapeHtml(head.name)}</div>
          <div class="org-node-role">${head.roleLabel}</div>
          <div class="org-node-dept">${head.deptLabel}</div>
        </div>
        <span class="org-node-tag">Reply →</span>
      </div>
      <div class="org-node-connector"></div>
      <div class="org-node">
        <div class="avatar-md" style="background:${director.color}"><img src="${director.avatar}" alt="${escapeHtml(director.name)}" /></div>
        <div class="org-node-info">
          <div class="org-node-name">${escapeHtml(director.name)}</div>
          <div class="org-node-role">${director.roleLabel}</div>
          <div class="org-node-dept">${director.deptLabel}</div>
        </div>
        <span class="org-node-tag">Reply →</span>
      </div>
      <div class="org-node-connector"></div>
      <div class="org-node org-you">
        <div class="avatar-md" style="background:#6264a7"><img src="${playerAvatar}" alt="${escapeHtml(playerName)}" /></div>
        <div class="org-node-info">
          <div class="org-node-name">${escapeHtml(playerName)} (You)</div>
          <div class="org-node-role">Transaction Manager</div>
          <div class="org-node-dept">Deal Desk</div>
        </div>
      </div>
    `;

    const renderClientList = (people, subtitle) => people.map(p => `
      <div class="client-person">
        <div class="avatar-sm" style="background:${p.color}"><img src="${p.avatar}" alt="${escapeHtml(p.name)}" /></div>
        <div>
          <div class="client-person-name">${escapeHtml(p.name)}</div>
          <div class="client-person-sub">${subtitle}</div>
        </div>
      </div>
    `).join("");

    reasonableList.innerHTML = renderClientList(reasonable, "External Client");
    annoyingList.innerHTML   = renderClientList(annoying, "External Client");
  }

  function startOrgPhase() {
    clearInterval(orgTimerId);
    generateRoster();
    renderOrgChart();
    showScreen(screenOrg);

    orgStartTime = performance.now();
    lastOrgTickSec = 10;
    orgCountdownNum.textContent = "10";
    orgCountdownFill.style.width = "100%";

    orgTimerId = setInterval(() => {
      const elapsed = performance.now() - orgStartTime;
      const remainMs = Math.max(0, ORG_DURATION_MS - elapsed);
      const remainSec = Math.ceil(remainMs / 1000);

      orgCountdownNum.textContent = String(remainSec);
      orgCountdownFill.style.width = `${(remainMs / ORG_DURATION_MS) * 100}%`;

      if (remainSec < lastOrgTickSec && remainSec > 0 && remainSec <= 3) {
        window.teamsAudio.tick(true);
      } else if (remainSec < lastOrgTickSec && remainSec > 3) {
        window.teamsAudio.tick(false);
      }
      lastOrgTickSec = remainSec;

      if (remainMs <= 0) {
        clearInterval(orgTimerId);
        startGameplay();
      }
    }, 60);
  }

  // ---- Screen 3: Gameplay ----
  function getPhase(elapsedSec) {
    if (elapsedSec < PHASES[0].endSec) return PHASES[0];
    if (elapsedSec < PHASES[1].endSec) return PHASES[1];
    return PHASES[2];
  }

  function showPhaseFlash(text) {
    phaseFlash.textContent = text;
    phaseFlash.classList.remove("show");
    void phaseFlash.offsetWidth; // trigger reflow
    phaseFlash.classList.add("show");
  }

  function spawnFeedback(text, x, y, good) {
    const badge = document.createElement("div");
    badge.className = `float-feedback ${good ? "good" : "bad"}`;
    badge.textContent = text;
    const clampedX = Math.max(58, Math.min(gameStage.clientWidth - 58, x));
    const clampedY = Math.max(30, Math.min(gameStage.clientHeight - 36, y));
    badge.style.left = `${clampedX}px`;
    badge.style.top = `${clampedY}px`;
    feedbackLayer.appendChild(badge);
    setTimeout(() => badge.remove(), 750);
  }

  function pickPositionForToast(cardW, cardH) {
    const stageW = gameStage.clientWidth;
    const stageH = gameStage.clientHeight;
    const railOffset = stageW > 500 ? 54 : 12;
    const usableW = Math.max(cardW, stageW - railOffset - 16);
    const maxX = railOffset + Math.max(0, usableW - cardW);
    const maxY = Math.max(16, stageH - cardH - 18);

    // 6 well-distributed slots so simultaneous bursts stay visible & swipeable
    const slots = [
      { fx: 0.06, fy: 0.06 },
      { fx: 0.94, fy: 0.14 },
      { fx: 0.08, fy: 0.46 },
      { fx: 0.92, fy: 0.56 },
      { fx: 0.12, fy: 0.86 },
      { fx: 0.88, fy: 0.88 }
    ];
    const slot = slots[slotCursor % slots.length];
    slotCursor++;

    const jitterX = (Math.random() - 0.5) * 32;
    const jitterY = (Math.random() - 0.5) * 28;

    const x = Math.round(Math.max(railOffset, Math.min(maxX, railOffset + (maxX - railOffset) * slot.fx + jitterX)));
    const y = Math.round(Math.max(14, Math.min(maxY, 14 + (maxY - 14) * slot.fy + jitterY)));
    return { x, y };
  }

  function pickNextPerson() {
    let candidates = roster.filter(p => p.id !== lastSenderId);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    lastSenderId = picked.id;
    return picked;
  }

  function pickMessageFor(person) {
    const pool = window.MESSAGES[person.roleKey];
    const template = pool[Math.floor(Math.random() * pool.length)];
    return template.replace(/\[Your Name\]/g, playerName);
  }

  function spawnToast(phase, now) {
    const person = pickNextPerson();
    const msg = pickMessageFor(person);

    const card = document.createElement("div");
    card.className = "chat-toast";
    card.style.zIndex = String(++zCounter);
    // Role labels and colors are intentionally HIDDEN during gameplay
    card.innerHTML = `
      <div class="toast-header">
        <span class="toast-app-label"><span class="toast-dot"></span>Teams Chat</span>
        <span>now</span>
      </div>
      <div class="toast-body">
        <div class="avatar-md" style="background:${person.color}"><img src="${person.avatar}" alt="${escapeHtml(person.name)}" /></div>
        <div class="toast-content">
          <div class="toast-sender">${escapeHtml(person.name)}</div>
          <div class="toast-msg">${escapeHtml(msg)}</div>
        </div>
      </div>
      <div class="toast-timer-track">
        <div class="toast-timer-fill"></div>
      </div>
      <div class="swipe-stamp stamp-reply">REPLY ✓</div>
      <div class="swipe-stamp stamp-decline">DECLINE ✕</div>
    `;

    toastLayer.appendChild(card);

    const cardW = card.offsetWidth || 300;
    const cardH = card.offsetHeight || 112;
    const pos = pickPositionForToast(cardW, cardH);
    card.style.left = `${pos.x}px`;
    card.style.top = `${pos.y}px`;

    const timerFill = card.querySelector(".toast-timer-fill");
    const stampReply = card.querySelector(".stamp-reply");
    const stampDecline = card.querySelector(".stamp-decline");

    const toastObj = {
      el: card,
      timerFill,
      stampReply,
      stampDecline,
      person,
      createdAt: now,
      ttlMs: phase.ttlMs,
      x: pos.x,
      y: pos.y,
      w: cardW,
      h: cardH,
      dragging: false,
      resolved: false
    };

    attachSwipeHandlers(toastObj);
    activeToasts.push(toastObj);
    window.teamsAudio.notify();
  }

  function resolveToast(toastObj, action) {
    if (toastObj.resolved || !gameRunning) return;
    toastObj.resolved = true;

    const now = performance.now();
    const remainMs = Math.max(0, toastObj.ttlMs - (now - toastObj.createdAt));
    const speedRatio = remainMs / toastObj.ttlMs; // 1.0 = instant, 0.0 = just expired
    const cx = toastObj.x + toastObj.w / 2;
    const cy = toastObj.y + toastObj.h / 2;

    const p = toastObj.person;
    stats.allTotal++;
    if (p.isBoss) stats.bossTotal++;
    else stats.clientTotal++;

    if (action === "expired") {
      score -= 50;
      stats.missed++;
      window.teamsAudio.wrong();
      spawnFeedback("MISSED -50", cx, cy, false);
      toastObj.el.classList.add("leaving");
      toastObj.el.style.transform = "scale(0.8)";
      toastObj.el.style.opacity = "0";
    } else {
      window.teamsAudio.swipe(action);
      const isCorrect = action === p.expectedAction;
      stats.allAnswered++;
      stats.allSpeedSum += speedRatio;
      if (p.isBoss) {
        stats.bossAnswered++;
        stats.bossSpeedSum += speedRatio;
      } else {
        stats.clientAnswered++;
        stats.clientSpeedSum += speedRatio;
      }

      if (isCorrect) {
        const gained = Math.max(20, Math.min(100, Math.round(speedRatio * 100)));
        score += gained;
        stats.correct++;
        stats.allCorrect++;
        if (p.isBoss) stats.bossCorrect++;
        else stats.clientCorrect++;
        window.teamsAudio.correct();
        spawnFeedback(`+${gained}`, cx, cy, true);
      } else {
        score -= 50;
        stats.wrong++;
        window.teamsAudio.wrong();
        spawnFeedback("WRONG -50", cx, cy, false);
      }

      const flyX = action === "right" ? 420 : -420;
      const rot = action === "right" ? 18 : -18;
      toastObj.el.classList.add("leaving");
      toastObj.el.style.transform = `translate(${flyX}px, -16px) rotate(${rot}deg)`;
      toastObj.el.style.opacity = "0";
    }

    gameScore.textContent = String(score);
    activeToasts = activeToasts.filter(t => t !== toastObj);
    setTimeout(() => toastObj.el.remove(), 240);
  }

  function attachSwipeHandlers(toastObj) {
    const el = toastObj.el;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let dx = 0;
    let dy = 0;

    el.addEventListener("pointerdown", e => {
      if (toastObj.resolved || !gameRunning) return;
      pointerId = e.pointerId;
      el.setPointerCapture(pointerId);
      el.style.zIndex = String(++zCounter);
      el.classList.remove("snapping");
      toastObj.dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      dx = 0;
      dy = 0;
    });

    el.addEventListener("pointermove", e => {
      if (pointerId !== e.pointerId || toastObj.resolved) return;
      dx = e.clientX - startX;
      dy = (e.clientY - startY) * 0.25;
      const rot = Math.max(-18, Math.min(18, dx * 0.08));
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;

      const progress = Math.min(1, Math.abs(dx) / SWIPE_THRESHOLD);
      if (dx > 0) {
        toastObj.stampReply.style.opacity = String(progress);
        toastObj.stampDecline.style.opacity = "0";
      } else {
        toastObj.stampDecline.style.opacity = String(progress);
        toastObj.stampReply.style.opacity = "0";
      }
    });

    const endDrag = e => {
      if (pointerId !== e.pointerId || toastObj.resolved) return;
      try { el.releasePointerCapture(pointerId); } catch (_) {}
      pointerId = null;
      toastObj.dragging = false;

      const dt = Math.max(1, performance.now() - startTime);
      const velocity = Math.abs(dx) / dt;

      if (Math.abs(dx) >= SWIPE_THRESHOLD || (Math.abs(dx) > 36 && velocity >= SWIPE_VELOCITY)) {
        resolveToast(toastObj, dx > 0 ? "right" : "left");
      } else {
        el.classList.add("snapping");
        el.style.transform = "translate(0, 0) rotate(0deg)";
        toastObj.stampReply.style.opacity = "0";
        toastObj.stampDecline.style.opacity = "0";
      }
    };

    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
  }

  function startGameplay() {
    clearInterval(orgTimerId);
    cancelAnimationFrame(gameRafId);

    toastLayer.innerHTML = "";
    feedbackLayer.innerHTML = "";
    activeToasts = [];
    score = 0;
    currentPhaseId = 1;
    lastSenderId = null;
    slotCursor = 0;
    resetStats();

    gameScore.textContent = "0";
    gameTimer.textContent = "30.0s";
    gameTimeFill.style.width = "100%";
    gameTimeFill.className = "game-time-fill";
    phaseBadge.textContent = PHASES[0].label;
    phaseBadge.className = "phase-badge phase-1";

    showScreen(screenGame);
    gameRunning = true;
    gameStartTime = performance.now();
    nextSpawnTime = gameStartTime + 350;
    showPhaseFlash("GO! 30s");

    gameRafId = requestAnimationFrame(gameLoop);
  }

  function gameLoop(now) {
    if (!gameRunning) return;

    const elapsedMs = now - gameStartTime;
    const elapsedSec = elapsedMs / 1000;
    const remainMs = Math.max(0, GAME_DURATION_MS - elapsedMs);

    // Update top timer UI
    gameTimer.textContent = `${(remainMs / 1000).toFixed(1)}s`;
    gameTimeFill.style.width = `${(remainMs / GAME_DURATION_MS) * 100}%`;

    // Check phase escalation
    const phase = getPhase(elapsedSec);
    if (phase.id !== currentPhaseId) {
      currentPhaseId = phase.id;
      phaseBadge.textContent = phase.label;
      phaseBadge.className = `phase-badge phase-${phase.id}`;
      gameTimeFill.className = `game-time-fill ${phase.barClass}`;
      window.teamsAudio.phaseUp();
      showPhaseFlash(phase.label);
    }

    // Spawn simultaneous burst of toast pop-ups
    if (now >= nextSpawnTime && activeToasts.length < phase.maxActive && remainMs > 450) {
      const burstSize = phase.burstMin + Math.floor(Math.random() * (phase.burstMax - phase.burstMin + 1));
      const room = phase.maxActive - activeToasts.length;
      const toSpawn = Math.min(burstSize, room);
      for (let b = 0; b < toSpawn; b++) {
        spawnToast(phase, now);
      }
      // Slight natural jitter so rhythm feels lively
      const jitter = (Math.random() - 0.5) * (phase.spawnMs * 0.2);
      nextSpawnTime = now + Math.max(320, phase.spawnMs + jitter);
    }

    // Update per-toast timer bars & expire overdue toasts
    for (let i = activeToasts.length - 1; i >= 0; i--) {
      const t = activeToasts[i];
      const age = now - t.createdAt;
      const ratio = Math.max(0, 1 - age / t.ttlMs);
      t.timerFill.style.transform = `scaleX(${ratio})`;
      if (ratio < 0.35) {
        t.timerFill.style.background = "#c50f1f";
      } else if (ratio < 0.65) {
        t.timerFill.style.background = "#d97706";
      }
      if (age >= t.ttlMs) {
        resolveToast(t, "expired");
      }
    }

    if (remainMs <= 0) {
      finishGame();
      return;
    }

    gameRafId = requestAnimationFrame(gameLoop);
  }

  // ---- Screen 4: Hexagon Analysis ----
  function computeHexScores() {
    const pct = (num, den) => den > 0 ? Math.round(Math.max(0, Math.min(100, (num / den) * 100))) : 0;

    // Speed metrics: average reaction speed ratio among answered messages (scaled 0-100)
    // If none answered in a category, score is 0.
    const teamwork           = pct(stats.bossSpeedSum, stats.bossTotal);
    const trustedTeammember  = pct(stats.bossCorrect, stats.bossTotal);
    const clientRelationship = pct(stats.clientCorrect, stats.clientTotal);
    const clientEngagement   = pct(stats.clientSpeedSum, stats.clientTotal);
    const attitude           = pct(stats.allSpeedSum, stats.allTotal);
    const detailMinded       = pct(stats.allCorrect, stats.allTotal);

    return [
      teamwork,           // 1. Teamwork
      trustedTeammember,  // 2. Trusted Teammember
      clientRelationship, // 3. Client Relationship
      clientEngagement,   // 4. Client engagement
      attitude,           // 5. Attitude
      detailMinded        // 6. Detail minded
    ];
  }

  function getPerformanceTitle(avg) {
    if (avg >= 85) return "Executive Whisperer";
    if (avg >= 70) return "Deal Desk Ace";
    if (avg >= 55) return "Solid Transaction Manager";
    if (avg >= 40) return "Inbox Juggler";
    return "Chaos Survivor";
  }

  function drawHexagonChart(ctx, cx, cy, maxR, values, options = {}) {
    const sides = 6;
    const startAngle = -Math.PI / 2;
    const labelColor = options.labelColor || "#242424";
    const gridColor = options.gridColor || "#d7daf2";
    const accent = options.accent || "#6264a7";
    const fill = options.fill || "rgba(98, 100, 167, 0.28)";

    ctx.save();

    // Background rings (20%, 40%, 60%, 80%, 100%)
    for (let ring = 1; ring <= 5; ring++) {
      const r = (maxR * ring) / 5;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = startAngle + (i * Math.PI * 2) / sides;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = ring === 5 ? "#f7f8fe" : "transparent";
      if (ring === 5) ctx.fill();
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = ring === 5 ? 1.8 : 1;
      ctx.stroke();
    }

    // Spokes
    for (let i = 0; i < sides; i++) {
      const angle = startAngle + (i * Math.PI * 2) / sides;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Data polygon
    ctx.beginPath();
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const val = Math.max(0, Math.min(100, values[i]));
      const r = (maxR * val) / 100;
      const angle = startAngle + (i * Math.PI * 2) / sides;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      pts.push({ x, y, val });
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Data points
    pts.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Headers ONLY + numeric score (no explanation text)
    const labelOffset = options.labelOffset || 30;
    const labelSize = options.labelSize || 13.5;
    const scoreSize = options.scoreSize || 15;
    for (let i = 0; i < sides; i++) {
      const angle = startAngle + (i * Math.PI * 2) / sides;
      const lx = cx + Math.cos(angle) * (maxR + labelOffset);
      const ly = cy + Math.sin(angle) * (maxR + labelOffset - 2);

      const cos = Math.cos(angle);
      if (cos > 0.25) ctx.textAlign = "left";
      else if (cos < -0.25) ctx.textAlign = "right";
      else ctx.textAlign = "center";

      ctx.textBaseline = "middle";
      ctx.fillStyle = labelColor;
      ctx.font = `700 ${labelSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillText(HEX_LABELS[i], lx, ly - Math.round(scoreSize * 0.55));

      ctx.fillStyle = accent;
      ctx.font = `800 ${scoreSize}px 'Segoe UI', Arial, sans-serif`;
      ctx.fillText(`${values[i]}`, lx, ly + Math.round(scoreSize * 0.72));
    }

    ctx.restore();
  }

  function renderHexagonCanvas(values) {
    const ctx = hexagonCanvas.getContext("2d");
    const w = hexagonCanvas.width;
    const h = hexagonCanvas.height;
    ctx.clearRect(0, 0, w, h);
    drawHexagonChart(ctx, w / 2, h / 2 + 2, 128, values);
  }

  function finishGame() {
    gameRunning = false;
    cancelAnimationFrame(gameRafId);
    window.teamsAudio.finish();

    // Any remaining unswiped pop-ups when clock hits 0 simply fade away
    activeToasts.forEach(t => t.el.remove());
    activeToasts = [];

    lastHexScores = computeHexScores();
    const avg = Math.round(lastHexScores.reduce((a, b) => a + b, 0) / 6);

    resultPlayerName.textContent = `${playerName} — Transaction Manager`;
    resultTitle.textContent = getPerformanceTitle(avg);
    finalScoreValue.textContent = String(score);
    statCorrect.textContent = String(stats.correct);
    statWrong.textContent = String(stats.wrong);
    statMissed.textContent = String(stats.missed);
    shareFeedback.textContent = "";

    renderHexagonCanvas(lastHexScores);
    showScreen(screenResult);
  }

  // ---- Share Instagram Story-style Card (9:16 - 1080x1920) ----
  function buildStoryCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");

    // Full-bleed vibrant Teams -> Story gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bgGrad.addColorStop(0, "#3b3c6e");
    bgGrad.addColorStop(0.5, "#6264a7");
    bgGrad.addColorStop(1, "#4f52b2");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle decorative glow circles
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.beginPath();
    ctx.arc(930, 260, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(140, 1680, 300, 0, Math.PI * 2);
    ctx.fill();

    // Top badge
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    roundRect(ctx, 290, 128, 500, 56, 28);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("A HAPPY DAY IN THE ACCOUNT", canvas.width / 2, 156);

    // Player Name & Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 66px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(playerName, canvas.width / 2, 268);

    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.font = "600 30px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`Transaction Manager  •  ${resultTitle.textContent}`, canvas.width / 2, 330);

    // Main white Story Card
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 72, 410, canvas.width - 144, 1230, 44);
    ctx.fill();

    // Score section
    ctx.fillStyle = "#616161";
    ctx.font = "700 24px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("FINAL SCORE", canvas.width / 2, 495);

    ctx.fillStyle = "#464775";
    ctx.font = "900 128px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(score), canvas.width / 2, 608);

    // Stat pills row
    const statItems = [
      { label: "Correct", val: stats.correct, color: "#107c10", bg: "#dff6dd" },
      { label: "Wrong",   val: stats.wrong,   color: "#c50f1f", bg: "#fde7e9" },
      { label: "Missed",  val: stats.missed,  color: "#8a6d00", bg: "#fff4ce" }
    ];
    const pillW = 240;
    const pillGap = 32;
    const startX = (canvas.width - (pillW * 3 + pillGap * 2)) / 2;
    statItems.forEach((s, i) => {
      const px = startX + i * (pillW + pillGap);
      ctx.fillStyle = s.bg;
      roundRect(ctx, px, 710, pillW, 96, 20);
      ctx.fill();
      ctx.fillStyle = s.color;
      ctx.font = "800 34px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(String(s.val), px + pillW / 2, 745);
      ctx.font = "700 18px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(s.label.toUpperCase(), px + pillW / 2, 780);
    });

    // Hexagon chart (large & crisp for IG Story)
    drawHexagonChart(ctx, canvas.width / 2, 1215, 255, lastHexScores, {
      labelColor: "#242424",
      gridColor: "#d7daf2",
      accent: "#6264a7",
      fill: "rgba(98, 100, 167, 0.28)",
      labelSize: 23,
      scoreSize: 27,
      labelOffset: 44
    });

    // Footer tagline
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "700 28px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Reply to Your Boss. Decline the Annoying Clients!!", canvas.width / 2, 1745);

    ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
    ctx.font = "600 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("Can you survive 30 seconds in the Deal Desk?", canvas.width / 2, 1795);

    return canvas;
  }

  async function shareStoryCard() {
    shareFeedback.textContent = "Preparing IG Story image...";
    const canvas = buildStoryCanvas();
    const safeName = playerName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "player";
    const fileName = `teams-swipe-story-${safeName}.png`;

    canvas.toBlob(async blob => {
      if (!blob) {
        shareFeedback.textContent = "Could not create image. Please try again.";
        return;
      }

      const file = new File([blob], fileName, { type: "image/png" });

      // Prefer native OS Share Sheet (lets mobile users send directly to Instagram Stories, etc.)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: "A Happy Day in the Account",
            text: `${playerName} scored ${score} on Teams Swipe!`
          });
          shareFeedback.textContent = "Shared!";
          return;
        } catch (err) {
          if (err && err.name === "AbortError") {
            shareFeedback.textContent = "";
            return;
          }
        }
      }

      // Fallback: Download the 9:16 IG Story PNG directly
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = fileName;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      shareFeedback.textContent = "IG Story PNG (1080×1920) saved! Upload it to your Story.";
    }, "image/png");
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---- Events ----
  muteBtn.addEventListener("click", () => {
    window.teamsAudio.init();
    const muted = window.teamsAudio.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  startBtn.addEventListener("click", () => {
    window.teamsAudio.init();
    const typed = playerNameInput.value.trim();
    playerName = typed || "Player";
    try { localStorage.setItem("teamsSwipePlayerName", typed); } catch (_) {}
    startOrgPhase();
  });

  playerNameInput.addEventListener("keydown", e => {
    if (e.key === "Enter") startBtn.click();
  });

  playAgainBtn.addEventListener("click", () => {
    window.teamsAudio.init();
    startOrgPhase();
  });

  shareStoryBtn.addEventListener("click", shareStoryCard);
})();
