/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class SoundService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.masterGain.gain.value = 0.3;
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  private bgmInterval: any = null;

  startBGM() {
    if (!this.ctx || this.bgmInterval) return;
    
    const notes = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00]; // C Major
    let count = 0;

    this.bgmInterval = setInterval(() => {
      if (!this.ctx) return;
      const note = notes[Math.floor(Math.random() * notes.length)];
      if (count % 4 === 0) {
        this.playTone(note / 2, 'sine', 1.5, 0.05); // Bass
      }
      if (Math.random() > 0.5) {
        this.playTone(note, 'sine', 0.8, 0.03); // Melody
      }
      count++;
    }, 1000);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  playBuild() {
    this.playTone(440, 'sine', 0.1, 0.4);
    setTimeout(() => this.playTone(880, 'sine', 0.1, 0.3), 50);
  }

  playBulldoze() {
    this.playTone(100, 'sawtooth', 0.2, 0.3);
  }

  playCollect() {
    this.playTone(660, 'sine', 0.1, 0.4);
    setTimeout(() => this.playTone(880, 'sine', 0.15, 0.4), 80);
    setTimeout(() => this.playTone(1100, 'sine', 0.2, 0.4), 160);
  }

  playError() {
    this.playTone(150, 'square', 0.2, 0.2);
  }

  playClick() {
    this.playTone(1200, 'sine', 0.05, 0.1);
  }
}

export const soundService = new SoundService();
