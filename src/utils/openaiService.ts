import OpenAI from 'openai';
import type { BeatPreset, DrumPattern } from '../types';
import { beatMapper } from './beatPatterns';

export class OpenAIService {
  private openai: OpenAI | null = null;
  private apiKey: string | undefined;

  constructor() {
    this.apiKey = import.meta.env.VITE_OPENAI_API_KEY;
    
    if (this.apiKey && this.apiKey !== 'your_openai_api_key_here') {
      this.openai = new OpenAI({
        apiKey: this.apiKey,
        dangerouslyAllowBrowser: true
      });
    }
  }

  // Process voice input using Whisper API
  async transcribeAudio(audioBlob: Blob): Promise<string> {
    if (!this.openai) {
      throw new Error('OpenAI API key not configured. Please set VITE_OPENAI_API_KEY in your .env file.');
    }

    try {
      const file = new File([audioBlob], 'audio.wav', { type: 'audio/wav' });
      
      const response = await this.openai.audio.transcriptions.create({
        file: file,
        model: 'whisper-1',
        language: 'en',
      });

      return response.text;
    } catch (error) {
      console.error('Error transcribing audio:', error);
      throw new Error('Failed to transcribe audio');
    }
  }

  // Process text input to generate beat suggestions using GPT
  async generateBeatFromText(input: string): Promise<BeatPreset | null> {
    // First try direct mapping (works without API key)
    const directMatch = beatMapper.mapInputToBeat(input);
    if (directMatch) {
      return directMatch;
    }

    // If no OpenAI configured, return a random beat as fallback
    if (!this.openai) {
      console.warn('OpenAI API not configured. Using local beat mapping only.');
      return beatMapper.generateRandomBeat();
    }

    try {
      // If no direct match, use GPT to understand the request
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a drum beat expert. Given a user's description of a drum beat they want, respond with ONLY the most appropriate genre from this list: techno, house, trap, hip-hop, rock, metal, breakbeat. 
            
            If the user describes tempo, energy, or style, map it to the closest genre. For example:
            - "fast and heavy" → metal
            - "chill and laid back" → hip-hop
            - "danceable" → house
            - "driving electronic" → techno
            - "guitar-driven" → rock
            - "powerful and steady" → rock
            
            Respond with ONLY the genre name, nothing else.`
          },
          {
            role: 'user',
            content: input
          }
        ],
        max_tokens: 10,
        temperature: 0.3,
      });

      const suggestedGenre = response.choices[0]?.message?.content?.trim().toLowerCase();
      
      if (suggestedGenre) {
        // Try to find a preset by the suggested genre
        const genrePresets = beatMapper.getPresetsByGenre(suggestedGenre);
        if (genrePresets.length > 0) {
          return genrePresets[0]; // Return the first preset of that genre
        }
      }

      // Fallback to a random beat if nothing matches
      return beatMapper.generateRandomBeat();
    } catch (error) {
      console.error('Error generating beat from text:', error);
      // Fallback to direct mapping or random beat
      return beatMapper.mapInputToBeat(input) || beatMapper.generateRandomBeat();
    }
  }

  // Enhanced beat generation with custom pattern creation
  async generateCustomBeat(description: string): Promise<{
    preset: BeatPreset;
    customPattern?: any;
  }> {
    // If no OpenAI configured, fallback to existing preset
    if (!this.openai) {
      console.warn('OpenAI API not configured. Using existing presets only.');
      const fallbackPreset = await this.generateBeatFromText(description);
      return { preset: fallbackPreset || beatMapper.generateRandomBeat() };
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a drum programming expert. Given a description, create a drum pattern.
            
            Respond with a JSON object containing:
            {
              "genre": "genre name",
              "tempo": number (60-200),
              "pattern": {
                "kick": [array of step numbers 0-15],
                "snare": [array of step numbers 0-15],
                "hihat": [array of step numbers 0-15]
              },
              "name": "descriptive name",
              "description": "brief description"
            }
            
            Steps are numbered 0-15 in a 16-step sequence. Consider the genre and style when placing hits.
            For example, rock typically has kick on 0,8 and snare on 4,12.`
          },
          {
            role: 'user',
            content: description
          }
        ],
        max_tokens: 300,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;
      if (content) {
        try {
          const customBeat = JSON.parse(content);
          
          // Create a custom preset
          const customPreset: BeatPreset = {
            id: `custom-${Date.now()}`,
            name: customBeat.name || 'Custom Beat',
            genre: customBeat.genre || 'custom',
            tempo: customBeat.tempo || 120,
            pattern: customBeat.pattern,
            description: customBeat.description || 'AI-generated custom beat',
            keywords: [customBeat.genre, 'custom', 'ai-generated']
          };

          return { preset: customPreset, customPattern: customBeat };
        } catch (parseError) {
          console.error('Error parsing custom beat JSON:', parseError);
        }
      }

