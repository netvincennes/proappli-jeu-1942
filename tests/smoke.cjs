/* 1942 · Ailes du Pacifique — test de fumée (Playwright + Chromium)
 *
 * Prérequis : Playwright installé (npm i -D playwright && npx playwright install chromium)
 * Lancement  : node tests/smoke.cjs
 * Variables  : CHROME_PATH=/usr/bin/chromium (optionnel), HEADED=1 pour voir le navigateur.
 */
'use strict';

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  console.error('Playwright est requis pour ce test : npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const path = require('path');
const PAGE_URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const CHROME = process.env.CHROME_PATH || '/usr/bin/chromium';

let passed = 0;
function check(cond, label, extra) {
  if (cond) { passed++; console.log('  ok   ' + label); }
  else { console.error('  FAIL ' + label + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); process.exitCode = 1; }
}

async function launchBrowser() {
  const opts = { headless: process.env.HEADED ? false : true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] };
  try { return await chromium.launch(Object.assign({ executablePath: CHROME }, opts)); }
  catch (e) { return await chromium.launch(opts); }
}

(async () => {
  const browser = await launchBrowser();

  /* ----------------------------- Desktop ----------------------------- */
  console.log('Desktop 1280×960');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 960 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(PAGE_URL);
  await page.waitForTimeout(500);
  let s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'title' && s.H === 720, 'écran-titre affiché (H = 720)', s);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
  s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'playing' && s.phase === 'intro' && s.stage === 0 && s.lives === 3, 'démarrage clavier (Pilote, 3 vies)', s);
  check(await page.evaluate(() => PAC.audio.ctx && PAC.audio.ctx.state) === 'running', 'contexte audio démarré après Entrée');

  await page.evaluate(() => PAC.dev.skipIntro());
  await page.waitForTimeout(120);
  const p0 = (await page.evaluate(() => PAC.dev.snapshot())).player;
  await page.keyboard.down('KeyZ'); await page.waitForTimeout(220); await page.keyboard.up('KeyZ');
  await page.keyboard.down('KeyQ'); await page.waitForTimeout(220); await page.keyboard.up('KeyQ');
  const p1 = (await page.evaluate(() => PAC.dev.snapshot())).player;
  check(p1.y < p0.y - 30 && p1.x < p0.x - 30, 'déplacement ZQSD (haut + gauche)', { p0, p1 });

  await page.keyboard.down('Space'); await page.waitForTimeout(450);
  s = await page.evaluate(() => PAC.dev.snapshot());
  await page.keyboard.up('Space');
  check(s.pBullets > 4, 'tir maintenu avec Espace', s.pBullets);

  await page.waitForFunction(() => PAC.dev.snapshot().player.invuln <= 0, null, { timeout: 15000 });
  await page.keyboard.press('KeyX'); await page.waitForTimeout(120);
  s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.loops === 2 && s.player.loopT > 0 && s.stats.loops === 1, 'boucle (X) : consomme une boucle et rend invincible', { loops: s.loops, loopT: s.player.loopT, stats: s.stats });
  await page.keyboard.press('KeyB'); await page.waitForTimeout(120);
  s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.bombs === 1 && s.stats.bombs === 1, 'bombe (B) : consomme une bombe', { bombs: s.bombs, stats: s.stats });

  // Bonus
  await page.evaluate(() => { PAC.dev.setGod(true); for (const t of ['A', 'A', 'P', 'B', 'L', 'M', '1UP']) PAC.dev.spawnPowerup(t); });
  s = await page.evaluate(() => PAC.dev.simulate(2.8, false));
  check(s.wings === 2 && s.power === 2 && s.bombs === 2 && s.loops === 3 && s.lives === 4, 'ramassage des bonus A/A/P/B/L/M/1UP', { wings: s.wings, power: s.power, bombs: s.bombs, loops: s.loops, lives: s.lives });

  // Pause / reprise
  await page.keyboard.press('KeyP'); await page.waitForTimeout(100);
  const paused = await page.evaluate(() => PAC.dev.snapshot().state);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  const resumed = await page.evaluate(() => PAC.dev.snapshot().state);
  check(paused === 'paused' && resumed === 'playing', 'pause (P) et reprise (Échap)', { paused, resumed });

  // Boucle complète des 4 missions via l'API de développement
  for (let st = 0; st < 4; st++) {
    await page.evaluate((i) => { PAC.dev.setGod(true); PAC.dev.startStage(i); PAC.dev.skipIntro(); PAC.dev.jumpBoss(); }, st);
    await page.waitForFunction(() => { const x = PAC.dev.snapshot(); return x.phase === 'boss' && x.boss && !x.boss.entering; }, null, { timeout: 20000 });
    s = await page.evaluate(() => PAC.dev.snapshot());
    check(s.boss && s.boss.hp === s.boss.maxHp, 'mission ' + (st + 1) + ' : boss actif (' + s.boss.kind + ')', s.boss);
    await page.evaluate(() => PAC.dev.damageBoss(500));
    await page.waitForTimeout(120);
    await page.evaluate(() => PAC.dev.skipBoss());
    await page.waitForFunction(() => PAC.dev.snapshot().phase === 'clear', null, { timeout: 20000 });
    s = await page.evaluate(() => PAC.dev.snapshot());
    check(!!s.clearInfo && s.clearInfo.total > 0, 'mission ' + (st + 1) + ' : écran de fin et bonus', s.clearInfo);
    await page.evaluate(() => PAC.dev.jumpClearTime(5));
    await page.waitForFunction((i) => { const x = PAC.dev.snapshot(); return x.stage !== i || x.state === 'victory'; }, st, { timeout: 12000 });
  }
  s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'victory' && s.score > 0, 'victoire après les 4 missions', { state: s.state, score: s.score });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, '..', 'captures', 'test-victory.png') });
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  s = await page.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'playing' && s.phase === 'intro' && s.stage === 0 && s.score === 0, 'rejouer depuis la victoire (Entrée)', { state: s.state, stage: s.stage, score: s.score });

  // Game over réel (sans mode invincible) : on laisse le joueur immobile se faire toucher
  await page.evaluate(() => { PAC.dev.setGod(false); PAC.dev.startStage(0); PAC.dev.skipIntro(); });
  for (let i = 0; i < 12; i++) {
    s = await page.evaluate(() => PAC.dev.simulate(5, false));
    if (s.state !== 'playing') break;
  }
  check(s.state === 'gameover' && s.lives === 0, 'game over après épuisement des vies', { state: s.state, lives: s.lives, time: s.stats && s.stats.time });
  await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  check((await page.evaluate(() => PAC.dev.snapshot())).state === 'title', 'retour au menu depuis le game over');
  await ctx.close();

  /* ----------------------------- Mobile ------------------------------ */
  console.log('Mobile 390×844 (tactile)');
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mp = await mctx.newPage();
  const merrors = [];
  mp.on('pageerror', (e) => merrors.push('pageerror: ' + e.message));
  mp.on('console', (m) => { if (m.type() === 'error') merrors.push('console: ' + m.text()); });
  await mp.goto(PAGE_URL);
  await mp.waitForTimeout(500);
  s = await mp.evaluate(() => PAC.dev.snapshot());
  check(s.touchMode === true && s.H >= 720 && s.cssW === 390, 'détection tactile et plein écran portrait', { touchMode: s.touchMode, H: s.H, cssW: s.cssW, cssH: s.cssH });
  const rect = async () => mp.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, H: PAC.dev.snapshot().H }; });
  let r = await rect();
  const tapL = async (lx, ly) => { await mp.touchscreen.tap(r.left + lx / 480 * r.width, r.top + ly / r.H * r.height); };
  await tapL(240, r.H * 0.2); // toucher hors bouton sur l'écran-titre = décoller
  await mp.waitForTimeout(500);
  await mp.evaluate(() => PAC.dev.skipIntro());
  await mp.waitForTimeout(700);
  s = await mp.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'playing' && s.pBullets > 0, 'tactile : décollage au toucher et tir automatique', { state: s.state, pBullets: s.pBullets });
  await mp.waitForFunction(() => PAC.dev.snapshot().player.invuln <= 0, null, { timeout: 15000 });
  await tapL(480 - 134, r.H - 52); await mp.waitForTimeout(160);
  s = await mp.evaluate(() => PAC.dev.snapshot());
  check(s.loops === 2 && s.stats.loops === 1, 'tactile : bouton BOUCLE', { loops: s.loops, stats: s.stats });
  await mp.waitForTimeout(1800);
  await tapL(480 - 58, r.H - 100); await mp.waitForTimeout(160);
  s = await mp.evaluate(() => PAC.dev.snapshot());
  check(s.bombs === 1 && s.stats.bombs === 1, 'tactile : bouton BOMBE', { bombs: s.bombs, stats: s.stats });
  await mp.waitForTimeout(1500);
  await tapL(480 - 24, 24); await mp.waitForTimeout(180);
  s = await mp.evaluate(() => PAC.dev.snapshot());
  check(s.state === 'paused', 'tactile : bouton pause', s.state);
  await mp.screenshot({ path: path.join(__dirname, '..', 'captures', 'test-mobile-pause.png') });
  await tapL(240, (r.H - 418) / 2 + 165); await mp.waitForTimeout(180);
  check((await mp.evaluate(() => PAC.dev.snapshot())).state === 'playing', 'tactile : reprise via REPRENDRE');
  await mctx.close();

  check(errors.length === 0, 'aucune erreur console desktop', errors);
  check(merrors.length === 0, 'aucune erreur console mobile', merrors);

  await browser.close();
  console.log('\n' + (process.exitCode ? 'ÉCHEC' : 'SUCCÈS') + ' — ' + passed + ' vérifications passées.');
})().catch((e) => { console.error(e); process.exit(1); });
