/* 1942 · Ailes du Pacifique — stages.js
 * Données de jeu : difficultés, types d'ennemis, 4 missions, vagues et boss.
 * Les vagues sont décrites par des groupes compacts, transformés en événements de spawn.
 */
(function (P) {
  'use strict';

  const W = 480;

  P.DIFFICULTIES = {
    cadet: {
      id: 'cadet', label: 'CADET', desc: 'Plus indulgent', color: '#59d6b0',
      lives: 4, bombs: 3, loops: 4,
      bulletMul: 0.84, bossHpMul: 0.78, enemyHpMul: 0.85, fireMul: 1.18, scoreMul: 0.75,
      dropGap: 9, dropStart: 5,
    },
    pilote: {
      id: 'pilote', label: 'PILOTE', desc: 'L’expérience classique', color: '#ffc857',
      lives: 3, bombs: 2, loops: 3,
      bulletMul: 1, bossHpMul: 1, enemyHpMul: 1, fireMul: 1, scoreMul: 1,
      dropGap: 12, dropStart: 8,
    },
    as: {
      id: 'as', label: 'AS', desc: 'Pour les virtuoses', color: '#ff6b4a',
      lives: 2, bombs: 2, loops: 2,
      bulletMul: 1.13, bossHpMul: 1.28, enemyHpMul: 1.2, fireMul: 0.88, scoreMul: 1.35,
      dropGap: 15, dropStart: 10,
    },
  };
  P.DIFF_ORDER = ['cadet', 'pilote', 'as'];

  P.ENEMY_TYPES = {
    scout: {
      sprite: 'scout', hp: 2, r: 13, score: 100, vy: 120,
      fireEvery: 0, fireDelay: 0, firePattern: 'aimed', bulletSpeed: 145,
    },
    zig: {
      sprite: 'zig', hp: 2, r: 13, score: 150, move: 'sine', vy: 110, amp: 60, freq: 2.8, phaseStep: 0,
      fireEvery: 0, fireDelay: 0, firePattern: 'aimed', bulletSpeed: 148,
    },
    diver: {
      sprite: 'diver', hp: 1, r: 12, score: 120, vy: 45,
      fireEvery: 0, fireDelay: 0, firePattern: 'aimed', bulletSpeed: 150,
    },
    ace: {
      sprite: 'ace', hp: 6, r: 16, score: 400, move: 'hover',
      targetY: 136, hold: 7, strafeAmp: 64, strafeFreq: 1.25, enterSpeed: 132, exitSpeed: 90,
      fireEvery: 1.2, fireDelay: 1.0, firePattern: 'aimed3', bulletSpeed: 152,
    },
    bomber: {
      sprite: 'bomber', hp: 14, r: 23, score: 700, move: 'hover',
      targetY: 128, hold: 8, strafeAmp: 34, strafeFreq: 0.9, enterSpeed: 108, exitSpeed: 70,
      fireEvery: 1.5, fireDelay: 1.1, firePattern: 'fan5', bulletSpeed: 128,
    },
  };

  P.BOSSES = {
    forteresse: { name: 'FORTERESSE AÉRIENNE', hp: 1050, r: 64, tyMul: 0.20, amp: 84, freq: 0.55 },
    faucon: { name: 'LE FAUCON ROUGE', hp: 1320, r: 58, tyMul: 0.20, amp: 102, freq: 0.72 },
    croiseur: { name: 'CROISEUR DES NUAGES', hp: 1680, r: 68, tyMul: 0.20, amp: 96, freq: 0.48 },
    shogun: { name: 'LE SHOGUN DES NUAGES', hp: 2300, r: 68, tyMul: 0.20, amp: 92, freq: 0.52 },
  };

  /* ------------------------------------------------------------------ */
  /* Missions                                                             */
  /* ------------------------------------------------------------------ */
  const STAGES = [
    {
      id: 'corail', num: 1, name: 'MER DE CORAIL', sub: 'Aube sur l’atoll',
      theme: 'coral', music: 'm0', speed: 58, boss: 'forteresse', bossAt: 54.0,
      waves: [
        { at: 0.8, groups: [
          { type: 'scout', n: 7, gap: 0.17, x: 120, dx: 40, vy: 112 },
          { type: 'scout', n: 5, gap: 0.18, x: 330, dx: -34, vy: 120, delay: 2.4 },
          { type: 'scout', n: 3, gap: 0.3, x: 210, dx: 30, vy: 105, delay: 4.6, drop: 'P', dropAt: 1 },
        ] },
        { at: 8.0, groups: [
          { type: 'diver', n: 5, gap: 0.22, x: -30, y: 120, dy: 30, vx: 255, vy: 45 },
          { type: 'diver', n: 5, gap: 0.22, x: 510, y: 120, dy: 30, vx: -255, vy: 45, delay: 0.35 },
          { type: 'zig', n: 5, gap: 0.26, x: 140, dx: 50, vy: 104, amp: 30, freq: 3.0, delay: 2.6,
            fireEvery: 2.3, fireDelay: 1.5, firePattern: 'aimed', drop: 'P', dropAt: 2 },
        ] },
        { at: 15.0, groups: [
          { type: 'bomber', n: 2, gap: 1.1, x: 160, dx: 130, y: -40, targetY: 130, hold: 8,
            strafeAmp: 32, strafeFreq: 0.9, fireEvery: 1.55, fireDelay: 1.1, firePattern: 'fan5', bulletSpeed: 125, drop: 'A', dropAt: 0 },
          { type: 'scout', n: 6, gap: 0.18, x: 105, dx: 54, vy: 125, delay: 1.8, fireEvery: 2.6, fireDelay: 1.6, firePattern: 'aimed' },
          { type: 'diver', n: 3, gap: 0.25, x: 20, y: -20, dx: 20, dy: -6, vx: 60, vy: 215, delay: 4.0 },
          { type: 'diver', n: 3, gap: 0.25, x: 460, y: -20, dx: -20, dy: -6, vx: -60, vy: 215, delay: 4.35 },
        ] },
        { at: 22.5, groups: [
          { type: 'ace', n: 2, gap: 0.6, x: 145, dx: 160, y: -34, targetY: 138, hold: 7, strafeAmp: 58, strafeFreq: 1.25,
            fireEvery: 1.2, fireDelay: 1.0, firePattern: 'aimed3', bulletSpeed: 150, delay: 0.2, drop: 'P', dropAt: 0 },
          { type: 'zig', n: 4, gap: 0.28, x: 70, dx: 40, vy: 108, amp: 46, freq: 2.8, delay: 2.6,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'zig', n: 4, gap: 0.28, x: 410, dx: -40, vy: 108, amp: 46, freq: 2.8, delay: 3.2,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
        ] },
        { at: 30.0, groups: [
          { type: 'zig', n: 8, gap: 0.24, x: 240, dx: 0, vy: 112, amp: 92, freq: 3.1, phase: 0, phaseStep: -0.7, delay: 0,
            fireEvery: 2.4, fireDelay: 1.7, firePattern: 'aimed' },
          { type: 'diver', n: 4, gap: 0.2, x: -30, y: 150, dy: 28, vx: 265, vy: 40, delay: 2.2 },
          { type: 'diver', n: 4, gap: 0.2, x: 510, y: 150, dy: 28, vx: -265, vy: 40, delay: 2.5 },
          { type: 'bomber', n: 1, x: 225, y: -40, targetY: 150, hold: 6, strafeAmp: 60, strafeFreq: 0.8,
            fireEvery: 1.7, fireDelay: 1.3, firePattern: 'fan5', bulletSpeed: 128, delay: 3.4, drop: 'L' },
        ] },
        { at: 38.5, groups: [
          { type: 'scout', n: 8, gap: 0.16, x: 150, dx: 26, vy: 128, fireEvery: 2.4, fireDelay: 1.5, firePattern: 'aimed' },
          { type: 'diver', n: 5, gap: 0.2, x: -30, y: 105, dy: 30, vx: 270, vy: 45, delay: 1.8 },
          { type: 'diver', n: 5, gap: 0.2, x: 510, y: 105, dy: 30, vx: -270, vy: 45, delay: 2.1 },
          { type: 'ace', n: 1, x: 225, y: -34, targetY: 122, hold: 5.5, strafeAmp: 74, strafeFreq: 1.35,
            fireEvery: 1.15, fireDelay: 1.0, firePattern: 'aimed3', delay: 4.0, drop: 'P' },
        ] },
        { at: 45.5, groups: [
          { type: 'zig', n: 5, gap: 0.22, x: 100, dx: 58, vy: 110, amp: 38, freq: 3.0, fireEvery: 2.0, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'scout', n: 6, gap: 0.17, x: 125, dx: 46, vy: 130, delay: 1.6, fireEvery: 2.3, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'bomber', n: 1, x: 216, y: -40, targetY: 135, hold: 6, strafeAmp: 56, strafeFreq: 0.9,
            fireEvery: 1.6, fireDelay: 1.2, firePattern: 'fan5', delay: 3.2, drop: 'B' },
        ] },
      ],
    },

    {
      id: 'salomon', num: 2, name: 'ÎLES SALOMON', sub: 'Crépuscule sanglant',
      theme: 'sunset', music: 'm1', speed: 64, boss: 'faucon', bossAt: 55.0,
      waves: [
        { at: 0.8, groups: [
          { type: 'zig', n: 7, gap: 0.16, x: 126, dx: 38, vy: 118, amp: 26, freq: 2.6 },
          { type: 'scout', n: 4, gap: 0.22, x: 360, dx: -40, vy: 130, delay: 2.2, fireEvery: 2.4, fireDelay: 1.6, firePattern: 'aimed' },
          { type: 'zig', n: 3, gap: 0.26, x: 180, dx: 45, vy: 112, amp: 30, freq: 2.4, delay: 4.2, drop: 'P', dropAt: 1 },
        ] },
        { at: 7.6, groups: [
          { type: 'diver', n: 6, gap: 0.18, x: 40, dx: 24, y: -24, vx: 48, vy: 225 },
          { type: 'diver', n: 6, gap: 0.18, x: 440, dx: -24, y: -24, vx: -48, vy: 225, delay: 0.2 },
          { type: 'ace', n: 1, x: 225, y: -34, targetY: 128, hold: 6, strafeAmp: 70, strafeFreq: 1.4,
            fireEvery: 1.15, fireDelay: 1.0, firePattern: 'aimed3', delay: 2.6, drop: 'P' },
        ] },
        { at: 15.0, groups: [
          { type: 'bomber', n: 2, gap: 1.0, x: 150, dx: 150, y: -40, targetY: 126, hold: 8, strafeAmp: 36, strafeFreq: 1.0,
            fireEvery: 1.45, fireDelay: 1.0, firePattern: 'fan5', bulletSpeed: 135, drop: 'A', dropAt: 0 },
          { type: 'zig', n: 7, gap: 0.22, x: 240, dx: 0, vy: 118, amp: 86, freq: 3.3, phaseStep: -0.62, delay: 2.0,
            fireEvery: 2.2, fireDelay: 1.5, firePattern: 'aimed' },
          { type: 'diver', n: 3, gap: 0.25, x: -30, y: 140, dy: 26, vx: 280, vy: 35, delay: 4.8, drop: 'L', dropAt: 1 },
        ] },
        { at: 22.5, groups: [
          { type: 'ace', n: 2, gap: 0.5, x: 150, dx: 140, y: -34, targetY: 134, hold: 7, strafeAmp: 62, strafeFreq: 1.35,
            fireEvery: 1.1, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 158, drop: 'P', dropAt: 1 },
          { type: 'diver', n: 4, gap: 0.18, x: -30, y: 90, dy: 32, vx: 270, vy: 45, delay: 2.5 },
          { type: 'diver', n: 4, gap: 0.18, x: 510, y: 90, dy: 32, vx: -270, vy: 45, delay: 2.7 },
          { type: 'zig', n: 5, gap: 0.2, x: 110, dx: 65, vy: 120, amp: 30, freq: 2.8, delay: 4.5,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
        ] },
        { at: 30.5, groups: [
          { type: 'zig', n: 8, gap: 0.2, x: 240, dx: 0, vy: 118, amp: 96, freq: 3.4, phaseStep: -0.65, delay: 0,
            fireEvery: 2.3, fireDelay: 1.5, firePattern: 'aimed' },
          { type: 'bomber', n: 1, x: 213, y: -40, targetY: 142, hold: 6, strafeAmp: 66, strafeFreq: 1.0,
            fireEvery: 1.5, fireDelay: 1.1, firePattern: 'fan5', bulletSpeed: 135, delay: 3.0, drop: 'B' },
          { type: 'diver', n: 4, gap: 0.18, x: 40, dx: 18, y: -24, vx: 40, vy: 235, delay: 5.0 },
          { type: 'diver', n: 4, gap: 0.18, x: 422, dx: 18, y: -24, vx: 40, vy: 235, delay: 5.25 },
        ] },
        { at: 38.5, groups: [
          { type: 'scout', n: 6, gap: 0.16, x: 110, dx: 52, vy: 128, delay: 0, fireEvery: 2.2, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'scout', n: 6, gap: 0.16, x: 370, dx: -52, vy: 128, delay: 1.6, fireEvery: 2.2, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'ace', n: 2, gap: 0.5, x: 150, dx: 140, y: -34, targetY: 140, hold: 6.5, strafeAmp: 60, strafeFreq: 1.4,
            fireEvery: 1.05, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 160, delay: 2.6, drop: 'P', dropAt: 0 },
        ] },
        { at: 45.5, groups: [
          { type: 'zig', n: 6, gap: 0.2, x: 100, dx: 56, vy: 120, amp: 34, freq: 2.9, fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed', drop: 'L', dropAt: 3 },
          { type: 'scout', n: 6, gap: 0.17, x: 336, dx: -42, vy: 132, delay: 1.2, fireEvery: 2.2, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'diver', n: 4, gap: 0.18, x: -30, y: 120, dy: 28, vx: 280, vy: 42, delay: 2.6 },
          { type: 'diver', n: 4, gap: 0.18, x: 510, y: 120, dy: 28, vx: -280, vy: 42, delay: 2.9 },
          { type: 'ace', n: 1, x: 225, y: -34, targetY: 132, hold: 5.5, strafeAmp: 74, strafeFreq: 1.45,
            fireEvery: 1.05, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 160, delay: 4.4, drop: 'P' },
        ] },
      ],
    },

    {
      id: 'philippines', num: 3, name: 'MER DES PHILIPPINES', sub: 'La tempête se lève',
      theme: 'storm', music: 'm2', speed: 70, boss: 'croiseur', bossAt: 56.0,
      waves: [
        { at: 0.8, groups: [
          { type: 'scout', n: 5, gap: 0.14, x: 160, dx: 40, vy: 124, fireEvery: 2.5, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'zig', n: 6, gap: 0.2, x: 150, dx: 36, vy: 122, amp: 26, freq: 3.0, delay: 1.8,
            fireEvery: 2.2, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'diver', n: 3, gap: 0.22, x: -30, y: 150, dy: 28, vx: 285, vy: 35, delay: 4.2, drop: 'P', dropAt: 1 },
        ] },
        { at: 7.6, groups: [
          { type: 'diver', n: 5, gap: 0.18, x: -30, y: 105, dy: 30, vx: 270, vy: 42 },
          { type: 'diver', n: 5, gap: 0.18, x: 510, y: 105, dy: 30, vx: -270, vy: 42, delay: 0.25 },
          { type: 'zig', n: 6, gap: 0.2, x: 90, dx: 52, vy: 120, amp: 34, freq: 3.0, delay: 1.8,
            fireEvery: 2.1, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'ace', n: 1, x: 225, y: -34, targetY: 130, hold: 6, strafeAmp: 80, strafeFreq: 1.5,
            fireEvery: 1.1, fireDelay: 0.95, firePattern: 'aimed3', bulletSpeed: 155, delay: 4.0, drop: 'P' },
        ] },
        { at: 15.0, groups: [
          { type: 'bomber', n: 2, gap: 1.1, x: 140, dx: 160, y: -40, targetY: 128, hold: 8.5, strafeAmp: 38, strafeFreq: 1.05,
            fireEvery: 1.4, fireDelay: 0.95, firePattern: 'fan5', bulletSpeed: 140, drop: 'A', dropAt: 0 },
          { type: 'zig', n: 7, gap: 0.2, x: 240, dx: 0, vy: 122, amp: 88, freq: 3.3, phaseStep: -0.6, delay: 2.2,
            fireEvery: 2.2, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'diver', n: 4, gap: 0.2, x: 40, dx: 16, y: -24, vx: 40, vy: 232, delay: 4.4 },
          { type: 'diver', n: 4, gap: 0.2, x: 424, dx: 16, y: -24, vx: 40, vy: 232, delay: 4.6 },
        ] },
        { at: 22.8, groups: [
          { type: 'ace', n: 2, gap: 0.5, x: 145, dx: 160, y: -34, targetY: 135, hold: 7.5, strafeAmp: 66, strafeFreq: 1.4,
            fireEvery: 1.05, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 162, drop: 'P', dropAt: 0 },
          { type: 'diver', n: 5, gap: 0.17, x: -30, y: 100, dy: 28, vx: 275, vy: 40, delay: 2.2 },
          { type: 'diver', n: 5, gap: 0.17, x: 510, y: 100, dy: 28, vx: -275, vy: 40, delay: 2.45 },
          { type: 'zig', n: 4, gap: 0.22, x: 80, dx: 40, vy: 116, amp: 58, freq: 3.0, delay: 4.2,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'zig', n: 4, gap: 0.22, x: 400, dx: -40, vy: 116, amp: 58, freq: 3.0, delay: 4.4,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
        ] },
        { at: 31.0, groups: [
          { type: 'zig', n: 9, gap: 0.19, x: 240, dx: 0, vy: 122, amp: 100, freq: 3.5, phaseStep: -0.58, delay: 0,
            fireEvery: 2.2, fireDelay: 1.5, firePattern: 'aimed' },
          { type: 'bomber', n: 2, gap: 1.0, x: 150, dx: 150, y: -40, targetY: 140, hold: 7, strafeAmp: 36, strafeFreq: 1.0,
            fireEvery: 1.35, fireDelay: 1.0, firePattern: 'fan5', bulletSpeed: 140, delay: 3.0, drop: 'B', dropAt: 0 },
          { type: 'diver', n: 5, gap: 0.18, x: -30, y: 130, dy: 28, vx: 280, vy: 42, delay: 5.2 },
          { type: 'diver', n: 5, gap: 0.18, x: 510, y: 130, dy: 28, vx: -280, vy: 42, delay: 5.45 },
        ] },
        { at: 39.2, groups: [
          { type: 'scout', n: 7, gap: 0.15, x: 120, dx: 40, vy: 132, fireEvery: 2.1, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'scout', n: 6, gap: 0.16, x: 360, dx: -42, vy: 132, delay: 1.4, fireEvery: 2.1, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'ace', n: 2, gap: 0.5, x: 150, dx: 140, y: -34, targetY: 134, hold: 6.5, strafeAmp: 64, strafeFreq: 1.45,
            fireEvery: 1.0, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 164, delay: 2.6, drop: 'L', dropAt: 0 },
          { type: 'diver', n: 4, gap: 0.17, x: -30, y: 120, dy: 28, vx: 280, vy: 42, delay: 4.6 },
          { type: 'diver', n: 4, gap: 0.17, x: 510, y: 120, dy: 28, vx: -280, vy: 42, delay: 4.8 },
        ] },
        { at: 46.8, groups: [
          { type: 'zig', n: 6, gap: 0.18, x: 110, dx: 52, vy: 124, amp: 36, freq: 3.0, fireEvery: 1.9, fireDelay: 1.1, firePattern: 'aimed', drop: 'L', dropAt: 3 },
          { type: 'diver', n: 5, gap: 0.16, x: -30, y: 110, dy: 24, vx: 290, vy: 45, delay: 1.2 },
          { type: 'diver', n: 5, gap: 0.16, x: 510, y: 110, dy: 24, vx: -290, vy: 45, delay: 1.45 },
          { type: 'bomber', n: 2, gap: 1.0, x: 150, dx: 150, y: -40, targetY: 132, hold: 6, strafeAmp: 36, strafeFreq: 1.0,
            fireEvery: 1.35, fireDelay: 1.0, firePattern: 'fan5', bulletSpeed: 140, delay: 3.0, drop: 'B', dropAt: 0 },
          { type: 'ace', n: 1, x: 225, y: -34, targetY: 128, hold: 5, strafeAmp: 76, strafeFreq: 1.5,
            fireEvery: 1.0, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 165, delay: 5.2, drop: 'P' },
        ] },
      ],
    },

    {
      id: 'rabaul', num: 4, name: 'FORTERESSE DE RABAUL', sub: 'Nuit sur le bastion',
      theme: 'night', music: 'm3', speed: 76, boss: 'shogun', bossAt: 58.5,
      waves: [
        { at: 0.8, groups: [
          { type: 'scout', n: 8, gap: 0.14, x: 130, dx: 32, vy: 130, fireEvery: 2.3, fireDelay: 1.3, firePattern: 'aimed' },
          { type: 'zig', n: 6, gap: 0.2, x: 120, dx: 48, vy: 124, amp: 34, freq: 3.1, delay: 1.8,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'diver', n: 3, gap: 0.22, x: -30, y: 160, dy: 26, vx: 290, vy: 35, delay: 4.0, drop: 'P', dropAt: 1 },
        ] },
        { at: 7.4, groups: [
          { type: 'diver', n: 5, gap: 0.16, x: -30, y: 100, dy: 30, vx: 285, vy: 42 },
          { type: 'diver', n: 5, gap: 0.16, x: 510, y: 100, dy: 30, vx: -285, vy: 42, delay: 0.25 },
          { type: 'zig', n: 6, gap: 0.2, x: 150, dx: 40, vy: 122, amp: 36, freq: 3.1, delay: 1.8,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'ace', n: 2, gap: 0.45, x: 145, dx: 160, y: -34, targetY: 132, hold: 7, strafeAmp: 64, strafeFreq: 1.4,
            fireEvery: 1.0, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 165, delay: 4.0, drop: 'P', dropAt: 0 },
        ] },
        { at: 15.0, groups: [
          { type: 'bomber', n: 2, gap: 1.0, x: 140, dx: 165, y: -40, targetY: 126, hold: 8.5, strafeAmp: 36, strafeFreq: 1.05,
            fireEvery: 1.3, fireDelay: 0.9, firePattern: 'fan5', bulletSpeed: 145, drop: 'A', dropAt: 0 },
          { type: 'zig', n: 8, gap: 0.19, x: 240, dx: 0, vy: 122, amp: 90, freq: 3.4, phaseStep: -0.6, delay: 2.0,
            fireEvery: 2.1, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'diver', n: 4, gap: 0.18, x: 40, dx: 16, y: -24, vx: 40, vy: 238, delay: 4.5 },
          { type: 'diver', n: 4, gap: 0.18, x: 424, dx: 16, y: -24, vx: 40, vy: 238, delay: 4.7 },
        ] },
        { at: 22.8, groups: [
          { type: 'ace', n: 2, gap: 0.5, x: 145, dx: 160, y: -34, targetY: 136, hold: 8, strafeAmp: 70, strafeFreq: 1.45,
            fireEvery: 1.0, fireDelay: 0.9, firePattern: 'aimed3', bulletSpeed: 166, drop: 'P', dropAt: 1 },
          { type: 'diver', n: 5, gap: 0.16, x: -30, y: 105, dy: 28, vx: 280, vy: 42, delay: 2.4 },
          { type: 'diver', n: 5, gap: 0.16, x: 510, y: 105, dy: 28, vx: -280, vy: 42, delay: 2.65 },
          { type: 'zig', n: 4, gap: 0.2, x: 75, dx: 42, vy: 118, amp: 56, freq: 3.0, delay: 4.0,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'zig', n: 4, gap: 0.2, x: 405, dx: -42, vy: 118, amp: 56, freq: 3.0, delay: 4.2,
            fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
        ] },
        { at: 31.0, groups: [
          { type: 'zig', n: 7, gap: 0.18, x: 240, dx: 0, vy: 122, amp: 100, freq: 3.5, phaseStep: -0.58,
            fireEvery: 2.1, fireDelay: 1.4, firePattern: 'aimed' },
          { type: 'zig', n: 5, gap: 0.22, x: 240, dx: 0, vy: 118, amp: 70, freq: 4.1, phaseStep: -0.5, delay: 2.6,
            fireEvery: 2.2, fireDelay: 1.2, firePattern: 'aimed', drop: 'L', dropAt: 2 },
          { type: 'bomber', n: 2, gap: 1.0, x: 160, dx: 110, y: -40, targetY: 138, hold: 6.5, strafeAmp: 38, strafeFreq: 1.0,
            fireEvery: 1.3, fireDelay: 0.95, firePattern: 'fan5', bulletSpeed: 145, delay: 4.4, drop: 'B', dropAt: 0 },
        ] },
        { at: 39.2, groups: [
          { type: 'scout', n: 7, gap: 0.15, x: 130, dx: 36, vy: 134, fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
          { type: 'zig', n: 6, gap: 0.18, x: 336, dx: -42, vy: 124, amp: 28, freq: 3.0, delay: 1.3,
            fireEvery: 1.9, fireDelay: 1.1, firePattern: 'aimed' },
          { type: 'diver', n: 5, gap: 0.15, x: -30, y: 100, dy: 28, vx: 285, vy: 42, delay: 2.8 },
          { type: 'diver', n: 5, gap: 0.15, x: 510, y: 100, dy: 28, vx: -285, vy: 42, delay: 3.05 },
          { type: 'ace', n: 2, gap: 0.5, x: 148, dx: 150, y: -34, targetY: 134, hold: 6.5, strafeAmp: 66, strafeFreq: 1.5,
            fireEvery: 0.95, fireDelay: 0.85, firePattern: 'aimed3', bulletSpeed: 168, delay: 4.6, drop: 'P', dropAt: 0 },
        ] },
        { at: 46.8, groups: [
          { type: 'zig', n: 6, gap: 0.18, x: 100, dx: 56, vy: 124, amp: 34, freq: 3.0, fireEvery: 1.9, fireDelay: 1.1, firePattern: 'aimed', drop: 'L', dropAt: 3 },
          { type: 'diver', n: 5, gap: 0.15, x: -30, y: 110, dy: 24, vx: 290, vy: 45, delay: 1.0 },
          { type: 'diver', n: 5, gap: 0.15, x: 510, y: 110, dy: 24, vx: -290, vy: 45, delay: 1.25 },
          { type: 'bomber', n: 2, gap: 1.0, x: 150, dx: 150, y: -40, targetY: 130, hold: 6, strafeAmp: 40, strafeFreq: 1.0,
            fireEvery: 1.25, fireDelay: 0.95, firePattern: 'fan5', bulletSpeed: 150, delay: 2.6, drop: 'B', dropAt: 0 },
          { type: 'ace', n: 2, gap: 0.48, x: 150, dx: 140, y: -34, targetY: 136, hold: 5.5, strafeAmp: 62, strafeFreq: 1.5,
            fireEvery: 0.95, fireDelay: 0.85, firePattern: 'aimed3', bulletSpeed: 168, delay: 4.8, drop: 'P', dropAt: 1 },
          { type: 'scout', n: 5, gap: 0.15, x: 140, dx: 45, vy: 134, delay: 5.6, fireEvery: 2.0, fireDelay: 1.2, firePattern: 'aimed' },
        ] },
      ],
    },
  ];

  P.STAGES = STAGES;

  /**
   * Transforme les groupes de vagues d'une mission en une liste triée d'événements de spawn.
   * Chaque événement contient la position et les paramètres du groupe, plus la cible de bonus éventuelle.
   */
  P.buildSpawnEvents = function buildSpawnEvents(stage) {
    const events = [];
    for (const wave of stage.waves) {
      for (const g of wave.groups) {
        const n = g.n === undefined ? 1 : g.n;
        let dropIdx = -1;
        if (g.drop) {
          if (g.dropAt === undefined) dropIdx = 0;
          else if (g.dropAt < 0) dropIdx = n + g.dropAt;
          else dropIdx = g.dropAt;
          dropIdx = Math.max(0, Math.min(n - 1, dropIdx));
        }
        for (let i = 0; i < n; i++) {
          const t = wave.at + (g.delay || 0) + i * (g.gap || 0);
          const base = {
            t, g, type: g.type, i, pair: 0,
            x: (g.x === undefined ? W / 2 : g.x) + i * (g.dx || 0),
            y: (g.y === undefined ? -30 : g.y) + i * (g.dy || 0),
            drop: i === dropIdx ? g.drop : null,
          };
          events.push(base);
          if (g.mirror) {
            events.push(Object.assign({}, base, {
              pair: 1, t: t + (g.mirrorDelay || 0), x: W - base.x,
              drop: (g.dropBoth && i === dropIdx) ? g.drop : null,
            }));
          }
        }
      }
    }
    events.sort((a, b) => a.t - b.t);
    return events;
  };

  /* Réplique des ailes pour un éventuel mode deux joueurs ou des tests : centroïde d'un événement. */
  P.stageDurationEstimate = function (stage) { return Math.round(stage.bossAt + 26); };
})(window.PAC = window.PAC || {});