      // Fallback to existing preset
      const fallbackPreset = await this.generateBeatFromText(description);
      return { preset: fallbackPreset || beatMapper.generateRandomBeat() };
    } catch (error) {
      console.error('Error generating custom beat:', error);
      const fallbackPreset = await this.generateBeatFromText(description);
      return { preset: fallbackPreset || beatMapper.generateRandomBeat() };
    }
  }

  // Check if OpenAI API is configured
  isConfigured(): boolean {
    return !!this.openai;
  }

  async generateBeatFromMood(mood: string, intensity: number): Promise<BeatPreset | null> {
    const clampedIntensity = Math.max(0, Math.min(1, intensity || 0.5));

    const fallback = () => {
      return beatMapper.mapInputToBeat(mood) || beatMapper.generateRandomBeat();
    };

    if (!this.openai) {
      return fallback();
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content:
              `You are a drum programming expert. Given a MOOD and INTENSITY (0-1), RETURN STRICT JSON ONLY matching this schema:
{
  "genre": "techno|house|trap|hip-hop|rock|metal|breakbeat|custom",
  "tempo": 60-200,
  "swing": 0.0-0.3,
  "pattern": {
    "kick": number[], "snare": number[], "hihat": number[],
    "openhat"?: number[], "clap"?: number[], "crash"?: number[], "ride"?: number[]
  },
  "accents": { "kick"?: { [step:number]: 0.4-1.0 }, "snare"?: { ... }, "hihat"?: { ... } },
  "name": string, "description": string
}
Rules: steps are integers 0-15; clamp to range; no prose; keep arrays unique & sorted.`
          },
          {
            role: 'user',
            content: `Mood: ${mood}. Intensity: ${clampedIntensity}. Map intensity to tempo/density/swing.`
          }
        ],
        temperature: 0.6,
        max_tokens: 350
      });

      const content = response.choices[0]?.message?.content || '';
      const parsed = JSON.parse(content);

      // Validate and sanitize
      const tempo = Math.max(60, Math.min(200, Number(parsed.tempo) || 120));
      const swing = Math.max(0, Math.min(0.3, Number(parsed.swing) || 0));

      const sanitizeSteps = (arr: number[] = []) => Array.from(new Set(
        (arr || []).map((n: any) => Math.max(0, Math.min(15, Number(n))))
      )).sort((a, b) => a - b);

      const pattern: DrumPattern = {
        kick: sanitizeSteps(parsed?.pattern?.kick),
        snare: sanitizeSteps(parsed?.pattern?.snare),
        hihat: sanitizeSteps(parsed?.pattern?.hihat),
        openhat: sanitizeSteps(parsed?.pattern?.openhat),
        clap: sanitizeSteps(parsed?.pattern?.clap),
        crash: sanitizeSteps(parsed?.pattern?.crash),
        ride: sanitizeSteps(parsed?.pattern?.ride),
        accents: parsed?.accents || undefined
      };

      const preset: BeatPreset = {
        id: `mood-${Date.now()}`,
        name: parsed?.name || `Mood: ${mood}`,
        genre: (parsed?.genre || 'custom'),
        tempo,
        pattern,
        description: parsed?.description || `Generated from mood '${mood}'`,
        keywords: [mood, 'mood', 'gpt-4o'],
        swing
      };

      return preset;
    } catch (err) {
      try {
        return fallback();
      } catch {
        return beatMapper.generateRandomBeat();
      }
    }
  }
}

// Export singleton instance
export const openaiService = new OpenAIService();
