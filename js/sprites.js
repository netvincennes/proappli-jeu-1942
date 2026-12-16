/* 1942 · Ailes du Pacifique — sprites.js
 * Tous les avions sont dessinés en pixel art procédural (aucune image externe).
 * Chaque sprite est peint sur une petite grille native puis agrandi ×2 sans lissage.
 */
(function (P) {
  'use strict';

  const SCALE = 2;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function px(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }

  // Symétrie horizontale autour du milieu d'une planche native de largeur W.
  function sym(c, W, x, y, w, h, color) {
    px(c, x, y, w, h, color);
    px(c, W - x - w, y, w, h, color);
  }

  function pack(native, w, h) {
    const canvas = makeCanvas(w * SCALE, h * SCALE);
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(native, 0, 0, w * SCALE, h * SCALE);
    return { canvas, w: w * SCALE, h: h * SCALE, nw: w, nh: h, scale: SCALE };
  }

  /* ------------------------------------------------------------------ */
  /* Avion du joueur : chasseur embarqué bimoteur à double poutre (original) */
  /* ------------------------------------------------------------------ */
  function paintPlayer(c, pal) {
    const p = pal || {};
    const out = p.out || '#14242e', cream = p.cream || '#fff4d6', shade = p.shade || '#d5c9a8', white = '#ffffff';
    const blue = p.blue || '#2f7fb5', blueD = p.blueD || '#1c4f78', red = p.red || '#e8483c', yel = p.yel || '#ffc857';
    const can = '#7be3ff', canD = '#12475f', canM = '#2e9cc4', fire = '#ffb24d';

    // Ailes
    const wingRows = [
      [9, 6, 18, 1, cream],
      [10, 4, 20, 1, cream],
      [11, 2, 22, 1, cream],
      [12, 0, 24, 1, cream],
      [13, 2, 22, 1, shade],
      [14, 5, 19, 1, cream],
    ];
    px(c, 8, 8, 9, 1, out);
    px(c, 9, 8, 7, 1, cream);
    for (const [y, x0, x1, inset, col] of wingRows) {
      px(c, x0, y, x1 - x0 + 1, 1, out);
      px(c, x0 + inset, y, x1 - x0 + 1 - 2 * inset, 1, col);
    }
    px(c, 8, 15, 9, 1, out);
    px(c, 9, 15, 7, 1, shade);

    // Bouts d'aile rouges + cocardes
    px(c, 1, 12, 2, 1, red); px(c, 22, 12, 2, 1, red);
    sym(c, 25, 5, 10, 4, 4, white);
    sym(c, 25, 6, 11, 2, 2, blue);
    sym(c, 25, 6, 11, 1, 1, blueD);
    // Petit liseré bleu sur l'aile
    px(c, 10, 9, 5, 1, blue);
    px(c, 7, 13, 2, 1, shade); px(c, 16, 13, 2, 1, shade);

    // Empennage horizontal
    px(c, 3, 19, 19, 4, out);
    px(c, 4, 20, 17, 2, cream);
    sym(c, 25, 3, 20, 3, 2, red);

    // Poutres (dessinées après l'empennage)
    sym(c, 25, 5, 12, 5, 11, out);
    sym(c, 25, 6, 13, 3, 9, cream);
    sym(c, 25, 6, 15, 3, 1, blueD);
    sym(c, 25, 6, 18, 3, 4, red);
    sym(c, 25, 7, 22, 1, 1, fire);
    sym(c, 25, 6, 19, 1, 1, white);

    // Fuselage central
    px(c, 10, 4, 5, 18, out);
    px(c, 11, 4, 3, 2, shade);
    px(c, 11, 6, 3, 4, canD);
    px(c, 11, 6, 1, 2, canM);
    px(c, 12, 6, 1, 3, can);
    px(c, 12, 6, 1, 1, white);
    px(c, 11, 10, 3, 9, cream);
    px(c, 11, 12, 3, 2, blue);
    px(c, 11, 12, 3, 1, '#3e97cf');
    px(c, 11, 16, 3, 1, shade);
    px(c, 11, 19, 3, 3, blue);
    px(c, 11, 20, 3, 1, red);
    px(c, 11, 21, 3, 1, blueD);

    // Moteur avant : casserole jaune + hélice floue
    px(c, 10, 1, 5, 3, out);
    px(c, 11, 1, 3, 2, yel);
    px(c, 12, 1, 1, 1, '#fff0b8');
    px(c, 9, 0, 7, 1, 'rgba(255,255,255,0.28)');
    px(c, 12, 0, 1, 1, yel);
    px(c, 11, 3, 3, 1, '#b9872e');
  }

  /* ------------------------------------------------------------------ */
  /* Chasseur ennemi standard (vert olive)                               */
  /* ------------------------------------------------------------------ */
  function paintScout(c, pal) {
    // Ailes
    px(c, 5, 7, 7, 1, pal.out); px(c, 6, 7, 5, 1, pal.mid);
    px(c, 2, 8, 13, 1, pal.out); px(c, 3, 8, 11, 1, pal.mid);
    px(c, 0, 9, 17, 1, pal.out); px(c, 1, 9, 15, 1, pal.mid);
    px(c, 1, 10, 15, 1, pal.out); px(c, 2, 10, 13, 1, pal.d);
    px(c, 4, 11, 9, 1, pal.out); px(c, 5, 11, 7, 1, pal.mid);
    // Bouts d'aile
    px(c, 0, 9, 2, 1, pal.tip); px(c, 15, 9, 2, 1, pal.tip);
    px(c, 1, 10, 1, 1, pal.tip); px(c, 15, 10, 1, 1, pal.tip);
    // Cocardes
    px(c, 3, 8, 2, 2, pal.red); px(c, 12, 8, 2, 2, pal.red);
    px(c, 3, 8, 1, 1, pal.lite); px(c, 12, 8, 1, 1, pal.lite);
    // Empennage
    px(c, 5, 13, 7, 1, pal.out); px(c, 6, 13, 5, 1, pal.mid);
    px(c, 4, 14, 9, 1, pal.out); px(c, 5, 14, 7, 1, pal.d);
    px(c, 5, 15, 7, 1, pal.out); px(c, 6, 15, 5, 1, pal.mid);
    // Fuselage
    px(c, 6, 2, 5, 14, pal.out);
    px(c, 7, 2, 3, 4, pal.d);
    px(c, 7, 6, 3, 9, pal.mid);
    px(c, 7, 6, 1, 8, pal.lite);
    // Verrière
    px(c, 7, 4, 3, 3, pal.glass); px(c, 8, 4, 1, 2, pal.can);
    // Moyeu + hélice
    px(c, 7, 1, 3, 1, pal.lite); px(c, 8, 1, 1, 1, pal.tip);
    px(c, 6, 1, 1, 1, 'rgba(240,240,220,0.55)'); px(c, 10, 1, 1, 1, 'rgba(240,240,220,0.55)');
    // Queue
    px(c, 7, 16, 3, 1, pal.d);
    // Échappements
    px(c, 6, 14, 1, 1, '#ffb24d'); px(c, 10, 14, 1, 1, '#ffb24d');
  }

  /* Variante "zig" : ailes en flèche avant, teinte turquoise */
  function paintZig(c, pal) {
    // Ailes en flèche avant
    px(c, 4, 8, 9, 1, pal.out); px(c, 5, 8, 7, 1, pal.mid);
    px(c, 1, 9, 15, 1, pal.out); px(c, 2, 9, 13, 1, pal.mid);
    px(c, 0, 10, 17, 1, pal.out); px(c, 1, 10, 15, 1, pal.mid);
    px(c, 2, 11, 13, 1, pal.out); px(c, 3, 11, 11, 1, pal.d);
    px(c, 5, 12, 7, 1, pal.out); px(c, 6, 12, 5, 1, pal.mid);
    // Bouts d'aile
    px(c, 0, 10, 2, 1, pal.tip); px(c, 15, 10, 2, 1, pal.tip);
    // Cocardes
    px(c, 3, 9, 2, 2, pal.red); px(c, 12, 9, 2, 2, pal.red);
    px(c, 3, 9, 1, 1, pal.lite); px(c, 12, 9, 1, 1, pal.lite);
    // Empennage
    px(c, 5, 13, 7, 1, pal.out); px(c, 6, 13, 5, 1, pal.mid);
    px(c, 4, 14, 9, 1, pal.out); px(c, 5, 14, 7, 1, pal.d);
    px(c, 5, 15, 7, 1, pal.out); px(c, 6, 15, 5, 1, pal.mid);
    // Fuselage
    px(c, 6, 2, 5, 14, pal.out);
    px(c, 7, 2, 3, 4, pal.d);
    px(c, 7, 6, 3, 9, pal.mid);
    px(c, 7, 6, 1, 8, pal.lite);
    // Verrière
    px(c, 7, 4, 3, 3, pal.glass); px(c, 8, 4, 1, 2, pal.can);
    // Moyeu + hélice
    px(c, 7, 1, 3, 1, pal.lite); px(c, 8, 1, 1, 1, pal.tip);
    px(c, 6, 1, 1, 1, 'rgba(240,240,220,0.55)'); px(c, 10, 1, 1, 1, 'rgba(240,240,220,0.55)');
    px(c, 7, 16, 3, 1, pal.d);
    px(c, 6, 14, 1, 1, '#ffb24d'); px(c, 10, 14, 1, 1, '#ffb24d');
  }

  /* ------------------------------------------------------------------ */
  /* Appareil de plongée (rouille, ailes fines)                          */
  /* ------------------------------------------------------------------ */
  function paintDiver(c) {
    const out = '#2e1714', d = '#7c2f22', mid = '#c4512f', lite = '#ee8a4a', tip = '#ffe08a';
    const glass = '#ffe9b0', can = '#fffbe8';
    // Ailes
    px(c, 5, 7, 5, 1, out); px(c, 6, 7, 3, 1, mid);
    px(c, 3, 8, 9, 1, out); px(c, 4, 8, 7, 1, mid);
    px(c, 1, 9, 13, 1, out); px(c, 2, 9, 11, 1, mid);
    px(c, 0, 10, 15, 1, out); px(c, 1, 10, 13, 1, lite);
    px(c, 2, 11, 11, 1, out); px(c, 3, 11, 9, 1, d);
    px(c, 5, 12, 5, 1, out); px(c, 6, 12, 3, 1, mid);
    // Bouts d'aile
    px(c, 0, 10, 2, 1, tip); px(c, 13, 10, 2, 1, tip);
    px(c, 1, 9, 1, 1, tip); px(c, 13, 9, 1, 1, tip);
    // Empennage
    px(c, 4, 16, 7, 1, out); px(c, 5, 16, 5, 1, mid);
    px(c, 3, 17, 9, 1, out); px(c, 4, 17, 7, 1, d);
    px(c, 4, 17, 2, 1, tip); px(c, 9, 17, 2, 1, tip);
    // Fuselage
    px(c, 5, 2, 5, 15, out);
    px(c, 6, 2, 3, 14, mid);
    px(c, 6, 2, 3, 2, d);
    px(c, 6, 6, 3, 9, lite);
    px(c, 6, 6, 1, 8, '#ffcf8a');
    px(c, 6, 10, 3, 1, tip);
    // Verrière
    px(c, 6, 5, 3, 3, glass); px(c, 7, 5, 1, 2, can);
    // Nez
    px(c, 6, 1, 3, 1, d); px(c, 7, 0, 1, 1, tip); px(c, 6, 1, 1, 1, tip); px(c, 8, 1, 1, 1, tip);
    // Échappements
    px(c, 5, 14, 1, 1, '#ffb24d'); px(c, 9, 14, 1, 1, '#ffb24d');
  }

  /* ------------------------------------------------------------------ */
  /* As ennemi : bimoteur cramoisi et or                                    */
  /* ------------------------------------------------------------------ */
  function paintAce(c) {
    const W = 21, out = '#211018', d = '#57192a', mid = '#8d2c3d', lite = '#c9565a';
    const gold = '#ffd166', red = '#ff8a5c', glass = '#6b3b2a', can = '#ffe6a8', prop = 'rgba(240,230,210,0.6)';
    // Aile
    px(c, 7, 7, 7, 1, out); px(c, 8, 7, 5, 1, mid);
    px(c, 4, 8, 13, 1, out); px(c, 5, 8, 11, 1, gold);
    px(c, 1, 9, 19, 1, out); px(c, 2, 9, 17, 1, mid);
    px(c, 0, 10, 21, 1, out); px(c, 1, 10, 19, 1, mid);
    px(c, 2, 11, 17, 1, out); px(c, 3, 11, 15, 1, d);
    px(c, 6, 12, 9, 1, out); px(c, 7, 12, 7, 1, d);
    // Bouts d'aile dorés
    px(c, 0, 10, 2, 1, gold); px(c, 19, 10, 2, 1, gold);
    px(c, 1, 9, 1, 1, gold); px(c, 19, 9, 1, 1, gold);
    // Bandes
    px(c, 4, 9, 3, 1, lite); px(c, 14, 9, 3, 1, lite);
    px(c, 7, 10, 2, 1, red); px(c, 12, 10, 2, 1, red);

    // Empennage (derrière les poutres)
    sym(c, W, 2, 16, 5, 3, out);
    sym(c, W, 3, 17, 4, 1, mid);
    sym(c, W, 3, 17, 2, 1, gold);
    sym(c, W, 5, 18, 2, 1, red);

    // Poutres
    sym(c, W, 4, 12, 5, 7, out);
    sym(c, W, 5, 13, 3, 5, mid);
    sym(c, W, 5, 13, 1, 5, lite);
    sym(c, W, 5, 15, 3, 1, gold);
    // Hélices des poutres
    sym(c, W, 5, 11, 3, 1, prop);
    sym(c, W, 6, 11, 1, 1, gold);
    // Échappements
    sym(c, W, 6, 17, 1, 1, '#ffb24d');

    // Fuselage central
    px(c, 8, 2, 5, 16, out);
    px(c, 9, 2, 3, 15, mid);
    px(c, 9, 2, 1, 15, lite);
    px(c, 9, 5, 3, 4, glass);
    px(c, 10, 5, 1, 3, can);
    px(c, 9, 11, 3, 2, d);
    px(c, 9, 11, 3, 1, gold);
    px(c, 9, 16, 3, 2, d);
    // Nez doré + hélice
    px(c, 9, 1, 3, 2, gold);
    px(c, 10, 0, 1, 1, gold);
    px(c, 8, 0, 5, 1, prop);
    px(c, 9, 18, 3, 1, out);
    px(c, 10, 18, 1, 1, gold);
  }

  /* ------------------------------------------------------------------ */
  /* Bombardier lourd (olive, bimoteur)                                     */
  /* ------------------------------------------------------------------ */
  function paintBomber(c) {
    const out = '#1a241b', d = '#384a2c', mid = '#60703b', lite = '#8b9a55';
    const tip = '#ffd166', red = '#e2553a', glass = '#8fdcf0', glassD = '#28606e', metal = '#8a8f86';
    const prop = 'rgba(235,240,225,0.5)', fire = '#ffb24d', white = '#fff4d6', cream = '#f7efd2';

    // Ailes
    px(c, 11, 7, 7, 1, out); px(c, 12, 7, 5, 1, mid);
    px(c, 7, 8, 15, 1, out); px(c, 8, 8, 13, 1, mid);
    px(c, 4, 9, 21, 1, out); px(c, 5, 9, 19, 1, mid);
    px(c, 2, 10, 25, 1, out); px(c, 3, 10, 23, 1, mid);
    px(c, 0, 11, 29, 1, out); px(c, 1, 11, 27, 1, mid);
    px(c, 1, 12, 27, 1, out); px(c, 2, 12, 25, 1, d);
    px(c, 3, 13, 23, 1, out); px(c, 4, 13, 21, 1, d);
    px(c, 7, 14, 15, 1, out); px(c, 8, 14, 13, 1, mid);
    px(c, 11, 15, 7, 1, out); px(c, 12, 15, 5, 1, d);
    // Bouts d'aile
    px(c, 0, 11, 2, 1, tip); px(c, 27, 11, 2, 1, tip);
    px(c, 1, 10, 1, 1, tip); px(c, 27, 10, 1, 1, tip);
    // Cocardes
    px(c, 5, 10, 3, 2, red); px(c, 21, 10, 3, 2, red);
    px(c, 5, 10, 1, 1, white); px(c, 21, 10, 1, 1, white);
    px(c, 7, 11, 1, 1, d); px(c, 21, 11, 1, 1, d);
    // Lignes claires
    px(c, 4, 9, 3, 1, lite); px(c, 22, 9, 3, 1, lite);

    // Empennage
    px(c, 7, 19, 15, 3, out);
    px(c, 8, 20, 13, 1, mid);
    px(c, 8, 19, 2, 1, tip); px(c, 19, 19, 2, 1, tip);
    px(c, 9, 21, 3, 1, red); px(c, 17, 21, 3, 1, red);
    px(c, 13, 20, 3, 1, lite);

    // Nacelles moteur (gauche puis droite)
    for (const x of [6, 18]) {
      px(c, x, 7, 5, 10, out);
      px(c, x + 1, 8, 3, 8, mid);
      px(c, x + 1, 8, 1, 8, lite);
      px(c, x, 11, 5, 1, d);
      px(c, x - 1, 6, 7, 1, out);
      px(c, x, 6, 5, 1, metal);
      px(c, x - 2, 5, 9, 1, prop);
      px(c, x + 1, 5, 3, 1, out);
      px(c, x + 2, 5, 1, 1, tip);
      px(c, x + 1, 15, 3, 1, out);
      px(c, x + 2, 15, 1, 1, fire);
    }

    // Fuselage
    px(c, 12, 2, 5, 21, out);
    px(c, 13, 2, 3, 4, glass);
    px(c, 14, 2, 1, 3, cream);
    px(c, 13, 5, 3, 1, glassD);
    px(c, 13, 6, 3, 15, mid);
    px(c, 13, 6, 1, 15, lite);
    px(c, 13, 10, 3, 1, d);
    px(c, 13, 14, 3, 1, d);
    px(c, 13, 18, 3, 2, d);
    px(c, 14, 18, 1, 1, tip); // mitrailleur de queue
    px(c, 13, 21, 3, 2, d);
    px(c, 14, 22, 1, 1, red);
    px(c, 14, 0, 1, 1, tip);
  }

  P.buildSprites = function buildSprites() {
    const defs = {
      player: [25, 24, paintPlayer],
      // J2 : même appareil, livrée bleu glacé / vert / or pour le distinguer immédiatement
      player2: [25, 24, (c) => paintPlayer(c, {
        out: '#0f2433', cream: '#dff3ff', shade: '#a6c8dd',
        blue: '#1f9d7a', blueD: '#126350', red: '#ffb703', yel: '#ffe066',
      })],
      scout: [17, 17, (c) => paintScout(c, {
        out: '#1b2a1b', d: '#3f5a30', mid: '#65843c', lite: '#9db25c', tip: '#ffb84d',
        red: '#e04a38', glass: '#31545c', can: '#b8eeff',
      })],
      zig: [17, 17, (c) => paintZig(c, {
        out: '#0d2620', d: '#1f5a4c', mid: '#2f8272', lite: '#6cc2aa', tip: '#ffd166',
        red: '#ff6a5a', glass: '#1f4a54', can: '#c5f6ff',
      })],
      diver: [15, 19, paintDiver],
      ace: [21, 19, paintAce],
      bomber: [29, 23, paintBomber],
    };
    const out = {};
    for (const key of Object.keys(defs)) {
      const [w, h, fn] = defs[key];
      const native = makeCanvas(w, h);
      fn(native.getContext('2d'));
      out[key] = pack(native, w, h);
    }
    return out;
  };
})(window.PAC = window.PAC || {});
