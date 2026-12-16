/* 1942 · Ailes du Pacifique — background.js
 * Décors océaniques procéduraux : dégradés, reflets, tuiles d'îles/d'atolls, nuages, météo.
 * Chaque thème est pré-rendu une fois puis défilé en parallaxe.
 */
(function (P) {
  'use strict';

  const W = 480;
  const TILE_H = 1440;
  const CLOUD_H = 1080;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mod = (n, m) => ((n % m) + m) % m;
  const rr = (rng, a, b) => a + (b - a) * rng();

  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function ellipse(c, x, y, rx, ry, fill, rot) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }

  const THEMES = {
    coral: {
      name: 'Aube tropicale',
      ocean: ['#0a3854', '#0f647f', '#1b93a4'],
      glint: 'sunrise',
      tile: {
        sand: '#efd9a4', sandDark: '#c5a266', sandLight: '#fff0c4',
        grassD: '#1c563c', grass: '#2e7b4d', grassL: '#5ea663',
        reef: '#56cfc7', reefSoft: 'rgba(86,207,199,0.22)', lagoon: 'rgba(120,232,222,0.30)',
        wave: 'rgba(225,250,255,0.32)', foam: 'rgba(255,255,255,0.55)', runway: '#948f7e', runwayLine: '#fff4d6',
      },
      cloud: { fill: 'rgba(255,240,224,0.20)', dark: 'rgba(60,54,92,0.10)', hi: 'rgba(255,248,236,0.16)' },
      features: [
        { type: 'island', x: 150, y: 230, r: 62, runway: true },
        { type: 'atoll', x: 330, y: 640, r: 70 },
        { type: 'island', x: 170, y: 1040, r: 74, runway: false },
      ],
      ships: [{ x: 82, y: 436 }, { x: 402, y: 872 }],
      seed: 1942,
    },
    sunset: {
      name: 'Crépuscule',
      ocean: ['#211b4e', '#4b2b60', '#8f3f55'],
      glint: 'sunset',
      tile: {
        sand: '#dba37c', sandDark: '#a66a56', sandLight: '#f6c79b',
        grassD: '#33263a', grass: '#4e3547', grassL: '#7c5452',
        reef: '#ff9a7a', reefSoft: 'rgba(255,154,122,0.17)', lagoon: 'rgba(255,170,140,0.22)',
        wave: 'rgba(255,214,186,0.27)', foam: 'rgba(255,228,204,0.42)', runway: '#8d776d', runwayLine: '#ffe6c4',
      },
      cloud: { fill: 'rgba(255,202,182,0.19)', dark: 'rgba(36,16,58,0.17)', hi: 'rgba(255,226,190,0.15)' },
      features: [
        { type: 'atoll', x: 322, y: 215, r: 66 },
        { type: 'island', x: 152, y: 650, r: 78, runway: true },
        { type: 'atoll', x: 330, y: 1070, r: 62 },
      ],
      ships: [{ x: 92, y: 438 }, { x: 398, y: 872 }],
      seed: 7719,
    },
    storm: {
      name: 'Tempête',
      ocean: ['#132532', '#1e3748', '#2c5264'],
      glint: 'storm',
      tile: {
        sand: '#7f8d86', sandDark: '#56655f', sandLight: '#9fada4',
        grassD: '#21342c', grass: '#31473b', grassL: '#4c6451',
        reef: 'rgba(160,198,206,0.45)', reefSoft: 'rgba(140,185,200,0.13)', lagoon: 'rgba(150,200,210,0.14)',
        wave: 'rgba(224,242,250,0.30)', foam: 'rgba(255,255,255,0.55)', runway: '#5f6965', runwayLine: '#c8d2cc',
      },
      cloud: { fill: 'rgba(188,208,218,0.17)', dark: 'rgba(7,18,28,0.24)', hi: 'rgba(218,234,242,0.11)' },
      features: [
        { type: 'island', x: 162, y: 262, r: 74, runway: false },
        { type: 'island', x: 338, y: 706, r: 58, runway: true },
        { type: 'atoll', x: 196, y: 1082, r: 68 },
      ],
      ships: [{ x: 406, y: 460 }, { x: 78, y: 896 }],
      seed: 3307,
    },
    night: {
      name: 'Nuit claire',
      ocean: ['#040f1c', '#091f35', '#103752'],
      glint: 'moon',
      tile: {
        sand: '#5b6b7e', sandDark: '#39485c', sandLight: '#78899c',
        grassD: '#0f221c', grass: '#193229', grassL: '#294a3d',
        reef: 'rgba(90,190,220,0.42)', reefSoft: 'rgba(60,150,190,0.14)', lagoon: 'rgba(70,170,205,0.20)',
        wave: 'rgba(150,220,245,0.27)', foam: 'rgba(220,240,255,0.36)', runway: '#4c596d', runwayLine: '#cfe4ff',
      },
      cloud: { fill: 'rgba(170,196,226,0.11)', dark: 'rgba(2,8,20,0.22)', hi: 'rgba(206,226,248,0.10)' },
      features: [
        { type: 'island', x: 318, y: 252, r: 68, runway: true },
        { type: 'atoll', x: 152, y: 682, r: 72 },
        { type: 'island', x: 300, y: 1086, r: 78, runway: false },
      ],
      ships: [{ x: 84, y: 462 }, { x: 398, y: 920 }],
      seed: 4409,
    },
  };

  /* ------------------------- éléments de tuile ------------------------- */

  function drawIsland(c, f, th, rng) {
    const r = f.r;
    const rx = r * rr(rng, 0.92, 1.08), ry = r * rr(rng, 0.62, 0.78);
    const rot = rr(rng, -0.5, 0.5);
    c.save();
    c.translate(f.x, f.y);
    c.rotate(rot);

    // Halo de récif
    const hn = 9;
    for (let i = 0; i < hn; i++) {
      const a = (i / hn) * Math.PI * 2 + rr(rng, -0.2, 0.2);
      ellipse(c, Math.cos(a) * rx * 1.25, Math.sin(a) * ry * 1.25, rr(rng, 18, 30), rr(rng, 11, 19), th.reefSoft, a);
    }
    ellipse(c, 0, 0, rx * 1.36, ry * 1.38, th.reefSoft);

    // Écume
    c.save();
    c.setLineDash([rr(rng, 7, 12), rr(rng, 5, 9)]);
    c.strokeStyle = th.foam;
    c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(0, 0, rx * 1.08, ry * 1.10, 0, 0, Math.PI * 2); c.stroke();
    c.restore();

    // Ombre du sable
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ellipse(c, Math.cos(a) * rx * 0.46 + 2, Math.sin(a) * ry * 0.44 + 4, rx * 0.42, ry * 0.46, th.sandDark, a);
    }
    // Sable
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      ellipse(c, Math.cos(a) * rx * 0.44, Math.sin(a) * ry * 0.40, rx * rr(rng, 0.34, 0.44), ry * rr(rng, 0.38, 0.48), th.sand, a);
    }
    ellipse(c, -rx * 0.08, -ry * 0.06, rx * 0.56, ry * 0.5, th.sandLight);

    // Végétation
    const gn = 7;
    for (let i = 0; i < gn; i++) {
      const a = (i / gn) * Math.PI * 2 + rr(rng, -0.25, 0.25);
      const d = rr(rng, 0.22, 0.48);
      ellipse(c, Math.cos(a) * rx * d + 1.5, Math.sin(a) * ry * d + 2.5, rr(rng, 13, 21), rr(rng, 9, 14), th.grassD, a);
    }
    for (let i = 0; i < gn; i++) {
      const a = (i / gn) * Math.PI * 2 + rr(rng, -0.25, 0.25);
      const d = rr(rng, 0.18, 0.44);
      ellipse(c, Math.cos(a) * rx * d, Math.sin(a) * ry * d, rr(rng, 12, 19), rr(rng, 8, 13), i % 3 === 0 ? th.grassL : th.grass, a);
    }
    // Touches de lumière sur la canopée
    for (let i = 0; i < 8; i++) {
      const a = rr(rng, 0, Math.PI * 2), d = rr(rng, 0.1, 0.42);
      ellipse(c, Math.cos(a) * rx * d - 2, Math.sin(a) * ry * d - 2, rr(rng, 4, 8), rr(rng, 3, 5), th.grassL, a);
    }

    // Piste d'atterrissage
    if (f.runway) {
      c.save();
      c.rotate(rr(rng, -0.25, 0.25));
      c.fillStyle = th.sandDark;
      rrect(c, -rx * 0.5, -5, rx * 1.0, 10, 3); c.fill();
      c.fillStyle = th.runway;
      rrect(c, -rx * 0.48, -4, rx * 0.96, 8, 3); c.fill();
      c.strokeStyle = th.runwayLine;
      c.lineWidth = 1.3;
      c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(-rx * 0.4, 0); c.lineTo(rx * 0.4, 0); c.stroke();
      c.restore();
    }

    // Cocotiers
    const palms = 12;
    for (let i = 0; i < palms; i++) {
      const a = rr(rng, 0, Math.PI * 2), d = rr(rng, 0.1, 0.52);
      const pxx = Math.cos(a) * rx * d, pyy = Math.sin(a) * ry * d;
      ellipse(c, pxx, pyy, rr(rng, 2.2, 3.8), rr(rng, 2.2, 3.8), th.grassD);
      ellipse(c, pxx - 1, pyy - 1, rr(rng, 1.2, 2.2), rr(rng, 1.2, 2.2), th.grassL);
    }
    c.restore();
  }

  function drawAtoll(c, f, th, rng) {
    const rx = f.r * rr(rng, 0.95, 1.12), ry = f.r * rr(rng, 0.72, 0.86);
    const rot = rr(rng, -0.4, 0.4);
    c.save();
    c.translate(f.x, f.y);
    c.rotate(rot);

    // Halo et lagon
    ellipse(c, 0, 0, rx * 1.42, ry * 1.42, th.reefSoft);
    ellipse(c, 0, 0, rx * 0.98, ry * 0.98, th.lagoon);
    ellipse(c, -rx * 0.05, -ry * 0.05, rx * 0.66, ry * 0.64, th.reefSoft);

    // Couronne d'îlots
    const n = 16;
    const gap = Math.floor(rr(rng, 0, n));
    for (let i = 0; i < n; i++) {
      if (i === gap || i === (gap + 1) % n) continue;
      const a = (i / n) * Math.PI * 2;
      const rad = rr(rng, 0.94, 1.04);
      const x = Math.cos(a) * rx * rad, y = Math.sin(a) * ry * rad;
      const size = rr(rng, 8.5, 13);
      ellipse(c, x + 1.5, y + 2.5, size, size * 0.72, th.sandDark, a);
      ellipse(c, x, y, size, size * 0.72, th.sand, a);
      if (rng() < 0.8) {
        ellipse(c, x - 1, y - 1, size * 0.62, size * 0.44, th.grassD, a);
        ellipse(c, x - 2, y - 2, size * 0.44, size * 0.3, (i % 3 === 0) ? th.grassL : th.grass, a);
        if (rng() < 0.55) ellipse(c, x - 3, y - 3, 2.4, 2.4, th.grassD);
      }
    }
    // Petit îlot central
    ellipse(c, rx * 0.08, -ry * 0.06, 13, 9, th.sandDark);
    ellipse(c, rx * 0.08, -ry * 0.06, 11, 7.5, th.sand);
    ellipse(c, rx * 0.06, -ry * 0.08, 6, 4, th.grass);
    ellipse(c, rx * 0.05, -ry * 0.09, 3.2, 2.2, th.grassL);

    // Écume autour du lagon
    c.save();
    c.setLineDash([6, 6]);
    c.strokeStyle = th.foam;
    c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(0, 0, rx * 0.80, ry * 0.80, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    c.restore();
  }

  function drawShip(c, x, y, th, rng, dark) {
    c.save();
    c.translate(x, y);
    // Sillage
    c.strokeStyle = th.foam;
    c.lineWidth = 1.6;
    c.globalAlpha = 0.75;
    c.beginPath(); c.moveTo(-6, 10); c.lineTo(-11, 42); c.stroke();
    c.beginPath(); c.moveTo(6, 10); c.lineTo(11, 42); c.stroke();
    c.globalAlpha = 0.4;
    c.beginPath(); c.moveTo(-2, 14); c.lineTo(-4, 34); c.stroke();
    c.beginPath(); c.moveTo(2, 14); c.lineTo(4, 34); c.stroke();
    c.globalAlpha = 1;
    // Coque
    const hull = dark ? '#1a2735' : '#3c4650';
    const deck = dark ? '#2f4052' : '#6f7b82';
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(3, 2, 10, 18, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = hull;
    c.beginPath();
    c.moveTo(0, -20); c.lineTo(7, -8); c.lineTo(8, 12); c.lineTo(4, 17); c.lineTo(-4, 17); c.lineTo(-8, 12); c.lineTo(-7, -8);
    c.closePath(); c.fill();
    c.fillStyle = deck;
    c.beginPath();
    c.moveTo(0, -15); c.lineTo(4.5, -7); c.lineTo(5, 10); c.lineTo(-5, 10); c.lineTo(-4.5, -7);
    c.closePath(); c.fill();
    // Superstructures
    c.fillStyle = '#d9d6c7';
    c.fillRect(-3, -4, 6, 3);
    c.fillRect(-2, 1, 4, 3);
    c.fillStyle = hull;
    c.fillRect(-1, -8, 2, 5);
    c.fillStyle = '#d98f3a';
    c.fillRect(-1.5, 7, 3, 3);
    c.fillStyle = '#e7e2d2';
    c.fillRect(-2, 11, 4, 2);
    if (th.runway === '#4c596d') {
      // Lumières de pont la nuit
      c.fillStyle = '#ffd27a';
      c.fillRect(-3, -2, 1, 1); c.fillRect(2, 3, 1, 1); c.fillRect(0, 8, 1, 1);
    }
    c.restore();
  }

  function buildTile(themeId) {
    const th = THEMES[themeId].tile;
    const theme = THEMES[themeId];
    const cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = TILE_H;
    const c = cvs.getContext('2d');
    const rng = mulberry32(theme.seed);

    // Vagues
    const waveCount = themeId === 'storm' ? 320 : 250;
    c.lineCap = 'round';
    for (let i = 0; i < waveCount; i++) {
      const x = rr(rng, 14, W - 14);
      const y = rr(rng, 14, TILE_H - 14);
      const s = rr(rng, 3, 10);
      c.strokeStyle = th.wave;
      c.lineWidth = rr(rng, 0.9, 1.5);
      c.globalAlpha = rr(rng, 0.45, 1);
      c.beginPath();
      c.arc(x, y, s, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
      if (s > 6.5) {
        c.beginPath();
        c.arc(x + s * 1.35, y + 1.2, s * 0.55, Math.PI * 0.15, Math.PI * 0.85);
        c.stroke();
      }
      if (themeId === 'storm' && rng() < 0.35) {
        c.strokeStyle = th.foam;
        c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(x - s, y - 1); c.quadraticCurveTo(x, y - 4, x + s, y - 1); c.stroke();
      }
    }
    c.globalAlpha = 1;

    // Îles et atolls
    for (const f of theme.features) {
      if (f.type === 'atoll') drawAtoll(c, f, th, rng);
      else drawIsland(c, f, th, rng);
    }

    // Navires
    for (const s of theme.ships) drawShip(c, s.x, s.y, th, rng, themeId === 'night' || themeId === 'storm');

    // Quelques récifs isolés
    for (let i = 0; i < 7; i++) {
      const x = rr(rng, 40, W - 40), y = rr(rng, 40, TILE_H - 40);
      if (theme.features.some((f) => Math.abs(f.y - y) < f.r * 1.1 && Math.abs(f.x - x) < f.r * 1.3)) continue;
      ellipse(c, x, y, rr(rng, 8, 15), rr(rng, 5, 9), th.reefSoft, rr(rng, 0, 3));
      c.strokeStyle = th.wave; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(x, y, rr(rng, 8, 15), rr(rng, 5, 9), 0, 0, Math.PI * 2); c.stroke();
    }
    return cvs;
  }

  function buildClouds(themeId) {
    const cl = THEMES[themeId].cloud;
    const cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = CLOUD_H;
    const c = cvs.getContext('2d');
    const rng = mulberry32(THEMES[themeId].seed + 99);
    const count = 15;
    for (let i = 0; i < count; i++) {
      const x = rr(rng, 95, W - 95);
      const y = (i + rr(rng, 0.15, 0.85)) * (CLOUD_H / count);
      const rx = rr(rng, 38, 88), ry = rr(rng, 15, 28);
      const n = Math.round(rr(rng, 5, 8));
      // ombre
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1) - 0.5;
        const ex = x + t * rx * 1.5 + rr(rng, -8, 8);
        const ey = y + ry * 0.45 + rr(rng, -4, 6) + Math.cos(t * Math.PI) * 4;
        ellipse(c, ex, ey, rx * rr(rng, 0.28, 0.46), ry * rr(rng, 0.7, 1.0), cl.dark);
      }
      // corps
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1) - 0.5;
        const ex = x + t * rx * 1.55 + rr(rng, -7, 7);
        const ey = y + Math.cos(t * Math.PI) * -ry * 0.25 + rr(rng, -5, 5);
        ellipse(c, ex, ey, rx * rr(rng, 0.3, 0.48), ry * rr(rng, 0.72, 1.05), cl.fill);
      }
      // lumière
      for (let k = 0; k < Math.max(2, n - 3); k++) {
        const ex = x + rr(rng, -rx * 0.55, rx * 0.45);
        const ey = y - rr(rng, ry * 0.55, ry * 0.95);
        ellipse(c, ex, ey, rx * rr(rng, 0.16, 0.28), ry * rr(rng, 0.35, 0.55), cl.hi);
      }
    }
    return cvs;
  }

  /* ------------------------ rendu dynamique ------------------------ */

  function stormFlash(t) {
    const cyc = 6.8;
    const p = mod(t, cyc);
    let v = 0;
    if (p > 1.1 && p < 1.2) v = (p - 1.1) / 0.1;
    else if (p > 1.24 && p < 1.34) v = 0.65 * (1 - (p - 1.24) / 0.1);
    else if (p > 1.42 && p < 1.58) v = 0.85 * Math.sin(((p - 1.42) / 0.16) * Math.PI);
    return Math.max(0, v);
  }

  function drawGlints(c, themeId, H, t) {
    if (themeId === 'coral') {
      // Lever de soleil dans le lointain
      const g = c.createRadialGradient(W * 0.5, 10, 8, W * 0.5, 10, H * 0.5);
      g.addColorStop(0, 'rgba(255,224,170,0.42)');
      g.addColorStop(0.35, 'rgba(255,178,130,0.15)');
      g.addColorStop(1, 'rgba(255,178,130,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const n = Math.floor(H * 0.085);
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const f = i / n;
        const y = 24 + i * 15;
        const sway = Math.sin(t * 1.4 + i * 0.9) * (7 + i * 1.2);
        const w = 18 + i * 4.6;
        c.strokeStyle = 'rgba(255,226,178,' + (0.34 * (1 - f * 0.75)).toFixed(3) + ')';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(W / 2 + sway - w / 2, y);
        c.quadraticCurveTo(W / 2 + sway, y - 2.5, W / 2 + sway + w / 2, y);
        c.stroke();
      }
    } else if (themeId === 'sunset') {
      const sx = W * 0.79, sy = 26;
      const g = c.createRadialGradient(sx, sy, 6, sx, sy, 330);
      g.addColorStop(0, 'rgba(255,196,120,0.5)');
      g.addColorStop(0.3, 'rgba(255,128,100,0.22)');
      g.addColorStop(1, 'rgba(255,128,100,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,225,166,0.85)';
      c.beginPath(); c.arc(sx, sy, 20, 0, Math.PI * 2); c.fill();
      const n = Math.floor(H * 0.09);
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const f = i / n;
        const y = 44 + i * 16;
        const sway = Math.sin(t * 1.2 + i * 1.1) * (6 + i * 1.3);
        const w = 22 + i * 4.2;
        c.strokeStyle = 'rgba(255,208,150,' + (0.38 * (1 - f * 0.7)).toFixed(3) + ')';
        c.lineWidth = 2.3;
        c.beginPath(); c.moveTo(sx + sway - w / 2, y); c.quadraticCurveTo(sx + sway, y - 2.5, sx + sway + w / 2, y); c.stroke();
      }
    } else if (themeId === 'night') {
      const mx = W * 0.76, my = 106;
      const g = c.createRadialGradient(mx, my, 10, mx, my, 230);
      g.addColorStop(0, 'rgba(190,226,255,0.42)');
      g.addColorStop(0.25, 'rgba(120,180,230,0.15)');
      g.addColorStop(1, 'rgba(120,180,230,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#eef3df';
      c.beginPath(); c.arc(mx, my, 23, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(170,190,205,0.55)';
      c.beginPath(); c.arc(mx - 7, my - 6, 5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(mx + 6, my + 5, 7, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(mx + 9, my - 9, 3, 0, Math.PI * 2); c.fill();
      const n = Math.floor(H * 0.085);
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const f = i / n;
        const y = 128 + i * 15;
        const sway = Math.sin(t * 1.1 + i * 0.8) * (5 + i * 1.0);
        const w = 14 + i * 3.2;
        c.strokeStyle = 'rgba(176,224,250,' + (0.3 * (1 - f * 0.78)).toFixed(3) + ')';
        c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(mx + sway - w / 2, y); c.quadraticCurveTo(mx + sway, y - 2, mx + sway + w / 2, y); c.stroke();
      }
    }
  }

  class BackgroundManager {
    constructor() {
      this.cache = {};
      this.rain = [];
      this.specks = [];
      for (let i = 0; i < 80; i++) {
        this.rain.push({ x: Math.random() * W, y: Math.random() * 900, len: 10 + Math.random() * 16, spd: 720 + Math.random() * 380 });
      }
      for (let i = 0; i < 18; i++) {
        this.specks.push({ x: 30 + Math.random() * (W - 60), y: Math.random() * 1000, ph: Math.random() * 6.28, sz: 1 + Math.random() * 1.6 });
      }
    }

    _ensure(themeId) {
      if (!this.cache[themeId]) {
        this.cache[themeId] = { tile: buildTile(themeId), clouds: buildClouds(themeId) };
      }
      return this.cache[themeId];
    }

    draw(ctx, themeId, offsetTile, offsetCloud, H, t) {
      const th = THEMES[themeId] || THEMES.coral;
      const built = this._ensure(themeId in THEMES ? themeId : 'coral');

      // Océan
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, th.ocean[0]);
      g.addColorStop(0.52, th.ocean[1]);
      g.addColorStop(1, th.ocean[2]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      drawGlints(ctx, themeId, H, t);

      // Vagues, îles, navires (tuile sans couture)
      const y0 = -mod(offsetTile, TILE_H);
      for (let y = y0; y < H; y += TILE_H) ctx.drawImage(built.tile, 0, y);

      // Écume / reflets animés devant la tuile
      if (themeId === 'coral' || themeId === 'sunset') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 9; i++) {
          const x = (i * 97 + 31) % W;
          const y = mod(i * 173 + t * 26 + offsetTile * 0.2, H + 40) - 20;
          ctx.fillStyle = themeId === 'coral' ? 'rgba(255,236,200,0.05)' : 'rgba(255,190,150,0.05)';
          ctx.beginPath(); ctx.ellipse(x, y, 24, 4, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Nuages (parallaxe plus rapide, sous les avions)
      const cy0 = -mod(offsetCloud, CLOUD_H);
      for (let y = cy0; y < H; y += CLOUD_H) ctx.drawImage(built.clouds, 0, y);

      // Météo
      if (themeId === 'storm') {
        const fl = stormFlash(t);
        if (fl > 0.01) {
          ctx.fillStyle = 'rgba(205,232,255,' + (fl * 0.34).toFixed(3) + ')';
          ctx.fillRect(0, 0, W, H);
          // Éclair ramifié
          const seed = Math.floor(t / 6.8);
          const bx = 90 + ((seed * 197) % 300);
          ctx.save();
          ctx.globalAlpha = fl * 0.9;
          ctx.strokeStyle = '#e8f5ff';
          ctx.lineWidth = 2.4;
          ctx.shadowColor = '#bfe4ff';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          let px = bx, py = 0;
          ctx.moveTo(px, py);
          for (let i = 0; i < 7; i++) {
            px += (i % 2 === 0 ? 1 : -1) * (10 + ((seed * 31 + i * 17) % 22));
            py += 26 + ((seed * 13 + i * 7) % 16);
            ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
        // Pluie
        ctx.save();
        ctx.strokeStyle = 'rgba(198,228,246,0.20)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (const r of this.rain) {
          let x = mod(r.x - (r.y + t * r.spd) * 0.22, W + 40) - 20;
          let y = mod(r.y + t * r.spd, H + 60) - 30;
          ctx.moveTo(x, y);
          ctx.lineTo(x + r.len * 0.22, y + r.len);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        // Quelques paillettes de lumière sur l'eau
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const s of this.specks) {
          const y = mod(s.y + offsetTile * 0.35, H + 40) - 20;
          const a = 0.5 + 0.5 * Math.sin(t * 2.2 + s.ph);
          if (a < 0.35) continue;
          ctx.fillStyle = themeId === 'night' ? 'rgba(120,220,255,' + (0.16 * a).toFixed(3) + ')' : 'rgba(255,240,210,' + ((themeId === 'sunset' ? 0.08 : 0.11) * a).toFixed(3) + ')';
          ctx.beginPath(); ctx.ellipse(s.x, y, 3 + s.sz * 2.2, s.sz, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  P.THEMES = THEMES;
  P.BackgroundManager = BackgroundManager;
})(window.PAC = window.PAC || {});
