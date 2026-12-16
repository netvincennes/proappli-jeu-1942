/* 1942 · Ailes du Pacifique — game.js
 * Moteur, entrées, logique de jeu, interface et boucle principale.
 * Tout est original et fonctionne hors ligne, sans dépendance.
 */
(function () {
  'use strict';
  const P = window.PAC;
  const W = 480;
  const TAU = Math.PI * 2;
  const FONT_TITLE = '"Arial Black", "DejaVu Sans", Impact, "Segoe UI", sans-serif';
  const FONT_UI = '"Trebuchet MS", "DejaVu Sans", "Segoe UI", sans-serif';

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                          */
  /* ------------------------------------------------------------------ */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => (b === undefined ? Math.random() * (a === undefined ? 1 : a) : a + Math.random() * (b - a));
  const mod = (n, m) => ((n % m) + m) % m;
  const lerp = (a, b, t) => a + (b - a) * t;
  function hexA(hex, a) {
    if (!hex || hex[0] !== '#') return hex;
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function fmtTime(s) {
    s = Math.max(0, Math.floor(s));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function fmtScore(n) { return String(Math.max(0, Math.round(n))).padStart(7, '0'); }
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* stockage indisponible */ } },
  };
  let hiScore = Math.max(0, parseInt(store.get('pac1942.hi', '0'), 10) || 0);
  let menuDiff = store.get('pac1942.diff', 'pilote');
  if (!P.DIFFICULTIES[menuDiff]) menuDiff = 'pilote';
  function persistHi() {
    try { localStorage.setItem('pac1942.hi', String(hiScore)); } catch (e) { /* stockage indisponible */ }
  }

  const PU_STYLE = {
    P: { fill: '#ffd166', ring: '#fff4d6', text: '#3b2608', label: 'P' },
    B: { fill: '#ff8a4c', ring: '#ffe0c2', text: '#3b1a08', label: 'B' },
    L: { fill: '#52d6ee', ring: '#d8fbff', text: '#083244', label: 'L' },
    A: { fill: '#7cd96b', ring: '#e0ffd6', text: '#12350c', label: 'A' },
    M: { fill: '#ffcf5c', ring: '#fff0b8', text: '#3b2608', star: true },
    '1UP': { fill: '#9be86b', ring: '#edffd9', text: '#143a0d', label: '1UP' },
  };
  const BULLET_PALS = {
    coral: [{ main: '#ff4d8b', core: '#ffe4ef', glow: '#ff2a78' }, { main: '#ffb43a', core: '#fff4d8', glow: '#ff8a1f' }],
    sunset: [{ main: '#ff5ad1', core: '#ffe8fb', glow: '#e83ab8' }, { main: '#ffe14d', core: '#fffbe2', glow: '#ffb347' }],
    storm: [{ main: '#ffd23f', core: '#fff9d8', glow: '#ffae1f' }, { main: '#ff7b3d', core: '#ffe6d4', glow: '#ff5a1f' }],
    night: [{ main: '#5be9ff', core: '#e9fdff', glow: '#22c8ff' }, { main: '#ff7be5', core: '#ffe6fb', glow: '#e84ad1' }],
  };
  const BONUS_TABLE = [['P', 38], ['M', 24], ['A', 14], ['B', 12], ['L', 10], ['1UP', 2]];
  function randomBonus() {
    let total = 0;
    for (const b of BONUS_TABLE) total += b[1];
    let r = Math.random() * total;
    for (const b of BONUS_TABLE) { r -= b[1]; if (r <= 0) return b[0]; }
    return 'P';
  }

  /* ------------------------------------------------------------------ */
  /* Canvas, mise en page, sprites, état global                           */
  /* ------------------------------------------------------------------ */
  const app = document.getElementById('app');
  const shell = document.getElementById('shell');
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const audio = P.audio;
  const SPR = P.buildSprites();
  const bg = new P.BackgroundManager();

  let H = 720;
  let view = { sx: 1, sy: 1, cssW: 640, cssH: 960 };
  let touchMode = false;
  try { touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { touchMode = false; }
  let twoPlayers = false; // choix 1 joueur / 2 joueurs sur l'écran-titre (clavier)

  let state = 'title'; // title | howto | playing | paused | gameover | victory
  let stateT = 0;
  let uiT = 0;
  let lastT = 0;
  let game = null;

  const menuBg = { tile: 0, cloud: 0, t: 0 };
  let victoryBg = { tile: 0, cloud: 0, t: 0 };
  let confetti = [];

  function layout() {
    const cs = getComputedStyle(app);
    const r = app.getBoundingClientRect();
    const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
    const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    const vw = Math.max(240, r.width - pl - pr);
    const vh = Math.max(320, r.height - pt - pb);
    let cssW, cssH;
    const portraitPhone = vw < vh && vw <= 720;
    if (portraitPhone) {
      cssW = vw; cssH = vh;
      H = clamp(Math.round(W * vh / vw), 720, 1100);
      shell.classList.add('fullscreen');
    } else {
      H = 720;
      shell.classList.remove('fullscreen');
      cssH = Math.min(vh, 960);
      cssW = Math.round(cssH * 2 / 3);
      if (cssW > vw) { cssW = vw; cssH = Math.round(cssW * 1.5); }
    }
    shell.style.width = Math.round(cssW) + 'px';
    shell.style.height = Math.round(cssH) + 'px';
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Limite le nombre de pixels dessinés pour garder 60 i/s sur les téléphones modestes.
    const maxPixels = 900000;
    if (cssW * cssH * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (cssW * cssH));
    const bw = Math.min(1600, Math.round(cssW * dpr));
    const bh = Math.min(2400, Math.round(cssH * dpr));
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    view = { sx: canvas.width / W, sy: canvas.height / H, cssW, cssH };
    ctx.imageSmoothingEnabled = false;
    ctx.lineJoin = 'round';
    if (game) {
      for (const p of game.players) {
        if (!p) continue;
        p.x = clamp(p.x, 27, W - 27);
        p.y = clamp(p.y, 74, H - 28);
      }
      if (game.boss) game.boss.ty = getBossTy(game.boss.def);
    }
  }

  function startY() { return clamp(H - (touchMode ? 210 : 96), 300, H - 40); }
  function startX(p) { return (game && game.twoPlayers) ? W / 2 + (p.id === 0 ? -48 : 48) : W / 2; }
  function getBossTy(def) { return clamp(H * 0.235, 150, 224); }

  /* ------------------------------------------------------------------ */
  /* Entrées                                                              */
  /* ------------------------------------------------------------------ */
  const pointer = { x: -1, y: -1, type: 'mouse', inside: false };
  const keys = new Set();
  const joy = { active: false, id: null, bx: 0, by: 0, dx: 0, dy: 0, rad: 44 };
  let hotspots = [];

  function joyReset() { joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0; }
  function hitHotspot(x, y) {
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h.id;
    }
    return null;
  }
  function eventPos(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / Math.max(1, r.width) * W, y: (ev.clientY - r.top) / Math.max(1, r.height) * H };
  }
  function updateJoy(pos) {
    let dx = (pos.x - joy.bx) / joy.rad, dy = (pos.y - joy.by) / joy.rad;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    joy.dx = dx; joy.dy = dy;
  }
  function toggleMute() {
    audio.ensure();
    audio.toggleMute();
    if (!audio.muted) audio.ui();
  }
  function activateHotspot(id) {
    if (!id) return false;
    if (id === 'mute') { toggleMute(); return true; }
    if (id === 'start' || id === 'restart' || id === 'retry') { startGame(); return true; }
    if (id === 'howto') { state = 'howto'; stateT = 0; hotspots = []; pointer.x = -1; pointer.y = -1; audio.ui(); return true; }
    if (id === 'howtoBack') { goTitle(); return true; }
    if (id.indexOf('diff:') === 0) {
      const d = id.slice(5);
      if (P.DIFFICULTIES[d] && d !== menuDiff) { menuDiff = d; store.set('pac1942.diff', d); audio.ensure(); audio.ui(); }
      return true;
    }
    if (id === 'toggle2p') {
      if (!touchMode) { twoPlayers = !twoPlayers; audio.ensure(); audio.ui(); }
      return true;
    }
    if (id === 'mode:1p') { if (twoPlayers) { twoPlayers = false; audio.ensure(); audio.ui(); } return true; }
    if (id === 'mode:2p') { if (!twoPlayers && !touchMode) { twoPlayers = true; audio.ensure(); audio.ui(); } return true; }
    if (id === 'pause') { pauseGame(); return true; }
    if (id === 'btnBomb') { doBomb(0); return true; }
    if (id === 'btnLoop') { doLoop(0); return true; }
    if (id === 'resume') { resumeGame(); return true; }
    if (id === 'quit' || id === 'menu') { goTitle(); return true; }
    if (id === 'pauseMute') { toggleMute(); return true; }
    return false;
  }
  function onPointerDown(ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.cancelable) ev.preventDefault();
    audio.ensure();
    const pos = eventPos(ev);
    pointer.x = pos.x; pointer.y = pos.y; pointer.type = ev.pointerType || 'mouse'; pointer.inside = true;
    if (ev.pointerType === 'touch') touchMode = true;
    const id = hitHotspot(pos.x, pos.y);
    if (id && activateHotspot(id)) return;
    if (state === 'title') { startGame(); return; }
    if (state === 'howto' || state === 'paused' || state === 'gameover' || state === 'victory') return;
    if (state === 'playing' && ev.pointerType === 'touch' && game) {
      if (game.phase === 'clear' || game.pendingOver > 0) return;
      if (!joy.active) {
        joy.active = true; joy.id = ev.pointerId;
        joy.bx = clamp(pos.x, 58, W - 58); joy.by = clamp(pos.y, 92, H - 58);
        joy.dx = 0; joy.dy = 0; updateJoy(pos);
      }
    }
  }
  function onPointerMove(ev) {
    const pos = eventPos(ev);
    pointer.x = pos.x; pointer.y = pos.y; pointer.type = ev.pointerType || 'mouse';
    if (ev.pointerType !== 'touch') pointer.inside = true;
    if (joy.active && ev.pointerId === joy.id) updateJoy(pos);
  }
  function onPointerUp(ev) {
    if (joy.active && ev.pointerId === joy.id) { joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0; }
  }
  function onKeyAction(code) {
    if (code === 'KeyM') { toggleMute(); return; }
    if (state === 'title') {
      if (code === 'Enter' || code === 'Space') startGame();
      else if (code === 'KeyH') { state = 'howto'; stateT = 0; hotspots = []; pointer.x = -1; pointer.y = -1; audio.ui(); }
      return;
    }
    if (state === 'howto') {
      if (code === 'Escape' || code === 'Enter' || code === 'Space' || code === 'Backspace') goTitle();
      return;
    }
    if (state === 'playing') {
      const is2P = !!(game && game.twoPlayers);
      if (code === 'KeyP' || code === 'Escape') pauseGame();
      else if (code === 'KeyX') doLoop(0);
      else if (code === 'KeyK') doLoop(is2P ? 1 : 0);
      else if (code === 'KeyB') doBomb(0);
      else if (code === 'KeyL' && is2P) doBomb(1);
      return;
    }
    if (state === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter' || code === 'Space') resumeGame();
      else if (code === 'KeyR') startGame();
      else if (code === 'KeyQ') goTitle();
      return;
    }
    if (state === 'gameover' || state === 'victory') {
      if (code === 'Enter' || code === 'Space' || code === 'KeyR') startGame();
      else if (code === 'Escape' || code === 'Backspace') goTitle();
    }
  }
  const HANDLED_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyP', 'KeyB', 'KeyX', 'KeyK', 'KeyL', 'KeyM', 'Escape', 'Enter', 'KeyR', 'KeyQ', 'KeyH', 'KeyJ']);
  function onKeyDown(ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const code = ev.code;
    if (HANDLED_KEYS.has(code)) ev.preventDefault();
    if (ev.repeat) { keys.add(code); return; }
    keys.add(code);
    if (HANDLED_KEYS.has(code) || code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' || code === 'KeyZ' || code === 'ShiftLeft' || code === 'ShiftRight') audio.ensure();
    onKeyAction(code);
  }
  function onKeyUp(ev) { keys.delete(ev.code); }
  function onBlur() {
    keys.clear();
    joyReset();
    if (state === 'playing' && game && game.phase !== 'clear' && game.pendingOver <= 0) pauseGame(true);
  }

  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  canvas.addEventListener('pointerleave', () => { if (pointer.type === 'mouse') { pointer.inside = false; pointer.x = -1; pointer.y = -1; } });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', () => { if (document.hidden) onBlur(); });
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', () => setTimeout(layout, 120));

  /* ------------------------------------------------------------------ */
  /* Transitions d'état                                                   */
  /* ------------------------------------------------------------------ */
  function pauseGame(auto) {
    if (state !== 'playing' || !game) return;
    if (game.phase === 'clear' || game.pendingOver > 0) return;
    state = 'paused'; stateT = 0; hotspots = []; keys.clear(); joyReset();
    pointer.x = -1; pointer.y = -1; pointer.inside = false;
    audio.setSong(null);
    if (!auto) audio.ui();
  }
  function resumeGame() {
    if (state !== 'paused' || !game) return;
    state = 'playing'; stateT = 0; hotspots = []; keys.clear(); joyReset();
    audio.ensure(); audio.setSong(game.stage.music); audio.ui();
  }
  function goTitle() {
    persistHi();
    state = 'title'; stateT = 0; hotspots = []; keys.clear(); joyReset();
    pointer.x = -1; pointer.y = -1; pointer.inside = false;
    game = null;
    audio.ensure(); audio.setSong('menu'); audio.ui();
  }
  function startGame() {
    audio.ensure(); audio.ui();
    keys.clear(); joyReset(); hotspots = [];
    pointer.x = -1; pointer.y = -1;
    state = 'playing'; stateT = 0;
    newGame();
    startStage(0);
  }
  function submitScore(outcome) {
    if (!game) return;
    try {
      if (typeof window.__pb1942Submit === 'function') {
        window.__pb1942Submit(game.score, {
          mode: game.twoPlayers ? '2p' : 'solo',
          outcome: outcome,
          difficulty: game.diffId,
          mission: game.stageIndex + 1,
          kills: game.stats.kills,
        });
      }
    } catch (e) { /* publication optionnelle */ }
  }
  function endGame() {
    if (state !== 'playing') return;
    persistHi();
    submitScore('defeat');
    state = 'gameover'; stateT = 0; hotspots = []; keys.clear(); joyReset();
    pointer.x = -1; pointer.y = -1; pointer.inside = false;
    audio.setSong(null);
  }
  function winGame() {
    persistHi();
    submitScore('victory');
    state = 'victory'; stateT = 0; hotspots = []; keys.clear(); joyReset();
    pointer.x = -1; pointer.y = -1; pointer.inside = false;
    victoryBg = { tile: game.bg.tile, cloud: game.bg.cloud, t: 0 };
    initConfetti();
    audio.setSong(null); audio.victory();
  }
  function makePlayer(id, diff, x) {
    return {
      id, x, y: startY(), lives: diff.lives, bombs: diff.bombs, loops: diff.loops, power: 1, wings: 0,
      wingX: [x, x], invuln: 3.0, fireT: 0.2, dead: false, deadT: 0, loopT: 0, bank: 0, hitR: 4.5, out: false,
    };
  }
  function newGame() {
    const diff = P.DIFFICULTIES[menuDiff];
    const use2P = twoPlayers && !touchMode;
    const p1 = makePlayer(0, diff, use2P ? W / 2 - 48 : W / 2);
    const p2 = use2P ? makePlayer(1, diff, W / 2 + 48) : null;
    game = {
      diffId: menuDiff, diff, score: 0, hiAtStart: hiScore, newRecord: false, twoPlayers: use2P,
      stageIndex: 0, stage: null, phase: 'intro', phaseT: 0, stageT: 0,
      events: [], eventIdx: 0, boss: null, bossWarn: 0, player: p1, player2: p2, players: [p1, p2],
      enemies: [], pBullets: [], eBullets: [], powerups: [], particles: [], texts: [], effects: [],
      shake: 0, flash: 0, flashColor: '#ffffff', kills: 0, killsNoDrop: 0, nextDropAt: diff.dropStart,
      stats: { kills: 0, deaths: 0, bombs: 0, loops: 0, time: 0 },
      stageDeaths: 0, pendingOver: 0, clearInfo: null,
      bg: { tile: 0, cloud: 0, t: 0 }, extraNext: use2P ? 40000 : 30000, uiT: 0,
    };
  }
  function startStage(i) {
    const g = game; const st = P.STAGES[i];
    g.stageIndex = i; g.stage = st; g.phase = 'intro'; g.phaseT = 0; g.stageT = 0;
    g.events = P.buildSpawnEvents(st); g.eventIdx = 0;
    g.enemies.length = 0; g.pBullets.length = 0; g.eBullets.length = 0; g.powerups.length = 0;
    g.particles.length = 0; g.texts.length = 0; g.effects.length = 0;
    g.boss = null; g.bossWarn = 0; g.stageDeaths = 0; g.pendingOver = 0; g.clearInfo = null;
    g.shake = 0; g.flash = 0;
    for (const p of g.players) {
      if (!p) continue;
      // En 2 joueurs, un équipier éliminé revient avec une vie à la mission suivante.
      if (p.out) { p.out = false; p.lives = 1; }
      p.dead = false; p.deadT = 0; p.x = startX(p); p.y = startY();
      p.invuln = Math.max(p.invuln, 3.0); p.loopT = 0; p.fireT = 0.25; p.bank = 0;
      p.wingX[0] = p.x; p.wingX[1] = p.x;
    }
    state = 'playing';
    audio.setSong(st.music);
  }
  function initConfetti() {
    confetti = [];
    const colors = ['#ffcf5c', '#ff6b4a', '#5be9ff', '#8fe388', '#fff4d6', '#ff8ad8'];
    for (let i = 0; i < 72; i++) {
      confetti.push({
        x: Math.random() * W, y: Math.random() * H - H, vy: 60 + Math.random() * 95, vx: -22 + Math.random() * 44,
        rot: Math.random() * TAU, vr: -4.5 + Math.random() * 9, size: 4 + Math.random() * 4.5,
        color: colors[i % colors.length], sw: 1.4 + Math.random() * 2.6, ph: Math.random() * TAU,
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Particules, textes flottants, effets                                 */
  /* ------------------------------------------------------------------ */
  function addParticle(p) {
    const g = game; if (!g) return;
    if (g.particles.length >= 560) g.particles.shift();
    g.particles.push(p);
  }
  function spawnSparks(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = spd * (0.25 + Math.random() * 0.95);
      const life = 0.22 + Math.random() * 0.32;
      addParticle({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, maxLife: life, size: 1.4 + Math.random() * 2.0, color, drag: 2.2, grav: 40 });
    }
  }
  function explode(x, y, scale, color) {
    const g = game; if (!g) return;
    const s = scale || 1, c = color || '#ffb24d';
    addParticle({ kind: 'flash', x, y, vx: 0, vy: 0, life: 0.16, maxLife: 0.16, size: 34 * s + 8, color: '#fff3c4', drag: 0, grav: 0 });
    addParticle({ kind: 'ring', x, y, vx: 0, vy: 0, life: 0.34, maxLife: 0.34, size: 48 * s + 10, color: c, drag: 0, grav: 0 });
    spawnSparks(x, y, c, Math.round(8 * s + 4), 170 * s + 60);
    const nDeb = Math.round(4 * s + 2);
    for (let i = 0; i < nDeb; i++) {
      const a = Math.random() * TAU, sp = rand(60, 220) * s, life = rand(0.4, 0.85);
      addParticle({ kind: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life, maxLife: life, size: rand(2.2, 5), color: ['#ffcf5c', '#ff8a3d', '#3b2b25', '#53453c'][i % 4], drag: 1.6, grav: 240, rot: rand(0, TAU), vr: rand(-9, 9) });
    }
    const nSm = Math.round(4 * s + 2);
    for (let i = 0; i < nSm; i++) {
      const a = Math.random() * TAU, sp = rand(10, 55) * s, life = rand(0.45, 0.95);
      addParticle({ kind: 'smoke', x: x + rand(-8, 8) * s, y: y + rand(-8, 8) * s, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 12, life, maxLife: life, size: rand(5, 10) * s, color: i % 2 ? '#6e615b' : '#3d3533', drag: 1.8, grav: -8 });
    }
  }
  function addText(text, x, y, color, size, life) {
    const g = game; if (!g) return;
    if (g.texts.length > 28) g.texts.shift();
    const lf = life || 0.85;
    g.texts.push({ text, x: clamp(x, 64, W - 64), y, color: color || '#fff4d6', size: size || 14, life: lf, maxLife: lf, vy: size && size >= 22 ? 16 : 34 });
  }
  function updateParticles(dt) {
    const g = game; if (!g) return; const arr = g.particles;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i]; p.life -= dt;
      if (p.life <= 0) { arr.splice(i, 1); continue; }
      const d = Math.exp(-(p.drag || 0) * dt);
      p.vx *= d; p.vy *= d; p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
  }
  function updateTexts(dt) {
    const g = game; if (!g) return; const arr = g.texts;
    for (let i = arr.length - 1; i >= 0; i--) {
      const t = arr[i]; t.life -= dt; if (t.life <= 0) { arr.splice(i, 1); continue; }
      t.y -= t.vy * dt;
    }
  }
  function updateEffects(dt) {
    const g = game; if (!g) return; const arr = g.effects;
    for (let i = arr.length - 1; i >= 0; i--) {
      const e = arr[i]; e.t += dt; if (e.t >= e.dur) arr.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Score, bonus, dégâts                                                 */
  /* ------------------------------------------------------------------ */
  function addScore(raw) {
    const g = game; if (!g) return 0;
    const v = Math.max(0, Math.round(raw * g.diff.scoreMul));
    g.score += v;
    if (g.score > hiScore) { hiScore = g.score; g.newRecord = true; }
    let guard = 0;
    while (g.score >= g.extraNext && guard++ < 8) {
      if (g.twoPlayers) {
        g.extraNext += 70000;
        let any = false;
        for (const p of g.players) {
          if (!p || p.out) continue;
          p.lives = Math.min(9, p.lives + 1); any = true;
          addText('VIE +1', p.x, p.y - 46, '#8fe388', 16, 1.2);
        }
        if (any) audio.extraLife();
      } else {
        g.extraNext += 50000;
        g.player.lives = Math.min(9, g.player.lives + 1);
        addText('VIE +1', g.player.x, g.player.y - 46, '#8fe388', 16, 1.2);
        audio.extraLife();
        if (g.pendingOver > 0) {
          // Une vie supplémentaire in extremis sauve le joueur.
          g.pendingOver = 0; g.player.dead = true; g.player.deadT = 1.1; g.player.lives = Math.max(1, g.player.lives);
          audio.setSong(g.stage.music);
        }
      }
    }
    return v;
  }
  function spawnPowerup(x, y, type) {
    const g = game; if (!g) return;
    const px = clamp(x, 26, W - 26);
    g.powerups.push({ x: px, x0: px, y: Math.min(y, H - 100), vy: 64, t: 0, phase: Math.random() * TAU, type, dead: false });
  }
  function collectPowerup(p, pu) {
    const ty = pu.type;
    let label = '', color = '#ffd166';
    audio.power();
    spawnSparks(pu.x, pu.y, (PU_STYLE[ty] || PU_STYLE.P).fill, 10, 130);
    if (ty === 'P') {
      if (p.power < 5) { p.power++; label = 'TIR NIVEAU ' + p.power; color = '#ffd166'; }
      else { label = '+' + addScore(1500); color = '#ffd166'; }
    } else if (ty === 'B') {
      if (p.bombs < 5) { p.bombs++; label = 'BOMBE +1'; color = '#ff9f5a'; }
      else { label = '+' + addScore(1000); color = '#ff9f5a'; }
    } else if (ty === 'L') {
      if (p.loops < 5) { p.loops++; label = 'BOUCLE +1'; color = '#7be3ff'; }
      else { label = '+' + addScore(1000); color = '#7be3ff'; }
    } else if (ty === 'A') {
      if (p.wings < 2) { p.wings++; p.wingX[p.wings - 1] = p.x; label = 'AILIER +1'; color = '#8fe388'; }
      else { label = '+' + addScore(1000); color = '#8fe388'; }
    } else if (ty === 'M') {
      label = '+' + addScore(500); color = '#ffd166';
    } else if (ty === '1UP') {
      p.lives = Math.min(9, p.lives + 1); label = 'VIE +1'; color = '#8fe388'; audio.extraLife();
    }
    addText(label, p.x, p.y - 36, color, 15, 0.95);
  }
  function damageEnemy(e, dmg) {
    if (!e || e.dead || e.fleeing) return;
    e.hp -= dmg; e.flash = 0.08;
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    if (!e || e.dead) return;
    const g = game; if (!g) return;
    e.dead = true;
    const v = addScore(e.score);
    g.kills++; g.stats.kills++; g.killsNoDrop++;
    addText('+' + v, e.x + rand(-9, 9), e.y - 10 + rand(-4, 4), '#fff4d6', e.r > 20 ? 15 : 13, 0.8);
    const sc = e.r > 20 ? 1.0 : 0.62;
    explode(e.x, e.y, sc, e.carrier ? '#ffd166' : '#ffb24d');
    audio.explode(sc * 0.8);
    if (e.r > 20) g.shake = Math.max(g.shake, 5);
    if (e.drop) { spawnPowerup(e.x, e.y, e.drop); g.killsNoDrop = 0; }
    else if (g.killsNoDrop >= g.nextDropAt) {
      g.killsNoDrop = 0; g.nextDropAt = g.diff.dropGap + Math.floor(Math.random() * 5);
      spawnPowerup(e.x, e.y, randomBonus());
    }
  }
  function playerByIndex(idx) {
    const g = game; if (!g) return null;
    return (idx === 1 ? g.players[1] : g.players[0]) || null;
  }
  function hitPlayer(p) {
    const g = game; p = p || (g && g.player);
    if (!g || !p || p.out || p.dead || p.invuln > 0 || g.pendingOver > 0) return;
    if (godMode) return;
    p.lives--; p.dead = true; p.deadT = 1.35; p.invuln = 0; p.loopT = 0;
    p.power = Math.max(1, p.power - 1); p.wings = Math.max(0, p.wings - 1); p.loops = Math.max(p.loops, 2);
    g.stats.deaths++; g.stageDeaths++;
    g.shake = Math.max(g.shake, 17); g.flash = Math.max(g.flash, 0.42); g.flashColor = '#ffe0d2';
    explode(p.x, p.y, 1.55, '#ffd166'); audio.playerHit();
    for (const b of g.eBullets) { if (Math.random() < 0.45) spawnSparks(b.x, b.y, '#fff4d6', 2, 70); b.dead = true; }
    if (p.lives <= 0) {
      p.out = true; p.dead = true; p.deadT = 0;
      if (g.twoPlayers) addText('JOUEUR ' + (p.id + 1) + ' ÉLIMINÉ', p.x, Math.max(110, p.y - 54), '#ffb4a0', 17, 1.5);
      const remaining = g.players.some((q) => q && !q.out);
      if (!remaining) { g.pendingOver = 1.9; audio.setSong(null); audio.gameOver(); }
    }
  }
  function respawnPlayer(p) {
    p.dead = false; p.x = startX(p); p.y = startY(); p.invuln = 3.0; p.loopT = 0; p.bank = 0; p.fireT = 0.18;
    p.wingX[0] = p.x; p.wingX[1] = p.x;
    addText('PRÊT !', p.x, p.y - 46, '#8fe388', 16, 0.9);
  }
  function doLoop(idx) {
    if (state !== 'playing' || !game) return;
    const g = game, p = playerByIndex(idx || 0);
    if (!p || p.out || g.pendingOver > 0 || p.dead || p.invuln > 0 || p.loopT > 0 || p.loops <= 0) return;
    if (g.phase === 'boss' && g.boss && g.boss.dying > 0) return;
    p.loops--; p.loopT = 0.65; p.invuln = Math.max(p.invuln, 1.6); g.stats.loops++;
    audio.loop();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + Math.random() * 0.3;
      addParticle({ kind: 'spark', x: p.x, y: p.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, life: 0.4, maxLife: 0.4, size: 2.6, color: p.id === 1 ? '#9beaff' : '#ffe08a', drag: 2.4, grav: 0 });
    }
    addText('BOUCLE !', p.x, p.y - 34, p.id === 1 ? '#9beaff' : '#ffe08a', 14, 0.75);
  }
  function doBomb(idx) {
    if (state !== 'playing' || !game) return;
    const g = game, p = playerByIndex(idx || 0);
    if (!p || p.out || g.pendingOver > 0 || p.dead || p.bombs <= 0) return;
    if (g.phase === 'boss' && g.boss && g.boss.dying > 0) return;
    p.bombs--; g.stats.bombs++;
    p.invuln = Math.max(p.invuln, 1.3);
    g.shake = Math.max(g.shake, 16); g.flash = Math.max(g.flash, 0.55); g.flashColor = '#e2f7ff';
    audio.bomb();
    g.effects.push({ type: 'bomb', x: p.x, y: p.y, t: 0, dur: 1.15 });
    const cleared = g.eBullets.length;
    for (const b of g.eBullets) { if (g.particles.length < 520) spawnSparks(b.x, b.y, '#fff4d6', 2, 70); b.dead = true; }
    g.eBullets.length = 0;
    if (cleared > 0) addText('+' + addScore(cleared * 10), p.x, p.y - 60, '#fff4d6', 15, 1.0);
    for (const e of g.enemies.slice()) { if (!e.dead && !e.fleeing) damageEnemy(e, 80); }
    if (g.boss && !g.boss.dying && !g.boss.entering) damageBoss(150);
    addText('BOMBE !', p.x, p.y - 42, '#ffe08a', 16, 0.8);
  }

  /* ------------------------------------------------------------------ */
  /* Joueur                                                               */
  /* ------------------------------------------------------------------ */
  function pAddShot(p, dx, vx, vy, dmg, yOff) {
    game.pBullets.push({ x: p.x + dx, y: p.y + (yOff === undefined ? -22 : yOff), vx, vy, dmg, r: dmg >= 2 ? 5.4 : 4.2, owner: p.id, dead: false });
  }
  function playerFire(p) {
    const g = game, lvl = p.power;
    if (lvl <= 1) {
      pAddShot(p, -5, 0, -690, 1); pAddShot(p, 5, 0, -690, 1);
    } else if (lvl === 2) {
      pAddShot(p, -6, 0, -700, 1); pAddShot(p, 6, 0, -700, 1);
      pAddShot(p, -10, -90, -680, 1); pAddShot(p, 10, 90, -680, 1);
    } else if (lvl === 3) {
      pAddShot(p, -8, 0, -710, 1); pAddShot(p, 0, 0, -720, 2); pAddShot(p, 8, 0, -710, 1);
      pAddShot(p, -12, -115, -680, 1); pAddShot(p, 12, 115, -680, 1);
    } else if (lvl === 4) {
      pAddShot(p, -10, 0, -710, 1); pAddShot(p, -4, 0, -720, 2); pAddShot(p, 4, 0, -720, 2); pAddShot(p, 10, 0, -710, 1);
      pAddShot(p, -12, -110, -690, 1); pAddShot(p, 12, 110, -690, 1);
      pAddShot(p, -14, -215, -640, 1); pAddShot(p, 14, 215, -640, 1);
    } else {
      pAddShot(p, -12, 0, -710, 1); pAddShot(p, -6, 0, -720, 2); pAddShot(p, 0, 0, -730, 2); pAddShot(p, 6, 0, -720, 2); pAddShot(p, 12, 0, -710, 1);
      pAddShot(p, -14, -120, -690, 1); pAddShot(p, 14, 120, -690, 1);
      pAddShot(p, -14, -235, -630, 1); pAddShot(p, 14, 235, -630, 1);
    }
    for (let w = 0; w < p.wings; w++) {
      g.pBullets.push({ x: p.wingX[w], y: p.y - 6, vx: 0, vy: -700, dmg: 1, r: 4.0, wing: true, owner: p.id, dead: false });
    }
    audio.shoot();
  }
  function updatePlayer(dt, p) {
    const g = game;
    if (!p || p.out) return;
    if (g.pendingOver > 0) return;
    if (p.dead) {
      if (p.deadT > 0) {
        p.deadT -= dt;
        if (p.deadT <= 0 && p.lives > 0) respawnPlayer(p);
      }
      return;
    }
    p.invuln = Math.max(0, p.invuln - dt);
    p.loopT = Math.max(0, p.loopT - dt);
    const k = keys;
    let ix = 0, iy = 0, fireKey = false, slowKey = false;
    const useJoy = p.id === 0 && joy.active;
    if (useJoy) {
      ix = joy.dx; iy = joy.dy;
      const m = Math.hypot(ix, iy);
      if (m < 0.14) { ix = 0; iy = 0; }
      else if (m > 1) { ix /= m; iy /= m; }
    } else if (g.twoPlayers) {
      if (p.id === 0) {
        ix = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
        iy = (k.has('ArrowDown') ? 1 : 0) - (k.has('ArrowUp') ? 1 : 0);
        fireKey = k.has('Space'); slowKey = k.has('ShiftLeft');
      } else {
        ix = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') || k.has('KeyQ') ? 1 : 0);
        iy = (k.has('KeyS') ? 1 : 0) - (k.has('KeyW') || k.has('KeyZ') ? 1 : 0);
        fireKey = k.has('KeyJ'); slowKey = k.has('ShiftRight');
      }
      if (ix && iy) { ix *= Math.SQRT1_2; iy *= Math.SQRT1_2; }
    } else {
      ix = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') || k.has('KeyQ') ? 1 : 0);
      iy = (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0) - (k.has('ArrowUp') || k.has('KeyW') || k.has('KeyZ') ? 1 : 0);
      if (ix && iy) { ix *= Math.SQRT1_2; iy *= Math.SQRT1_2; }
      fireKey = k.has('Space') || k.has('KeyJ');
      slowKey = k.has('ShiftLeft') || k.has('ShiftRight');
    }
    let speed = 306;
    if (!useJoy && slowKey) speed = 168;
    if (useJoy && p.loopT > 0) speed *= 0.72;
    p.x = clamp(p.x + ix * speed * dt, 27, W - 27);
    p.y = clamp(p.y + iy * speed * dt, 74, H - 28);
    p.bank += (clamp(ix, -1, 1) - p.bank) * Math.min(1, dt * 10);
    for (let w = 0; w < p.wings; w++) {
      const side = w === 0 ? -1 : 1;
      const tx = clamp(p.x + side * (38 + 3 * Math.sin(g.bg.t * 2.6 + w * 2.1 + p.id * 1.7)), 17, W - 17);
      p.wingX[w] += (tx - p.wingX[w]) * Math.min(1, dt * 11);
    }
    const autoFire = p.id === 0 && (useJoy || (touchMode && !g.twoPlayers));
    const wantFire = autoFire || fireKey;
    p.fireT -= dt;
    if (wantFire && p.fireT <= 0) {
      playerFire(p);
      p.fireT = Math.max(p.fireT + 0.105, 0.03);
    }
    if (p.fireT < -0.25) p.fireT = 0;
  }

  /* ------------------------------------------------------------------ */
  /* Ennemis                                                              */
  /* ------------------------------------------------------------------ */
  function spawnFromEvent(ev) {
    const g = game, t = P.ENEMY_TYPES[ev.type], gr = ev.g, D = g.diff;
    if (!t) return;
    const baseHp = gr.hp !== undefined ? gr.hp : t.hp;
    const hp = Math.max(1, Math.round(baseHp * D.enemyHpMul * (1 + 0.05 * g.stageIndex)));
    const move = gr.move || t.move || 'line';
    let amp = gr.amp !== undefined ? gr.amp : (t.amp !== undefined ? t.amp : 0);
    let vx = gr.vx !== undefined ? gr.vx : 0;
    if (ev.pair) { amp = -amp; vx = -vx; }
    const strafeAmp = gr.strafeAmp !== undefined ? gr.strafeAmp : (t.strafeAmp || 0);
    let sx = ev.x, homeX = sx;
    if (move === 'hover') { homeX = clamp(sx, 34 + strafeAmp, W - 34 - strafeAmp); sx = homeX; }
    const fireEvery = gr.fireEvery !== undefined ? gr.fireEvery : (t.fireEvery || 0);
    const fireDelay = gr.fireDelay !== undefined ? gr.fireDelay : (t.fireDelay || 0);
    const e = {
      type: ev.type, sprite: t.sprite, x: sx, y: ev.y, homeX, age: 0,
      hp, maxHp: hp, r: gr.r !== undefined ? gr.r : t.r, score: gr.score !== undefined ? gr.score : t.score,
      vx, vy: gr.vy !== undefined ? gr.vy : (t.vy !== undefined ? t.vy : 120), amp,
      freq: gr.freq !== undefined ? gr.freq : (t.freq || 0),
      phase: (gr.phase || 0) + ev.i * (gr.phaseStep || 0) * (ev.pair ? -1 : 1),
      move, accel: gr.accel || 0,
      targetY: gr.targetY !== undefined ? gr.targetY : (t.targetY || 130),
      hold: gr.hold !== undefined ? gr.hold : (t.hold || 7),
      strafeAmp, strafeFreq: gr.strafeFreq !== undefined ? gr.strafeFreq : (t.strafeFreq || 1),
      enterSpeed: gr.enterSpeed !== undefined ? gr.enterSpeed : (t.enterSpeed || 130),
      exitSpeed: gr.exitSpeed !== undefined ? gr.exitSpeed : (t.exitSpeed || 85),
      fireEvery, firePattern: gr.firePattern || t.firePattern || 'aimed',
      bulletSpeed: gr.bulletSpeed !== undefined ? gr.bulletSpeed : (t.bulletSpeed || 145),
      drop: ev.drop || null, carrier: !!ev.drop,
      state: move === 'hover' ? 'enter' : 'move', holdT: 0, shootT: 99,
      fleeing: false, flash: 0, dead: false, bob: Math.random() * TAU,
    };
    if (fireEvery > 0) e.shootT = (fireDelay || fireEvery) * D.fireMul + Math.random() * 0.2;
    g.enemies.push(e);
  }
  function updateEnemies(dt) {
    const g = game, D = g.diff;
    for (const e of g.enemies) {
      if (e.dead) continue;
      e.age += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.fleeing) { e.x += e.vx * dt; e.y += e.vy * dt; continue; }
      if (e.move === 'sine') {
        e.x = e.homeX + e.vx * e.age + e.amp * Math.sin(e.age * e.freq + e.phase);
        e.y += e.vy * dt;
      } else if (e.move === 'hover') {
        if (e.state === 'enter') {
          e.y += e.enterSpeed * dt;
          if (e.y >= e.targetY) { e.y = e.targetY; e.state = 'hold'; e.holdT = 0; }
        } else if (e.state === 'hold') {
          e.holdT += dt;
          e.x = clamp(e.homeX + Math.sin(e.holdT * e.strafeFreq) * e.strafeAmp, 34, W - 34);
          e.y = e.targetY + Math.sin(e.holdT * 1.7 + e.bob) * 3;
          if (e.holdT >= e.hold) e.state = 'leave';
        } else {
          e.y += e.exitSpeed * dt;
        }
      } else {
        e.x += e.vx * dt;
        e.y += (e.vy + e.accel * e.age) * dt;
      }
      if (e.fireEvery > 0 && (e.move !== 'hover' || e.state === 'hold' || (e.state === 'enter' && e.y > 10)) &&
          e.y > 6 && e.y < H * 0.84 && e.x > -12 && e.x < W + 12) {
        e.shootT -= dt;
        if (e.shootT <= 0) {
          enemyShoot(e);
          e.shootT = e.fireEvery * D.fireMul * (0.9 + Math.random() * 0.2);
        }
      }
    }
  }
  function nearestAlivePlayer(x, y) {
    const g = game; if (!g) return null;
    let best = null, bd = Infinity;
    for (const p of g.players) {
      if (!p || p.out || p.dead) continue;
      const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) return best;
    for (const p of g.players) { if (p && !p.out) return p; }
    return null;
  }
  function enemyShoot(e) {
    const g = game;
    const x = e.x, y = e.y + e.r * 0.45;
    const target = nearestAlivePlayer(x, y);
    const aim = target ? Math.atan2(target.y - y, target.x - x) : Math.PI / 2;
    if (e.firePattern === 'aimed3') {
      for (const off of [-0.2, 0, 0.2]) eShot(x, y, aim + off, e.bulletSpeed, { r: 4.2, pal: 0 });
    } else if (e.firePattern === 'fan5') {
      eFanAim(x, y, Math.PI / 2, 0.5, 5, e.bulletSpeed, { r: 4.4, pal: 1 });
    } else if (e.firePattern === 'ring8') {
      eRing(x, y, 8, e.bulletSpeed, e.age * 0.5, { r: 4.2, pal: 1 });
    } else {
      eShot(x, y, aim, e.bulletSpeed, { r: 4.4, pal: 0 });
    }
    if (g.particles.length < 500) addParticle({ kind: 'flash', x, y, vx: 0, vy: 0, life: 0.09, maxLife: 0.09, size: 8, color: '#fff0c8', drag: 0, grav: 0 });
    audio.enemyShoot();
  }
  function isEnemyGone(e) {
    if (e.fleeing) return e.y < -90 || e.x < -110 || e.x > W + 110;
    if (e.move === 'hover' && e.state !== 'leave') return e.y > H + 80;
    return e.y > H + 60 || e.y < -140 || e.x < -90 || e.x > W + 90;
  }

  /* ------------------------------------------------------------------ */
  /* Boss : projectiles, attaques, mise à mort                            */
  /* ------------------------------------------------------------------ */
  function eShot(x, y, ang, spd, opts) {
    const g = game; if (!g || g.eBullets.length >= 520) return;
    opts = opts || {};
    if (!isFinite(ang)) ang = Math.PI / 2;
    const s = spd * g.diff.bulletMul;
    const r = opts.r || 4.2;
    g.eBullets.push({ x, y, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, r, pal: opts.pal || 0, life: opts.life || 10, t: 0, big: r >= 6.5, dead: false });
  }
  function eRing(x, y, n, spd, offset, opts) {
    for (let i = 0; i < n; i++) eShot(x, y, offset + i * TAU / n, spd, opts);
  }
  function eFanAim(x, y, center, half, n, spd, opts) {
    if (n <= 1) { eShot(x, y, center, spd, opts); return; }
    const step = (2 * half) / (n - 1);
    for (let i = 0; i < n; i++) eShot(x, y, center - half + i * step, spd, opts);
  }
  function wallBullets(cx, y, n, spd, opts) {
    eFanAim(cx, y, Math.PI / 2, 0.95, n, spd, Object.assign({ r: 4.3, pal: 1 }, opts || {}));
  }
  function sideFans(cx, cy, offX, half, n, spd, r, pal) {
    eFanAim(cx - offX, cy + 12, Math.PI / 2 - half, 0.36, n, spd, { r, pal });
    eFanAim(cx + offX, cy + 12, Math.PI / 2 + half, 0.36, n, spd, { r, pal });
  }
  function aimAtPlayer(x, y) {
    const p = nearestAlivePlayer(x, y);
    if (!p) return Math.PI / 2;
    return Math.atan2(p.y - y, p.x - x);
  }
  function bossInterval(b) {
    const tab = { forteresse: [1.3, 1.08, 0.86], faucon: [1.15, 0.95, 0.78], croiseur: [1.18, 1.05, 0.92], shogun: [1.12, 0.98, 0.84] }[b.kind] || [1.1, 0.95, 0.8];
    return tab[b.phase];
  }
  function bossAttack(b) {
    const ph = b.phase, k = b.attackCount, cx = b.x, cy = b.y;
    const aim = aimAtPlayer(cx, cy + 22);
    switch (b.kind) {
      case 'forteresse': {
        if (ph === 0) {
          if (k % 2 === 0) eFanAim(cx, cy + 26, aim, 0.42, 5, 148, { r: 4.4, pal: 0 });
          else { eRing(cx, cy + 10, 12, 110, k * 0.17, { r: 4.4, pal: 1 }); eFanAim(cx, cy + 26, aim, 0.1, 3, 176, { r: 4.0, pal: 0 }); }
        } else if (ph === 1) {
          if (k % 2 === 0) { eFanAim(cx, cy + 26, aim, 0.52, 7, 150, { r: 4.3, pal: 0 }); eFanAim(cx, cy + 20, aim, 0.15, 3, 122, { r: 7.2, pal: 1 }); }
          else { eRing(cx, cy + 10, 16, 118, k * 0.11, { r: 4.4, pal: 0 }); sideFans(cx, cy, 78, 0.55, 4, 136, 4.4, 1); }
        } else {
          if (k % 3 === 0) { eRing(cx, cy, 20, 124, k * 0.07, { r: 4.3, pal: 0 }); eFanAim(cx, cy + 26, aim, 0.1, 5, 182, { r: 4.0, pal: 1 }); }
          else if (k % 3 === 1) { sideFans(cx, cy, 78, 0.5, 5, 150, 4.4, 1); eFanAim(cx, cy + 26, aim, 0.45, 5, 160, { r: 4.3, pal: 0 }); }
          else { eRing(cx, cy, 12, 146, k * 0.21, { r: 4.2, pal: 0 }); eRing(cx, cy, 12, 102, k * 0.21 + 0.26, { r: 4.6, pal: 1 }); eFanAim(cx, cy + 20, aim, 0.14, 3, 122, { r: 7.2, pal: 1 }); }
        }
        break;
      }
      case 'faucon': {
        if (ph === 0) {
          if (k % 2 === 0) eFanAim(cx, cy + 20, aim, 0.62, 7, 162, { r: 4.3, pal: 0 });
          else { eFanAim(cx - 52, cy + 8, aim, 0.14, 3, 176, { r: 4.1, pal: 1 }); eFanAim(cx + 52, cy + 8, aim, 0.14, 3, 176, { r: 4.1, pal: 1 }); }
        } else if (ph === 1) {
          if (k % 3 === 0) eFanAim(cx, cy + 20, aim, 0.82, 9, 156, { r: 4.2, pal: 0 });
          else if (k % 3 === 1) { eRing(cx, cy + 6, 14, 126, k * 0.19, { r: 4.4, pal: 1 }); eFanAim(cx, cy + 20, aim, 0.1, 3, 188, { r: 4.0, pal: 0 }); }
          else { eFanAim(cx - 58, cy + 8, Math.PI / 2 - 0.62, 0.38, 5, 160, { r: 4.3, pal: 0 }); eFanAim(cx + 58, cy + 8, Math.PI / 2 + 0.62, 0.38, 5, 160, { r: 4.3, pal: 0 }); }
        } else {
          if (k % 2 === 0) { eFanAim(cx, cy + 20, aim, 0.95, 11, 150, { r: 4.2, pal: 0 }); eFanAim(cx, cy + 18, aim, 0.2, 5, 192, { r: 4.0, pal: 1 }); }
          else { eRing(cx, cy + 6, 18, 122, k * 0.11, { r: 4.3, pal: 1 }); eFanAim(cx - 54, cy + 8, aim, 0.12, 3, 195, { r: 4.0, pal: 0 }); eFanAim(cx + 54, cy + 8, aim, 0.12, 3, 195, { r: 4.0, pal: 0 }); }
        }
        break;
      }
      case 'croiseur': {
        if (ph === 0) {
          if (k % 2 === 0) eFanAim(cx, cy + 16, aim, 0.45, 7, 154, { r: 4.3, pal: 1 });
          else wallBullets(cx, cy + 20, 11, 108, { pal: 1 });
        } else if (ph === 1) {
          if (k % 2 === 0) { sideFans(cx, cy, 74, 0.5, 5, 140, 4.3, 1); eFanAim(cx, cy + 16, aim, 0.1, 3, 178, { r: 4.0, pal: 0 }); }
          else { eRing(cx, cy + 6, 14, 122, k * 0.13, { r: 4.4, pal: 0 }); wallBullets(cx, cy + 18, 9, 114, { pal: 1 }); }
        } else {
          if (k % 2 === 0) { eRing(cx, cy, 14, 124, k * 0.08, { r: 4.3, pal: 0 }); wallBullets(cx, cy + 20, 9, 112, { pal: 1 }); }
          else { eFanAim(cx, cy + 16, aim, 0.5, 7, 160, { r: 4.2, pal: 0 }); sideFans(cx, cy, 74, 0.55, 4, 146, 4.2, 1); }
        }
        break;
      }
      case 'shogun': {
        if (ph === 0) {
          if (k % 3 === 0) eFanAim(cx, cy + 20, aim, 0.5, 7, 160, { r: 4.3, pal: 0 });
          else if (k % 3 === 1) { eRing(cx, cy + 6, 14, 122, k * 0.13, { r: 4.4, pal: 1 }); eFanAim(cx, cy + 20, aim, 0.1, 3, 184, { r: 4.0, pal: 0 }); }
          else wallBullets(cx, cy + 22, 11, 114, { pal: 0, r: 4.3 });
        } else if (ph === 1) {
          if (k % 4 === 0) { eFanAim(cx, cy + 20, aim, 0.7, 9, 158, { r: 4.3, pal: 0 }); eFanAim(cx, cy + 20, aim, 0.16, 3, 122, { r: 7.2, pal: 1 }); }
          else if (k % 4 === 1) { eRing(cx, cy + 6, 18, 124, k * 0.1, { r: 4.3, pal: 1 }); eFanAim(cx, cy + 20, aim, 0.24, 5, 186, { r: 4.0, pal: 0 }); }
          else if (k % 4 === 2) { sideFans(cx, cy, 76, 0.5, 5, 155, 4.3, 0); eFanAim(cx, cy + 18, aim, 0.14, 3, 126, { r: 7.2, pal: 1 }); }
          else { wallBullets(cx, cy + 22, 13, 114, { pal: 0, r: 4.3 }); eFanAim(cx, cy + 20, aim, 0.12, 3, 188, { r: 4.0, pal: 1 }); }
        } else {
          if (k % 4 === 0) { eRing(cx, cy, 14, 136, k * 0.09, { r: 4.2, pal: 0 }); eRing(cx, cy, 14, 102, k * 0.09 + 0.2, { r: 4.5, pal: 1 }); }
          else if (k % 4 === 1) { eFanAim(cx, cy + 20, aim, 0.78, 9, 168, { r: 4.2, pal: 0 }); eFanAim(cx, cy + 20, aim, 0.18, 3, 122, { r: 7.2, pal: 1 }); }
          else if (k % 4 === 2) { wallBullets(cx, cy + 22, 13, 116, { pal: 0, r: 4.2 }); eRing(cx, cy, 10, 128, k * 0.17, { r: 4.3, pal: 1 }); }
          else { sideFans(cx, cy, 76, 0.55, 5, 165, 4.2, 1); eFanAim(cx, cy + 20, aim, 0.2, 5, 190, { r: 3.9, pal: 0 }); }
        }
        break;
      }
      default: break;
    }
  }
  function updateBossSpiral(b, dt) {
    let rate = 0, arms = 0;
    if (b.kind === 'croiseur') {
      rate = b.phase === 0 ? 0.18 : b.phase === 1 ? 0.15 : 0.125;
      arms = b.phase === 0 ? 1 : 2;
    } else if (b.kind === 'shogun' && b.phase > 0) {
      rate = b.phase === 1 ? 0.14 : 0.105; arms = 2;
    }
    if (!rate) return;
    b.spiralT -= dt;
    let guard = 0;
    while (b.spiralT <= 0 && guard++ < 4) {
      b.spiralT += rate;
      b.spiralSide = 1 - b.spiralSide;
      const off = b.kind === 'croiseur' ? 56 : 48;
      const sx = b.x + (b.spiralSide ? 1 : -1) * off;
      const sy = b.y + 14;
      eShot(sx, sy, b.spiralAngle, 118, { r: 4.2, pal: 0 });
      if (arms === 2) eShot(sx, sy, b.spiralAngle + Math.PI, 118, { r: 4.2, pal: 0 });
      b.spiralAngle += b.kind === 'croiseur' ? (b.phase === 0 ? 0.42 : b.phase === 1 ? 0.31 : 0.29) : (b.phase === 1 ? 0.33 : 0.3);
    }
  }
  function beginBossPhase() {
    const g = game, def = P.BOSSES[g.stage.boss];
    g.phase = 'boss'; g.phaseT = 0; g.bossWarn = 2.25;
    const ty = getBossTy(def);
    const hp = Math.max(50, Math.round(def.hp * g.diff.bossHpMul * (g.twoPlayers ? 1.7 : 1)));
    g.boss = {
      kind: g.stage.boss, def, name: def.name, x: W / 2, y: -170, ty, r: def.r, hp, maxHp: hp, t: 0, enterT: 0, entering: true,
      phase: 0, atkT: 1.2, attackCount: 0, spiralT: 0.45, spiralAngle: Math.PI / 2, spiralSide: 0, flash: 0, dying: 0, dieT: 0, boomT: 0,
      score: 5000 + g.stageIndex * 1500,
    };
    for (const e of g.enemies) {
      if (!e.dead && !e.fleeing) { e.fleeing = true; e.vx = (e.x < W / 2 ? -1 : 1) * (110 + Math.random() * 80); e.vy = -250; }
    }
    audio.alarm();
  }
  function updateBoss(dt) {
    const g = game, b = g.boss; if (!b) return;
    if (g.bossWarn > 0) g.bossWarn = Math.max(0, g.bossWarn - dt);
    if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
    if (b.dying > 0) {
      b.dying += dt; b.dieT += dt; b.boomT -= dt;
      if (b.boomT <= 0) {
        b.boomT = 0.13;
        const a = Math.random() * TAU, r = Math.random() * 86;
        explode(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r * 0.55, 0.8 + Math.random() * 0.6, Math.random() < 0.5 ? '#ffd166' : '#ff8a3d');
        if (Math.random() < 0.55) audio.explode(0.7 + Math.random() * 0.5);
        g.shake = Math.max(g.shake, 8);
      }
      if (b.dieT >= 2.35) {
        explode(b.x, b.y, 2.2, '#ffd166'); audio.explode(1.8);
        g.shake = 22; g.flash = Math.max(g.flash, 0.7); g.flashColor = '#fff1d0';
        beginStageClear();
      }
      return;
    }
    if (b.entering) {
      b.enterT += dt;
      const k = clamp(b.enterT / 2.0, 0, 1), e = 1 - Math.pow(1 - k, 3);
      b.y = -170 + (b.ty + 170) * e; b.x = W / 2; b.t = 0;
      if (k >= 1) { b.entering = false; b.t = 0; b.atkT = 0.95; b.spiralT = 0.5; }
      return;
    }
    b.t += dt;
    const def = b.def;
    b.x = clamp(W / 2 + Math.sin(b.t * def.freq) * def.amp, 80, W - 80);
    b.y = b.ty + Math.sin(b.t * 1.3) * 5;
    const ratio = b.hp / b.maxHp;
    const ph = ratio > 0.66 ? 0 : ratio > 0.33 ? 1 : 2;
    if (ph !== b.phase) {
      b.phase = ph; b.atkT = Math.min(b.atkT, 0.55); b.spiralT = Math.min(b.spiralT, 0.3);
      g.shake = 10; g.flash = Math.max(g.flash, 0.22); g.flashColor = '#ffd6c4';
      addText(ph === 1 ? 'PHASE 2' : 'PHASE 3', W / 2, b.y + 92, '#ffb347', 26, 1.3);
      spawnSparks(b.x, b.y, '#ffcf5c', 22, 220);
      audio.phase();
    }
    b.atkT -= dt;
    if (b.atkT <= 0) {
      bossAttack(b); b.attackCount++;
      b.atkT = bossInterval(b);
    }
    updateBossSpiral(b, dt);
  }
  function damageBoss(dmg, x, y) {
    const g = game, b = g.boss;
    if (!b || b.dying || b.entering) return;
    b.hp -= dmg; b.flash = 0.07;
    if (x !== undefined && g.particles.length < 540) spawnSparks(x, y, '#fff0b8', 3, 100);
    if (b.hp <= 0) { b.hp = 0; triggerBossDeath(b); }
  }
  function triggerBossDeath(b) {
    const g = game; if (!b || b.dying) return;
    b.dying = 0.001; b.dieT = 0; b.boomT = 0.02;
    g.eBullets.length = 0;
    g.shake = Math.max(g.shake, 16); g.flash = Math.max(g.flash, 0.5); g.flashColor = '#fff1d0';
    audio.explode(1.5);
    const v = addScore(b.score);
    addText('+' + v, W / 2, b.y + 20, '#ffd166', 24, 1.6);
    g.stats.kills++; g.kills++;
  }
  function beginStageClear() {
    const g = game;
    const mk = (v) => Math.round(v * g.diff.scoreMul);
    const mission = 1500 + g.stageIndex * 500;
    let nbombs = 0, nloops = 0;
    for (const p of g.players) { if (!p) continue; nbombs += p.bombs; nloops += p.loops; }
    const bombs = nbombs * 200, loops = nloops * 100, noHit = g.stageDeaths === 0 ? 1500 : 0;
    const total = mission + bombs + loops + noHit;
    const totalScaled = addScore(total);
    g.clearInfo = { mission: mk(mission), bombs: mk(bombs), loops: mk(loops), noHit: mk(noHit), total: totalScaled };
    g.phase = 'clear'; g.phaseT = 0;
    g.boss = null; g.enemies.length = 0; g.eBullets.length = 0; g.pBullets.length = 0; g.powerups.length = 0;
    g.shake = 0;
    persistHi();
    audio.setSong(null); audio.clear();
  }

  /* ------------------------------------------------------------------ */
  /* Mise à jour du monde                                                 */
  /* ------------------------------------------------------------------ */
  function updatePlayerBullets(dt) {
    const g = game;
    for (const b of g.pBullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  }
  function updateEnemyBullets(dt) {
    const g = game;
    for (const b of g.eBullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.t += dt; b.life -= dt; }
  }
  function updatePowerups(dt) {
    const g = game;
    for (const pu of g.powerups) {
      pu.t += dt; pu.y += pu.vy * dt;
      pu.x = clamp(pu.x0 + Math.sin(pu.t * 2.3 + pu.phase) * 18, 22, W - 22);
    }
  }
  function resolveCollisions() {
    const g = game, p = g.player;
    // Tir du joueur -> boss puis ennemis
    for (const b of g.pBullets) {
      if (b.dead) continue;
      const boss = g.boss;
      if (boss && !boss.dying && !boss.entering && boss.y > -20) {
        const dx = b.x - boss.x, dy = b.y - (boss.y + 6);
        const rr = boss.r * 0.96 + b.r;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          damageBoss(b.dmg, b.x, b.y);
          audio.hit();
          continue;
        }
      }
      for (const e of g.enemies) {
        if (e.dead || e.fleeing) continue;
        const dx = b.x - e.x, dy = b.y - (e.y + 2);
        const rr = e.r * 0.84 + b.r;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          e.hp -= b.dmg; e.flash = 0.07;
          if (g.particles.length < 540) spawnSparks(b.x, b.y, '#fff0b0', 2, 90);
          audio.hit();
          if (e.hp <= 0) killEnemy(e);
          break;
        }
      }
    }
    // Collision directe avion / ennemi (les deux joueurs)
    for (const p of g.players) {
      if (!p || p.out || p.dead) continue;
      for (const e of g.enemies) {
        if (e.dead || e.fleeing) continue;
        const dx = p.x - e.x, dy = p.y - e.y;
        const rr = e.r * 0.72 + p.hitR;
        if (dx * dx + dy * dy < rr * rr) {
          if (p.invuln <= 0) { e.hp = 0; killEnemy(e); hitPlayer(p); break; }
        }
      }
    }
    // Balles ennemies -> joueurs
    if (g.pendingOver <= 0) {
      for (const p of g.players) {
        if (!p || p.out || p.dead || p.invuln > 0) continue;
        for (const b of g.eBullets) {
          if (b.dead) continue;
          const dx = p.x - b.x, dy = p.y - b.y;
          const rr = b.r * 0.82 + p.hitR;
          if (dx * dx + dy * dy < rr * rr) { b.dead = true; hitPlayer(p); break; }
        }
      }
    }
    // Bonus -> joueurs
    for (const p of g.players) {
      if (!p || p.out || p.dead) continue;
      for (const pu of g.powerups) {
        if (pu.dead) continue;
        const dx = p.x - pu.x, dy = p.y - pu.y;
        if (dx * dx + dy * dy < 24 * 24) { pu.dead = true; collectPowerup(p, pu); }
      }
    }
  }
  function cleanupEntities() {
    const g = game;
    g.enemies = g.enemies.filter((e) => !e.dead && !isEnemyGone(e));
    g.pBullets = g.pBullets.filter((b) => !b.dead && b.y > -30 && b.y < H + 20 && b.x > -30 && b.x < W + 30);
    g.eBullets = g.eBullets.filter((b) => !b.dead && b.life > 0 && b.y > -36 && b.y < H + 36 && b.x > -36 && b.x < W + 36);
    g.powerups = g.powerups.filter((pu) => !pu.dead && pu.y < H + 40);
  }
  function updateAllPlayers(dt) {
    const g = game; if (!g) return;
    for (const p of g.players) if (p) updatePlayer(dt, p);
  }
  function updatePlaying(dt) {
    const g = game; if (!g) return;
    g.uiT += dt; g.stats.time += dt;
    g.shake = g.shake > 0.05 ? g.shake * Math.exp(-dt * 7) : 0;
    g.flash = Math.max(0, g.flash - dt * 2.4);
    const ph = g.phase;
    const spMul = ph === 'clear' ? 0.55 : (ph === 'boss' && g.boss && !g.boss.entering ? 0.85 : 1);
    g.bg.tile += g.stage.speed * spMul * dt;
    g.bg.cloud += g.stage.speed * 1.7 * spMul * dt;
    g.bg.t += dt;

    if (ph === 'intro') {
      updateAllPlayers(dt);
      g.phaseT += dt;
      if (g.phaseT >= 2.4) { g.phase = 'waves'; g.phaseT = 0; g.stageT = 0; }
      updateParticles(dt); updateTexts(dt); updateEffects(dt);
      return;
    }
    if (ph === 'waves') {
      g.stageT += dt;
      while (g.eventIdx < g.events.length && g.events[g.eventIdx].t <= g.stageT) {
        spawnFromEvent(g.events[g.eventIdx]); g.eventIdx++;
      }
      updateAllPlayers(dt); updateEnemies(dt); updatePlayerBullets(dt); updateEnemyBullets(dt); updatePowerups(dt);
      resolveCollisions(); cleanupEntities();
      updateParticles(dt); updateTexts(dt); updateEffects(dt);
      if (g.stageT >= g.stage.bossAt && g.phase === 'waves') beginBossPhase();
    } else if (ph === 'boss') {
      updateAllPlayers(dt); updateEnemies(dt); updatePlayerBullets(dt); updateEnemyBullets(dt); updatePowerups(dt); updateBoss(dt);
      if (g.phase === 'boss') { resolveCollisions(); cleanupEntities(); }
      updateParticles(dt); updateTexts(dt); updateEffects(dt);
    } else if (ph === 'clear') {
      g.phaseT += dt;
      updateParticles(dt); updateTexts(dt); updateEffects(dt);
      if (g.phaseT >= 4.7) {
        if (g.stageIndex + 1 < P.STAGES.length) startStage(g.stageIndex + 1);
        else winGame();
      }
      return;
    }
    if (g.pendingOver > 0 && state === 'playing') {
      g.pendingOver -= dt;
      if (g.pendingOver <= 0) endGame();
    }
  }
  function updateAmbient(dt) {
    if (state === 'title' || state === 'howto') {
      menuBg.t += dt; menuBg.tile += 58 * dt; menuBg.cloud += 96 * dt;
    } else if (state === 'victory') {
      victoryBg.t += dt; victoryBg.tile += 58 * dt; victoryBg.cloud += 96 * dt;
      for (const c of confetti) {
        c.y += c.vy * dt;
        c.x += (c.vx + Math.sin(victoryBg.t * c.sw + c.ph) * 28) * dt;
        c.rot += c.vr * dt;
        if (c.y > H + 20) { c.y = -20; c.x = Math.random() * W; }
        if (c.x < -20) c.x += W + 40; else if (c.x > W + 20) c.x -= W + 40;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Primitives de dessin                                                 */
  /* ------------------------------------------------------------------ */
  function drawText(txt, x, y, opts) {
    opts = opts || {};
    const size = opts.size || 14;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ctx.globalAlpha * (opts.alpha === undefined ? 1 : opts.alpha)));
    ctx.font = (opts.italic ? 'italic ' : '') + (opts.weight || '700') + ' ' + size + 'px ' + (opts.font || FONT_UI);
    ctx.textAlign = opts.align || 'left';
    ctx.textBaseline = 'middle';
    const hasSpacing = 'letterSpacing' in ctx;
    if (hasSpacing) ctx.letterSpacing = (opts.spacing || 0) + 'px';
    if (opts.shadow) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillText(txt, x + 2, y + 3); }
    if (opts.stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = opts.stroke; ctx.lineWidth = opts.strokeW || 3; ctx.strokeText(txt, x, y); }
    ctx.fillStyle = opts.color || '#fff4d6';
    ctx.fillText(txt, x, y);
    if (hasSpacing) ctx.letterSpacing = '0px';
    ctx.restore();
  }
  function drawWrapped(txt, x, y, maxW, lineH, opts) {
    opts = opts || {};
    ctx.save();
    ctx.font = (opts.italic ? 'italic ' : '') + (opts.weight || '600') + ' ' + (opts.size || 11) + 'px ' + (opts.font || FONT_UI);
    const words = txt.split(' '); let line = '', yy = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        drawText(line, x, yy, opts);
        yy += lineH; line = words[i];
      } else line = test;
    }
    if (line) { drawText(line, x, yy, opts); yy += lineH; }
    ctx.restore();
    return yy;
  }
  function fillRoundRect(x, y, w, h, r, fill) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }
  function strokeRoundRect(x, y, w, h, r, stroke, lw) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke();
  }
  function drawStar(cx, cy, outer, inner, points, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + i * Math.PI / points;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function drawDiamond(cx, cy, r, fill) {
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }
  function drawLoopGlyph(cx, cy, r, color, alpha) {
    ctx.save(); ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.8, r * 0.3); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI * 0.25, Math.PI * 1.2); ctx.stroke();
    const a = Math.PI * 1.2, ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
    const tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a), s = r * 0.9;
    ctx.beginPath();
    ctx.moveTo(ex + tx * s * 0.6, ey + ty * s * 0.6);
    ctx.lineTo(ex + tx * s * 0.05 + nx * s * 0.7, ey + ty * s * 0.05 + ny * s * 0.7);
    ctx.lineTo(ex + tx * s * 0.05 - nx * s * 0.7, ey + ty * s * 0.05 - ny * s * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBombGlyph(cx, cy, r, color, alpha) {
    ctx.save(); ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.6, r * 0.28);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + Math.PI / 8;
      const r1 = r * 0.44, r2 = r * (i % 2 ? 1.0 : 1.22);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.46, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function drawToken(cx, cy, type, r) {
    const st = PU_STYLE[type] || PU_STYLE.P;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = st.fill; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(5,15,26,0.85)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx - r * 0.28, cy - r * 0.36, r * 0.32, r * 0.16, -0.5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.42)'; ctx.fill();
    if (st.star) drawStar(cx, cy + 0.5, r * 0.64, r * 0.28, 5, st.text);
    else drawText(st.label, cx, cy + 0.6, { size: st.label.length > 1 ? Math.max(6, r * 0.56) : Math.round(r * 0.82), color: st.text, align: 'center', weight: '900' });
  }
  function drawMuteButton(cx, cy, id) {
    const hov = pointer.type === 'mouse' && pointer.x >= cx - 21 && pointer.x <= cx + 21 && pointer.y >= cy - 21 && pointer.y <= cy + 21;
    ctx.beginPath(); ctx.arc(cx, cy, 16, 0, TAU);
    ctx.fillStyle = hov ? 'rgba(255,244,214,0.2)' : 'rgba(6,20,32,0.62)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = hov ? 'rgba(255,244,214,0.7)' : 'rgba(255,244,214,0.28)'; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = '#fff4d6'; ctx.strokeStyle = '#fff4d6'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(-3, -3); ctx.lineTo(1.5, -7); ctx.lineTo(1.5, 7); ctx.lineTo(-3, 3); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
    if (audio.muted) {
      ctx.strokeStyle = '#ff8a6a'; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(5, -4.5); ctx.lineTo(11, 4.5); ctx.moveTo(11, -4.5); ctx.lineTo(5, 4.5); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(2, 0, 5, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(2, 0, 8.6, -0.9, 0.9); ctx.stroke();
    }
    ctx.restore();
    hotspots.push({ id, x: cx - 21, y: cy - 21, w: 42, h: 42 });
  }
  function uiButton(id, x, y, w, h, label, style, opts) {
    opts = opts || {};
    const hov = pointer.type === 'mouse' && pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h;
    const r = opts.radius !== undefined ? opts.radius : Math.min(14, h / 2);
    let top, bottom, border, text;
    if (style === 'primary') { top = hov ? '#ff9466' : '#ff8256'; bottom = hov ? '#f05438' : '#df3f2c'; border = '#ffe7b8'; text = '#fffaf0'; }
    else if (style === 'secondary') { top = hov ? 'rgba(22,58,82,0.94)' : 'rgba(10,34,52,0.84)'; bottom = hov ? 'rgba(12,42,62,0.95)' : 'rgba(6,24,38,0.9)'; border = hov ? '#ffe7b8' : 'rgba(255,244,214,0.32)'; text = '#fff4d6'; }
    else { top = hov ? 'rgba(255,107,74,0.24)' : 'rgba(255,255,255,0.06)'; bottom = hov ? 'rgba(255,107,74,0.16)' : 'rgba(255,255,255,0.03)'; border = hov ? 'rgba(255,150,110,0.8)' : 'rgba(255,244,214,0.2)'; text = hov ? '#ffe9d9' : 'rgba(255,244,214,0.84)'; }
    ctx.save();
    ctx.shadowColor = style === 'primary' ? 'rgba(255,90,50,' + (hov ? 0.55 : 0.32) + ')' : 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = hov ? 18 : 12; ctx.shadowOffsetY = hov ? 3 : 5;
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, bottom);
    fillRoundRect(x, y, w, h, r, g);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.save(); ctx.globalAlpha *= 0.2; fillRoundRect(x + 3, y + 2, w - 6, h * 0.42, r * 0.8, '#ffffff'); ctx.restore();
    strokeRoundRect(x + 1, y + 1, w - 2, h - 2, Math.max(1, r - 1), border, 1.4);
    drawText(label, x + w / 2, y + h / 2 + 0.5, { size: opts.size || (h >= 50 ? 18 : 14), color: text, align: 'center', weight: '800', spacing: opts.spacing === undefined ? 1 : opts.spacing, font: opts.font || FONT_UI });
    hotspots.push({ id, x, y, w, h });
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Décor, monde                                                         */
  /* ------------------------------------------------------------------ */
  let vigCache = { h: 0, grad: null };
  function drawVignette() {
    if (vigCache.h !== H) {
      vigCache.h = H;
      const gr = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.30, W / 2, H * 0.5, H * 0.78);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,8,16,0.42)');
      vigCache.grad = gr;
    }
    ctx.fillStyle = vigCache.grad; ctx.fillRect(0, 0, W, H);
  }
  function drawPowerups(g) {
    for (const pu of g.powerups) {
      const st = PU_STYLE[pu.type] || PU_STYLE.P; const x = pu.x, y = pu.y;
      const pul = 0.5 + 0.5 * Math.sin(g.uiT * 5 + pu.phase);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(x, y, 2, x, y, 27); gr.addColorStop(0, hexA(st.fill, 0.34 + 0.22 * pul)); gr.addColorStop(1, hexA(st.fill, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fillStyle = 'rgba(5,16,28,0.86)'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = st.ring; ctx.stroke();
      drawToken(x, y, pu.type, 11.5);
    }
  }
  function drawEnemies(g) {
    for (const e of g.enemies) {
      if (e.dead || e.y < -70 || e.y > H + 70) continue;
      const spr = SPR[e.sprite]; if (!spr) continue;
      const x = e.x, y = e.y;
      ctx.fillStyle = 'rgba(2,12,22,0.28)';
      ctx.beginPath(); ctx.ellipse(x + 5, y + 8, spr.w * 0.34, spr.h * 0.22, 0, 0, TAU); ctx.fill();
      if (e.carrier) {
        const pul = 0.5 + 0.5 * Math.sin(g.uiT * 6 + e.bob);
        const gr = ctx.createRadialGradient(x, y, 4, x, y, 35);
        gr.addColorStop(0, 'rgba(255,214,102,' + (0.32 + 0.24 * pul).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,102,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 35, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,226,140,' + (0.48 + 0.35 * pul).toFixed(3) + ')'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x, y, 28 + 2.5 * pul, 0, TAU); ctx.stroke();
      }
      let rot = 0;
      if (e.move === 'sine' && !e.fleeing) rot = -Math.cos(e.age * e.freq + e.phase) * 0.12 * (e.amp >= 0 ? 1 : -1);
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
      ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      if (e.flash > 0) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= clamp(e.flash / 0.07, 0, 1) * 0.55;
        ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      }
      ctx.restore();
      if (e.maxHp >= 6 && e.hp < e.maxHp && !e.fleeing) {
        const w = Math.min(46, spr.w * 0.8), bx = x - w / 2, by = y - spr.h / 2 - 9;
        ctx.fillStyle = 'rgba(4,14,24,0.72)'; ctx.fillRect(bx - 1, by - 1, w + 2, 5);
        ctx.fillStyle = '#ff7a4a'; ctx.fillRect(bx, by, w * clamp(e.hp / e.maxHp, 0, 1), 3);
      }
    }
  }
  function drawPlayerEntity(g, p) {
    if (!p || p.out || p.dead) return;
    const t = g.bg.t;
    const alpha = clamp((p.invuln > 0 && p.loopT <= 0) ? (0.55 + 0.45 * Math.cos(p.invuln * 26)) : 1, 0.32, 1);
    const spr = p.id === 1 ? SPR.player2 : SPR.player;
    // Ailiers
    for (let w = 0; w < p.wings; w++) {
      const wx = p.wingX[w], wy = p.y + 12 + Math.sin(t * 4.2 + w * 2.4) * 2.2;
      ctx.save(); ctx.globalAlpha *= alpha * 0.96;
      ctx.fillStyle = 'rgba(2,12,22,0.26)'; ctx.beginPath(); ctx.ellipse(wx + 4, wy + 6, 13, 8, 0, 0, TAU); ctx.fill();
      ctx.drawImage(spr.canvas, wx - spr.w * 0.3, wy - spr.h * 0.3, spr.w * 0.6, spr.h * 0.6);
      ctx.restore();
    }
    // Ombre et appareil
    ctx.fillStyle = 'rgba(2,12,22,0.30)'; ctx.beginPath(); ctx.ellipse(p.x + 6, p.y + 10, 22, 13, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(p.x, p.y);
    let rot = -p.bank * 0.13;
    if (p.loopT > 0) rot = (1 - p.loopT / 0.65) * TAU;
    ctx.rotate(rot);
    ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
    if (p.loopT > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.35; ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h); }
    ctx.restore();
    if (p.invuln <= 0 && state === 'playing') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = p.id === 1 ? '#9beaff' : 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.1, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  function drawPBullets(g) {
    const arr = g.pBullets; if (!arr.length) return;
    const cols = [
      { glow: 'rgba(255,170,60,0.34)', core: '#ffe9a8', heavy: '#fff6cf' },
      { glow: 'rgba(70,215,255,0.34)', core: '#bff4ff', heavy: '#effdff' },
    ];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let owner = 0; owner < 2; owner++) {
      const c = cols[owner];
      ctx.strokeStyle = c.glow;
      for (const b of arr) {
        if ((b.owner || 0) !== owner) continue;
        const tx = b.x - b.vx * 0.024, ty = b.y - b.vy * 0.024, w = b.dmg >= 2 ? 3.6 : 2.4;
        ctx.lineWidth = w + 4;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const b of arr) {
        if ((b.owner || 0) !== owner) continue;
        const tx = b.x - b.vx * 0.024, ty = b.y - b.vy * 0.024, w = b.dmg >= 2 ? 3.6 : 2.4;
        ctx.strokeStyle = b.dmg >= 2 ? c.heavy : c.core; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawEBullets(g) {
    const arr = g.eBullets; if (!arr.length) return;
    const pals = BULLET_PALS[g.stage.theme] || BULLET_PALS.coral;
    ctx.save();
    // Halos
    ctx.globalCompositeOperation = 'lighter';
    for (const b of arr) {
      const pal = pals[b.pal & 1];
      ctx.fillStyle = hexA(pal.glow, b.big ? 0.34 : 0.24);
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 5 + (b.big ? 3 : 0), 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // Contour sombre
    ctx.fillStyle = 'rgba(8,8,22,0.66)';
    ctx.beginPath();
    for (const b of arr) { const rr = b.r + 1.8; ctx.moveTo(b.x + rr, b.y); ctx.arc(b.x, b.y, rr, 0, TAU); }
    ctx.fill();
    // Corps et cœurs par palette
    for (let pi = 0; pi < 2; pi++) {
      ctx.fillStyle = pals[pi].main; ctx.beginPath();
      for (const b of arr) { if ((b.pal & 1) !== pi) continue; ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = pals[pi].core; ctx.beginPath();
      for (const b of arr) { if ((b.pal & 1) !== pi) continue; const cr = b.r * 0.46; ctx.moveTo(b.x + cr, b.y); ctx.arc(b.x, b.y, cr, 0, TAU); }
      ctx.fill();
    }
    // Anneau des grosses balles
    for (const b of arr) {
      if (!b.big) continue;
      ctx.strokeStyle = hexA(pals[b.pal & 1].core, 0.72); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.8, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
  function drawEffects(g) {
    for (const e of g.effects) {
      if (e.type !== 'bomb') continue;
      const k = clamp(e.t / e.dur, 0, 1), r = 40 + Math.pow(k, 0.55) * 570, a = 1 - k;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
      gr.addColorStop(0, 'rgba(180,245,255,0)'); gr.addColorStop(0.72, 'rgba(120,230,255,' + (0.13 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(200,248,255,' + (0.85 * a).toFixed(3) + ')'; ctx.lineWidth = 10 * (1 - k) + 1.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,214,102,' + (0.7 * a).toFixed(3) + ')'; ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(e.x, e.y, r * 0.78, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * a).toFixed(3) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.12, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }
  function drawParticles(g) {
    for (const p of g.particles) {
      const k = clamp(p.life / p.maxLife, 0, 1);
      if (p.kind === 'spark') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= k; ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, p.size * k); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); ctx.stroke(); ctx.restore();
      } else if (p.kind === 'smoke') {
        ctx.save(); ctx.globalAlpha *= 0.42 * k; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.55 - 0.6 * k), 0, TAU); ctx.fill(); ctx.restore();
      } else if (p.kind === 'debris') {
        ctx.save(); ctx.globalAlpha *= Math.min(1, k * 2.2); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.6); ctx.restore();
      } else if (p.kind === 'ring') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= k * 0.9; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * k + 0.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.85), 0, TAU); ctx.stroke(); ctx.restore();
      } else if (p.kind === 'flash') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= k;
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        gr.addColorStop(0, p.color); gr.addColorStop(0.45, hexA(p.color, 0.7)); gr.addColorStop(1, hexA(p.color, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
  }
  function drawTexts(g) {
    for (const t of g.texts) {
      const k = clamp(t.life / t.maxLife, 0, 1);
      drawText(t.text, t.x, t.y, { size: t.size, color: t.color, align: 'center', weight: '900', stroke: 'rgba(4,14,24,0.86)', strokeW: 3.2, alpha: Math.min(1, k * 2.2) });
    }
  }

  /* ------------------------------------------------------------------ */
  /* HUD, commandes tactiles, bannières                                   */
  /* ------------------------------------------------------------------ */
  function drawHUD(g) {
    const p = g.player;
    ctx.save();
    const gr = ctx.createLinearGradient(0, 0, 0, 58); gr.addColorStop(0, 'rgba(4,15,26,0.94)'); gr.addColorStop(1, 'rgba(5,20,33,0.82)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 58);
    ctx.fillStyle = 'rgba(255,244,214,0.16)'; ctx.fillRect(0, 58, W, 1);
    ctx.fillStyle = 'rgba(255,107,74,0.85)'; ctx.fillRect(0, 0, 116, 2);
    drawText('SCORE', 12, 12, { size: 9, color: '#8fb3c7', weight: '700', spacing: 0.8 });
    drawText(fmtScore(g.score), 12, 32, { size: 20, color: '#fff4d6', weight: '900', shadow: true });
    drawText('MISSION ' + g.stage.num + ' / ' + P.STAGES.length, W / 2, 12, { size: 9, color: '#ffc857', align: 'center', weight: '800', spacing: 0.8 });
    const nm = g.stage.name;
    drawText(nm, W / 2, 32, { size: nm.length > 17 ? 11.5 : 13, color: '#fff4d6', align: 'center', weight: '800' });
    drawText('RECORD', W - 46, 12, { size: 9, color: '#8fb3c7', align: 'right', weight: '700', spacing: 0.8 });
    drawText(fmtScore(Math.max(hiScore, g.score)), W - 46, 32, { size: 14.5, color: '#ffc857', align: 'right', weight: '800' });
    // Bouton pause
    const pcx = W - 24, pcy = 24, pr = 15;
    const hp = pointer.type === 'mouse' && pointer.x >= W - 46 && pointer.x <= W - 2 && pointer.y >= 2 && pointer.y <= 46;
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, TAU);
    ctx.fillStyle = hp ? 'rgba(255,244,214,0.2)' : 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,244,214,0.35)'; ctx.stroke();
    ctx.fillStyle = '#fff4d6'; ctx.fillRect(pcx - 4.5, pcy - 5.5, 3, 11); ctx.fillRect(pcx + 1.5, pcy - 5.5, 3, 11);
    if (state === 'playing' && g.phase !== 'clear' && g.pendingOver <= 0) hotspots.push({ id: 'pause', x: W - 48, y: 2, w: 46, h: 44 });
    ctx.imageSmoothingEnabled = false;
    if (g.twoPlayers && g.players[1]) {
      const drawMini = (pl, x0, col) => {
        const out = !!pl.out;
        const alpha = out ? 0.35 : 1;
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.drawImage((pl.id === 1 ? SPR.player2 : SPR.player).canvas, x0, 36, 19, 18.2);
        drawText((pl.id === 0 ? 'P1' : 'P2'), x0 + 22, 39, { size: 8.5, color: col, weight: '900', spacing: 0.4 });
        drawText('×' + Math.max(0, pl.lives), x0 + 22, 51, { size: 11.5, color: '#fff4d6', weight: '800' });
        drawLoopGlyph(x0 + 58, 46, 5.5, '#9beaff', 1);
        drawText(String(pl.loops), x0 + 66, 51, { size: 11, color: '#fff4d6', weight: '800' });
        drawBombGlyph(x0 + 90, 46, 5.2, '#ffae6a', 1);
        drawText(String(pl.bombs), x0 + 98, 51, { size: 11, color: '#fff4d6', weight: '800' });
        // puissance mini
        for (let i = 0; i < 5; i++) {
          const sx = x0 + 120 + i * 9, sy = 42, sw = 7, sh = 8;
          fillRoundRect(sx, sy, sw, sh, 2, i < pl.power ? (i >= 3 ? '#ff9f43' : '#ffd166') : 'rgba(255,255,255,0.09)');
        }
        if (out) drawText('OUT', x0 + 76, 46.5, { size: 10, color: '#ffb4a0', weight: '900', spacing: 0.8 });
        ctx.restore();
      };
      drawMini(g.players[0], 10, '#ffe08a');
      drawMini(g.players[1], 250, '#9beaff');
    } else {
      // Deuxième ligne : vies, boucles, bombes, puissance, ailiers
      ctx.drawImage(SPR.player.canvas, 11, 36, 19, 18.2);
      drawText('×' + p.lives, 33, 46, { size: 13, color: '#fff4d6', weight: '800' });
      drawLoopGlyph(76, 46, 6.5, '#9beaff', 1);
      drawText('×' + p.loops, 88, 46, { size: 13, color: '#fff4d6', weight: '800' });
      drawBombGlyph(132, 46, 6, '#ffae6a', 1);
      drawText('×' + p.bombs, 144, 46, { size: 13, color: '#fff4d6', weight: '800' });
      drawText('TIR', 190, 46.5, { size: 9, color: '#8fb3c7', weight: '700', spacing: 0.8 });
      for (let i = 0; i < 5; i++) {
        const sx = 214 + i * 15, sy = 40, sw = 12, sh = 10;
        fillRoundRect(sx, sy, sw, sh, 2.5, i < p.power ? (i >= 3 ? '#ff9f43' : '#ffd166') : 'rgba(255,255,255,0.09)');
        if (i < p.power) { ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(sx + 2, sy + 2, sw - 4, 1.6); }
      }
      drawText('AILIERS', 298, 46.5, { size: 9, color: '#8fb3c7', weight: '700', spacing: 0.6 });
      for (let i = 0; i < 2; i++) {
        const ax = 350 + i * 15, ay = 46;
        ctx.beginPath(); ctx.moveTo(ax, ay - 5.5); ctx.lineTo(ax + 5, ay + 4); ctx.lineTo(ax, ay + 2); ctx.lineTo(ax - 5, ay + 4); ctx.closePath();
        ctx.fillStyle = i < p.wings ? '#8fe388' : 'rgba(255,255,255,0.10)'; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = i < p.wings ? 'rgba(225,255,215,0.8)' : 'rgba(255,255,255,0.2)'; ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawBossBar(g) {
    const b = g.boss; if (!b) return;
    const bx = 64, bw = 352, by = 73, bh = 10;
    drawText(b.name, W / 2, 66, { size: 9.5, color: '#ffe9c2', align: 'center', weight: '800', stroke: 'rgba(4,14,24,0.86)', strokeW: 2.6, spacing: 0.8 });
    fillRoundRect(bx - 3, by - 3, bw + 6, bh + 6, 6, 'rgba(4,14,24,0.8)');
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(bx, by, bw, bh);
    const ratio = clamp(b.hp / b.maxHp, 0, 1);
    if (ratio > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw * ratio, bh); ctx.clip();
      const gg = ctx.createLinearGradient(bx, 0, bx + bw, 0); gg.addColorStop(0, '#ffd166'); gg.addColorStop(0.55, '#ff9f43'); gg.addColorStop(1, '#ff5a36');
      ctx.fillStyle = gg; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by, bw, 3.5);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(4,14,24,0.65)'; ctx.fillRect(bx + bw / 3 - 0.75, by, 1.5, bh); ctx.fillRect(bx + 2 * bw / 3 - 0.75, by, 1.5, bh);
    strokeRoundRect(bx - 0.5, by - 0.5, bw + 1, bh + 1, 2, 'rgba(255,255,255,0.28)', 1);
  }
  function drawTouchControls(g) {
    const p = g.player;
    // Joystick
    const bx = joy.active ? joy.bx : 80, by = joy.active ? joy.by : H - 96;
    ctx.save();
    ctx.globalAlpha = joy.active ? 0.92 : 0.55;
    ctx.beginPath(); ctx.arc(bx, by, 45, 0, TAU); ctx.fillStyle = 'rgba(5,18,30,0.34)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,244,214,0.55)'; ctx.stroke();
    ctx.save(); ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.arc(bx, by, 38, 0, TAU); ctx.strokeStyle = 'rgba(255,244,214,0.22)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    const kx = bx + joy.dx * 35, ky = by + joy.dy * 35;
    const kg = ctx.createRadialGradient(kx - 5, ky - 6, 2, kx, ky, 20); kg.addColorStop(0, 'rgba(255,244,214,0.96)'); kg.addColorStop(1, 'rgba(255,176,108,0.86)');
    ctx.beginPath(); ctx.arc(kx, ky, 19, 0, TAU); ctx.fillStyle = kg; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(6,20,32,0.65)'; ctx.stroke();
    if (!joy.active) drawText('DÉPLACER', bx, by + 62, { size: 8, color: 'rgba(5,18,30,0.78)', align: 'center', weight: '800', spacing: 1 });
    ctx.restore();
    // Bouton BOMBE
    const bX = W - 58, bY = H - 100, bR = 34, canB = p.bombs > 0 && !p.dead && g.pendingOver <= 0;
    ctx.save(); ctx.globalAlpha = canB ? 0.94 : 0.42;
    ctx.beginPath(); ctx.arc(bX, bY, bR, 0, TAU); ctx.fillStyle = 'rgba(40,16,18,0.42)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,138,76,0.9)'; ctx.stroke();
    drawBombGlyph(bX, bY - 5, 11, '#ffb27a', 1);
    drawText('BOMBE', bX, bY + 14, { size: 8.5, color: '#ffe3c4', align: 'center', weight: '800', spacing: 0.6 });
    ctx.beginPath(); ctx.arc(bX + bR - 8, bY - bR + 8, 11, 0, TAU); ctx.fillStyle = canB ? '#ff7a45' : '#5a4a4a'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(6,20,32,0.8)'; ctx.stroke();
    drawText(String(p.bombs), bX + bR - 8, bY - bR + 9, { size: 12, color: '#fff8ec', align: 'center', weight: '900' });
    ctx.restore();
    hotspots.push({ id: 'btnBomb', x: bX - 40, y: bY - 40, w: 80, h: 80 });
    // Bouton BOUCLE
    const lX = W - 134, lY = H - 52, lR = 25, canL = p.loops > 0 && !p.dead && g.pendingOver <= 0;
    ctx.save(); ctx.globalAlpha = canL ? 0.94 : 0.42;
    ctx.beginPath(); ctx.arc(lX, lY, lR, 0, TAU); ctx.fillStyle = 'rgba(8,32,46,0.42)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(110,226,255,0.9)'; ctx.stroke();
    drawLoopGlyph(lX, lY - 2, 10, '#9beaff', 1);
    drawText('BOUCLE', lX, lY + 15, { size: 7.5, color: '#d8f8ff', align: 'center', weight: '800', spacing: 0.4 });
    ctx.beginPath(); ctx.arc(lX + lR - 4, lY - lR + 4, 10, 0, TAU); ctx.fillStyle = canL ? '#1d9db8' : '#3a4a55'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(6,20,32,0.8)'; ctx.stroke();
    drawText(String(p.loops), lX + lR - 4, lY - lR + 5, { size: 11, color: '#f0fdff', align: 'center', weight: '900' });
    ctx.restore();
    hotspots.push({ id: 'btnLoop', x: lX - 28, y: lY - 28, w: 56, h: 56 });
  }
  function drawHazardBand(y, h) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, h); ctx.clip();
    ctx.fillStyle = '#141922'; ctx.fillRect(0, y, W, h);
    ctx.fillStyle = '#ffcf4d';
    for (let x = -40; x < W + 40; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + 17, y + h); ctx.lineTo(x + 17 + h, y); ctx.lineTo(x + h, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  function drawIntroBanner(g) {
    const t = g.phaseT;
    const a = Math.min(clamp(t / 0.4, 0, 1), clamp((2.4 - t) / 0.35, 0, 1));
    if (a <= 0.005) return;
    const cy = H * 0.31, e = 1 - Math.pow(1 - clamp(t / 0.45, 0, 1), 3);
    ctx.save(); ctx.globalAlpha = a;
    const gr = ctx.createLinearGradient(0, cy - 66, 0, cy + 66);
    gr.addColorStop(0, 'rgba(4,15,26,0)'); gr.addColorStop(0.2, 'rgba(4,15,26,0.8)'); gr.addColorStop(0.8, 'rgba(4,15,26,0.8)'); gr.addColorStop(1, 'rgba(4,15,26,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, cy - 66, W, 132);
    ctx.fillStyle = 'rgba(255,208,102,0.8)'; ctx.fillRect(0, cy - 36, W, 1.5); ctx.fillRect(0, cy + 36, W, 1.5);
    ctx.save(); ctx.translate((1 - e) * 44, 0);
    drawText('MISSION ' + g.stage.num + ' / ' + P.STAGES.length, W / 2, cy - 20, { size: 11, color: '#ffc857', align: 'center', weight: '800', spacing: 2.2 });
    const nm = g.stage.name;
    drawText(nm, W / 2, cy + 1, { size: nm.length > 17 ? 28 : 34, color: '#fff4d6', align: 'center', weight: '900', stroke: 'rgba(4,15,26,0.9)', strokeW: 6, font: FONT_TITLE, shadow: true });
    drawText(g.stage.sub, W / 2, cy + 25, { size: 13, color: 'rgba(255,244,214,0.88)', align: 'center', italic: true, weight: '600' });
    ctx.restore(); ctx.restore();
  }
  function drawBossWarning(g) {
    const cy = H * 0.4;
    const a = clamp(Math.min(g.bossWarn / 0.25, (2.25 - g.bossWarn) / 0.2), 0, 1);
    if (a <= 0.01) return;
    const blink = 0.62 + 0.38 * Math.abs(Math.sin(g.phaseT * 14));
    ctx.save(); ctx.globalAlpha = a;
    drawHazardBand(cy - 56, 11); drawHazardBand(cy + 45, 11);
    const gr = ctx.createLinearGradient(0, cy - 45, 0, cy + 45); gr.addColorStop(0, 'rgba(20,6,10,0.84)'); gr.addColorStop(1, 'rgba(20,6,10,0.9)');
    ctx.fillStyle = gr; ctx.fillRect(0, cy - 45, W, 90);
    drawText('ALERTE — BOSS', W / 2, cy - 17, { size: 15, color: '#ff6b4a', align: 'center', weight: '900', spacing: 2.4, alpha: blink });
    drawText(g.boss ? g.boss.name : '', W / 2, cy + 13, { size: 21, color: '#fff4d6', align: 'center', weight: '900', stroke: 'rgba(0,0,0,0.6)', strokeW: 4, font: FONT_TITLE });
    ctx.restore();
  }
  function drawClearOverlay(g) {
    const info = g.clearInfo || { mission: 0, bombs: 0, loops: 0, noHit: 0, total: 0 };
    const t = g.phaseT, a = clamp(t / 0.35, 0, 1);
    const hasNoHit = info.noHit > 0, rows = hasNoHit ? 5 : 4;
    const ph = 176 + rows * 24, pw = W - 72, px = 36, py = Math.round((H - ph) / 2);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(3,10,18,0.72)'; ctx.fillRect(0, 0, W, H);
    fillRoundRect(px, py, pw, ph, 18, 'rgba(8,24,38,0.95)'); strokeRoundRect(px, py, pw, ph, 18, 'rgba(255,208,102,0.55)', 1.5);
    drawText('MISSION ACCOMPLIE', W / 2, py + 42, { size: 25, color: '#ffc857', align: 'center', weight: '900', stroke: 'rgba(4,14,24,0.9)', strokeW: 5, font: FONT_TITLE, shadow: true });
    drawText(g.stage.name + ' · ' + g.stage.sub, W / 2, py + 68, { size: 11.5, color: 'rgba(255,244,214,0.75)', align: 'center', weight: '600', italic: true });
    const lg = ctx.createLinearGradient(px + 24, 0, px + pw - 24, 0); lg.addColorStop(0, 'rgba(255,208,102,0)'); lg.addColorStop(0.5, 'rgba(255,208,102,0.7)'); lg.addColorStop(1, 'rgba(255,208,102,0)');
    ctx.fillStyle = lg; ctx.fillRect(px + 24, py + 86, pw - 48, 1.4);
    let ry = py + 108;
    const row = (label, val) => {
      drawText(label, px + 30, ry, { size: 12.5, color: '#d6e6ee', weight: '600' });
      drawText('+ ' + String(val), px + pw - 30, ry, { size: 13.5, color: '#fff4d6', align: 'right', weight: '800' });
      ry += 24;
    };
    row('Bonus de mission', info.mission);
    row('Bombes restantes × 200', info.bombs);
    row('Boucles restantes × 100', info.loops);
    if (hasNoHit) row('Mission sans perte', info.noHit);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(px + 30, ry - 7, pw - 60, 1);
    ry += 15;
    drawText('TOTAL', px + 30, ry, { size: 12, color: '#ffc857', weight: '800', spacing: 1.2 });
    drawText('+ ' + String(info.total), px + pw - 30, ry, { size: 21, color: '#ffc857', align: 'right', weight: '900' });
    const next = g.stageIndex + 1 < P.STAGES.length ? P.STAGES[g.stageIndex + 1] : null;
    const msg = next ? ('PROCHAINE MISSION : ' + next.name) : 'LE PACIFIQUE EST LIBÉRÉ';
    const dots = '.'.repeat(1 + Math.floor((t * 2) % 3));
    drawText(msg + dots, W / 2, py + ph - 24, { size: 10.5, color: '#8fb3c7', align: 'center', weight: '700', spacing: 1 });
    ctx.restore();
  }

  function renderScene() {
    const g = game; if (!g) return;
    bg.draw(ctx, g.stage.theme, g.bg.tile, g.bg.cloud, H, g.bg.t);
    const ox = g.shake > 0.2 ? (Math.random() * 2 - 1) * g.shake : 0;
    const oy = g.shake > 0.2 ? (Math.random() * 2 - 1) * g.shake : 0;
    ctx.save(); ctx.translate(ox, oy);
    drawPowerups(g);
    drawEnemies(g);
    if (g.boss) P.drawBoss(ctx, g.boss, g.bg.t + g.uiT);
    for (const p of g.players) drawPlayerEntity(g, p);
    drawPBullets(g);
    drawEBullets(g);
    drawEffects(g);
    drawParticles(g);
    drawTexts(g);
    ctx.restore();
    drawVignette();
    if (g.flash > 0.006) {
      ctx.save(); ctx.globalAlpha = Math.min(0.85, g.flash); ctx.fillStyle = g.flashColor; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    drawHUD(g);
    if (g.boss && (!g.boss.entering || g.boss.enterT > 0.9)) drawBossBar(g);
    if (g.phase === 'intro') drawIntroBanner(g);
    else if (g.phase === 'boss' && g.bossWarn > 0 && g.boss && !g.boss.dying) drawBossWarning(g);
    if (touchMode && state === 'playing' && g.phase !== 'clear' && g.pendingOver <= 0) drawTouchControls(g);
    if (g.phase === 'clear') drawClearOverlay(g);
  }

  /* ------------------------------------------------------------------ */
  /* Écran-titre, commandes                                               */
  /* ------------------------------------------------------------------ */
  function renderTitleBackground() {
    bg.draw(ctx, 'coral', menuBg.tile, menuBg.cloud, H, menuBg.t);
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(3,12,22,0.74)'); gr.addColorStop(0.38, 'rgba(3,12,22,0.16)'); gr.addColorStop(0.68, 'rgba(3,12,22,0.26)'); gr.addColorStop(1, 'rgba(3,12,22,0.84)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  function drawLogo(cx, cy, size, t) {
    const r = size * 0.56;
    const hasSp = 'letterSpacing' in ctx;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 2.2); gl.addColorStop(0, 'rgba(255,140,80,0.4)'); gl.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, r * 2.2, 0, TAU); ctx.fill(); ctx.restore();
    const sun = ctx.createLinearGradient(0, cy - r, 0, cy + r); sun.addColorStop(0, '#ffb650'); sun.addColorStop(0.55, '#ff6b4a'); sun.addColorStop(1, '#d83a2f');
    ctx.beginPath(); ctx.arc(cx, cy - 3, r, 0, TAU); ctx.fillStyle = sun; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy - 3, r, 0, TAU); ctx.clip(); ctx.fillStyle = 'rgba(255,244,214,0.1)';
    for (let i = 0; i < 6; i++) ctx.fillRect(cx - r, cy - 3 + r * 0.28 + i * r * 0.15, r * 2, 2 + i * 0.6);
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,244,214,0.28)'; ctx.lineWidth = 2; ctx.setLineDash([3, 10]); ctx.lineDashOffset = -t * 8;
    ctx.beginPath(); ctx.arc(cx, cy - 3, r + 10, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (hasSp) ctx.letterSpacing = '3px';
    ctx.font = '900 ' + size + 'px ' + FONT_TITLE;
    const txt = '1942';
    ctx.fillStyle = 'rgba(4,14,24,0.55)'; ctx.fillText(txt, cx + 5, cy + 8);
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#07131f'; ctx.lineWidth = size * 0.12; ctx.strokeText(txt, cx, cy + 1);
    const fill = ctx.createLinearGradient(0, cy - size * 0.5, 0, cy + size * 0.5);
    fill.addColorStop(0, '#fff9e6'); fill.addColorStop(0.5, '#ffe7ab'); fill.addColorStop(1, '#ffb347');
    ctx.fillStyle = fill; ctx.fillText(txt, cx, cy + 1);
    ctx.restore();
    if (hasSp) ctx.letterSpacing = '0px';
    ctx.save(); ctx.strokeStyle = 'rgba(255,244,214,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - size * 0.98, cy + size * 0.545); ctx.quadraticCurveTo(cx, cy + size * 0.63, cx + size * 0.98, cy + size * 0.545); ctx.stroke(); ctx.restore();
  }
  function titleLayout() {
    const ribbonY = Math.round(H * 0.065);
    const logoSize = Math.round(clamp(H * 0.155, 88, 150));
    const logoY = Math.round(H * 0.192);
    const subY = Math.round(logoY + logoSize * 0.62);
    const formY = Math.round(subY + H * 0.085);
    const hiscoreY = Math.round(formY + H * 0.07);
    const btn1Y = Math.round(hiscoreY + H * 0.052), btnW = 258, btnH = 54;
    const btn2Y = btn1Y + btnH + Math.round(H * 0.018), btn2W = 212, btn2H = 40;
    const diffLabelY = btn2Y + btn2H + Math.round(H * 0.036);
    const chipY = diffLabelY + 13, chipH = 34, chipW = 116, chipGap = 8;
    const chipX = Math.round((W - (3 * chipW + 2 * chipGap)) / 2);
    const hintY = chipY + chipH + Math.round(H * 0.108);
    return { ribbonY, logoSize, logoY, subY, formY, hiscoreY, btn1Y, btnW, btnH, btn2Y, btn2W, btn2H, diffLabelY, chipY, chipH, chipW, chipGap, chipX, hintY };
  }
  function drawTitle() {
    renderTitleBackground();
    const L = titleLayout(), t = menuBg.t;
    // Ruban
    fillRoundRect(W / 2 - 156, L.ribbonY - 11, 312, 22, 11, 'rgba(6,20,32,0.6)');
    strokeRoundRect(W / 2 - 156, L.ribbonY - 11, 312, 22, 11, 'rgba(255,255,255,0.16)', 1);
    drawText("SHOOT'EM UP LIBRE  ·  HOMMAGE AU CLASSIQUE", W / 2, L.ribbonY + 0.5, { size: 8.5, color: '#bfe9ef', align: 'center', weight: '700', spacing: 1.1 });
    drawLogo(W / 2, L.logoY, L.logoSize, t);
    // Sous-titre (voile sombre derrière pour détacher le texte du reflet du soleil)
    const subSize = clamp(H * 0.022, 15, 20);
    ctx.save();
    ctx.translate(W / 2, L.subY); ctx.scale(1, 0.3);
    const hg = ctx.createRadialGradient(0, 0, 10, 0, 0, 190);
    hg.addColorStop(0, 'rgba(3,12,22,0.72)'); hg.addColorStop(0.7, 'rgba(3,12,22,0.5)'); hg.addColorStop(1, 'rgba(3,12,22,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, 190, 0, TAU); ctx.fill(); ctx.restore();
    drawText('AILES DU PACIFIQUE', W / 2, L.subY, { size: subSize, color: '#fff4d6', align: 'center', weight: '800', spacing: 4, stroke: 'rgba(4,14,24,0.88)', strokeW: 4 });
    ctx.save(); ctx.font = '800 ' + subSize + 'px ' + FONT_UI; const sw = ctx.measureText('AILES DU PACIFIQUE').width + 17 * 4; ctx.restore();
    const dx = Math.min(188, sw / 2 + 20);
    drawDiamond(W / 2 - dx, L.subY, 4, '#ffc857'); drawDiamond(W / 2 + dx, L.subY, 4, '#ffc857');
    // Formation aérienne décorative
    const fx = W / 2 + Math.sin(t * 0.55) * 16, fy = L.formY + Math.sin(t * 1.7) * 3, bob = Math.sin(t * 2.4) * 2;
    ctx.save(); ctx.strokeStyle = 'rgba(255,244,214,0.14)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const c of [[0, 0], [-46, 12], [46, 12]]) { ctx.beginPath(); ctx.moveTo(fx + c[0], fy + c[1] + 19); ctx.lineTo(fx + c[0], fy + c[1] + 64); ctx.stroke(); }
    ctx.restore();
    const form = [[-46, 12, 0.62], [46, 12, 0.62], [0, 0, 1.04]];
    for (const f of form) {
      const x = fx + f[0], y = fy + f[1] + bob, sc = f[2];
      ctx.fillStyle = 'rgba(2,12,22,0.25)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 8, 22 * sc, 11 * sc, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      ctx.drawImage(SPR.player.canvas, -SPR.player.w / 2, -SPR.player.h / 2, SPR.player.w, SPR.player.h); ctx.restore();
    }
    // Meilleur score
    const hiTxt = hiScore > 0 ? ('MEILLEUR SCORE   ·   ' + fmtScore(hiScore)) : 'AUCUN RECORD  ·  À VOUS DE JOUER';
    fillRoundRect(W / 2 - 150, L.hiscoreY - 14, 300, 28, 14, 'rgba(6,20,32,0.56)');
    strokeRoundRect(W / 2 - 150, L.hiscoreY - 14, 300, 28, 14, 'rgba(255,200,87,0.35)', 1);
    drawText(hiTxt, W / 2, L.hiscoreY + 0.5, { size: 11, color: '#ffe2a6', align: 'center', weight: '800', spacing: 1 });
    // Boutons
    uiButton('start', W / 2 - L.btnW / 2, L.btn1Y, L.btnW, L.btnH, 'DÉCOLLER', 'primary', { size: 21, spacing: 2 });
    uiButton('howto', W / 2 - L.btn2W / 2, L.btn2Y, L.btn2W, L.btn2H, 'COMMANDES', 'secondary', { size: 13.5, spacing: 1.4 });
    // Mode 1/2 joueurs (clavier) + difficulté
    const modeBlock = !touchMode;
    const modeLabelY = L.diffLabelY;
    const modeBtnY = modeLabelY + 10;
    const diffLabelY = modeBlock ? (modeBtnY + 40) : L.diffLabelY;
    const chipY = diffLabelY + 13;
    if (modeBlock) {
      const mw = 132, mh = 30, mg = 10, mx = Math.round((W - (2 * mw + mg)) / 2);
      drawText('MODE', W / 2, modeLabelY, { size: 9.5, color: '#b9d6e4', align: 'center', weight: '800', spacing: 2.2, stroke: 'rgba(4,14,24,0.72)', strokeW: 3 });
      const modes = [{ id: false, label: '1 JOUEUR' }, { id: true, label: '2 JOUEURS' }];
      for (let i = 0; i < modes.length; i++) {
        const x = mx + i * (mw + mg), y = modeBtnY, sel = twoPlayers === modes[i].id;
        const hov = pointer.type === 'mouse' && pointer.x >= x && pointer.x <= x + mw && pointer.y >= y && pointer.y <= y + mh;
        fillRoundRect(x, y, mw, mh, 15, sel ? 'rgba(10,32,48,0.94)' : (hov ? 'rgba(12,38,56,0.8)' : 'rgba(6,20,32,0.56)'));
        strokeRoundRect(x + 0.75, y + 0.75, mw - 1.5, mh - 1.5, 14.3, sel ? '#7be3ff' : (hov ? 'rgba(255,244,214,0.6)' : 'rgba(255,244,214,0.2)'), sel ? 2 : 1.2);
        drawText(modes[i].label, x + mw / 2, y + mh / 2 + 0.5, { size: 11.5, color: sel ? '#7be3ff' : 'rgba(255,244,214,0.74)', align: 'center', weight: '800', spacing: 1 });
        hotspots.push({ id: 'mode:' + (modes[i].id ? '2p' : '1p'), x, y, w: mw, h: mh });
      }
    }
    // Difficulté
    drawText('DIFFICULTÉ', W / 2, diffLabelY, { size: 9.5, color: '#b9d6e4', align: 'center', weight: '800', spacing: 2.2, stroke: 'rgba(4,14,24,0.72)', strokeW: 3 });
    for (let i = 0; i < P.DIFF_ORDER.length; i++) {
      const id = P.DIFF_ORDER[i], d = P.DIFFICULTIES[id];
      const x = L.chipX + i * (L.chipW + L.chipGap), y = chipY;
      const sel = id === menuDiff;
      const hov = pointer.type === 'mouse' && pointer.x >= x && pointer.x <= x + L.chipW && pointer.y >= y && pointer.y <= y + L.chipH;
      fillRoundRect(x, y, L.chipW, L.chipH, 17, sel ? 'rgba(10,32,48,0.94)' : (hov ? 'rgba(12,38,56,0.8)' : 'rgba(6,20,32,0.56)'));
      strokeRoundRect(x + 0.75, y + 0.75, L.chipW - 1.5, L.chipH - 1.5, 16.3, sel ? d.color : (hov ? 'rgba(255,244,214,0.6)' : 'rgba(255,244,214,0.2)'), sel ? 2 : 1.2);
      drawText(d.label, x + L.chipW / 2, y + L.chipH / 2 + 0.5, { size: 12.5, color: sel ? d.color : 'rgba(255,244,214,0.74)', align: 'center', weight: '800', spacing: 1 });
      hotspots.push({ id: 'diff:' + id, x, y, w: L.chipW, h: L.chipH });
    }
    // Aide aux commandes
    const hints = touchMode
      ? ['Glissez le pouce pour piloter (tir automatique)', 'BOMBE et BOUCLE au pouce droit  ·  Pause en haut à droite']
      : (twoPlayers
        ? ['J1 : Flèches + Espace (tir) · X boucle · B bombe', 'J2 : ZQSD/WASD + J (tir) · K boucle · L bombe · P pause']
        : ['Flèches / ZQSD : piloter  ·  Espace : tirer', 'X : boucle  ·  B : bombe  ·  P : pause  ·  M : son']);
    fillRoundRect(W / 2 - 194, L.hintY, 388, 56, 13, 'rgba(5,18,30,0.52)');
    strokeRoundRect(W / 2 - 194, L.hintY, 388, 56, 13, 'rgba(255,255,255,0.1)', 1);
    drawText(hints[0], W / 2, L.hintY + 18, { size: 11.2, color: 'rgba(255,244,214,0.88)', align: 'center', weight: '700' });
    drawText(hints[1], W / 2, L.hintY + 38, { size: 10.5, color: 'rgba(190,222,234,0.72)', align: 'center', weight: '600' });
    // Pied de page
    drawText('Graphismes, musiques et sons générés par code — aucun asset d’origine', W / 2, H - 32, { size: 8.5, color: 'rgba(255,244,214,0.48)', align: 'center', weight: '600' });
    drawText('v1.0  ·  Logiciel libre sous licence MIT', W / 2, H - 17, { size: 8.5, color: 'rgba(255,244,214,0.42)', align: 'center', weight: '600' });
    // Son
    drawMuteButton(W - 30, 28, 'mute');
  }
  function drawHowto() {
    renderTitleBackground();
    ctx.fillStyle = 'rgba(3,10,18,0.62)'; ctx.fillRect(0, 0, W, H);
    const pw = 428, ph = 572, px = (W - pw) / 2, py = Math.max(60, Math.round((H - ph) / 2));
    fillRoundRect(px, py, pw, ph, 18, 'rgba(7,22,36,0.96)'); strokeRoundRect(px, py, pw, ph, 18, 'rgba(255,255,255,0.18)', 1.4);
    drawText('COMMANDES & ASTUCES', W / 2, py + 36, { size: 23, color: '#ffc857', align: 'center', weight: '900', font: FONT_TITLE, stroke: 'rgba(0,0,0,0.6)', strokeW: 4, shadow: true });
    drawText('1942 · AILES DU PACIFIQUE', W / 2, py + 58, { size: 9, color: 'rgba(255,244,214,0.55)', align: 'center', weight: '700', spacing: 2 });
    const section = (y, label) => {
      drawText(label, px + 30, y, { size: 10, color: '#7be3ff', weight: '800', spacing: 1.6 });
      ctx.fillStyle = 'rgba(123,227,255,0.18)'; ctx.fillRect(px + 30, y + 11, pw - 60, 1);
    };
    const row = (y, label, desc) => {
      drawText(label, px + 30, y, { size: 11.5, color: '#ffd166', weight: '800' });
      drawText(desc, px + 118, y, { size: 11.5, color: '#e6f0f4', weight: '600' });
    };
    section(py + 84, 'AU CLAVIER');
    row(py + 104, 'Déplacer', 'Flèches / ZQSD / WASD');
    row(py + 126, 'Tirer', 'Espace ou J (maintenir)');
    row(py + 148, 'Boucle', 'X ou K — 1,6 s d’invincibilité');
    row(py + 170, 'Bombe', 'B — efface tous les tirs ennemis');
    row(py + 192, 'Pause · Son', 'P ou Échap · M');
    section(py + 218, 'AU DOIGT');
    row(py + 238, 'Déplacer', 'glisser le pouce — joystick flottant');
    row(py + 260, 'Tirer', 'automatique en mode tactile');
    row(py + 282, 'Boutons', 'BOMBE et BOUCLE à droite · Pause en haut');
    section(py + 310, 'LES BONUS');
    const items = [['P', 'Puissance de feu'], ['B', 'Bombe +1'], ['L', 'Boucle +1'], ['A', 'Ailier +1'], ['M', 'Médaille +500'], ['1UP', 'Vie +1']];
    for (let i = 0; i < items.length; i++) {
      const col = i % 2, line = Math.floor(i / 2);
      const tx = px + 42 + col * 204, ty = py + 337 + line * 22;
      drawToken(tx, ty, items[i][0], 9);
      drawText(items[i][1], tx + 16, ty + 0.5, { size: 11, color: 'rgba(255,244,214,0.9)', weight: '600' });
    }
    drawText('ASTUCE', px + 30, py + 414, { size: 10, color: '#ffc857', weight: '800', spacing: 1.6 });
    drawWrapped('Les avions au halo doré lâchent un bonus. Votre zone sensible est minuscule : frôlez les tirs !', px + 30, py + 434, pw - 60, 16, { size: 11, color: 'rgba(255,244,214,0.82)', weight: '600' });
    uiButton('howtoBack', W / 2 - 100, py + ph - 64, 200, 44, 'COMPRIS', 'primary', { size: 15, spacing: 1.4 });
  }

  /* ------------------------------------------------------------------ */
  /* Pause, game over, victoire                                           */
  /* ------------------------------------------------------------------ */
  function drawPauseOverlay() {
    ctx.fillStyle = 'rgba(3,10,18,0.76)'; ctx.fillRect(0, 0, W, H);
    const pw = 372, ph = 418, px = (W - pw) / 2, py = Math.round((H - ph) / 2);
    fillRoundRect(px, py, pw, ph, 18, 'rgba(7,22,36,0.96)'); strokeRoundRect(px, py, pw, ph, 18, 'rgba(255,255,255,0.18)', 1.4);
    drawText('PAUSE', W / 2, py + 52, { size: 36, color: '#ffc857', align: 'center', weight: '900', font: FONT_TITLE, stroke: 'rgba(0,0,0,0.6)', strokeW: 5, shadow: true, spacing: 3 });
    drawText('Mission ' + game.stage.num + ' · ' + game.stage.name, W / 2, py + 86, { size: 11.5, color: 'rgba(255,244,214,0.72)', align: 'center', weight: '600' });
    drawText('SCORE  ' + fmtScore(game.score), W / 2, py + 112, { size: 13, color: '#fff4d6', align: 'center', weight: '800', spacing: 1 });
    uiButton('resume', W / 2 - 130, py + 140, 260, 50, 'REPRENDRE', 'primary', { size: 18, spacing: 1.6 });
    uiButton('restart', W / 2 - 115, py + 202, 230, 40, 'RECOMMENCER', 'secondary', { size: 12.5 });
    uiButton('pauseMute', W / 2 - 115, py + 250, 230, 40, audio.muted ? 'SON : COUPÉ' : 'SON : ACTIVÉ', 'secondary', { size: 12.5 });
    uiButton('quit', W / 2 - 115, py + 298, 230, 40, 'QUITTER LA MISSION', 'dark', { size: 12 });
    drawText('Échap / P : reprendre  ·  R : recommencer', W / 2, py + ph - 26, { size: 9.5, color: 'rgba(255,244,214,0.45)', align: 'center', weight: '600' });
  }
  function drawGameOverOverlay() {
    const g = game; if (!g) return;
    ctx.fillStyle = 'rgba(3,10,18,0.8)'; ctx.fillRect(0, 0, W, H);
    const pw = 408, ph = 424, px = (W - pw) / 2, py = Math.round((H - ph) / 2);
    fillRoundRect(px, py, pw, ph, 18, 'rgba(7,22,36,0.96)'); strokeRoundRect(px, py, pw, ph, 18, 'rgba(255,107,74,0.5)', 1.4);
    drawText('MISSION ' + g.stage.num + ' / ' + P.STAGES.length + '  ·  ' + g.stage.name, W / 2, py + 34, { size: 9.5, color: '#8fb3c7', align: 'center', weight: '700', spacing: 1.4 });
    drawText('MISSION ÉCHOUÉE', W / 2, py + 76, { size: 31, color: '#ff6b4a', align: 'center', weight: '900', font: FONT_TITLE, stroke: 'rgba(4,14,24,0.92)', strokeW: 6, shadow: true, spacing: 1 });
    const lg = ctx.createLinearGradient(px + 40, 0, px + pw - 40, 0); lg.addColorStop(0, 'rgba(255,107,74,0)'); lg.addColorStop(0.5, 'rgba(255,107,74,0.7)'); lg.addColorStop(1, 'rgba(255,107,74,0)');
    ctx.fillStyle = lg; ctx.fillRect(px + 40, py + 102, pw - 80, 1.4);
    drawText('SCORE', W / 2, py + 122, { size: 9.5, color: '#8fb3c7', align: 'center', weight: '700', spacing: 2.2 });
    drawText(fmtScore(g.score), W / 2, py + 154, { size: 42, color: '#ffc857', align: 'center', weight: '900', shadow: true });
    if (g.newRecord && g.score > g.hiAtStart) drawText('NOUVEAU RECORD !', W / 2, py + 194, { size: 13, color: '#fff4d6', align: 'center', weight: '900', spacing: 1.6, alpha: 0.7 + 0.3 * Math.sin(uiT * 6) });
    else drawText('RECORD : ' + fmtScore(hiScore), W / 2, py + 194, { size: 11, color: '#ffcf8a', align: 'center', weight: '700', spacing: 1 });
    drawText('Ennemis abattus : ' + g.stats.kills + '   ·   Temps de vol : ' + fmtTime(g.stats.time), W / 2, py + 226, { size: 11, color: 'rgba(255,244,214,0.75)', align: 'center', weight: '600' });
    drawText('Difficulté : ' + g.diff.label, W / 2, py + 246, { size: 11, color: 'rgba(255,244,214,0.6)', align: 'center', weight: '600' });
    uiButton('retry', W / 2 - 128, py + 280, 256, 50, 'RÉESSAYER', 'primary', { size: 18, spacing: 1.6 });
    uiButton('menu', W / 2 - 100, py + 342, 200, 40, 'MENU PRINCIPAL', 'secondary', { size: 12.5 });
    drawText('Entrée : réessayer  ·  Échap : menu', W / 2, py + ph - 20, { size: 9.3, color: 'rgba(255,244,214,0.42)', align: 'center', weight: '600' });
  }
  function drawVictory() {
    bg.draw(ctx, 'coral', victoryBg.tile, victoryBg.cloud, H, victoryBg.t);
    const og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, 'rgba(3,12,22,0.55)'); og.addColorStop(0.5, 'rgba(3,12,22,0.24)'); og.addColorStop(1, 'rgba(3,12,22,0.62)');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
    // Confettis
    for (const c of confetti) {
      ctx.save(); ctx.globalAlpha = 0.82; ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size * 0.55); ctx.restore();
    }
    const g = game; if (!g) return;
    const pw = 424, ph = 548, px = (W - pw) / 2, py = Math.round((H - ph) / 2);
    fillRoundRect(px, py, pw, ph, 20, 'rgba(6,20,34,0.94)'); strokeRoundRect(px, py, pw, ph, 20, 'rgba(255,207,92,0.65)', 2);
    // Ornements
    for (const s of [-1, 1]) {
      drawDiamond(W / 2 + s * 142, py + 60, 5, '#ffcf5c'); drawDiamond(W / 2 + s * 160, py + 60, 3, 'rgba(255,207,92,0.6)');
    }
    drawText('VICTOIRE', W / 2, py + 60, { size: 45, color: '#ffcf5c', align: 'center', weight: '900', font: FONT_TITLE, stroke: 'rgba(4,14,24,0.92)', strokeW: 7, shadow: true, spacing: 2 });
    drawText('Le Pacifique est libéré !', W / 2, py + 100, { size: 15, color: '#fff4d6', align: 'center', weight: '700', italic: true });
    drawText('SCORE FINAL', W / 2, py + 136, { size: 9.5, color: '#8fb3c7', align: 'center', weight: '700', spacing: 2.2 });
    drawText(fmtScore(g.score), W / 2, py + 172, { size: 46, color: '#fff4d6', align: 'center', weight: '900', shadow: true });
    if (g.newRecord && g.score > g.hiAtStart) drawText('NOUVEAU RECORD !', W / 2, py + 212, { size: 13, color: '#ffcf5c', align: 'center', weight: '900', spacing: 1.8, alpha: 0.7 + 0.3 * Math.sin(uiT * 6) });
    else drawText('RECORD : ' + fmtScore(hiScore), W / 2, py + 212, { size: 11, color: '#ffcf8a', align: 'center', weight: '700', spacing: 1 });
    // Statistiques
    const sx = px + 34, sw = pw - 68, sy = py + 234, sh = 142;
    fillRoundRect(sx, sy, sw, sh, 12, 'rgba(255,255,255,0.045)'); strokeRoundRect(sx, sy, sw, sh, 12, 'rgba(255,255,255,0.09)', 1);
    const stats = [
      ['Missions accomplies', P.STAGES.length + ' / ' + P.STAGES.length],
      ['Ennemis abattus', String(g.stats.kills)],
      ['Tours · Bombes · Morts', g.stats.loops + ' · ' + g.stats.bombs + ' · ' + g.stats.deaths],
      ['Temps de vol', fmtTime(g.stats.time)],
      ['Difficulté', g.diff.label],
    ];
    for (let i = 0; i < stats.length; i++) {
      const y = sy + 20 + i * 25;
      drawText(stats[i][0], sx + 18, y, { size: 11.5, color: 'rgba(255,244,214,0.68)', weight: '600' });
      drawText(stats[i][1], sx + sw - 18, y, { size: 12.5, color: '#fff4d6', align: 'right', weight: '800' });
    }
    uiButton('retry', W / 2 - 128, py + 396, 256, 50, 'REJOUER', 'primary', { size: 18, spacing: 1.8 });
    uiButton('menu', W / 2 - 100, py + 456, 200, 40, 'MENU PRINCIPAL', 'secondary', { size: 12.5 });
    drawText('Entrée : rejouer  ·  Échap : menu', W / 2, py + ph - 20, { size: 9.3, color: 'rgba(255,244,214,0.42)', align: 'center', weight: '600' });
  }

  /* ------------------------------------------------------------------ */
  /* Rendu global, boucle principale                                      */
  /* ------------------------------------------------------------------ */
  function render() {
    hotspots = [];
    ctx.setTransform(view.sx, 0, 0, view.sy, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    ctx.setLineDash([]); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    if (state === 'title') { drawTitle(); }
    else if (state === 'howto') { drawHowto(); }
    else if (state === 'playing' || state === 'paused') {
      renderScene();
      if (state === 'paused') drawPauseOverlay();
    } else if (state === 'gameover') { renderScene(); drawGameOverOverlay(); }
    else if (state === 'victory') { drawVictory(); }
    // Curseur
    const id = pointer.x >= 0 ? hitHotspot(pointer.x, pointer.y) : null;
    const interactive = !!id && (state !== 'playing' || id === 'pause' || id === 'btnBomb' || id === 'btnLoop');
    if (canvas.classList.contains('pointer') !== interactive) canvas.classList.toggle('pointer', interactive);
  }
  function frame(now) {
    let dt = (now - lastT) / 1000; lastT = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;
    uiT += dt; stateT += dt;
    if (state === 'playing') updatePlaying(dt);
    else if (state === 'title' || state === 'howto' || state === 'victory') updateAmbient(dt);
    audio.updateMusic();
    render();
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                            */
  /* ------------------------------------------------------------------ */
  let godMode = false;
  P.dev = {
    snapshot() {
      return {
        state, H, cssW: Math.round(view.cssW), cssH: Math.round(view.cssH), touchMode, menuDiff, hiScore,
        stage: game ? game.stageIndex : -1, stageName: game ? game.stage.name : '', phase: game ? game.phase : '', phaseT: game ? game.phaseT : 0, stageT: game ? game.stageT : 0,
        score: game ? game.score : 0, lives: game ? game.player.lives : 0, bombs: game ? game.player.bombs : 0, loops: game ? game.player.loops : 0,
        power: game ? game.player.power : 0, wings: game ? game.player.wings : 0, enemies: game ? game.enemies.length : 0,
        eBullets: game ? game.eBullets.length : 0, pBullets: game ? game.pBullets.length : 0, powerups: game ? game.powerups.length : 0,
        boss: game && game.boss ? { kind: game.boss.kind, hp: game.boss.hp, maxHp: game.boss.maxHp, phase: game.boss.phase, entering: game.boss.entering, dying: game.boss.dying, x: game.boss.x, y: game.boss.y } : null,
        player: game ? { x: game.player.x, y: game.player.y, dead: game.player.dead, invuln: game.player.invuln, loopT: game.player.loopT } : null,
        stats: game ? JSON.parse(JSON.stringify(game.stats)) : null, clearInfo: game ? game.clearInfo : null,
        newRecord: game ? game.newRecord : false, pendingOver: game ? game.pendingOver : 0,
      };
    },
    setGod(on) { godMode = !!on; },
    skipIntro() { if (game && game.phase === 'intro') game.phaseT = 2.4; },
    jumpBoss() { if (game && (game.phase === 'waves' || game.phase === 'intro')) { game.phase = 'waves'; game.eventIdx = game.events.length; game.stageT = game.stage.bossAt; } },
    jumpClearTime(sec) { if (game && game.phase === 'clear') game.phaseT = sec === undefined ? 5 : sec; },
    skipBoss() { if (game && game.boss && !game.boss.dying) { game.boss.entering = false; damageBoss(999999); } },
    skipBossEnter() { if (game && game.boss && game.boss.entering) { game.boss.enterT = 2.01; } },
    damageBoss(n) { if (game && game.boss) damageBoss(n || 200); },
    killPlayer() { if (game) hitPlayer(); },
    addScore(n) { addScore(n || 1000); },
    setPlayer(x, y) { if (game) { game.player.x = x; game.player.y = y; } },
    startStage(i) { if (game) startStage(i || 0); },
    backToTitle() { goTitle(); },
    spawnPowerup(type) { if (game) spawnPowerup(game.player.x, game.player.y - 120, type || 'P'); },
    clearBullets() { if (game) game.eBullets.length = 0; },
    simulate(seconds, follow) {
      if (!game || state !== 'playing') return this.snapshot();
      keys.add('Space');
      const steps = Math.round((seconds || 1) * 60), dt = 1 / 60;
      for (let i = 0; i < steps && state === 'playing'; i++) {
        if (follow) {
          keys.delete('ArrowLeft'); keys.delete('ArrowRight');
          const b = game.boss;
          if (b && !b.entering && !b.dying) {
            if (b.x < game.player.x - 10) keys.add('ArrowLeft');
            else if (b.x > game.player.x + 10) keys.add('ArrowRight');
          } else {
            if (game.player.x < W / 2 - 6) keys.add('ArrowRight');
            else if (game.player.x > W / 2 + 6) keys.add('ArrowLeft');
          }
        }
        updatePlaying(dt);
      }
      keys.delete('Space'); keys.delete('ArrowLeft'); keys.delete('ArrowRight');
      return this.snapshot();
    },
  };

  layout();
  audio.setSong('menu');
  lastT = performance.now();
  requestAnimationFrame(frame);
})();
