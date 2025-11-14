import type { BeatPreset } from '../types';

const baseUrl: string = import.meta.env.VITE_MODAL_BASE_URL || '';

const postJson = async (path: string, body: any) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
};

const postForm = async (path: string, file: Blob) => {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    body: form
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
};

export const modalService = {
  isConfigured(): boolean {
    return !!baseUrl;
  },

  async transcribeAudio(audioBlob: Blob): Promise<string> {
    const out = await postForm('/transcribe', audioBlob);
    return out?.text || '';
  },

  async generateBeatFromText(input: string): Promise<BeatPreset | null> {
    const out = await postJson('/generate-preset', { prompt: input });
    return out as BeatPreset;
  },

  async generateBeatFromMood(mood: string, intensity: number): Promise<BeatPreset | null> {
    const out = await postJson('/generate-preset', { mood, intensity });
    return out as BeatPreset;
  }
};
