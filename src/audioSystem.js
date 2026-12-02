// MEOW WARRIOR — Real External BGM Player (Wikimedia Commons / Kevin MacLeod CC-BY) + Punchy SFX Engine
(function (root) {
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmEnabled = true;
      this.mode = 'menu';
      this.tracks = {};
      this.currentTrack = null;
      this.bgmVolume = 0.38;
      this._bgmFadeToken = 0;
      this._initTracks();
    }

    _initTracks() {
      const bgmData = root.MEOW_BGM || {};
      if (typeof Audio === 'undefined') return;
      for (const [key, src] of Object.entries(bgmData)) {
        try {
          const a = new Audio(src);
          a.loop = true;
          a.volume = this.bgmVolume;
          a.preload = 'auto';
          this.tracks[key] = a;
        } catch (_) {}
      }
    }

    unlock() {
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.muted && this.bgmEnabled && this.mode) {
        const tr = this.tracks[this.mode];
        if (tr && tr.paused) tr.play().catch(() => {});
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.muted) {
        this.stopBgm();
      } else if (this.bgmEnabled) {
        this.startBgm(this.mode);
      }
    }

    tone(freq, dur = 0.09, type = 'triangle', vol = 0.12, slideTo = null) {
      if (this.muted || !this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      } catch (_) {}
    }

    play(name) {
      this.unlock();
      if (this.muted) return;
      switch (name) {
        case 'click': this.tone(680, 0.045, 'sine', 0.10, 920); break;
        case 'attack': this.tone(540, 0.06, 'triangle', 0.10, 300); break;
        case 'laser': this.tone(980, 0.11, 'sawtooth', 0.08, 420); break;
        case 'explosion':
          this.tone(160, 0.24, 'sawtooth', 0.16, 42);
          this.tone(90, 0.20, 'square', 0.10, 35);
          break;
        case 'hit': this.tone(260, 0.055, 'square', 0.08, 125); break;
        case 'crit':
          this.tone(820, 0.08, 'triangle', 0.13, 1340);
          setTimeout(() => this.tone(1180, 0.08, 'sine', 0.10, 1560), 40);
          break;
        case 'hurt': this.tone(195, 0.15, 'sawtooth', 0.14, 88); break;
        case 'coin': this.tone(920, 0.065, 'sine', 0.10, 1420); break;
        case 'exp': this.tone(680, 0.065, 'sine', 0.08, 1080); break;
        case 'skill':
          this.tone(440, 0.16, 'triangle', 0.14, 920);
          setTimeout(() => this.tone(660, 0.14, 'sine', 0.10, 1100), 60);
          break;
        case 'door_lock': this.tone(170, 0.16, 'square', 0.12, 95); break;
        case 'clear':
          this.tone(523, 0.10, 'triangle', 0.12);
          setTimeout(() => this.tone(659, 0.10, 'triangle', 0.12), 85);
          setTimeout(() => this.tone(784, 0.18, 'triangle', 0.14), 170);
          break;
        case 'math_ok':
          this.tone(587, 0.09, 'sine', 0.13);
          setTimeout(() => this.tone(880, 0.18, 'sine', 0.14), 80);
          break;
        case 'math_wrong':
          this.tone(250, 0.14, 'sawtooth', 0.12, 155);
          break;
        case 'boss':
          this.tone(135, 0.36, 'sawtooth', 0.16, 68);
          break;
        case 'game_start':
          // Cinematic resonant start swell + shimmering pastel chord
          this.tone(110, 0.95, 'sine', 0.16, 65);
          this.tone(220, 0.70, 'triangle', 0.08, 196);
          setTimeout(() => this.tone(330, 0.55, 'sine', 0.09, 349), 70);
          setTimeout(() => this.tone(494, 0.65, 'sine', 0.08, 523), 150);
          setTimeout(() => this.tone(659, 0.85, 'triangle', 0.07, 784), 240);
          break;
        case 'stage_reveal':
          // Airy chime as the black curtain lifts into the dungeon
          this.tone(392, 0.45, 'sine', 0.08, 440);
          setTimeout(() => this.tone(587, 0.55, 'sine', 0.08, 659), 90);
          setTimeout(() => this.tone(784, 0.70, 'triangle', 0.06, 880), 190);
          break;
      }
    }

    startBgm(mode = 'dungeon') {
      this._bgmFadeToken++;
      this.mode = mode;
      if (this.muted || !this.bgmEnabled) return;
      const next = this.tracks[mode] || this.tracks.dungeon || this.tracks.menu;
      if (!next) return;
      if (this.currentTrack && this.currentTrack !== next) {
        try { this.currentTrack.pause(); this.currentTrack.currentTime = 0; } catch (_) {}
      }
      this.currentTrack = next;
      next.volume = this.bgmVolume;
      if (next.paused) {
        next.play().catch(() => {});
      }
    }

    fadeOutBgm(durationMs = 650) {
      const token = ++this._bgmFadeToken;
      const tr = this.currentTrack;
      if (!tr || tr.paused) return;
      const startVol = tr.volume;
      const startT = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const step = () => {
        if (this._bgmFadeToken !== token) return;
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const p = Math.min(1, (now - startT) / Math.max(50, durationMs));
        try { tr.volume = Math.max(0, startVol * (1 - p)); } catch (_) {}
        if (p < 1) {
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);
          else setTimeout(step, 30);
        } else {
          try { tr.pause(); tr.currentTime = 0; tr.volume = this.bgmVolume; } catch (_) {}
        }
      };
      step();
    }

    fadeInBgm(mode = 'dungeon', durationMs = 1000) {
      const token = ++this._bgmFadeToken;
      this.mode = mode;
      if (this.muted || !this.bgmEnabled) return;
      const next = this.tracks[mode] || this.tracks.dungeon || this.tracks.menu;
      if (!next) return;
      if (this.currentTrack && this.currentTrack !== next) {
        try { this.currentTrack.pause(); this.currentTrack.currentTime = 0; } catch (_) {}
      }
      this.currentTrack = next;
      try {
        next.volume = 0.001;
        if (next.paused) next.play().catch(() => {});
      } catch (_) {}
      const targetVol = this.bgmVolume;
      const startT = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const step = () => {
        if (this._bgmFadeToken !== token || this.muted) return;
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const p = Math.min(1, (now - startT) / Math.max(50, durationMs));
        const eased = 1 - Math.pow(1 - p, 2);
        try { next.volume = Math.min(targetVol, Math.max(0.001, targetVol * eased)); } catch (_) {}
        if (p < 1) {
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(step);
          else setTimeout(step, 30);
        }
      };
      step();
    }

    stopBgm() {
      this._bgmFadeToken++;
      for (const tr of Object.values(this.tracks)) {
        try { tr.pause(); } catch (_) {}
      }
    }
  }

  const instance = new AudioEngine();
  if (typeof module !== 'undefined' && module.exports) module.exports = AudioEngine;
  else root.MeowAudio = instance;
})(typeof window !== 'undefined' ? window : globalThis);
