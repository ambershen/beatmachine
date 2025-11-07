export interface DrumPattern {
  kick: number[];
  snare: number[];
  hihat: number[];
  openhat?: number[];
  crash?: number[];
  ride?: number[];
}

export interface BeatPreset {
  id: string;
  name: string;
  genre: string;
  tempo: number;
  pattern: DrumPattern;
  description: string;
  keywords: string[];
}