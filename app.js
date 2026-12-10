
/* ============================================================================
   MYRIAD — SOVEREIGN LIFE & EVENT ATLAS ENGINE
   100% Self-Contained Vanilla JS · High-DPI Canvas · SVG · Web Audio API
   ============================================================================ */
(() => {
  'use strict';

  const STORAGE_KEY = 'myriad_sovereign_atlas_v1';
  const MS_PER_DAY = 86400000;
  const EARTH_ORBIT_KM_S = 29.78;

  const THEMES = {
    gold: { accent: '#2347d9', soft: '#e5eaff', border: '#9fb0f2', glow: 'transparent' },
    cobalt:  { accent: '#4F8CFF', soft: 'rgba(79,140,255,0.15)',  border: 'rgba(79,140,255,0.45)',  glow: 'rgba(79,140,255,0.28)' },
    crimson: { accent: '#FF5C5C', soft: 'rgba(255,92,92,0.15)',   border: 'rgba(255,92,92,0.45)',   glow: 'rgba(255,92,92,0.28)' },
    emerald: { accent: '#34D399', soft: 'rgba(52,211,153,0.15)',  border: 'rgba(52,211,153,0.45)',  glow: 'rgba(52,211,153,0.28)' }
  };

  const DAILY_TAGS = [
    'Trained', 'Deep Work', 'Family Time', 'Learned', 'Built Something',
    'Outdoors', 'Overthought', 'Good Rest', 'Social', 'Curveball'
  ];

  const DEFAULT_STATE = {
    activeTab: 'command',
    identity: {
      callsign: 'Me',
      seedPhrase: 'my-finite-orbit',
      motto: 'Measure your days, inhabit every one of them.',
      theme: 'gold'
    },
    config: {
      birthDate: '2000-01-01', onboarded: false,
      lifespan: 76,
      wakeHour: 7,
      sleepHour: 23,
      notifTime: '08:00',
      lastNotifDate: ''
    },
    tax: { sleep: 8.0, scroll: 2.75, work: 5.0, maint: 3.25, scrollCap: 0.5 },
    experiences: [
      { id: 'ex1', name: 'Dinners / Visits with Parents', icon: '', freq: 12, unit: 'year', cat: 'Relationships' },
      { id: 'ex2', name: 'Deep Workouts / Training', icon: '', freq: 4, unit: 'week', cat: 'Health' },
      { id: 'ex3', name: 'Books Finished', icon: '', freq: 12, unit: 'year', cat: 'Growth' },
      { id: 'ex4', name: 'New Cities / Trips Explored', icon: '', freq: 2, unit: 'year', cat: 'Adventure' },
      { id: 'ex5', name: 'Late-Night Talks with Friends', icon: '', freq: 2, unit: 'month', cat: 'Relationships' },
      { id: 'ex6', name: 'Major Projects / Skills Built', icon: '', freq: 2, unit: 'year', cat: 'Growth' },
      { id: 'ex7', name: 'Festivals / Rainy Evenings', icon: '', freq: 10, unit: 'year', cat: 'Joy' }
    ],
    domains: [
      { id: 'd1', name: 'Sleep & Recovery', hrs: 8.0, color: '#4F8CFF' },
      { id: 'd2', name: 'Deep Work / Building', hrs: 4.0, color: '#34D399' },
      { id: 'd3', name: 'Learning & Mastery', hrs: 1.5, color: '#A78BFA' },
      { id: 'd4', name: 'Training / Health', hrs: 1.0, color: '#2DD4BF' },
      { id: 'd5', name: 'Family & People', hrs: 1.5, color: '#E5B869' },
      { id: 'd6', name: 'Meals, Chores & Commute', hrs: 3.0, color: '#64748B' },
      { id: 'd7', name: 'Scrolling / Passive Screen', hrs: 2.5, color: '#FF5C5C' },
      { id: 'd8', name: 'Overthinking & Friction', hrs: 1.0, color: '#F97316' },
      { id: 'd9', name: 'Joy, Hobbies & Play', hrs: 1.5, color: '#F472B6' }
    ],
    chronicle: [],
    map: { scale: 'weeks', overlay: 'standard' },
    milestones: [],
    focusSessions: [],
    logs: {},
    urgesDefeated: 0,
    reclaimedMins: 0
  };

  let state = loadState();
  let costMode = 'hours';
  let receiptMode = 'scroll';
  let wallStyle = 'minimal';
  let selectedDailyTags = new Set();

  // ==================== UTILITIES ====================
  function esc(x) {
    return String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  }

  function formatDateKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const p = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...p,
        identity: { ...DEFAULT_STATE.identity, ...(p.identity || {}) },
        config: { ...DEFAULT_STATE.config, ...(p.config || {}) },
        tax: { ...DEFAULT_STATE.tax, ...(p.tax || {}) },
        map: { ...DEFAULT_STATE.map, ...(p.map || {}) }
      };
    } catch { return structuredClone(DEFAULT_STATE); }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { toast('Could not save. Export a backup from Settings.'); }
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function applyTheme(themeKey) {
    const t = THEMES[themeKey] || THEMES.gold;
    const root = document.documentElement.style;
    root.setProperty('--accent', t.accent);
    root.setProperty('--accent-soft', t.soft);
    root.setProperty('--accent-border', t.border);
    root.setProperty('--accent-glow', t.glow);
    document.querySelectorAll('.theme-swatch').forEach(b => b.classList.toggle('active', b.dataset.theme === themeKey));
  }

  // ==================== 1-OF-1 SOVEREIGN GENESIS ENGINE ====================
  function computeSovereignHash() {
    const str = `${state.identity.callsign}|${state.config.birthDate}|${state.identity.seedPhrase}`;
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 0x01000193);
      h2 = Math.imul(h2 ^ (c + i), 2654435761);
    }
    const hex1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
    const hex2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
    return {
      serial: `MYR-${hex1.slice(0, 4)}-${hex2.slice(0, 4)}`,
      bits: (h1 >>> 0),
      bits2: (h2 >>> 0)
    };
  }

  function buildSigilSVG(size = 32, strokeColor = 'var(--accent)') {
    const { bits, bits2 } = computeSovereignHash();
    const cx = 50, cy = 50;
    const spokes = 6 + (bits % 7); // 6 to 12 spokes
    const innerR = 14 + ((bits >> 4) % 12);
    const outerR = 38;
    const rotOffset = ((bits2 % 360) * Math.PI) / 180;

    let paths = `<circle cx="50" cy="50" r="44" fill="none" stroke="${strokeColor}" stroke-width="2" opacity="0.45"/>`;
    paths += `<circle cx="50" cy="50" r="${innerR}" fill="none" stroke="${strokeColor}" stroke-width="2.2" opacity="0.9"/>`;

    let polyPts = [];
    for (let i = 0; i < spokes; i++) {
      const ang = rotOffset + (i / spokes) * Math.PI * 2;
      const x1 = cx + Math.cos(ang) * innerR;
      const y1 = cy + Math.sin(ang) * innerR;
      const x2 = cx + Math.cos(ang) * outerR;
      const y2 = cy + Math.sin(ang) * outerR;
      paths += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${strokeColor}" stroke-width="1.8" opacity="0.8"/>`;
      if ((bits2 >> (i % 16)) & 1) {
        paths += `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.6" fill="${strokeColor}"/>`;
      }
      polyPts.push(`${(cx + Math.cos(ang) * ((innerR + outerR) / 2)).toFixed(1)},${(cy + Math.sin(ang) * ((innerR + outerR) / 2)).toFixed(1)}`);
    }
    paths += `<polygon points="${polyPts.join(' ')}" fill="none" stroke="${strokeColor}" stroke-width="1.4" opacity="0.55"/>`;
    paths += `<circle cx="50" cy="50" r="4" fill="${strokeColor}"/>`;

    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;
  }

  function drawSigilOnCanvas(ctx, cx, cy, radius, color, alpha = 0.25) {
    const { bits, bits2 } = computeSovereignHash();
    const spokes = 6 + (bits % 7);
    const innerR = radius * (0.32 + ((bits >> 4) % 12) / 50);
    const outerR = radius * 0.86;
    const rotOffset = ((bits2 % 360) * Math.PI) / 180;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.5, radius * 0.025);

    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2); ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const ang = rotOffset + (i / spokes) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const ang = rotOffset + ((i % spokes) / spokes) * Math.PI * 2;
      const midR = (innerR + outerR) * 0.5;
      const px = cx + Math.cos(ang) * midR;
      const py = cy + Math.sin(ang) * midR;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function refreshIdentityUI() {
    const { serial } = computeSovereignHash();
    document.getElementById('header-sigil').innerHTML = buildSigilSVG(28);
    document.getElementById('header-edition').textContent = `EDITION 1 OF 1 · ${serial}`;
    document.getElementById('studio-sigil-preview').innerHTML = buildSigilSVG(64);
    document.getElementById('studio-hash').textContent = serial;
    document.getElementById('cmd-callsign-badge').textContent = `${state.identity.callsign} · TARGET ${state.config.lifespan}Y`;
  }

  // ==================== MORTALITY & TELEMETRY MATH ====================
  function getLifeBounds() {
    const [y, m, d] = state.config.birthDate.split('-').map(Number);
    const birth = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
    const target = new Date(y + Number(state.config.lifespan), (m || 1) - 1, d || 1, 0, 0, 0, 0);
    return { birth, target };
  }

  function getLifeDayNumber(dateStr) {
    const { birth } = getLifeBounds();
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return Math.floor((dt - birth) / MS_PER_DAY) + 1;
  }

  function getTelemetry(now = new Date()) {
    const { birth, target } = getLifeBounds();
    const totalMs = Math.max(1, target - birth);
    const livedMs = Math.max(0, now - birth);
    const leftMs = Math.max(0, target - now);

    const livedDays = livedMs / MS_PER_DAY;
    const leftDays = leftMs / MS_PER_DAY;
    const pctLived = Math.min(100, (livedMs / totalMs) * 100);
    const exactAge = livedDays / 365.2425;
    const wakingRatio = Math.max(0.1, (24 - state.tax.sleep) / 24);
    const wakingDaysLeft = leftDays * wakingRatio;

    let years = 0, months = 0, days = 0, hours = 0, mins = 0, secs = 0;
    if (now < target) {
      years = target.getFullYear() - now.getFullYear();
      months = target.getMonth() - now.getMonth();
      days = target.getDate() - now.getDate();
      hours = target.getHours() - now.getHours();
      mins = target.getMinutes() - now.getMinutes();
      secs = target.getSeconds() - now.getSeconds();
      if (secs < 0) { secs += 60; mins--; }
      if (mins < 0) { mins += 60; hours--; }
      if (hours < 0) { hours += 24; days--; }
      if (days < 0) {
        days += new Date(target.getFullYear(), target.getMonth(), 0).getDate();
        months--;
      }
      if (months < 0) { months += 12; years--; }
    }

    return { birth, target, livedMs, leftMs, livedDays, leftDays, pctLived, exactAge, wakingDaysLeft, cd: { years, months, days, hours, mins, secs } };
  }

  function getTotalReclaimedHours() {
    const focusMins = state.focusSessions.reduce((a, s) => a + s.mins, 0);
    return (focusMins + (state.reclaimedMins || 0)) / 60;
  }

  // ==================== TAB 1: 60FPS MYRIAD COMPLICATION DIAL ====================
  const dialCanvas = document.getElementById('myriad-dial');
  const dialCtx = dialCanvas.getContext('2d');

  function resizeDial() {
    const rect = dialCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sz = Math.max(260, Math.floor(rect.width));
    dialCanvas.width = sz * dpr;
    dialCanvas.height = sz * dpr;
    dialCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawDial() {
    const now = new Date();
    const t = getTelemetry(now);
    const W = dialCanvas.width / Math.min(window.devicePixelRatio || 1, 2);
    const cx = W / 2, cy = W / 2;
    const scale = W / 350;
    const accent = (THEMES[state.identity.theme] || THEMES.gold).accent;

    dialCtx.clearRect(0, 0, W, W);

    // Subtle 1-of-1 Sovereign Sigil watermark inside inner dial
    drawSigilOnCanvas(dialCtx, cx, cy, 62 * scale, accent, 0.14);

    // 60 Precision Bezel Ticks
    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = (major ? 160 : 165) * scale;
      const r2 = 170 * scale;
      dialCtx.beginPath();
      dialCtx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      dialCtx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      dialCtx.strokeStyle = major ? accent : 'rgba(23,32,58,0.12)';
      dialCtx.globalAlpha = major ? 0.55 : 1;
      dialCtx.lineWidth = (major ? 1.8 : 1) * scale;
      dialCtx.stroke();
    }
    dialCtx.globalAlpha = 1;

    const secFrac = (now.getSeconds() + now.getMilliseconds() / 1000) / 60;
    const minFrac = (now.getMinutes() + secFrac) / 60;
    const hrFrac = ((now.getHours() % 12) + minFrac) / 12;
    const dayFrac = (now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400;
    const yStart = new Date(now.getFullYear(), 0, 1);
    const yEnd = new Date(now.getFullYear() + 1, 0, 1);
    const yearFrac = (now - yStart) / (yEnd - yStart);
    const lifeFrac = t.pctLived / 100;

    const rings = [
      { r: 150, w: 2.5, f: secFrac, color: '#4F8CFF' },
      { r: 138, w: 3.0, f: minFrac, color: '#9CA3AF' },
      { r: 125, w: 3.5, f: hrFrac, color: '#E5E7EB' },
      { r: 111, w: 4.5, f: dayFrac, color: '#34D399' },
      { r: 96,  w: 5.5, f: yearFrac, color: '#A78BFA' },
      { r: 79,  w: 7.0, f: lifeFrac, color: accent }
    ];

    rings.forEach(ring => {
      const rr = ring.r * scale;
      dialCtx.beginPath();
      dialCtx.arc(cx, cy, rr, 0, Math.PI * 2);
      dialCtx.strokeStyle = 'rgba(23,32,58,0.05)';
      dialCtx.lineWidth = ring.w * scale;
      dialCtx.stroke();

      const endA = -Math.PI / 2 + Math.max(0.004, ring.f) * Math.PI * 2;
      dialCtx.beginPath();
      dialCtx.arc(cx, cy, rr, -Math.PI / 2, endA);
      dialCtx.strokeStyle = ring.color;
      dialCtx.lineWidth = ring.w * scale;
      dialCtx.lineCap = 'round';
      dialCtx.stroke();
    });

    // Center Typography
    dialCtx.textAlign = 'center';
    dialCtx.fillStyle = '#9CA3AF';
    dialCtx.font = `700 ${Math.round(9 * scale)}px "SF Mono", monospace`;
    dialCtx.fillText('DAYS REMAINING', cx, cy - 18 * scale);

    dialCtx.fillStyle = '#17203A';
    dialCtx.font = `800 ${Math.round(30 * scale)}px "SF Mono", monospace`;
    dialCtx.fillText(Math.floor(t.leftDays).toLocaleString(), cx, cy + 12 * scale);

    dialCtx.fillStyle = accent;
    dialCtx.font = `700 ${Math.round(10 * scale)}px "SF Mono", monospace`;
    dialCtx.fillText(`${t.pctLived.toFixed(2)}% ELAPSED`, cx, cy + 30 * scale);

    requestAnimationFrame(drawDial);
  }

  function updateLiveTelemetry() {
    const now = new Date();
    const t = getTelemetry(now);

    document.getElementById('cd-y').textContent = t.cd.years;
    document.getElementById('cd-mo').textContent = t.cd.months;
    document.getElementById('cd-d').textContent = t.cd.days;
    document.getElementById('cd-h').textContent = String(t.cd.hours).padStart(2, '0');
    document.getElementById('cd-m').textContent = String(t.cd.mins).padStart(2, '0');
    document.getElementById('cd-s').textContent = String(t.cd.secs).padStart(2, '0');

    document.getElementById('kpi-day-num').textContent = `Day #${(Math.floor(t.livedDays) + 1).toLocaleString()}`;
    document.getElementById('kpi-exact-age').textContent = t.exactAge.toFixed(9);
    document.getElementById('kpi-waking-left').textContent = Math.floor(t.wakingDaysLeft).toLocaleString();
    document.getElementById('kpi-reclaimed').textContent = `${getTotalReclaimedHours().toFixed(1)}h`;

    // Progress bars
    const dayPct = ((now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()) / 86400) * 100;
    const weekPct = (((now.getDay() * 86400) + now.getHours() * 3600 + now.getMinutes() * 60) / (7 * 86400)) * 100;
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const monthPct = (((now.getDate() - 1) + dayPct / 100) / daysInMonth) * 100;
    const yStart = new Date(now.getFullYear(), 0, 1), yEnd = new Date(now.getFullYear() + 1, 0, 1);
    const yearPct = ((now - yStart) / (yEnd - yStart)) * 100;

    const setPB = (id, pct) => {
      document.getElementById(`pb-${id}`).style.width = `${pct.toFixed(1)}%`;
      document.getElementById(`pb-${id}-txt`).textContent = `${pct.toFixed(1)}%`;
    };
    setPB('day', dayPct); setPB('week', weekPct); setPB('month', monthPct); setPB('year', yearPct); setPB('life', t.pctLived);

    // Cosmic & Biological
    const km = (t.livedMs / 1000) * EARTH_ORBIT_KM_S;
    document.getElementById('bio-km').textContent = `${(km / 1e9).toFixed(4)}B km`;
    document.getElementById('bio-rot').textContent = Math.floor(t.livedDays).toLocaleString();
    document.getElementById('bio-heart').textContent = `${((t.livedDays * 1440 * 72) / 1e6).toFixed(1)}M`;
    document.getElementById('bio-breath').textContent = `${((t.livedDays * 1440 * 16) / 1e6).toFixed(1)}M`;
    document.getElementById('bio-weekends').textContent = Math.floor(t.leftDays / 7).toLocaleString();
    document.getElementById('bio-seasons').textContent = `${Math.floor(t.leftDays / 91.3)} / ${Math.floor(t.leftDays / 29.53)}`;

    renderCircadianArc(now);
    checkBrowserNotif(now, Math.floor(t.leftDays));
  }

  function renderCircadianArc(now) {
    const wake = Number(state.config.wakeHour) || 7;
    const sleep = Number(state.config.sleepHour) || 23;
    const hr = now.getHours() + now.getMinutes() / 60;
    const span = Math.max(1, sleep - wake);
    const frac = Math.min(1, Math.max(0, (hr - wake) / span));
    const accent = (THEMES[state.identity.theme] || THEMES.gold).accent;

    document.getElementById('circ-wake-lbl').textContent = `Wake ${String(wake).padStart(2, '0')}:00`;
    document.getElementById('circ-sleep-lbl').textContent = `Sleep ${String(sleep).padStart(2, '0')}:00`;
    document.getElementById('circadian-phase').textContent = hr < wake || hr >= sleep ? 'SLEEP / RECOVERY' : `${(frac * 100).toFixed(0)}% OF WAKING DAY`;

    // Quadratic bezier arc from (24,142) through (250,-20) to (476,142)
    const t = frac;
    const sx = (1 - t) * (1 - t) * 24 + 2 * (1 - t) * t * 250 + t * t * 476;
    const sy = (1 - t) * (1 - t) * 142 + 2 * (1 - t) * t * (-20) + t * t * 142;

    document.getElementById('circadian-svg').innerHTML = `
      <line x1="20" y1="142" x2="480" y2="142" stroke="rgba(23,32,58,0.1)" stroke-dasharray="4 4" />
      <path d="M 24 142 Q 250 -20 476 142" fill="none" stroke="rgba(23,32,58,0.14)" stroke-width="3" />
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="9" fill="${accent}" />
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="16" fill="${accent}" opacity="0.2" />
    `;
  }

  function updateLifeCost() {
    const { wakingDaysLeft } = getTelemetry();
    const wakingHrsLeft = Math.max(1, wakingDaysLeft * 24);
    let hrs = 0, label = '';
    if (costMode === 'hours') {
      hrs = Math.max(0, parseFloat(document.getElementById('cost-hrs').value) || 0);
      label = document.getElementById('cost-hrs-lbl').value.trim() || 'This activity';
    } else {
      const price = Math.max(0, parseFloat(document.getElementById('cost-price').value) || 0);
      const wage = Math.max(0.1, parseFloat(document.getElementById('cost-wage').value) || 1);
      hrs = price / wage;
      label = `A ${price.toLocaleString()} purchase at ${wage}/hr`;
    }
    const eqDays = hrs / 24;
    const pct = (hrs / wakingHrsLeft) * 100;
    document.getElementById('cost-days-out').textContent = `${eqDays.toFixed(2)} life-days`;
    document.getElementById('cost-pct-out').textContent = `${pct.toFixed(5)}% of remaining waking life`;
    document.getElementById('cost-note-out').textContent = `${label} equals ${hrs.toFixed(1)} hours of your finite waking existence.`;
  }

  // ==================== TAB 2: LIFE ATLAS — THE 1,000 THINGS ====================
  function renderAtlasTab() {
    const { livedDays, leftDays } = getTelemetry();
    const mult = { day: 1, week: 1 / 7, month: 1 / 30.4375, year: 1 / 365.2425 };

    // Module A: Experiences
    const expGrid = document.getElementById('exp-grid');
    expGrid.innerHTML = state.experiences.map(ex => {
      const perDay = ex.freq * (mult[ex.unit] || mult.year);
      const remaining = Math.round(leftDays * perDay);
      const past = Math.round(livedDays * perDay);
      return `
        <div class="stat-box" style="display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <div>
              <div style="font-size:16px;"><strong style="font-size:13px;">${esc(ex.name)}</strong></div>
              <span class="cat-pill" style="margin-top:4px;">${esc(ex.cat)}</span>
            </div>
            <button class="btn" data-del-exp="${ex.id}" style="padding:2px 6px; font-size:10px;">✕</button>
          </div>
          <div style="display:flex; align-items:baseline; justify-content:space-between; margin-top:4px;">
            <div>
              <div class="stat-value accent" style="font-size:22px;">${remaining.toLocaleString()}</div>
              <div class="stat-note">remaining · ~${past.toLocaleString()} lived</div>
            </div>
            <div style="display:flex; align-items:center; gap:4px;">
              <input type="number" min="0.1" step="0.5" value="${ex.freq}" data-edit-exp="${ex.id}" style="width:58px; padding:4px 6px; font-size:12px;" />
              <span class="dim" style="font-size:10px;">/${esc(ex.unit)}</span>
            </div>
          </div>
        </div>`;
    }).join('');

    // Module B: Full-Spectrum Daily Domains
    const totalHrs = state.domains.reduce((a, d) => a + Number(d.hrs || 0), 0);
    const badge = document.getElementById('fs-total-badge');
    badge.textContent = `${totalHrs.toFixed(1)}h / 24h`;
    badge.className = `mono ${Math.abs(totalHrs - 24) < 0.25 ? 'emerald' : 'crimson'}`;

    document.getElementById('fs-domains-grid').innerHTML = state.domains.map(d => {
      const yrsLeft = (leftDays * (d.hrs / 24)) / 365.2425;
      return `
        <div class="stat-box" style="border-left:3px solid ${esc(d.color)};">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="font-size:12px;">${esc(d.name)}</strong>
            <span class="mono" style="font-size:12px; color:${esc(d.color)};">${Number(d.hrs).toFixed(2)}h · ${yrsLeft.toFixed(1)}y</span>
          </div>
          <input type="range" min="0" max="12" step="0.25" value="${d.hrs}" data-dom-sl="${d.id}" />
        </div>`;
    }).join('');

    const barTotal = Math.max(24, totalHrs);
    document.getElementById('fs-bar').innerHTML = state.domains.map(d =>
      `<div style="width:${(d.hrs / barTotal) * 100}%; background:${esc(d.color)};" title="${esc(d.name)}: ${d.hrs}h/day"></div>`
    ).join('');

    // Module C: Life Chronicle
    document.getElementById('chronicle-count').textContent = `${state.chronicle.length} EVENTS LOGGED`;
    const list = document.getElementById('chronicle-list');
    if (!state.chronicle.length) {
      list.innerHTML = `<div class="muted">No events logged yet. Record your first real-life milestone or curveball above.</div>`;
    } else {
      const sorted = [...state.chronicle].sort((a, b) => b.date.localeCompare(a.date));
      list.innerHTML = sorted.map(c => {
        const imp = Number(c.impact);
        const impColor = imp > 0 ? 'var(--emerald)' : imp < 0 ? 'var(--crimson)' : 'var(--text-secondary)';
        const dayNum = getLifeDayNumber(c.date);
        return `
          <div class="stat-box" style="display:flex; flex-direction:column; gap:6px; border-top:2px solid ${impColor};">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div>
                <strong style="font-size:13px;">${esc(c.title)}</strong>
                <div style="display:flex; gap:6px; align-items:center; margin-top:3px; flex-wrap:wrap;">
                  <span class="cat-pill">${esc(c.cat)}</span>
                  <span class="mono dim" style="font-size:10px;">${esc(c.date)} · Day #${dayNum.toLocaleString()}</span>
                </div>
              </div>
              <button class="btn" data-del-chr="${c.id}" style="padding:2px 6px; font-size:10px;">✕</button>
            </div>
            ${c.note ? `<div class="muted" style="font-size:12px;">${esc(c.note)}</div>` : ''}
            <div class="mono" style="font-size:11px; color:${impColor};">Impact: ${imp > 0 ? '+' : ''}${imp} / 5</div>
          </div>`;
      }).join('');
    }
  }

  // ==================== TAB 3: TIME TAX & ATTENTION LEDGER ====================
  function renderTaxTab() {
    const { leftDays } = getTelemetry();
    const tx = state.tax;
    const free = Math.max(0, 24 - (tx.sleep + tx.scroll + tx.work + tx.maint));
    const waking = Math.max(0.1, 24 - tx.sleep);

    document.getElementById('tx-sl-sleep').value = tx.sleep;
    document.getElementById('tx-sl-scroll').value = tx.scroll;
    document.getElementById('tx-sl-work').value = tx.work;
    document.getElementById('tx-sl-maint').value = tx.maint;

    document.getElementById('tx-lbl-sleep').textContent = `${tx.sleep.toFixed(2)}h`;
    document.getElementById('tx-lbl-scroll').textContent = `${tx.scroll.toFixed(2)}h`;
    document.getElementById('tx-lbl-work').textContent = `${tx.work.toFixed(2)}h`;
    document.getElementById('tx-lbl-maint').textContent = `${tx.maint.toFixed(2)}h`;
    document.getElementById('tx-lbl-free').textContent = `${free.toFixed(2)}h`;

    const accent = (THEMES[state.identity.theme] || THEMES.gold).accent;
    const segs = [
      { label: 'Sleep', hrs: tx.sleep, color: '#4F8CFF' },
      { label: 'Scrolling / Social', hrs: tx.scroll, color: '#FF5C5C' },
      { label: 'Work / Study', hrs: tx.work, color: '#34D399' },
      { label: 'Maintenance', hrs: tx.maint, color: '#64748B' },
      { label: 'Intentional / Free', hrs: free, color: accent }
    ];

    const r = 74, circ = 2 * Math.PI * r;
    let off = 0;
    document.getElementById('tx-donut').innerHTML = segs.map(s => {
      const dash = (s.hrs / 24) * circ;
      const html = `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-off}" />`;
      off += dash;
      return html;
    }).join('');

    const scrollDays = leftDays * (tx.scroll / 24);
    document.getElementById('tx-scroll-yrs').textContent = `${(scrollDays / 365.2425).toFixed(1)}y`;
    document.getElementById('tx-wake-pct').textContent = `${((tx.scroll / waking) * 100).toFixed(0)}% waking`;

    document.getElementById('tx-legend').innerHTML = segs.map(s => {
      const d = leftDays * (s.hrs / 24);
      return `<div style="display:flex; justify-content:space-between; font-size:12px;">
        <span><span style="color:${s.color};">●</span> ${s.label}</span>
        <span class="mono"><strong>${Math.round(d).toLocaleString()}d</strong> <span class="dim">(${(d / 365.2425).toFixed(1)}y)</span></span>
      </div>`;
    }).join('');

    document.getElementById('tx-stacked').innerHTML = segs.map(s =>
      `<div style="width:${(s.hrs / 24) * 100}%; background:${s.color};"></div>`
    ).join('');

    // Simulator
    const capSl = document.getElementById('sim-cap-sl');
    capSl.max = Math.max(0.5, tx.scroll);
    if (tx.scrollCap > tx.scroll) tx.scrollCap = Math.max(0, tx.scroll - 0.25);
    capSl.value = tx.scrollCap;
    document.getElementById('sim-cap-lbl').textContent = `${tx.scrollCap.toFixed(2)}h (${Math.round(tx.scrollCap * 60)}m)`;

    const savedHrs = Math.max(0, tx.scroll - tx.scrollCap) * leftDays;
    const savedDays = savedHrs / 24;
    document.getElementById('sim-days').textContent = Math.round(savedDays).toLocaleString();
    document.getElementById('sim-years').textContent = `${(savedDays / 365.2425).toFixed(1)}y`;
    document.getElementById('sim-skills').textContent = Math.floor(savedHrs / 1000).toLocaleString();
    document.getElementById('sim-books').textContent = Math.floor(savedHrs / 6).toLocaleString();
    document.getElementById('sim-projects').textContent = Math.floor(savedHrs / 100).toLocaleString();
    document.getElementById('sim-workouts').textContent = Math.floor(savedHrs).toLocaleString();
  }

  function handleTaxSlider(key, val) {
    const others = ['sleep', 'scroll', 'work', 'maint'].filter(k => k !== key);
    const otherSum = others.reduce((a, k) => a + state.tax[k], 0);
    state.tax[key] = Math.min(val, Math.max(0, 24 - otherSum));
    saveState(); renderTaxTab(); updateLiveTelemetry();
  }

  // Dual-Mode Brutalist Thermal Receipt
  function renderReceipt() {
    const canvas = document.getElementById('receipt-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const { leftDays } = getTelemetry();
    const { serial } = computeSovereignHash();

    ctx.fillStyle = '#F3EFE6';
    ctx.fillRect(0, 0, W, H);

    // Sawtooth edges
    ctx.fillStyle = '#111319';
    for (let x = 0; x < W; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 10, 11); ctx.lineTo(x + 20, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 10, H - 11); ctx.lineTo(x + 20, H); ctx.fill();
    }

    // Top 1-of-1 Sovereign Sigil
    drawSigilOnCanvas(ctx, W / 2, 66, 32, '#111111', 0.85);

    ctx.fillStyle = '#111111';
    ctx.textAlign = 'center';
    ctx.font = '800 26px "SF Mono", monospace';
    ctx.fillText(receiptMode === 'scroll' ? 'DOOMSCROLL TAX RECEIPT' : 'MYRIAD LIFE AUDIT RECEIPT', W / 2, 132);
    ctx.font = '600 14px "SF Mono", monospace';
    ctx.fillText(`${state.identity.callsign} · EDITION 1 OF 1 · ${serial}`, W / 2, 160);

    const dash = y => {
      ctx.beginPath(); ctx.setLineDash([7, 5]); ctx.moveTo(36, y); ctx.lineTo(W - 36, y);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    };
    const row = (y, l, r, bold = false, color = '#111111') => {
      ctx.fillStyle = color;
      ctx.font = `${bold ? '800' : '500'} ${bold ? '19px' : '16px'} "SF Mono", monospace`;
      ctx.textAlign = 'left'; ctx.fillText(l, 40, y);
      ctx.textAlign = 'right'; ctx.fillText(r, W - 40, y);
    };

    dash(182);
    if (receiptMode === 'scroll') {
      const sDays = Math.round(leftDays * (state.tax.scroll / 24));
      const sYrs = (sDays / 365.2425).toFixed(2);
      const sHrs = Math.round(leftDays * state.tax.scroll);
      row(224, 'REMAINING DAYS', Math.floor(leftDays).toLocaleString());
      row(260, 'DAILY SCROLL RATE', `${state.tax.scroll.toFixed(2)} HRS/DAY`);
      row(296, 'TOTAL HOURS BILLED', `${sHrs.toLocaleString()} HRS`);
      dash(326);
      row(372, 'TOTAL DAYS LOST', `${sDays.toLocaleString()} DAYS`, true, '#DC2626');
      row(412, 'TOTAL YEARS LOST', `${sYrs} YEARS`, true, '#DC2626');
      dash(446);
      row(488, 'FORFEITED 1000H SKILLS', `${Math.floor(sHrs / 1000)}`);
      row(524, 'FORFEITED BOOKS (6H)', `${Math.floor(sHrs / 6).toLocaleString()}`);
      row(560, 'FORFEITED PROJECTS', `${Math.floor(sHrs / 100).toLocaleString()}`);
      dash(600);
    } else {
      row(220, 'REMAINING TIMELINE', `${Math.floor(leftDays).toLocaleString()} DAYS`, true);
      dash(244);
      let y = 282;
      state.domains.slice(0, 10).forEach(d => {
        const yrs = ((leftDays * (d.hrs / 24)) / 365.2425).toFixed(1);
        row(y, d.name.toUpperCase().slice(0, 24), `${d.hrs.toFixed(1)}h/d · ${yrs}y`);
        y += 34;
      });
      dash(y + 12);
    }

    ctx.fillStyle = '#111111';
    ctx.textAlign = 'center';
    ctx.font = '700 15px "SF Mono", monospace';
    ctx.fillText('TIME IS NON-RENEWABLE. SPEND WITH INTENT.', W / 2, 760);

    for (let x = 70; x < W - 70; x += 6) {
      ctx.fillRect(x, 790, ((x * 11) % 4) + 1, 66);
    }
  }

  // ==================== TAB 4: LIVING LIFE MAP ====================
  function renderMapTab() {
    const scale = state.map.scale;
    const overlay = state.map.overlay;
    const { birth } = getLifeBounds();
    const now = new Date();
    const lifespan = Number(state.config.lifespan);
    const accent = (THEMES[state.identity.theme] || THEMES.gold).accent;

    document.querySelectorAll('#map-scale-group .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.scale === scale));
    document.querySelectorAll('#map-overlay-group .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.overlay === overlay));

    const grid = document.getElementById('mm-grid');
    grid.className = `mm-grid scale-${scale}`;

    let total = lifespan * 52;
    let curIdx = Math.floor((now - birth) / (7 * MS_PER_DAY));
    if (scale === 'months') { total = lifespan * 12; curIdx = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth()); }
    else if (scale === 'years') { total = lifespan; curIdx = Math.floor((now - birth) / (365.2425 * MS_PER_DAY)); }
    else if (scale === '365') { total = 365; curIdx = 0; }

    // Combine Milestones + Life Chronicle events on the grid
    const markerMap = {};
    const addMarker = (dateStr, label) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      let idx = -1;
      if (scale === 'weeks') idx = Math.floor((dt - birth) / (7 * MS_PER_DAY));
      else if (scale === 'months') idx = (dt.getFullYear() - birth.getFullYear()) * 12 + (dt.getMonth() - birth.getMonth());
      else if (scale === 'years') idx = dt.getFullYear() - birth.getFullYear();
      else if (scale === '365') idx = Math.floor((dt - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / MS_PER_DAY);
      if (idx >= 0 && idx < total) {
        if (!markerMap[idx]) markerMap[idx] = [];
        markerMap[idx].push(label);
      }
    };
    state.milestones.forEach(m => addMarker(m.date, ` ${esc(m.title)}`));
    state.chronicle.forEach(c => addMarker(c.date, `◆ [${esc(c.cat)}] ${esc(c.title)}`));

    const leg = document.getElementById('map-legend');
    if (overlay === 'standard') leg.innerHTML = `<span class="accent">■ Past</span><span>● Today</span><span class="dim">■ Future</span>`;
    else if (overlay === 'tax') leg.innerHTML = `<span class="cobalt">■ Sleep</span><span class="crimson">■ Scroll</span><span class="dim">■ Work/Maint</span><span class="emerald">■ Free</span>`;
    else leg.innerHTML = `<span class="cobalt">■ Childhood</span><span class="emerald">■ Edu</span><span class="accent">■ Early/Prime</span><span class="violet">■ Mastery</span><span class="crimson">■ Legacy</span>`;

    const tx = state.tax;
    const futureTotal = Math.max(1, total - curIdx - 1);
    const pSleep = tx.sleep / 24, pScroll = pSleep + tx.scroll / 24, pWork = pScroll + (tx.work + tx.maint) / 24;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const cell = document.createElement('div');
      cell.className = 'mm-cell';
      cell.dataset.idx = i;
      if (i === curIdx) cell.classList.add('is-current');
      else if (overlay === 'chapters') {
        const age = scale === 'weeks' ? i / 52 : scale === 'months' ? i / 12 : scale === 'years' ? i : (now - birth) / (365.2425 * MS_PER_DAY) + i / 365.2425;
        let col = '#FF5C5C';
        if (age < 12) col = '#4F8CFF';
        else if (age < 22) col = '#34D399';
        else if (age < 42) col = accent;
        else if (age < 60) col = '#A78BFA';
        cell.style.background = col;
        cell.style.opacity = i < curIdx ? '0.9' : '0.28';
      } else if (i < curIdx) {
        cell.style.background = accent;
        cell.style.opacity = '0.72';
      } else if (overlay === 'tax') {
        const frac = (i - curIdx - 1) / futureTotal;
        if (frac < pSleep) cell.style.background = 'rgba(79,140,255,0.55)';
        else if (frac < pScroll) cell.style.background = 'rgba(255,92,92,0.85)';
        else if (frac < pWork) cell.style.background = 'rgba(100,116,139,0.45)';
        else cell.style.background = 'rgba(52,211,153,0.82)';
      }
      if (markerMap[i]) cell.classList.add('has-marker');
      frag.appendChild(cell);
    }
    grid.innerHTML = '';
    grid.appendChild(frag);
    grid._markers = markerMap;

    // Render milestones list
    document.getElementById('ms-list').innerHTML = state.milestones.map(m => `
      <div class="stat-box" style="display:flex; justify-content:space-between; align-items:center;">
        <div><strong> ${esc(m.title)}</strong><div class="mono dim" style="font-size:11px;">${esc(m.date)} · Day #${getLifeDayNumber(m.date).toLocaleString()}</div></div>
        <button class="btn" data-del-ms="${m.id}" style="padding:2px 6px; font-size:10px;">✕</button>
      </div>`).join('') || `<div class="muted">Click any cell on the grid to pin a milestone.</div>`;
  }

  function getCellInfo(idx) {
    const { birth } = getLifeBounds();
    const scale = state.map.scale;
    const now = new Date();
    let start, label;
    if (scale === 'weeks') { start = new Date(birth.getTime() + idx * 7 * MS_PER_DAY); label = `AGE ${Math.floor(idx / 52)} · WK ${(idx % 52) + 1}`; }
    else if (scale === 'months') { start = new Date(birth.getFullYear(), birth.getMonth() + idx, birth.getDate()); label = `AGE ${Math.floor(idx / 12)} · MO ${(idx % 12) + 1}`; }
    else if (scale === 'years') { start = new Date(birth.getFullYear() + idx, birth.getMonth(), birth.getDate()); label = `AGE ${idx}`; }
    else { start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + idx); label = `DAY +${idx}`; }
    const dayNum = Math.floor((start - birth) / MS_PER_DAY) + 1;
    return { start, label, dayNum };
  }

  // ==================== TAB 5: FOCUS ARENA & WEB AUDIO ====================
  let focusEnd = 0, focusTotal = 25 * 60, focusLeft = 25 * 60, focusRunning = false, focusInterval = null, focusInvested = 0;

  let audioCtx = null, masterGain = null, isMuted = false;
  const soundState = { brown: null, tick: null, binaural: null };

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = isMuted ? 0 : 1;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function toggleSoundChannel(type) {
    ensureAudio();
    const btn = document.querySelector(`.sound-toggle[data-sound="${type}"]`);
    const vol = (parseFloat(document.querySelector(`.sound-vol[data-sound="${type}"]`).value) || 40) / 100;

    if (soundState[type]) {
      if (soundState[type].stop) soundState[type].stop();
      soundState[type] = null;
      btn.classList.remove('btn-accent');
      return;
    }
    btn.classList.add('btn-accent');
    const chGain = audioCtx.createGain();
    chGain.gain.value = vol * 0.5;
    chGain.connect(masterGain);

    if (type === 'brown') {
      const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
      const src = audioCtx.createBufferSource();
      src.buffer = buf; src.loop = true; src.connect(chGain); src.start();
      soundState.brown = { gain: chGain, stop: () => { try { src.stop(); chGain.disconnect(); } catch {} } };
    } else if (type === 'binaural') {
      const oL = audioCtx.createOscillator(), oR = audioCtx.createOscillator();
      oL.frequency.value = 200; oR.frequency.value = 240;
      let pl = audioCtx.createStereoPanner(), pr = audioCtx.createStereoPanner();
      pl.pan.value = -1; pr.pan.value = 1;
      oL.connect(pl).connect(chGain); oR.connect(pr).connect(chGain);
      oL.start(); oR.start();
      soundState.binaural = { gain: chGain, stop: () => { try { oL.stop(); oR.stop(); chGain.disconnect(); } catch {} } };
    } else if (type === 'tick') {
      const fire = () => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(1150, audioCtx.currentTime);
        o.frequency.exponentialRampToValueAtTime(180, audioCtx.currentTime + 0.025);
        g.gain.setValueAtTime(0.6, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        o.connect(g).connect(chGain); o.start(); o.stop(audioCtx.currentTime + 0.035);
      };
      fire();
      const iv = setInterval(fire, 1000);
      soundState.tick = { gain: chGain, stop: () => { clearInterval(iv); chGain.disconnect(); } };
    }
  }

  function updateFocusUI() {
    const m = Math.floor(focusLeft / 60), s = focusLeft % 60;
    document.getElementById('focus-clock').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    document.getElementById('focus-invest-lbl').textContent = `INVESTING: ${focusInvested.toLocaleString()} LIFE SECS`;
    document.getElementById('focus-ring-fg').style.strokeDashoffset = 603.19 * (focusLeft / Math.max(1, focusTotal));
  }

  function renderFocusLog() {
    const mins = state.focusSessions.reduce((a, s) => a + s.mins, 0);
    document.getElementById('focus-total-lbl').textContent = `${(mins / 60).toFixed(1)}h total`;
    document.getElementById('focus-log-list').innerHTML = state.focusSessions.slice(0, 15).map(s => `
      <div class="stat-box" style="display:flex; justify-content:space-between; align-items:center; padding:9px 12px;">
        <div><strong style="font-size:12px;">${esc(s.tag)}</strong><div class="mono dim" style="font-size:10px;">${s.date}</div></div>
        <span class="mono emerald">+${s.mins}m</span>
      </div>`).join('') || `<div class="dim" style="font-size:12px;">No sessions logged yet.</div>`;
  }

  // ==================== TAB 6: DAILY LEDGER ====================
  function renderLedgerTab() {
    const today = formatDateKey();
    document.getElementById('led-today-lbl').textContent = today;
    const e = state.logs[today];
    if (e) {
      document.getElementById('led-score').value = e.score;
      document.getElementById('led-score-lbl').textContent = `${e.score} / 10`;
      document.getElementById('led-sleep').value = e.sleep;
      document.getElementById('led-scroll').value = e.scroll;
      document.getElementById('led-note').value = e.note || '';
      selectedDailyTags = new Set(e.tags || []);
    }

    document.getElementById('led-tags-wrap').innerHTML = DAILY_TAGS.map(t =>
      `<button type="button" class="tag-chip ${selectedDailyTags.has(t) ? 'selected' : ''}" data-dtag="${t}">${t}</button>`
    ).join('');

    // Streak & Stats
    let streak = 0;
    const cur = new Date();
    for (let i = 0; i < 365; i++) {
      const log = state.logs[formatDateKey(cur)];
      if (log && Number(log.score) >= 7) streak++;
      else if (i > 0) break;
      cur.setDate(cur.getDate() - 1);
    }
    document.getElementById('led-streak').textContent = `${streak} days`;
    document.getElementById('led-count').textContent = Object.keys(state.logs).length;

    // 30-day trend
    const days30 = [];
    const d30 = new Date(); d30.setDate(d30.getDate() - 29);
    let scSum = 0, scrSum = 0, cnt = 0;
    for (let i = 0; i < 30; i++) {
      const k = formatDateKey(d30);
      const l = state.logs[k];
      if (l) { scSum += Number(l.score); scrSum += Number(l.scroll); cnt++; }
      days30.push({ score: l ? Number(l.score) : 0, scroll: l ? Number(l.scroll) : 0 });
      d30.setDate(d30.getDate() + 1);
    }
    document.getElementById('led-avg-score').textContent = cnt ? (scSum / cnt).toFixed(1) : '0.0';
    document.getElementById('led-avg-scroll').textContent = cnt ? `${(scrSum / cnt).toFixed(1)}h` : '0.0h';

    const ptsScore = days30.map((d, i) => `${14 + (i / 29) * 472},${166 - (d.score / 10) * 144}`).join(' ');
    const ptsScroll = days30.map((d, i) => `${14 + (i / 29) * 472},${166 - (Math.min(10, d.scroll) / 10) * 144}`).join(' ');
    document.getElementById('led-trend-svg').innerHTML = `
      <line x1="14" y1="22" x2="486" y2="22" stroke="rgba(23,32,58,0.06)" />
      <line x1="14" y1="94" x2="486" y2="94" stroke="rgba(23,32,58,0.06)" />
      <line x1="14" y1="166" x2="486" y2="166" stroke="rgba(23,32,58,0.12)" />
      <polyline points="${ptsScroll}" fill="none" stroke="#FF5C5C" stroke-width="2.5" stroke-linejoin="round" />
      <polyline points="${ptsScore}" fill="none" stroke="#34D399" stroke-width="2.5" stroke-linejoin="round" />
    `;

    // 90-Day Heatmap
    const hm = document.getElementById('led-heatmap');
    const hCur = new Date(); hCur.setDate(hCur.getDate() - 89);
    let hmHtml = '';
    for (let i = 0; i < 90; i++) {
      const k = formatDateKey(hCur);
      const l = state.logs[k];
      let bg = 'rgba(23,32,58,0.05)';
      if (l) {
        const sc = Number(l.score);
        bg = sc >= 8 ? '#34D399' : sc >= 6 ? 'rgba(52,211,153,0.48)' : sc >= 4 ? '#E5B869' : '#FF5C5C';
      }
      hmHtml += `<div class="hm-cell" style="background:${bg};" title="${k}${l ? `: ${l.score}/10 · Scroll ${l.scroll}h` : ': Unlogged'}"></div>`;
      hCur.setDate(hCur.getDate() + 1);
    }
    hm.innerHTML = hmHtml;

    // History
    const keys = Object.keys(state.logs).sort().reverse();
    document.getElementById('led-history').innerHTML = keys.slice(0, 15).map(k => {
      const l = state.logs[k];
      return `
        <div class="stat-box" style="padding:10px 12px;">
          <div class="mono" style="font-size:11px;"><strong>${k}</strong> · <span class="emerald">${l.score}/10</span> · Sleep ${l.sleep}h · <span class="crimson">Scroll ${l.scroll}h</span></div>
          ${l.tags?.length ? `<div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:4px;">${l.tags.map(t => `<span class="cat-pill">${esc(t)}</span>`).join('')}</div>` : ''}
          ${l.note ? `<div class="muted" style="font-size:12px; margin-top:4px;">${esc(l.note)}</div>` : ''}
        </div>`;
    }).join('') || `<div class="dim" style="font-size:12px;">No daily check-ins yet.</div>`;
  }

  // ==================== TAB 7: SOVEREIGN SYSTEM & .ICS ====================
  function renderSystemTab() {
    document.getElementById('sys-callsign').value = state.identity.callsign;
    document.getElementById('sys-seed').value = state.identity.seedPhrase;
    document.getElementById('sys-motto').value = state.identity.motto;
    document.getElementById('sys-birth').value = state.config.birthDate;
    document.getElementById('sys-lifespan').value = state.config.lifespan;
    document.getElementById('sys-wake').value = state.config.wakeHour;
    document.getElementById('sys-sleep-hr').value = state.config.sleepHour;
    document.getElementById('sys-notif-time').value = state.config.notifTime;
    document.getElementById('sys-notif-badge').textContent = 'Notification' in window ? `PERM: ${Notification.permission.toUpperCase()}` : 'UNSUPPORTED';
    refreshIdentityUI();
  }

  function checkBrowserNotif(now, daysLeft) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const today = formatDateKey(now);
    if (state.config.lastNotifDate === today) return;
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (hhmm === state.config.notifTime) {
      new Notification(`MYRIAD · ${state.identity.callsign}`, { body: `${daysLeft.toLocaleString()} days remaining. ${state.identity.motto}` });
      state.config.lastNotifDate = today; saveState();
    }
  }

  function downloadICS() {
    const [hh, mm] = (state.config.notifTime || '08:00').split(':');
    const now = new Date();
    const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, '0'), d = String(now.getDate()).padStart(2, '0');
    const dtStart = `${y}${m}${d}T${hh}${mm}00`;
    const endM = String((Number(mm) + 10) % 60).padStart(2, '0');
    const endH = String((Number(hh) + Math.floor((Number(mm) + 10) / 60)) % 24).padStart(2, '0');
    const dtEnd = `${y}${m}${d}T${endH}${endM}00`;
    const { leftDays } = getTelemetry();

    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MYRIAD//Sovereign Life Atlas//EN',
      'BEGIN:VEVENT', `UID:myriad-${Date.now()}@myriad.atlas`, `DTSTAMP:${dtStart}Z`,
      `DTSTART:${dtStart}`, `DTEND:${dtEnd}`, 'RRULE:FREQ=DAILY',
      `SUMMARY:MYRIAD · ${state.identity.callsign} Daily Check-In`,
      `DESCRIPTION:${Math.floor(leftDays).toLocaleString()} days remaining. ${state.identity.motto}`,
      'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:MYRIAD Daily Check-In', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');

    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'myriad-daily-reminder.ics';
    a.click();
    toast('Downloaded Daily .ics Calendar Reminder!');
  }

  // ==================== POWER MODAL: URGE BREAKER (BOX BREATHING CANVAS) ====================
  let urgeAnimId = null, urgeStart = 0;
  function openUrgeModal() {
    const { leftDays } = getTelemetry();
    document.getElementById('urge-days-left').textContent = `${Math.floor(leftDays).toLocaleString()} DAYS`;
    document.getElementById('urge-prompt').textContent = `"${state.identity.motto}"`;
    document.getElementById('modal-urge').classList.add('open');
    urgeStart = performance.now();
    cancelAnimationFrame(urgeAnimId);

    const canvas = document.getElementById('urge-canvas');
    const ctx = canvas.getContext('2d');
    const drawUrge = ts => {
      const elapsed = (ts - urgeStart) / 1000;
      const rem = Math.max(0, 15 - elapsed);
      const phase = (elapsed % 8) / 8; // 4s in, 4s out
      const breath = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
      const r = 52 + breath * 48;

      ctx.clearRect(0, 0, 260, 260);
      ctx.beginPath(); ctx.arc(130, 130, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.16)'; ctx.fill();
      ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3; ctx.stroke();

      ctx.fillStyle = '#17203A'; ctx.textAlign = 'center';
      ctx.font = '800 42px "SF Mono", monospace';
      ctx.fillText(Math.ceil(rem), 130, 138);
      ctx.fillStyle = '#34D399'; ctx.font = '700 12px "SF Mono", monospace';
      ctx.fillText(rem <= 0 ? 'CLARITY RESTORED' : phase < 0.5 ? 'BREATHE IN' : 'BREATHE OUT', 130, 162);

      if (document.getElementById('modal-urge').classList.contains('open')) {
        urgeAnimId = requestAnimationFrame(drawUrge);
      }
    };
    urgeAnimId = requestAnimationFrame(drawUrge);
  }

  // ==================== POWER MODAL: 1080x2400 WALLPAPER STUDIO ====================
  function renderWallpaper() {
    const canvas = document.getElementById('wall-canvas');
    const ctx = canvas.getContext('2d');
    const W = 1080, H = 2400;
    const t = getTelemetry();
    const { serial } = computeSovereignHash();
    const accent = (THEMES[state.identity.theme] || THEMES.gold).accent;

    ctx.fillStyle = '#08090C';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';

    // Top Sovereign Identity Header (below lock clock)
    drawSigilOnCanvas(ctx, W / 2, 740, 74, accent, 0.85);
    ctx.fillStyle = accent;
    ctx.font = '700 26px "SF Mono", monospace';
    ctx.fillText(`${state.identity.callsign} · ${serial}`, W / 2, 868);

    if (wallStyle === 'minimal') {
      ctx.fillStyle = '#17203A';
      ctx.font = '800 132px "SF Mono", monospace';
      ctx.fillText(Math.floor(t.leftDays).toLocaleString(), W / 2, 1140);
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '600 30px "SF Mono", monospace';
      ctx.fillText('DAYS REMAINING', W / 2, 1200);

      // Life % Bar
      ctx.fillStyle = 'rgba(23,32,58,0.1)';
      ctx.fillRect(180, 1300, 720, 22);
      ctx.fillStyle = accent;
      ctx.fillRect(180, 1300, 720 * (t.pctLived / 100), 22);
      ctx.fillStyle = accent;
      ctx.font = '700 28px "SF Mono", monospace';
      ctx.fillText(`${t.pctLived.toFixed(2)}% ELAPSED`, W / 2, 1380);
    } else if (wallStyle === 'grid') {
      ctx.fillStyle = '#17203A';
      ctx.font = '800 92px "SF Mono", monospace';
      ctx.fillText(`${Math.floor(t.leftDays).toLocaleString()} DAYS LEFT`, W / 2, 970);

      const cols = 52, rows = Number(state.config.lifespan);
      const padX = 80, gap = 4, sz = Math.min((W - padX * 2 - gap * (cols - 1)) / cols, 1100 / rows - gap);
      const curWk = Math.floor(t.livedDays / 7);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const x = (W - cols * (sz + gap)) / 2 + c * (sz + gap), y = 1040 + r * (sz + gap);
          
          ctx.fillStyle = idx < curWk ? accent : idx === curWk ? '#FFFFFF' : 'rgba(23,32,58,0.1)';
          ctx.fillRect(x, y, sz, sz);
        }
      }
    } else {
      const cx = W / 2, cy = 1420, rad = 340;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(23,32,58,0.08)'; ctx.lineWidth = 24; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (t.pctLived / 100) * Math.PI * 2);
      ctx.strokeStyle = accent; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.stroke();

      ctx.fillStyle = '#17203A'; ctx.font = '800 112px "SF Mono", monospace';
      ctx.fillText(Math.floor(t.leftDays).toLocaleString(), cx, cy + 32);
      ctx.fillStyle = accent; ctx.font = '700 30px "SF Mono", monospace';
      ctx.fillText(`${t.pctLived.toFixed(2)}% LIVED`, cx, cy + 96);
    }

    ctx.fillStyle = '#9CA3AF';
    ctx.font = 'italic 28px -apple-system, sans-serif';
    ctx.fillText(`"${state.identity.motto}"`, W / 2, 2240);
  }

  // ==================== DIRECTION TOOLS ====================
  // yes / no are the result buttons, days is how long before you can answer
  const TOOLS = {
    doors: { name: 'Closing doors', help: 'Chances that will not wait: an exam, an age limit, a year with someone at home. Nearest comes first.', fields: ['The chance', 'What I must do before it closes'], date: true, yes: 'I used it', no: 'I let it go' },
    goals: { name: 'Goals', help: 'Where are you going? A goal needs a reason and a very small next step.', fields: ['Goal', 'Why it matters to me', 'Next small step'], yes: 'Reached', no: 'Dropped' },
    bets: { name: 'Daily bets', help: 'In the morning, predict your day. At night, mark what really happened.', fields: ['Today I will...'], yes: 'I did', no: 'I did not' },
    habits: { name: 'Habits', help: 'Keep it so small that you cannot say no.', fields: ['Habit', 'When and where'], daily: true },
    choices: { name: 'Decisions', help: 'Write what you expect. Check after 30 days to learn how good your judgment is.', fields: ['Decision', 'What I expect to happen'], yes: 'Went as expected', no: 'It did not', days: 30 },
    fears: { name: 'Fear test', help: 'Write the worry. In a week, see if it really happened.', fields: ['I am afraid that...', 'What I would do if it happens'], yes: 'It happened', no: 'It did not', days: 7 },
    people: { name: 'People', help: 'The people you do not want to lose touch with.', fields: ['Name', 'What to ask them next time'], daily: true },
    proof: { name: 'Proof file', help: 'Small wins and kind words. Read this on a bad day.', fields: ['What happened'] },
    future: { name: 'Future letter', help: 'Write to yourself. It stays locked for a year.', fields: ['Dear future me'], yes: 'I read it', days: 365, locked: true }
  };
  let tool = 'doors';

  function getItems() {
    state.tools = state.tools || {};
    state.tools[tool] = state.tools[tool] || [];
    return state.tools[tool];
  }

  function renderGrow() {
    const t = TOOLS[tool];
    document.getElementById('gr-menu').innerHTML = Object.keys(TOOLS)
      .map(k => `<button class="seg-btn ${k === tool ? 'active' : ''}" data-tool="${k}">${TOOLS[k].name}</button>`).join('');
    document.getElementById('gr-title').textContent = t.name;
    document.getElementById('gr-help').textContent = t.help;
    document.getElementById('gr-form').innerHTML = t.fields
      .map(f => `<label class="field-label">${f}<textarea rows="2" class="gr-input"></textarea></label>`).join('') + (t.date ? '<label class="field-label">Closes on<input type="date" id="gr-date"></label>' : '');
    renderList();
  }

  function renderList() {
    const t = TOOLS[tool];
    const items = getItems();
    const today = formatDateKey();
    if (t.date) items.sort((a, b) => a.closes.localeCompare(b.closes));

    document.getElementById('gr-list').innerHTML = items.map((x, i) => {
      const ready = Date.now() - x.made >= (t.days || 0) * MS_PER_DAY;
      const hidden = t.locked && !ready;
      const text = hidden ? 'Locked until ' + formatDateKey(new Date(x.made + t.days * MS_PER_DAY))
        : x.values.filter(v => v).map(esc).join('<br>');
      let buttons = '';
      let left = '';
      if (t.date) {
        const weeks = Math.ceil((new Date(x.closes + 'T00:00') - Date.now()) / (7 * MS_PER_DAY));
        left = weeks > 0 ? `<b>${weeks} weeks left</b><br>` : '<b>Closed</b><br>';
      }
      if (t.daily) {
        const done = x.dates.includes(today);
        buttons = `<button class="btn" data-tick="${i}">${done ? 'Done today' : 'Mark today'}</button> <span class="dim">${x.dates.length} days${x.dates.length ? ', last ' + x.dates[x.dates.length - 1] : ''}</span>`;
      } else if (x.result) {
        buttons = `<b>${x.result === 'yes' ? t.yes : t.no}</b>`;
      } else if (t.yes && ready) {
        buttons = `<button class="btn" data-res="yes" data-i="${i}">${t.yes}</button> ` + (t.no ? `<button class="btn" data-res="no" data-i="${i}">${t.no}</button>` : '');
      } else if (t.yes) {
        buttons = '<span class="dim">Check back later</span>';
      }
      return `<div class="q-row"><span>${left}${text}<br><span class="dim">${formatDateKey(new Date(x.made))}</span><br>${buttons}</span><button class="btn" data-remove="${i}">Delete</button></div>`;
    }).join('') || '<p class="muted">Nothing here yet. Add your first one above.</p>';

    const answered = items.filter(x => x.result);
    const yes = answered.filter(x => x.result === 'yes').length;
    let score = '';
    if (answered.length && tool === 'bets') score = `You were right about yourself ${yes} of ${answered.length} times.`;
    if (answered.length && tool === 'fears') score = `${answered.length - yes} of ${answered.length} fears never happened.`;
    if (answered.length && tool === 'choices') score = `${yes} of ${answered.length} decisions went as you expected.`;
    document.getElementById('gr-score').textContent = score;
  }

  function addItem() {
    const values = [...document.querySelectorAll('.gr-input')].map(x => x.value.trim());
    if (!values[0]) return toast('Fill in the first box.');
    const date = document.getElementById('gr-date');
    if (date && !date.value) return toast('Pick the closing date.');
    getItems().unshift({ made: Date.now(), values: values, dates: [], closes: date ? date.value : '' });
    saveState();
    renderGrow();
  }

  function growClick(e) {
    const d = e.target.dataset;
    if (d.tool) { tool = d.tool; return renderGrow(); }
    if (d.tick !== undefined) {
      const item = getItems()[d.tick];
      if (!item.dates.includes(formatDateKey())) item.dates.push(formatDateKey());
    } else if (d.res) {
      getItems()[d.i].result = d.res;
    } else if (d.remove !== undefined) {
      if (e.target.textContent === 'Delete') { e.target.textContent = 'Tap again'; return; }
      getItems().splice(d.remove, 1);
    } else {
      return;
    }
    saveState();
    renderList();
  }

  // ==================== REVIEW ====================
  function copyWeek() {
    const days = Object.keys(state.logs).sort().slice(-7).map(k => [k, state.logs[k]]);
    const text = 'Be honest with me. Here is my last week and my plans. Tell me where my actions do not match my goals, then give me one thing to change.\n'
      + JSON.stringify({ days: days, tools: { ...state.tools, future: undefined } });
    navigator.clipboard.writeText(text)
      .then(() => toast('Copied. Paste it into Claude.'))
      .catch(() => toast('Could not copy in this browser.'));
  }

  const QUESTIONS = [
    'What gave you energy this week?',
    'What are you avoiding, and why?',
    'If this month repeated for a year, would you be happy?',
    'Who do you want to spend more time with?',
    'What did you do only to impress others?',
    'What is one thing you can stop doing?',
    'What would make tomorrow a good day?'
  ];

  function average(list) {
    if (!list.length) return '-';
    let sum = 0;
    for (const x of list) sum += Number(x.score);
    return (sum / list.length).toFixed(1) + ' (' + list.length + ' days)';
  }

  function getQuestion() {
    return QUESTIONS[Math.floor(Date.now() / MS_PER_DAY) % QUESTIONS.length];
  }

  function renderReview() {
    const entries = Object.entries(state.logs);
    const logs = entries.map(e => e[1]);
    const rows = [];
    rows.push(['All days', average(logs)]);
    rows.push(['Slept 7 hours or more', average(logs.filter(l => l.sleep >= 7))]);
    rows.push(['Slept less than 7 hours', average(logs.filter(l => l.sleep < 7))]);
    rows.push(['Scrolled 2 hours or less', average(logs.filter(l => l.scroll <= 2))]);
    rows.push(['Scrolled more than 2 hours', average(logs.filter(l => l.scroll > 2))]);
    for (const tag of DAILY_TAGS) {
      const found = logs.filter(l => (l.tags || []).includes(tag));
      if (found.length) rows.push(['Days with ' + tag, average(found)]);
    }
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    names.forEach((name, i) => {
      const found = entries.filter(e => new Date(e[0] + 'T00:00').getDay() === i).map(e => e[1]);
      if (found.length) rows.push([name, average(found)]);
    });

    document.getElementById('rv-stats').innerHTML = logs.length
      ? rows.map(r => `<div class="q-row"><span>${esc(r[0])}</span><b>${r[1]}</b></div>`).join('')
      : '<p>Add a few days in Journal and your patterns will show up here.</p>';

    document.getElementById('rv-question').textContent = getQuestion();
    document.getElementById('rv-old').innerHTML = (state.answers || [])
      .map(a => `<div class="q-row"><span><span class="dim">${esc(a.date)} ${esc(a.q)}</span><br>${esc(a.text)}</span></div>`).join('');
  }

  function saveAnswer() {
    const box = document.getElementById('rv-answer');
    if (!box.value.trim()) return;
    state.answers = state.answers || [];
    state.answers.unshift({ date: formatDateKey(), q: getQuestion(), text: box.value.trim() });
    box.value = '';
    saveState();
    renderReview();
  }

  // ==================== NAVIGATION & EVENTS ====================
  function switchTab(id) {
    state.activeTab = id; saveState();
    document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === `tab-${id}`));
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
    if (id === 'command') resizeDial();
    if (id === 'atlas') renderAtlasTab();
    if (id === 'tax') renderTaxTab();
    if (id === 'map') renderMapTab();
    if (id === 'focus') renderFocusLog();
    if (id === 'ledger') renderLedgerTab();
    if (id === 'review') renderReview();
    if (id === 'grow') renderGrow();
    if (id === 'system') renderSystemTab();
  }

  function bindEvents() {
    document.getElementById('rv-copy').addEventListener('click', copyWeek);
    document.getElementById('gr-add').addEventListener('click', addItem);
    document.getElementById('tab-grow').addEventListener('click', growClick);
    document.getElementById('rv-save').addEventListener('click', saveAnswer);
    document.querySelectorAll('.nav-tab').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.getElementById('header-sigil').addEventListener('click', () => switchTab('system'));

    // Keyboard shortcuts 1-7, U, W, Escape
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      const tMap = { '1': 'command', '2': 'atlas', '3': 'tax', '4': 'map', '5': 'focus', '6': 'ledger', '7': 'system', '8': 'review' };
      if (tMap[e.key]) switchTab(tMap[e.key]);
      else if (e.key.toLowerCase() === 'u') openUrgeModal();
      else if (false) { document.getElementById('modal-wall').classList.add('open'); renderWallpaper(); }
      else if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
    });

    // Life Cost Converter
    document.querySelectorAll('#cost-mode-group .seg-btn').forEach(b => b.addEventListener('click', () => {
      costMode = b.dataset.cmode;
      document.querySelectorAll('#cost-mode-group .seg-btn').forEach(x => x.classList.toggle('active', x === b));
      document.getElementById('cost-hours-inputs').style.display = costMode === 'hours' ? 'grid' : 'none';
      document.getElementById('cost-money-inputs').style.display = costMode === 'money' ? 'grid' : 'none';
      updateLifeCost();
    }));
    ['cost-hrs', 'cost-hrs-lbl', 'cost-price', 'cost-wage'].forEach(id => document.getElementById(id).addEventListener('input', updateLifeCost));

    // Atlas: Experiences
    document.getElementById('btn-open-exp-modal').addEventListener('click', () => document.getElementById('modal-exp').classList.add('open'));
    document.getElementById('btn-exp-close').addEventListener('click', () => document.getElementById('modal-exp').classList.remove('open'));
    document.getElementById('btn-exp-save').addEventListener('click', () => {
      const name = document.getElementById('exp-name').value.trim();
      if (!name) { toast('Enter an event name.'); return; }
      state.experiences.push({
        id: 'ex-' + Date.now(), name,
        icon: '',
        freq: Math.max(0.1, parseFloat(document.getElementById('exp-freq').value) || 1),
        unit: document.getElementById('exp-unit').value,
        cat: document.getElementById('exp-cat').value
      });
      saveState(); document.getElementById('exp-name').value = '';
      document.getElementById('modal-exp').classList.remove('open');
      renderAtlasTab(); toast('Custom Life Event added!');
    });
    document.getElementById('exp-grid').addEventListener('click', e => {
      if (e.target.dataset.delExp) {
        state.experiences = state.experiences.filter(x => x.id !== e.target.dataset.delExp);
        saveState(); renderAtlasTab();
      }
    });
    document.getElementById('exp-grid').addEventListener('change', e => {
      if (e.target.dataset.editExp) {
        const ex = state.experiences.find(x => x.id === e.target.dataset.editExp);
        if (ex) { ex.freq = Math.max(0, parseFloat(e.target.value) || 0); saveState(); renderAtlasTab(); }
      }
    });

    // Atlas: Full-Spectrum Domains
    document.getElementById('btn-open-domain-modal').addEventListener('click', () => document.getElementById('modal-domain').classList.add('open'));
    document.getElementById('btn-dom-close').addEventListener('click', () => document.getElementById('modal-domain').classList.remove('open'));
    document.getElementById('btn-dom-save').addEventListener('click', () => {
      const name = document.getElementById('dom-name').value.trim();
      if (!name) return;
      state.domains.push({ id: 'd-' + Date.now(), name, hrs: parseFloat(document.getElementById('dom-hrs').value) || 1, color: document.getElementById('dom-color').value });
      saveState(); document.getElementById('dom-name').value = '';
      document.getElementById('modal-domain').classList.remove('open');
      renderAtlasTab(); toast('Life Domain added!');
    });
    document.getElementById('fs-domains-grid').addEventListener('change', e => {
      if (e.target.dataset.domSl) {
        const d = state.domains.find(x => x.id === e.target.dataset.domSl);
        if (d) { d.hrs = parseFloat(e.target.value); saveState(); renderAtlasTab(); }
      }
    });

    // Atlas: Life Chronicle
    document.getElementById('chr-impact').addEventListener('input', e => {
      const v = Number(e.target.value);
      document.getElementById('chr-impact-lbl').textContent = v > 0 ? `+${v}` : v;
    });
    document.getElementById('btn-add-chronicle').addEventListener('click', () => {
      const title = document.getElementById('chr-title').value.trim();
      if (!title) { toast('Enter an event title.'); return; }
      state.chronicle.unshift({
        id: 'c-' + Date.now(), title,
        cat: document.getElementById('chr-cat').value,
        date: document.getElementById('chr-date').value || formatDateKey(),
        impact: Number(document.getElementById('chr-impact').value),
        note: document.getElementById('chr-note').value.trim()
      });
      saveState();
      document.getElementById('chr-title').value = '';
      document.getElementById('chr-note').value = '';
      renderAtlasTab(); toast('Logged to Life Chronicle & pinned on Life Map!');
    });
    document.getElementById('chronicle-list').addEventListener('click', e => {
      if (e.target.dataset.delChr) {
        state.chronicle = state.chronicle.filter(x => x.id !== e.target.dataset.delChr);
        saveState(); renderAtlasTab();
      }
    });

    // Time Tax Sliders & Receipt
    document.getElementById('tx-sl-sleep').addEventListener('input', e => handleTaxSlider('sleep', parseFloat(e.target.value)));
    document.getElementById('tx-sl-scroll').addEventListener('input', e => handleTaxSlider('scroll', parseFloat(e.target.value)));
    document.getElementById('tx-sl-work').addEventListener('input', e => handleTaxSlider('work', parseFloat(e.target.value)));
    document.getElementById('tx-sl-maint').addEventListener('input', e => handleTaxSlider('maint', parseFloat(e.target.value)));
    document.getElementById('sim-cap-sl').addEventListener('input', e => { state.tax.scrollCap = parseFloat(e.target.value); saveState(); renderTaxTab(); });

    document.getElementById('btn-open-receipt').addEventListener('click', () => { renderReceipt(); document.getElementById('modal-receipt').classList.add('open'); });
    document.getElementById('btn-receipt-close').addEventListener('click', () => document.getElementById('modal-receipt').classList.remove('open'));
    document.querySelectorAll('#receipt-mode-group .seg-btn').forEach(b => b.addEventListener('click', () => {
      receiptMode = b.dataset.rmode;
      document.querySelectorAll('#receipt-mode-group .seg-btn').forEach(x => x.classList.toggle('active', x === b));
      renderReceipt();
    }));
    document.getElementById('btn-receipt-dl').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = document.getElementById('receipt-canvas').toDataURL('image/png');
      a.download = `myriad-${receiptMode}-receipt-${formatDateKey()}.png`;
      a.click(); toast('Receipt PNG downloaded!');
    });

    // Living Life Map
    document.querySelectorAll('#map-scale-group .seg-btn').forEach(b => b.addEventListener('click', () => { state.map.scale = b.dataset.scale; saveState(); renderMapTab(); }));
    document.querySelectorAll('#map-overlay-group .seg-btn').forEach(b => b.addEventListener('click', () => { state.map.overlay = b.dataset.overlay; saveState(); renderMapTab(); }));
    const mmGrid = document.getElementById('mm-grid');
    mmGrid.addEventListener('mouseover', e => {
      if (e.target.dataset.idx === undefined) return;
      const idx = Number(e.target.dataset.idx);
      const { start, label, dayNum } = getCellInfo(idx);
      const mks = mmGrid._markers?.[idx];
      document.getElementById('map-inspector').textContent =
        `${label} · ${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · Day #${dayNum.toLocaleString()}${mks ? ' · ' + mks.join(' | ') : ''}`;
    });
    mmGrid.addEventListener('click', e => {
      if (e.target.dataset.idx === undefined) return;
      const { start } = getCellInfo(Number(e.target.dataset.idx));
      document.getElementById('ms-date').value = formatDateKey(start);
      document.getElementById('modal-ms').classList.add('open');
    });
    document.getElementById('btn-add-ms').addEventListener('click', () => { document.getElementById('ms-date').value = formatDateKey(); document.getElementById('modal-ms').classList.add('open'); });
    document.getElementById('btn-ms-close').addEventListener('click', () => document.getElementById('modal-ms').classList.remove('open'));
    document.getElementById('btn-ms-save').addEventListener('click', () => {
      const title = document.getElementById('ms-title').value.trim();
      const date = document.getElementById('ms-date').value;
      if (!title || !date) return;
      state.milestones.push({ id: 'm-' + Date.now(), title, date });
      saveState(); document.getElementById('ms-title').value = '';
      document.getElementById('modal-ms').classList.remove('open');
      renderMapTab(); toast('Milestone pinned!');
    });
    document.getElementById('ms-list').addEventListener('click', e => {
      if (e.target.dataset.delMs) { state.milestones = state.milestones.filter(m => m.id !== e.target.dataset.delMs); saveState(); renderMapTab(); }
    });

    // Focus Arena
    document.querySelectorAll('#focus-presets .seg-btn').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('#focus-presets .seg-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      clearInterval(focusInterval); focusRunning = false;
      document.getElementById('btn-focus-start').textContent = 'Start';
      const cw = document.getElementById('focus-custom-wrap');
      if (b.dataset.mins === 'custom') { cw.style.display = 'block'; focusTotal = (parseInt(document.getElementById('focus-custom-mins').value, 10) || 40) * 60; }
      else { cw.style.display = 'none'; focusTotal = Number(b.dataset.mins) * 60; }
      focusLeft = focusTotal; updateFocusUI();
    }));
    document.getElementById('focus-custom-mins').addEventListener('input', e => {
      focusTotal = Math.max(1, parseInt(e.target.value, 10) || 1) * 60; focusLeft = focusTotal; updateFocusUI();
    });
    document.getElementById('btn-focus-start').addEventListener('click', () => {
      if (focusRunning) {
        clearInterval(focusInterval); focusRunning = false;
        document.getElementById('btn-focus-start').textContent = 'Resume';
        document.getElementById('focus-status').textContent = 'Paused';
      } else {
        focusRunning = true;
        document.getElementById('btn-focus-start').textContent = 'Pause';
        document.getElementById('focus-status').textContent = 'Deep Focus';
        focusEnd = Date.now() + focusLeft * 1000;
        focusInterval = setInterval(() => {
          let now = Math.max(0, Math.ceil((focusEnd - Date.now()) / 1000));
          focusInvested += focusLeft - now;
          focusLeft = now;
          updateFocusUI();
          if (focusLeft <= 0) {
            clearInterval(focusInterval); focusRunning = false;
            state.focusSessions.unshift({ id: 'f-' + Date.now(), date: formatDateKey(), mins: Math.round(focusTotal / 60), tag: document.getElementById('focus-intention').value.trim() || 'Deep Focus' });
            saveState(); renderFocusLog(); updateLiveTelemetry();
            focusLeft = focusTotal; updateFocusUI();
            document.getElementById('btn-focus-start').textContent = 'Start';
            toast('Focus session completed & logged!');
          }
        }, 1000);
      }
    });
    document.getElementById('btn-focus-reset').addEventListener('click', () => {
      clearInterval(focusInterval); focusRunning = false; focusLeft = focusTotal; focusInvested = 0;
      document.getElementById('btn-focus-start').textContent = 'Start';
      document.getElementById('focus-status').textContent = 'Standby'; updateFocusUI();
    });
    document.getElementById('btn-focus-log').addEventListener('click', () => {
      const mins = Math.round((focusTotal - focusLeft) / 60);
      if (mins < 1) { toast('Run the timer for at least a minute first.'); return; }
      clearInterval(focusInterval); focusRunning = false; focusLeft = focusTotal; updateFocusUI();
      document.getElementById('btn-focus-start').textContent = 'Start';
      state.focusSessions.unshift({ id: 'f-' + Date.now(), date: formatDateKey(), mins, tag: document.getElementById('focus-intention').value.trim() || 'Deep Focus' });
      saveState(); renderFocusLog(); updateLiveTelemetry(); toast(`Logged ${mins}m focus session!`);
    });
    document.querySelectorAll('.sound-toggle').forEach(b => b.addEventListener('click', () => toggleSoundChannel(b.dataset.sound)));
    document.querySelectorAll('.sound-vol').forEach(sl => sl.addEventListener('input', e => {
      const ch = soundState[e.target.dataset.sound];
      if (ch && ch.gain) ch.gain.gain.value = (parseFloat(e.target.value) / 100) * 0.5;
    }));
    document.getElementById('btn-audio-mute').addEventListener('click', e => {
      isMuted = !isMuted;
      if (masterGain) masterGain.gain.value = isMuted ? 0 : 1;
      e.target.textContent = isMuted ? ' Muted' : ' Master Active';
    });

    // Daily Ledger
    document.getElementById('led-score').addEventListener('input', e => document.getElementById('led-score-lbl').textContent = `${e.target.value} / 10`);
    document.getElementById('led-tags-wrap').addEventListener('click', e => {
      const t = e.target.dataset.dtag;
      if (!t) return;
      if (selectedDailyTags.has(t)) selectedDailyTags.delete(t); else selectedDailyTags.add(t);
      e.target.classList.toggle('selected');
    });
    document.getElementById('btn-save-ledger').addEventListener('click', () => {
      state.logs[formatDateKey()] = {
        score: Number(document.getElementById('led-score').value),
        sleep: parseFloat(document.getElementById('led-sleep').value) || 0,
        scroll: parseFloat(document.getElementById('led-scroll').value) || 0,
        tags: [...selectedDailyTags],
        note: document.getElementById('led-note').value.trim()
      };
      saveState(); renderLedgerTab(); toast('Daily Check-In committed!');
    });

    // Sovereign System & Reminders
    document.getElementById('sys-callsign').addEventListener('input', e => { state.identity.callsign = e.target.value || 'Me'; saveState(); refreshIdentityUI(); });
    document.getElementById('sys-seed').addEventListener('input', e => { state.identity.seedPhrase = e.target.value; saveState(); refreshIdentityUI(); });
    document.getElementById('sys-motto').addEventListener('input', e => { state.identity.motto = e.target.value; saveState(); });
    document.querySelectorAll('.theme-swatch').forEach(b => b.addEventListener('click', () => {
      state.identity.theme = b.dataset.theme; saveState(); applyTheme(state.identity.theme); refreshIdentityUI();
    }));
    document.getElementById('sys-birth').addEventListener('change', e => { if (e.target.value) { state.config.birthDate = e.target.value; saveState(); refreshIdentityUI(); updateLiveTelemetry(); } });
    document.getElementById('sys-lifespan').addEventListener('input', e => { state.config.lifespan = Math.max(40, Number(e.target.value) || 76); saveState(); refreshIdentityUI(); updateLiveTelemetry(); });
    document.getElementById('sys-wake').addEventListener('input', e => { state.config.wakeHour = Number(e.target.value) || 7; saveState(); updateLiveTelemetry(); });
    document.getElementById('sys-sleep-hr').addEventListener('input', e => { state.config.sleepHour = Number(e.target.value) || 23; saveState(); updateLiveTelemetry(); });
    document.getElementById('sys-notif-time').addEventListener('change', e => { state.config.notifTime = e.target.value; saveState(); });
    document.getElementById('btn-test-notif').addEventListener('click', async () => {
      if (!('Notification' in window)) { toast('Notifications unsupported.'); return; }
      if (Notification.permission !== 'granted') await Notification.requestPermission();
      renderSystemTab();
      if (Notification.permission === 'granted') {
        new Notification(`MYRIAD · ${state.identity.callsign}`, { body: `${Math.floor(getTelemetry().leftDays).toLocaleString()} days left. ${state.identity.motto}` });
        toast('Notification sent!');
      }
    });
    document.getElementById('btn-download-ics').addEventListener('click', downloadICS);
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
      a.download = `myriad-backup-${formatDateKey()}.json`; a.click(); toast('Backup exported!');
    });
    document.getElementById('in-import-json').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try { const data = JSON.parse(r.result);
          if (!data.config || !data.logs || !Array.isArray(data.chronicle)) throw new Error('not a backup'); localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); state = loadState(); applyTheme(state.identity.theme); refreshIdentityUI(); updateLiveTelemetry(); toast('Backup imported!'); }
        catch { toast('Invalid JSON.'); }
      };
      r.readAsText(f);
    });
    document.getElementById('btn-reset-open').addEventListener('click', () => document.getElementById('modal-reset').classList.add('open'));
    document.getElementById('btn-reset-cancel').addEventListener('click', () => document.getElementById('modal-reset').classList.remove('open'));
    document.getElementById('btn-reset-confirm').addEventListener('click', () => {
      state = structuredClone(DEFAULT_STATE); saveState(); applyTheme(state.identity.theme); refreshIdentityUI();
      document.getElementById('modal-reset').classList.remove('open'); switchTab('command'); toast('Reset to defaults.');
    });

    // Power Modals
    document.getElementById('btn-open-urge').addEventListener('click', openUrgeModal);
    document.getElementById('btn-urge-close').addEventListener('click', () => document.getElementById('modal-urge').classList.remove('open'));
    document.getElementById('btn-urge-resist').addEventListener('click', () => {
      if (performance.now() - urgeStart < 15000) { toast('Breathe for the full 15 seconds first.'); return; }
      state.urgesDefeated++; state.reclaimedMins += 15; saveState();
      document.getElementById('modal-urge').classList.remove('open');
      updateLiveTelemetry(); toast('+15m Reclaimed to your Attention Ledger!');
    });

    document.getElementById('btn-open-wall').addEventListener('click', () => { document.getElementById('modal-wall').classList.add('open'); renderWallpaper(); });
    document.getElementById('btn-wall-close').addEventListener('click', () => document.getElementById('modal-wall').classList.remove('open'));
    document.querySelectorAll('.wall-style-btn').forEach(b => b.addEventListener('click', () => {
      wallStyle = b.dataset.wstyle;
      document.querySelectorAll('.wall-style-btn').forEach(x => x.classList.toggle('btn-accent', x === b));
      renderWallpaper();
    }));
    document.getElementById('btn-wall-dl').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = document.getElementById('wall-canvas').toDataURL('image/png');
      a.download = `myriad-wallpaper-${wallStyle}-${formatDateKey()}.png`;
      a.click(); toast('1080×2400 Wallpaper downloaded!');
    });

    window.addEventListener('resize', resizeDial);
  }

  // ==================== BOOTSTRAP ====================
  window.addEventListener('DOMContentLoaded', () => {
    applyTheme(state.identity.theme);
    refreshIdentityUI();
    bindEvents();
    if (!state.config.onboarded) document.getElementById('welcome').classList.add('open');
    document.getElementById('welcome-start').addEventListener('click', () => {
      const birth = document.getElementById('welcome-birth').value;
      if (!birth || birth > formatDateKey()) return toast('Pick your date of birth.');
      state.config.birthDate = birth;
      state.config.onboarded = true;
      saveState();
      location.reload();
    });
    const icon = document.getElementById('exp-icon');
    if (icon) icon.parentElement.style.display = 'none';
    for (const id of ['cost-hrs', 'bio-km']) document.getElementById(id).closest('.card').style.display = 'none';
    for (const id of ['btn-open-wall', 'btn-open-receipt']) document.getElementById(id).style.display = 'none';
    resizeDial();
    switchTab(state.activeTab || 'command');
    updateLiveTelemetry();
    updateLifeCost();
    updateFocusUI();
    requestAnimationFrame(drawDial);
    setInterval(updateLiveTelemetry, 1000);
  });
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
