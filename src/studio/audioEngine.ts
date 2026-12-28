import { MusicStyle, SfxName } from './types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Web Audio port of audio.py + chintu_mix.py.
 * Supports live playback AND routing into a MediaStreamDestination for WebM export.
 */
export class CartoonAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private dest: MediaStreamAudioDestinationNode | null = null;
  private musicTimer: number | null = null;
  private beatIndex = 0;

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.35;

      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1.0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.65;

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.0;

      this.musicGain.connect(this.musicDuckGain);
      this.musicDuckGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.dest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.dest);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  getOutputStream(): MediaStream | null {
    this.ensureContext();
    return this.dest ? this.dest.stream : null;
  }

  setVolumes(musicVol: number, sfxVol: number, muted: boolean, voiceVol = 1) {
    if (!this.ctx || !this.musicGain || !this.sfxGain || !this.voiceGain || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.88, now, 0.03);
    this.musicGain.gain.setTargetAtTime(Math.max(0, Math.min(1, musicVol)), now, 0.03);
    this.sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, sfxVol)), now, 0.03);
    this.voiceGain.gain.setTargetAtTime(Math.max(0, Math.min(1.25, voiceVol)), now, 0.03);
  }

  private setMusicDucked(ducked: boolean) {
    if (!this.ctx || !this.musicDuckGain) return;
    this.musicDuckGain.gain.setTargetAtTime(ducked ? 0.42 : 1.0, this.ctx.currentTime, 0.08);
  }

  playSceneVoice(buffer: AudioBuffer, offsetSeconds = 0) {
    this.stopSceneVoice();
    const ctx = this.ensureContext();
    if (!this.voiceGain) return;
    const safeOffset = Math.max(0, offsetSeconds);
    if (safeOffset >= buffer.duration - 0.05) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.voiceGain);
    this.activeVoiceSource = src;
    this.setMusicDucked(true);

    src.onended = () => {
      if (this.activeVoiceSource === src) {
        this.activeVoiceSource = null;
        this.setMusicDucked(false);
      }
    };

    try {
      src.start(0, safeOffset);
    } catch {
      this.activeVoiceSource = null;
      this.setMusicDucked(false);
    }
  }

  stopSceneVoice() {
    if (this.activeVoiceSource) {
      const src = this.activeVoiceSource;
      this.activeVoiceSource = null;
      try {
        src.onended = null;
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.setMusicDucked(false);
  }

  connectMediaElement(el: HTMLMediaElement): MediaElementAudioSourceNode | null {
    const ctx = this.ensureContext();
    if (!this.voiceGain) return null;
    try {
      const src = ctx.createMediaElementSource(el);
      src.connect(this.voiceGain);
      return src;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    gainPeak: number,
    target: AudioNode,
    type: OscillatorType = 'sine',
    endFreq?: number,
    delay = 0
  ) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(target);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private playNoise(duration: number, loHz: number, hiHz: number, gainPeak: number, target: AudioNode) {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 3.5);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = Math.sqrt(loHz * hiHz);
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(g);
    g.connect(target);
    src.start();
  }

  playSfx(name: SfxName) {
    if (name === 'none') return;
    this.ensureContext();
    if (!this.sfxGain) return;
    const out = this.sfxGain;

    switch (name) {
      case 'boing':
        this.playTone(340, 0.14, 0.28, out, 'triangle', 820);
        break;
      case 'whoosh':
        this.playNoise(0.28, 300, 3200, 0.26, out);
        break;
      case 'shimmer':
        [1318, 1568, 1976, 2637, 3136].forEach((hz, i) => {
          this.playTone(hz, 0.55, 0.08, out, 'sine', undefined, i * 0.065);
        });
        break;
      case 'click':
        this.playNoise(0.06, 800, 4200, 0.22, out);
        this.playTone(750, 0.05, 0.14, out, 'triangle');
        break;
      case 'drum':
        this.playTone(130, 0.28, 0.42, out, 'sine', 52);
        break;
      case 'bell':
        [523, 1046, 1393, 2054].forEach((hz, i) => {
          this.playTone(hz, 0.9 - i * 0.12, 0.15 / (i + 1), out, 'sine');
        });
        break;
      case 'ring':
        this.playTone(midiToFreq(86), 0.18, 0.16, out, 'sine', undefined, 0);
        this.playTone(midiToFreq(91), 0.22, 0.14, out, 'sine', undefined, 0.14);
        break;
      case 'knock':
        this.playTone(172, 0.09, 0.34, out, 'triangle', 92, 0);
        this.playTone(172, 0.09, 0.34, out, 'triangle', 92, 0.14);
        this.playNoise(0.07, 1200, 5000, 0.18, out);
        break;
    }
  }

  startMusic(style: MusicStyle, bpm = 114) {
    this.stopMusic();
    if (style === 'off') return;
    this.ensureContext();
    if (!this.musicGain) return;

    const effectiveBpm = style === 'match' ? Math.max(120, bpm) : style === 'calm' ? 88 : bpm;
    const stepMs = (60 / effectiveBpm) * 1000;
    const chords = [
      [50, 57, 62, 66, 69],
      [47, 54, 62, 66, 71],
      [43, 55, 59, 62, 67],
      [45, 52, 57, 61, 64],
    ];
    const leadCheerful = [69, 73, 74, 76, 74, 73, 71, 69, 67, 69, 71, 74, 73, 71, 69, 64];
    const leadMatch = [74, 78, 81, 78, 71, 74, 78, 71, 79, 74, 71, 74, 76, 73, 69, 73];
    const lead = style === 'match' ? leadMatch : leadCheerful;

    const tick = () => {
      if (!this.musicGain) return;
      const out = this.musicGain;
      const i = this.beatIndex++;
      const chord = chords[Math.floor(i / 4) % 4];
      const beat = i % 4;

      if (style === 'calm') {
        if (beat === 0) {
          this.playTone(midiToFreq(chord[0] - 12), 1.4, 0.11, out, 'sine');
        }
        if (beat === 0 || beat === 2) {
          this.playTone(midiToFreq(chord[1 + (beat === 2 ? 1 : 0)]), 0.9, 0.055, out, 'triangle');
        }
        return;
      }

      // Cheerful / Match Day underscore matching chintu_mix.py
      if (beat === 0 || beat === 2) {
        this.playTone(midiToFreq(chord[0] - 12), 0.36, 0.14, out, 'triangle');
        this.playTone(105, 0.14, 0.12, out, 'sine', 48);
      } else {
        chord.slice(1).forEach((note, j) => {
          this.playTone(midiToFreq(note), 0.25, 0.036, out, 'sine', undefined, j * 0.01);
        });
      }
      if (beat !== 1) {
        const note = lead[i % lead.length];
        this.playTone(midiToFreq(note), 0.26, 0.05, out, 'sine', undefined, 0.08);
      }
    };

    tick();
    this.musicTimer = window.setInterval(tick, stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.beatIndex = 0;
  }

  dispose() {
    this.stopSceneVoice();
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
