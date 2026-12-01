// hud.js — the DOM heads-up display: score at the top, wave number top-left,
// lives counted top-right, combo under the score, shield flag, wave banner.
const LIVES_TOTAL = 3;

export class Hud {
  constructor() {
    this.scoreEl = document.getElementById('score-num');
    this.comboEl = document.getElementById('combo-num');
    this.waveEl = document.getElementById('wave-num');
    this.livesEl = document.getElementById('lives-icons');
    this.shieldEl = document.getElementById('hud-shield');
    this.hudEl = document.getElementById('hud');
    this.bannerEl = document.getElementById('wave-banner');
    this.bannerText = document.getElementById('wave-banner-text');
    this.titleEl = document.getElementById('title-screen');
    this.pauseEl = document.getElementById('pause-screen');
    this.overEl = document.getElementById('gameover-screen');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalStatsEl = document.getElementById('final-stats');
    this.bestEl = document.getElementById('best-line');
    this.bannerTimer = null;
    this.lastScore = -1;
    this.lastWave = -1;
    this.lastLives = -1;
    this.lastCombo = -1;
  }

  showHud() { this.hudEl.classList.remove('hidden'); }
  hideHud() { this.hudEl.classList.add('hidden'); }

  update(score, wave, lives, combo, shielded) {
    if (score !== this.lastScore) {
      this.scoreEl.textContent = String(score);
      this.lastScore = score;
    }
    if (wave !== this.lastWave) {
      this.waveEl.textContent = String(wave);
      this.lastWave = wave;
    }
    if (lives !== this.lastLives) {
      this.livesEl.innerHTML = '';
      for (let i = 0; i < LIVES_TOTAL; i++) {
        const s = document.createElement('span');
        s.textContent = '▲';
        if (i >= lives) s.classList.add('spent');
        this.livesEl.appendChild(s);
      }
      this.lastLives = lives;
    }
    if (combo !== this.lastCombo) {
      if (combo >= 2) {
        this.comboEl.textContent = `COMBO x${combo}`;
        this.comboEl.classList.remove('hidden');
      } else {
        this.comboEl.classList.add('hidden');
      }
      this.lastCombo = combo;
    }
    if (shielded) this.shieldEl.classList.remove('hidden');
    else this.shieldEl.classList.add('hidden');
  }

  showWaveBanner(wave) {
    this.bannerText.textContent = `WAVE ${wave}`;
    this.bannerEl.classList.remove('hidden');
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.bannerEl.classList.add('hidden'), 1800);
  }

  showTitle() {
    this.titleEl.classList.remove('hidden');
    this.pauseEl.classList.add('hidden');
    this.overEl.classList.add('hidden');
  }

  hideTitle() { this.titleEl.classList.add('hidden'); }

  showPause() { this.pauseEl.classList.remove('hidden'); }
  hidePause() { this.pauseEl.classList.add('hidden'); }

  showGameOver(score, wave, kills, best, isNewBest) {
    this.finalScoreEl.textContent = String(score);
    this.finalStatsEl.textContent = `Reached wave ${wave} · ${kills} drones stripped`;
    this.bestEl.textContent = isNewBest
      ? '★ NEW BEST SCORE ★'
      : `Best score: ${best}`;
    this.overEl.classList.remove('hidden');
  }

  hideGameOver() { this.overEl.classList.add('hidden'); }
}
