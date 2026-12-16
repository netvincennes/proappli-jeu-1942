/* 1942 · Ailes du Pacifique — bossart.js
 * Dessin procédural des quatre boss (coordonnées locales centrées sur le boss).
 */
(function (P) {
  'use strict';

  const TAU = Math.PI * 2;

  function box(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  // Boîte et son miroir par rapport à l'axe vertical x = 0
  function sbox(c, x, y, w, h, fill) { box(c, x, y, w, h, fill); box(c, -x - w, y, w, h, fill); }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i === 0) c.moveTo(pts[i][0], pts[i][1]); else c.lineTo(pts[i][0], pts[i][1]); }
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = lw || 3; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
  }
  function symPoly(c, pts, fill, stroke, lw) {
    poly(c, pts, fill, stroke, lw);
    poly(c, pts.map((p) => [-p[0], p[1]]), fill, stroke, lw);
  }
  function circ(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function ell(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
    c.fillStyle = fill; c.fill();
  }
  function rr(c, x, y, w, h, r, fill, stroke, lw) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function glow(c, x, y, r, color, alpha) {
    const g = c.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalAlpha = alpha === undefined ? 0.5 : alpha;
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.restore();
  }
  function prop(c, x, y, rx, phase, t, color, hub) {
    const w = rx * (0.86 + 0.14 * Math.sin(t * 34 + phase));
    ell(c, x, y, w, 4.2, color);
    ell(c, x, y, w * 0.55, 2, 'rgba(255,255,255,0.35)');
    circ(c, x, y, 4.4, hub);
    circ(c, x, y, 1.6, 'rgba(20,20,20,0.7)');
  }

  /* ================================================================== */
  /* 1. FORTERESSE AÉRIENNE — bombardier géant quadrimoteur              */
  /* ================================================================== */
  function forteresse(c, b, t) {
    const out = '#121a14', dark = '#2b3827', mid = '#566139', lite = '#7f8c50', steel = '#8e958c';
    const cream = '#f1e5c1', gold = '#ffcf5c', red = '#e4513a', glass = '#7fdcf0', glassD = '#1f4d61';
    const prop0 = 'rgba(232,240,225,0.5)', fire = '#ffae3d';

    // Ailes principales
    const wing = [[-126, 4], [-120, 20], [-64, 32], [64, 32], [120, 20], [126, 4], [106, -10], [46, -20], [-46, -20], [-106, -10]];
    poly(c, wing, dark, out, 4);
    symPoly(c, [[-116, 7], [-104, 18], [-62, 26], [-34, 26], [-38, -7], [-92, -10]], mid);
    symPoly(c, [[-98, -3], [-74, -8], [-28, -14], [-30, 4], [-64, 5], [-88, 10]], lite);
    // Bord d'attaque doré et cocardes
    symPoly(c, [[-56, 27], [-8, 27], [-8, 23], [-54, 23]], gold);
    symPoly(c, [[-30, 20], [-12, 20], [-12, 25], [-30, 25]], red);
    for (const sx of [-72, 72]) {
      circ(c, sx, 5, 11, cream, out, 2.5);
      circ(c, sx, 5, 7.5, red);
      circ(c, sx, 5, 2.5, cream);
    }
    // Lignes de structure
    sbox(c, 30, -12, 2, 40, 'rgba(15,24,18,0.45)');
    sbox(c, 58, 24, 18, 2, 'rgba(15,24,18,0.4)');
    sbox(c, 98, 6, 3, 16, 'rgba(15,24,18,0.42)');

    // Empennage et dérives
    symPoly(c, [[-10, -40], [-66, -52], [-78, -40], [-70, -28], [-16, -24]], dark, out, 4);
    symPoly(c, [[-22, -41], [-62, -47], [-69, -40], [-63, -34], [-24, -31]], mid);
    symPoly(c, [[-58, -47], [-46, -45], [-48, -42], [-62, -45]], gold);
    sbox(c, 54, -56, 16, 30, out);
    sbox(c, 57, -53, 10, 24, mid);
    sbox(c, 57, -46, 10, 4, red);

    // Moteurs (2 par côté)
    for (const side of [-1, 1]) {
      for (const exAbs of [38, 84]) {
        const ex = side * exAbs;
        rr(c, ex - 12, 11, 24, 35, 6, out, out, 3);
        rr(c, ex - 9, 14, 18, 27, 4, mid);
        box(c, ex - 9, 15, 4, 22, lite);
        box(c, ex - 9, 22, 18, 3, gold);
        // Capot avant
        rr(c, ex - 11, 37, 22, 9, 3, steel, out, 2.5);
        box(c, ex - 6, 41, 4, 2, '#3a403a');
        box(c, ex + 2, 41, 4, 2, '#3a403a');
        // Échappement
        box(c, ex - 6, 29, 3, 3, fire);
        box(c, ex + 3, 29, 3, 3, fire);
        // Hélice
        prop(c, ex, 49, 17, ex, t, prop0, steel);
      }
    }

    // Fuselage
    poly(c, [[-16, -62], [-22, -34], [-26, 8], [-22, 38], [-12, 52], [-5, 62], [5, 62], [12, 52], [22, 38], [26, 8], [22, -34], [16, -62]], mid, out, 4);
    poly(c, [[-10, -58], [-14, -32], [-17, 8], [-13, 36], [-5, 47], [0, 52], [0, -58]], dark);
    box(c, -10, -56, 3, 96, lite);
    // Verrière vitrée avant (vers le joueur)
    poly(c, [[-15, 35], [15, 35], [11, 49], [5, 56], [-5, 56], [-11, 49]], glassD, out, 3);
    box(c, -10, 38, 8, 10, glass);
    box(c, 2, 38, 8, 10, glass);
    box(c, -4, 50, 8, 5, glass);
    box(c, -9, 38, 2, 8, '#d8f8ff');
    box(c, 3, 38, 2, 8, '#d8f8ff');
    box(c, -1, 36, 2, 22, out);
    // Tourelle dorsale
    circ(c, 0, 12, 10, steel, out, 3);
    circ(c, 0, 12, 5, dark);
    box(c, -2.5, 15, 5, 16, out);
    box(c, -1, 17, 2, 12, steel);
    // Marques
    sbox(c, 18, -24, 7, 3, red);
    sbox(c, 14, -46, 3, 12, gold);
    box(c, -2, 58, 4, 4, gold);
  }

  /* ================================================================== */
  /* 2. LE FAUCON ROUGE — chasseur lourd bimoteur cramoisi et or          */
  /* ================================================================== */
  function faucon(c, b, t) {
    const out = '#1c0b14', dark = '#4c1524', mid = '#892738', lite = '#c64e52', bright = '#e97362';
    const gold = '#ffcf5c', goldD = '#c58a2b', red = '#ff5a42', glass = '#ffd98a', glassD = '#6b3822';
    const prop0 = 'rgba(255,235,210,0.5)';

    // Ailes en faucille (vers l'avant)
    symPoly(c, [[-20, -14], [-84, 2], [-112, 20], [-108, 33], [-84, 33], [-56, 24], [-28, 18]], dark, out, 4);
    symPoly(c, [[-26, -8], [-80, 7], [-102, 22], [-96, 28], [-78, 27], [-54, 19], [-32, 14]], mid);
    // Tranches dorées
    symPoly(c, [[-82, 5], [-106, 19], [-113, 22], [-111, 32], [-102, 36], [-94, 31], [-102, 26], [-78, 12]], gold);
    // Plumes
    symPoly(c, [[-76, 15], [-88, 22], [-82, 27], [-68, 20]], lite);
    symPoly(c, [[-60, 10], [-72, 17], [-68, 22], [-54, 15]], dark);
    symPoly(c, [[-88, 26], [-80, 31], [-70, 27], [-76, 24]], bright);

    // Dérives arrière
    symPoly(c, [[-44, -62], [-72, -48], [-68, -28], [-46, -34]], dark, out, 4);
    symPoly(c, [[-49, -55], [-66, -46], [-64, -35], [-50, -39]], mid);
    symPoly(c, [[-55, -53], [-66, -47], [-65, -43], [-55, -48]], gold);

    // Poutres / nacelles
    sbox(c, 36, -40, 24, 80, out);
    sbox(c, 39, -36, 18, 71, mid);
    sbox(c, 42, -32, 4, 60, lite);
    sbox(c, 39, -10, 18, 5, gold);
    sbox(c, 39, 14, 18, 4, goldD);
    sbox(c, 39, 26, 18, 6, dark);
    sbox(c, 40, -2, 16, 4, red);
    // Verrières des poutres
    sbox(c, 44, -26, 8, 10, glassD);
    sbox(c, 45, -24, 3, 6, glass);
    // Moyeux et hélices
    for (const sx of [-48, 48]) {
      circ(c, sx, 41, 8, dark, out, 3);
      circ(c, sx, 41, 5, gold);
      prop(c, sx, 45, 19, sx, t, prop0, gold);
    }
    // Canons latéraux
    sbox(c, 28, 22, 5, 22, out);
    sbox(c, 29, 24, 2, 16, '#8d8a8c');
    sbox(c, 28, 34, 5, 3, gold);

    // Fuselage central
    poly(c, [[-18, -58], [-24, -32], [-27, 0], [-21, 24], [-11, 42], [0, 58], [11, 42], [21, 24], [27, 0], [24, -32], [18, -58]], dark, out, 4);
    poly(c, [[-12, -54], [-17, -30], [-19, 0], [-14, 22], [-6, 38], [0, 48], [6, 38], [14, 22], [19, 0], [17, -30], [12, -54]], mid);
    box(c, -12, -52, 4, 70, lite);
    // Bec doré
    poly(c, [[-10, 42], [0, 62], [10, 42], [6, 34], [-6, 34]], gold, out, 3);
    box(c, -2, 46, 4, 10, '#fff0b8');
    // Verrière
    poly(c, [[-14, 23], [14, 23], [9, 40], [-9, 40]], glassD, out, 3);
    box(c, -9, 26, 7, 9, glass);
    box(c, 2, 26, 7, 9, glass);
    box(c, -1, 24, 2, 18, out);
    box(c, -8, 26, 2, 6, '#fff3d0');
    // Cœur du Faucon
    glow(c, 0, 4, 34, '#ff7a3d', 0.55 + 0.15 * Math.sin(t * 5));
    circ(c, 0, 4, 16, out);
    circ(c, 0, 4, 13.5, gold);
    circ(c, 0, 4, 10, out);
    circ(c, 0, 4, 8.5, red);
    circ(c, 0, 4, 4.5, '#ffe6a8');
    ell(c, 0, 4, 1.8, 6.5, '#401018');
    // Marques dorsales
    box(c, -2, -40, 4, 20, gold);
    sbox(c, 8, -34, 3, 3, red);
    box(c, -1.5, -56, 3, 8, goldD);
  }

  /* ================================================================== */
  /* 3. CROISEUR DES NUAGES — aile volante manta bleu acier             */
  /* ================================================================== */
  function croiseur(c, b, t) {
    const out = '#091421', dark = '#1b2d42', mid = '#33506a', lite = '#5f82a0', steel = '#9bb4c8';
    const cyan = '#63e4ff', cyanD = '#1b7f9f', core = '#e9fdff', gold = '#ffd166', glass = '#bdf3ff';
    const pulse = 0.72 + 0.28 * Math.sin(t * 4);

    // Aile volante
    const wing = [[-128, 8], [-112, 24], [-70, 38], [-28, 46], [0, 58], [28, 46], [70, 38], [112, 24], [128, 8], [98, -16], [50, -32], [0, -40], [-50, -32], [-98, -16]];
    poly(c, wing, out, out, 4);
    poly(c, [[-118, 9], [-102, 21], [-66, 33], [-26, 40], [0, 50], [26, 40], [66, 33], [102, 21], [118, 9], [92, -10], [48, -25], [0, -33], [-48, -25], [-92, -10]], dark);
    symPoly(c, [[-108, 10], [-96, 18], [-64, 29], [-38, 34], [-42, 4], [-86, -4]], mid);
    symPoly(c, [[-92, -8], [-48, -22], [-16, -27], [-14, -12], [-50, -6], [-84, 4]], lite);
    symPoly(c, [[-64, 31], [-30, 39], [-8, 44], [-10, 34], [-42, 28]], lite);
    // Lignes lumineuses cyan le long du bord d'attaque
    c.save();
    c.strokeStyle = cyan; c.lineWidth = 2.6; c.shadowColor = cyan; c.shadowBlur = 12; c.globalAlpha = pulse;
    c.beginPath(); c.moveTo(-112, 24); c.lineTo(-70, 38); c.lineTo(-28, 46); c.lineTo(-6, 54); c.stroke();
    c.beginPath(); c.moveTo(112, 24); c.lineTo(70, 38); c.lineTo(28, 46); c.lineTo(6, 54); c.stroke();
    c.restore();
    // Chevrons dorés
    symPoly(c, [[-54, 8], [-44, 4], [-44, 10], [-54, 14]], gold);
    symPoly(c, [[-66, 22], [-58, 20], [-58, 25], [-66, 27]], gold);
    symPoly(c, [[-40, 18], [-32, 16], [-32, 21], [-40, 23]], gold);

    // Turbines dans les ailes
    for (const sx of [-78, 78]) {
      circ(c, sx, 11, 21, out);
      circ(c, sx, 11, 17, dark, out, 2);
      circ(c, sx, 11, 12, '#0c1c2c');
      c.save();
      c.strokeStyle = 'rgba(120,220,245,0.75)';
      c.lineWidth = 3; c.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const a = t * (sx < 0 ? 7 : -7) + k * TAU / 3;
        c.beginPath();
        c.moveTo(sx + Math.cos(a) * 3, 11 + Math.sin(a) * 3);
        c.lineTo(sx + Math.cos(a) * 13, 11 + Math.sin(a) * 13);
        c.stroke();
      }
      c.restore();
      circ(c, sx, 11, 4, gold, out, 1.5);
      circ(c, sx, 11, 1.5, cyan, null, 0);
      c.save(); c.strokeStyle = cyan; c.lineWidth = 2; c.globalAlpha = pulse; c.shadowColor = cyan; c.shadowBlur = 8;
      c.beginPath(); c.arc(sx, 11, 20, 0, TAU); c.stroke(); c.restore();
    }

    // Pod central
    poly(c, [[-24, -46], [-30, -10], [-28, 24], [-17, 44], [0, 60], [17, 44], [28, 24], [30, -10], [24, -46]], out, out, 4);
    poly(c, [[-18, -43], [-23, -10], [-21, 22], [-13, 40], [0, 52], [13, 40], [21, 22], [23, -10], [18, -43]], steel);
    symPoly(c, [[-22, -6], [-21, 22], [-13, 38], [-9, 36], [-15, 21], [-16, -6]], lite);
    symPoly(c, [[-22, -6], [-19, -6], [-15, 38], [-16, 38]], cyanD);
    box(c, -2, -40, 4, 26, lite);
    box(c, -11, -32, 22, 4, dark);
    // Verrière / nez
    poly(c, [[-10, 34], [10, 34], [5, 49], [-5, 49]], cyanD, out, 2.5);
    box(c, -5, 37, 3, 8, glass);
    box(c, 1, 37, 3, 8, glass);
    // Cœur plasma
    glow(c, 0, 8, 44, '#59e0ff', 0.6 * pulse);
    circ(c, 0, 8, 15, out);
    circ(c, 0, 8, 12, cyanD);
    circ(c, 0, 8, 8, cyan);
    circ(c, 0, 8, 4, core);
    c.save();
    c.strokeStyle = 'rgba(150,240,255,0.9)'; c.lineWidth = 1.6;
    c.setLineDash([5, 5]); c.lineDashOffset = -t * 20;
    c.beginPath(); c.arc(0, 8, 19, 0, TAU); c.stroke();
    c.restore();

    // Canons sous les ailes
    symPoly(c, [[48, 33], [55, 34], [55, 48], [48, 46]], out, out, 2.5);
    box(c, -51.5, 38, 3, 18, out); box(c, 48.5, 38, 3, 18, out);
    symPoly(c, [[92, 25], [98, 26], [97, 38], [91, 36]], out, out, 2.5);

    // Propulseurs arrière (en haut), flammes cyan
    for (const ex of [-56, 0, 56]) {
      const baseY = ex === 0 ? -31 : -27;
      const len = 12 + 6 * Math.sin(t * 26 + ex);
      c.save();
      c.globalCompositeOperation = 'lighter';
      poly(c, [[ex - 8, baseY], [ex + 8, baseY], [ex, baseY - len - 8]], 'rgba(80,220,255,0.55)');
      poly(c, [[ex - 4, baseY], [ex + 4, baseY], [ex, baseY - len - 1]], 'rgba(230,252,255,0.8)');
      c.restore();
    }
  }

  /* ================================================================== */
  /* 4. LE SHOGUN DES NUAGES — forteresse volante pourpre et or           */
  /* ================================================================== */
  function shogun(c, b, t) {
    const out = '#110a18', dark = '#291735', mid = '#492755', lite = '#703e7d', purple = '#8f5aa8';
    const gold = '#ffcf5c', goldD = '#c38d2e', red = '#ff5648', redD = '#9d222a', cream = '#f6e8cc';
    const fire = '#ffae3d', steel = '#8f8a9a', core = '#ffe6a8';
    const pulse = 0.7 + 0.3 * Math.sin(t * 4.2);

    // Ailes arrière (épaules)
    symPoly(c, [[-26, -40], [-84, -52], [-122, -38], [-128, -14], [-102, 4], [-50, 0]], out, out, 4);
    symPoly(c, [[-36, -39], [-82, -46], [-113, -34], [-118, -16], [-98, -3], [-56, -6]], mid);
    symPoly(c, [[-46, -36], [-80, -40], [-102, -31], [-100, -22], [-74, -27], [-46, -25]], lite);
    symPoly(c, [[-112, -34], [-124, -24], [-128, -14], [-118, -10], [-110, -20], [-102, -28]], gold);
    // Ailes avant (lames)
    symPoly(c, [[-26, 12], [-86, 14], [-114, 28], [-105, 41], [-74, 37], [-46, 30], [-26, 28]], out, out, 4);
    symPoly(c, [[-34, 17], [-84, 19], [-104, 30], [-98, 36], [-74, 33], [-48, 27], [-32, 25]], mid);
    symPoly(c, [[-62, 18], [-84, 20], [-100, 29], [-96, 32], [-78, 27], [-60, 23]], lite);
    symPoly(c, [[-84, 18], [-108, 29], [-112, 34], [-104, 41], [-96, 38], [-100, 31], [-80, 23]], gold);
    symPoly(c, [[-52, 22], [-46, 24], [-64, 31], [-70, 29]], red);

    // Coques latérales
    sbox(c, 52, -44, 34, 84, out);
    sbox(c, 56, -40, 26, 74, dark);
    sbox(c, 60, -34, 18, 60, mid);
    sbox(c, 62, -30, 4, 54, lite);
    sbox(c, 58, -12, 22, 5, gold);
    sbox(c, 58, 20, 22, 4, red);
    sbox(c, 68, 2, 10, 4, '#0c0a12');
    sbox(c, 71, 2, 4, 4, fire);
    // Proue des coques
    symPoly(c, [[52, 36], [86, 36], [80, 50], [64, 57], [54, 47]], out, out, 3.5);
    symPoly(c, [[57, 39], [81, 39], [76, 47], [64, 52], [58, 44]], mid);
    symPoly(c, [[64, 40], [74, 40], [72, 48], [66, 50]], redD);
    // Tourelles des coques
    for (const sx of [-69, 69]) {
      circ(c, sx, 14, 10, out);
      circ(c, sx, 14, 7, gold, goldD, 1.5);
      circ(c, sx, 14, 3.5, dark);
      box(c, sx - 2.5, 16, 5, 20, out);
      box(c, sx - 1, 18, 2, 15, steel);
    }

    // Pagode centrale : étage arrière
    poly(c, [[-22, -64], [22, -64], [29, -45], [21, -31], [-21, -31], [-29, -45]], out, out, 4);
    poly(c, [[-16, -60], [16, -60], [22, -46], [16, -36], [-16, -36], [-22, -46]], dark);
    box(c, -16, -56, 32, 3, lite);
    sbox(c, 16, -58, 4, 20, gold);
    // Étage moyen
    poly(c, [[-32, -36], [32, -36], [39, -9], [31, 12], [-31, 12], [-39, -9]], out, out, 4);
    poly(c, [[-25, -31], [25, -31], [31, -10], [25, 7], [-25, 7], [-31, -10]], mid);
    symPoly(c, [[-31, -10], [-25, -31], [-15, -31], [-20, -10], [-25, 7]], lite);
    box(c, -29, -19, 58, 3, gold);
    box(c, -24, 5, 48, 3, goldD);
    sbox(c, 22, -30, 5, 3, gold);
    sbox(c, 12, -26, 5, 16, '#2f163c');
    // Étage avant / proue
    poly(c, [[-26, 8], [26, 8], [33, 27], [18, 47], [0, 64], [-18, 47], [-33, 27]], out, out, 4);
    poly(c, [[-20, 12], [20, 12], [26, 27], [14, 43], [0, 57], [-14, 43], [-26, 27]], dark);
    symPoly(c, [[-26, 27], [-20, 12], [-11, 12], [-15, 27], [-8, 39], [-14, 43]], mid);
    poly(c, [[-12, 16], [12, 16], [17, 28], [9, 39], [0, 48], [-9, 39], [-17, 28]], '#120c1a');
    // Ornements dorés du nez
    box(c, -21, 26, 42, 3, gold);
    box(c, -1.5, 42, 3, 24, gold);
    poly(c, [[-10, 46], [0, 66], [10, 46], [0, 54]], gold, goldD, 2);
    // Cornes dorées
    symPoly(c, [[-34, -31], [-58, -44], [-74, -36], [-69, -26], [-53, -31], [-37, -21]], gold, out, 3.5);
    symPoly(c, [[-36, -24], [-52, -31], [-64, -28], [-58, -20], [-40, -14]], goldD, out, 2.5);
    // Cœur / œil du Shogun
    glow(c, 0, 11, 52, '#ff7a3d', 0.5 * pulse);
    circ(c, 0, 11, 18, out);
    circ(c, 0, 11, 15, gold, goldD, 2);
    circ(c, 0, 11, 11.5, redD, out, 2);
    circ(c, 0, 11, 9, red);
    circ(c, 0, 11, 4.5, core);
    rr(c, -2.2, 4, 4.4, 14, 2, '#2a0912');
    c.save();
    c.strokeStyle = 'rgba(255,207,92,0.85)'; c.lineWidth = 1.5;
    c.setLineDash([4, 6]); c.lineDashOffset = t * 16;
    c.beginPath(); c.arc(0, 11, 22, 0, TAU); c.stroke();
    c.restore();
    // Gemmes dorsales
    for (const gy of [-42, -24]) { box(c, -2.5, gy, 5, 5, fire); box(c, -1, gy + 1.5, 2, 2, core); }
    // Propulseurs arrière (flammes vers le haut)
    for (const ex of [-69, 0, 69]) {
      const baseY = ex === 0 ? -62 : -44;
      const len = 12 + 6 * Math.sin(t * 28 + ex);
      c.save();
      c.globalCompositeOperation = 'lighter';
      poly(c, [[ex - 7, baseY], [ex + 7, baseY], [ex, baseY - len - 8]], 'rgba(255,120,70,0.55)');
      poly(c, [[ex - 3.5, baseY], [ex + 3.5, baseY], [ex, baseY - len - 1]], 'rgba(255,232,170,0.85)');
      c.restore();
    }
  }

  const PAINTERS = { forteresse, faucon, croiseur, shogun };

  P.drawBoss = function drawBoss(ctx, b, t) {
    const painter = PAINTERS[b.kind];
    if (!painter) return;
    // Ombre portée sur l'océan
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#02101c';
    ctx.beginPath();
    ctx.ellipse(b.x + 9, b.y + 16, 108, 44, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.dying > 0) {
      ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
      ctx.globalAlpha = 0.82 + 0.18 * Math.sin(t * 46);
    }
    painter(ctx, b, t);
    // Éclair d'impact (remplace un filtre canvas, beaucoup trop lent en rendu logiciel)
    if (b.flash > 0) {
      const k = Math.min(1, b.flash / 0.07);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 * k;
      const gr = ctx.createRadialGradient(0, 4, 8, 0, 4, 120);
      gr.addColorStop(0, 'rgba(255,244,214,0.9)');
      gr.addColorStop(0.55, 'rgba(255,200,120,0.45)');
      gr.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(0, 6, 126, 72, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };
})(window.PAC = window.PAC || {});
