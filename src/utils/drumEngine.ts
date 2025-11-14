import * as Tone from 'tone';
import type { DrumPattern } from '../types';

export interface DrumKit {
  kick: Tone.Player;
  snare: Tone.Player;
  hihat: Tone.Player;
  openhat: Tone.Player;
  clap: Tone.Player;
  crash: Tone.Player;
  ride: Tone.Player;
}

export class DrumEngine {
  private drumKit: DrumKit;
  private sequence: Tone.Sequence | null = null;
  private isPlaying = false;
  private currentStep = 0;
  private pattern: DrumPattern = { kick: [], snare: [], hihat: [] };
  private tempo = 120;
  private stepCallbacks: ((step: number) => void)[] = [];
  private swing = 0;

  constructor() {
    // Initialize drum kit with synthesized sounds
    this.drumKit = {
      kick: new Tone.Player().toDestination(),
      snare: new Tone.Player().toDestination(),
      hihat: new Tone.Player().toDestination(),
      openhat: new Tone.Player().toDestination(),
      clap: new Tone.Player().toDestination(),
      crash: new Tone.Player().toDestination(),
      ride: new Tone.Player().toDestination(),
    };

    this.initializeSyntheticSounds();
  }

  private initializeSyntheticSounds() {
    // Create synthetic drum sounds using Tone.js oscillators
    const kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.05,
      octaves: 10,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 1.4 }
    }).toDestination();

    const snareSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.005, decay: 0.1, sustain: 0.0 }
    });
    const snareGain = new Tone.Gain(0.7).toDestination();
    snareSynth.connect(snareGain);

    const hihatSynth = new Tone.MetalSynth({
      envelope: { attack: 0.001, decay: 0.1, release: 0.01 },
      harmonicity: 5.1,
      modulationIndex: 32,
      resonance: 4000,
      octaves: 1.5
    }).toDestination();

    const openhatSynth = new Tone.MetalSynth({
      envelope: { attack: 0.001, decay: 0.4, release: 0.2 },
      harmonicity: 5.1,
      modulationIndex: 32,
      resonance: 5000,
      octaves: 1.5
    });
    const openhatGain = new Tone.Gain(1.6).toDestination();
    openhatSynth.connect(openhatGain);

    // Override players with synthetic sounds
    this.drumKit.kick.dispose();
    this.drumKit.snare.dispose();
    this.drumKit.hihat.dispose();
    this.drumKit.clap.dispose();

    // Create new players that trigger synths
    this.drumKit.kick = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        kickSynth.triggerAttackRelease('C2', '8n', time, velocity),
    } as any;

    this.drumKit.snare = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        snareSynth.triggerAttackRelease('8n', time, velocity),
    } as any;

    this.drumKit.hihat = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        hihatSynth.triggerAttackRelease('C4', '32n', time, velocity),
    } as any;

    this.drumKit.openhat = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        openhatSynth.triggerAttackRelease('C5', '8n', time, velocity),
    } as any;

    this.drumKit.crash = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        hihatSynth.triggerAttackRelease('C5', '2n', time, velocity),
    } as any;

    this.drumKit.ride = {
      start: (time?: number, _?: any, __?: any, velocity?: number) =>
        hihatSynth.triggerAttackRelease('C4', '4n', time, velocity),
    } as any;

    const clapSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.25, sustain: 0.0 }
    });
    const clapGain = new Tone.Gain(1.8).toDestination();
    clapSynth.connect(clapGain);

    this.drumKit.clap = {
      start: (time?: number) =>
        clapSynth.triggerAttackRelease('16n', time),
    } as any;
  }

  async initialize() {
    await Tone.start();
    Tone.Transport.bpm.value = this.tempo;
  }

  setPattern(pattern: DrumPattern) {
    this.pattern = pattern;
    this.updateSequence();
  }

  setTempo(bpm: number) {
    this.tempo = Math.max(60, Math.min(200, bpm));
    Tone.Transport.bpm.value = this.tempo;
  }

  setSwing(amount: number) {
    this.swing = Math.max(0, Math.min(0.3, amount || 0));
    Tone.Transport.swing = this.swing;
    Tone.Transport.swingSubdivision = '16n';
  }

  getTempo(): number {
    return this.tempo;
  }

  private updateSequence() {
    if (this.sequence) {
      this.sequence.dispose();
    }

    this.sequence = new Tone.Sequence(
      (time, step) => {
        this.currentStep = step;
        
        // Trigger drums based on pattern
        if (this.pattern.kick.includes(step)) {
          const vel = this.pattern.accents?.kick?.[step] ?? 1;
          (this.drumKit.kick as any).start(time, undefined, undefined, vel);
        }
        if (this.pattern.snare.includes(step)) {
          const vel = this.pattern.accents?.snare?.[step] ?? 1;
          (this.drumKit.snare as any).start(time, undefined, undefined, vel);
        }
        if (this.pattern.hihat.includes(step)) {
          const vel = this.pattern.accents?.hihat?.[step] ?? 1;
          (this.drumKit.hihat as any).start(time, undefined, undefined, vel);
        }
        if (this.pattern.openhat?.includes(step)) {
          this.drumKit.openhat.start(time);
        }
        if (this.pattern.clap?.includes(step)) {
          this.drumKit.clap.start(time);
        }
        if (this.pattern.crash?.includes(step)) {
          this.drumKit.crash.start(time);
        }
        if (this.pattern.ride?.includes(step)) {
          this.drumKit.ride.start(time);
        }

        // Notify step callbacks
        this.stepCallbacks.forEach(callback => callback(step));
      },
      Array.from({ length: 16 }, (_, i) => i),
      '16n'
    );
  }

  play() {
    if (!this.isPlaying) {
      this.updateSequence();
      this.sequence?.start();
      Tone.Transport.start();
      this.isPlaying = true;
    }
  }

  stop() {
    if (this.isPlaying) {
      Tone.Transport.stop();
      this.sequence?.stop();
      this.isPlaying = false;
      this.currentStep = 0;
    }
  }

  pause() {
    if (this.isPlaying) {
      Tone.Transport.pause();
      this.isPlaying = false;
    }
  }

  resume() {
    if (!this.isPlaying) {
      Tone.Transport.start();
      this.isPlaying = true;
    }
  }

  isCurrentlyPlaying(): boolean {
    return this.isPlaying;
  }

  getCurrentStep(): number {
    return this.currentStep;
  }

  onStepChange(callback: (step: number) => void) {
    this.stepCallbacks.push(callback);
  }

  removeStepCallback(callback: (step: number) => void) {
    const index = this.stepCallbacks.indexOf(callback);
    if (index > -1) {
      this.stepCallbacks.splice(index, 1);
    }
  }

  // Manual drum triggering for UI interaction
  triggerDrum(drum: keyof DrumKit) {
    this.drumKit[drum].start();
  }

  dispose() {
    this.stop();
    if (this.sequence) {
      this.sequence.dispose();
    }
    Object.values(this.drumKit).forEach(player => {
      if (player.dispose) {
        player.dispose();
      }
    });
  }
}
