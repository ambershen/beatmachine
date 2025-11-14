export interface DrumPattern {
  kick: number[];
  snare: number[];
  hihat: number[];
  openhat?: number[];
  clap?: number[];
  crash?: number[];
  ride?: number[];
  accents?: {
    kick?: Record<number, number>;
    snare?: Record<number, number>;
    hihat?: Record<number, number>;
  };
}

export interface BeatPreset {
  id: string;
  name: string;
  genre: string;
  tempo: number;
  pattern: DrumPattern;
  description: string;
  keywords: string[];
  swing?: number;
}
