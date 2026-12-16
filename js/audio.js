/* 1942 · Ailes du Pacifique — audio.js
 * Sons et musiques entièrement synthétisés avec la Web Audio API (aucun fichier externe).
 */
(function (P) {
  'use strict';

  const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pad32 = (arr) => { const a = arr.slice(0, 32); while (a.length < 32) a.push(0); return a; };

  // Petites boucles chiptune originales (MIDI, 0 = silence), 32 pas chacune.
  const SONGS = {
    menu: {
      stepDur: 0.2, leadType: 'triangle',
      lead: pad32([69,0,72,0,76,0,74,0, 72,0,69,0,67,0,0,0, 69,0,72,0,77,0,76,0, 74,0,72,0,71,0,69,0]),
      bass: pad32([45,0,45,0,52,0,45,0, 41,0,41,0,48,0,41,0, 45,0,45,0,52,0,45,0, 43,0,43,0,50,0,43,0]),
      perc: pad32([2,0,1,0,0,0,1,0, 2,0,1,0,0,0,1,0, 2,0,1,0,0,0,1,0, 2,0,1,0,0,0,1,1]),
    },
    m0: {
      stepDur: 0.165, leadType: 'square',
      lead: pad32([74,0,77,79,81,0,79,77, 74,0,77,0,72,0,74,0, 72,0,74,77,79,0,77,74, 72,0,69,0,74,0,0,0]),
      bass: pad32([50,0,50,50,45,0,45,0, 50,0,50,50,43,0,43,0, 48,0,48,48,41,0,41,0, 45,0,45,45,50,0,50,0]),
      perc: pad32([2,0,1,0,1,0,2,0, 2,0,1,0,1,0,2,1, 2,0,1,0,1,0,2,0, 2,0,1,0,1,0,2,1]),
    },
    m1: {
      stepDur: 0.155, leadType: 'square',
      lead: pad32([76,0,76,79,81,0,79,76, 74,0,72,74,76,0,0,0, 77,0,77,81,83,0,81,79, 77,0,76,74,72,0,74,0]),
      bass: pad32([45,45,0,45,52,0,52,0, 45,45,0,45,48,0,48,0, 41,41,0,41,48,0,48,0, 43,43,0,43,50,0,50,0]),
      perc: pad32([2,0,1,0,2,0,1,0, 2,0,1,0,2,0,1,1, 2,0,1,0,2,0,1,0, 2,0,1,0,2,0,1,1]),
    },
    m2: {
      stepDur: 0.15, leadType: 'sawtooth',
      lead: pad32([76,0,79,0,83,0,81,79, 78,0,76,0,74,0,71,0, 76,0,79,83,86,0,83,81, 79,0,78,76,74,0,76,0]),
      bass: pad32([40,0,40,0,47,0,40,0, 40,0,40,0,47,0,52,0, 43,0,43,0,50,0,43,0, 47,0,47,0,52,0,54,0]),
      perc: pad32([2,1,1,0,2,0,1,0, 2,1,1,0,2,0,1,1, 2,1,1,0,2,0,1,0, 2,1,1,0,2,0,1,1]),
    },
    m3: {
      stepDur: 0.16, leadType: 'square',
      lead: pad32([74,0,77,0,81,0,79,77, 76,0,74,0,72,0,74,0, 77,0,81,0,84,0,81,79, 77,0,76,74,72,0,69,0]),
      bass: pad32([38,0,38,38,45,0,45,0, 36,0,36,36,43,0,43,0, 41,0,41,41,48,0,48,0, 43,0,43,43,50,0,50,50]),
      perc: pad32([2,0,1,0,2,0,1,0, 2,0,1,0,2,0,1,1, 2,0,1,0,2,0,1,0, 2,0,1,1,2,0,3,1]),
    },
  };

  function loadMuted() {
    try { return localStorage.getItem('pac1942.muted') === '1'; } catch (e) { return false; }
  }
  function saveMuted(v) {
    try { localStorage.setItem('pac1942.muted', v ? '1' : '0'); } catch (e) { /* stockage indisponible */ }
  }

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.muted = loadMuted();
      this.songName = null;
      this.song = null;
      this.step = 0;
      this.nextTime = 0;
      this._lastShoot = 0;
      this._lastEnemyShoot = 0;
      this._lastHit = 0;
    }

    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { /* ignoré */ } }
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.7;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        if (this.songName) this.nextTime = this.ctx.currentTime + 0.08;
        if (this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) { /* ignoré */ } }
      } catch (e) {
        this.ctx = null;
      }
      return this.ctx;
    }

    setMuted(v) {
      this.muted = !!v;
      saveMuted(this.muted);
      if (this.master && this.ctx) {
        try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.02); } catch (e) { this.master.gain.value = this.muted ? 0 : 0.7; }
      }
      if (!this.muted) this.nextTime = this.ctx ? this.ctx.currentTime + 0.08 : 0;
    }

    toggleMute() { this.setMuted(!this.muted); return this.muted; }

    setSong(name) {
      this.songName = name || null;
      this.song = name ? (SONGS[name] || null) : null;
      this.step = 0;
      this.nextTime = (this.ctx && this.song) ? this.ctx.currentTime + 0.08 : 0;
    }

    updateMusic() {
      const ctx = this.ctx;
      if (!ctx || !this.song || this.muted) return;
      const now = ctx.currentTime;
      if (this.nextTime <= 0 || this.nextTime < now - 0.25) this.nextTime = now + 0.06;
      let guard = 0;
      while (this.nextTime < now + 0.16 && guard++ < 8) {
        this._scheduleStep(this.song, this.step, this.nextTime);
        this.step = (this.step + 1) % 32;
        this.nextTime += this.song.stepDur;
      }
    }

    _scheduleStep(song, step, t) {
      const lead = song.lead[step];
      if (lead) {
        this._tone(t, NOTE(lead), song.stepDur * 1.55, song.leadType || 'square', 0.036, { lowpass: 2400 });
        // discrète octave au-dessus pour la brillance
        this._tone(t, NOTE(lead + 12), song.stepDur * 0.9, 'triangle', 0.012);
      }
      const bass = song.bass[step];
      if (bass) this._tone(t, NOTE(bass), song.stepDur * 1.85, 'sawtooth', 0.042, { lowpass: 430 });
      const perc = song.perc[step];
      if (perc === 1) this._noise(t, 0.035, 0.018, 'highpass', 6000, null, 0.8);
      else if (perc === 2) {
        this._tone(t, 120, 0.11, 'sine', 0.085, { to: 42 });
        this._noise(t, 0.03, 0.016, 'highpass', 5500, null, 0.8);
      } else if (perc === 3) {
        this._tone(t, 120, 0.11, 'sine', 0.085, { to: 42 });
        this._noise(t, 0.07, 0.03, 'bandpass', 1700, null, 0.8);
      }
    }

    /* ---------- briques de synthèse ---------- */
    _tone(t, f0, dur, type, vol, opts) {
      const ctx = this.ctx;
      if (!ctx || !this.master) return;
      opts = opts || {};
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(Math.max(20, f0), t);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur));
      let last = o;
      if (opts.lowpass) {
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(opts.lowpass, t);
        o.connect(f);
        last = f;
      }
      last.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.03);
    }

    _noise(t, dur, vol, filterType, f0, f1, q) {
      const ctx = this.ctx;
      if (!ctx || !this.master || !this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filterType || 'lowpass';
      f.frequency.setValueAtTime(f0 || 800, t);
      if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      f.Q.value = q || 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t, Math.random() * 0.5);
      src.stop(t + dur + 0.03);
    }

    _seq(notes, type, vol, gap, dur) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime + 0.01;
      for (let i = 0; i < notes.length; i++) this._tone(t + i * gap, NOTE(notes[i]), dur, type, vol, { lowpass: 3200 });
    }

    /* ---------- effets sonores ---------- */
    ui() { const c = this.ensure(); if (!c || this.muted) return; const t = c.currentTime; this._tone(t, 760, 0.06, 'square', 0.045, { to: 1040 }); }

    shoot() {
      const c = this.ctx; if (!c || this.muted) return;
      const now = c.currentTime;
      if (now - this._lastShoot < 0.075) return;
      this._lastShoot = now;
      this._tone(now, 920, 0.055, 'square', 0.03, { to: 520, lowpass: 2600 });
    }

    enemyShoot() {
      const c = this.ctx; if (!c || this.muted) return;
      const now = c.currentTime;
      if (now - this._lastEnemyShoot < 0.085) return;
      this._lastEnemyShoot = now;
      this._tone(now, 330, 0.07, 'triangle', 0.035, { to: 190 });
    }

    hit() {
      const c = this.ctx; if (!c || this.muted) return;
      const now = c.currentTime;
      if (now - this._lastHit < 0.05) return;
      this._lastHit = now;
      this._tone(now, 240, 0.04, 'square', 0.022, { to: 140 });
    }

    explode(size) {
      const c = this.ctx; if (!c || this.muted) return;
      const t = c.currentTime, s = Math.max(0.55, Math.min(1.9, size || 1));
      this._noise(t, 0.22 * s + 0.08, 0.16 * Math.min(1.4, s), 'lowpass', 1600 + 500 * s, 90, 0.7);
      this._tone(t, 150 / Math.sqrt(s), 0.24 * s + 0.05, 'sine', 0.16, { to: 38 });
      if (s > 1.2) this._noise(t + 0.05, 0.4 * s, 0.1, 'bandpass', 500, 140, 0.8);
    }

    power() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      [76, 81, 88].forEach((n, i) => this._tone(t + i * 0.065, NOTE(n), 0.13, 'square', 0.06, { lowpass: 3200 }));
    }

    extraLife() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      [72, 76, 79, 84, 88, 91].forEach((n, i) => this._tone(t + i * 0.075, NOTE(n), 0.2, 'triangle', 0.075));
    }

    bomb() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      this._tone(t, 130, 0.7, 'sine', 0.36, { to: 32 });
      this._tone(t, 520, 0.45, 'sawtooth', 0.1, { to: 70, lowpass: 1500 });
      this._noise(t, 0.8, 0.3, 'lowpass', 2600, 100, 0.7);
      this._noise(t + 0.08, 0.5, 0.14, 'bandpass', 900, 220, 0.8);
    }

    loop() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      this._noise(t, 0.4, 0.12, 'bandpass', 500, 3400, 1.6);
      this._tone(t, 320, 0.34, 'triangle', 0.05, { to: 1100 });
    }

    playerHit() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      this.explode(1.6);
      this._tone(t, 180, 0.55, 'sawtooth', 0.16, { to: 40, lowpass: 900 });
      this._noise(t + 0.1, 0.5, 0.16, 'lowpass', 1200, 80, 0.8);
    }

    alarm() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      for (let i = 0; i < 3; i++) {
        this._tone(t + i * 0.42, 440, 0.2, 'square', 0.055, { lowpass: 1500 });
        this._tone(t + i * 0.42 + 0.2, 349, 0.2, 'square', 0.055, { lowpass: 1500 });
      }
    }

    phase() {
      const c = this.ctx; if (!c || this.muted) return;
      const t = c.currentTime;
      this._tone(t, 196, 0.16, 'sawtooth', 0.075, { to: 110, lowpass: 1100 });
      this._tone(t + 0.13, 196, 0.22, 'sawtooth', 0.075, { to: 82, lowpass: 1100 });
      this._noise(t, 0.25, 0.08, 'bandpass', 700, 250, 1);
    }

    clear() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      [72, 76, 79, 84].forEach((n, i) => this._tone(t + i * 0.12, NOTE(n), 0.3, 'square', 0.06, { lowpass: 3000 }));
      this._tone(t + 0.48, NOTE(88), 0.65, 'triangle', 0.09);
      this._tone(t + 0.48, NOTE(76), 0.65, 'square', 0.035, { lowpass: 2200 });
    }

    gameOver() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      [69, 65, 62, 57, 50].forEach((n, i) => this._tone(t + i * 0.2, NOTE(n), 0.42, 'triangle', 0.085));
      this._tone(t + 1.0, NOTE(38), 1.2, 'sawtooth', 0.065, { lowpass: 420 });
    }

    victory() {
      const c = this.ensure(); if (!c || this.muted) return;
      const t = c.currentTime;
      const seq = [[74, 0, 0.16], [78, 0.14, 0.16], [81, 0.28, 0.16], [86, 0.42, 0.3], [85, 0.74, 0.16], [86, 0.9, 0.55], [90, 1.45, 0.9]];
      seq.forEach(([n, dt, d]) => {
        this._tone(t + dt, NOTE(n), d, 'square', 0.065, { lowpass: 3200 });
        this._tone(t + dt, NOTE(n - 12), d, 'triangle', 0.07);
      });
      [50, 57, 62, 66, 69].forEach((n, i) => this._tone(t + 0.3 + i * 0.25, NOTE(n), 1.3, 'sawtooth', 0.04, { lowpass: 480 }));
    }
  }

  P.AudioEngine = AudioEngine;
  P.audio = new AudioEngine();
})(window.PAC = window.PAC || {});
