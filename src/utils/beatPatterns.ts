import type { BeatPreset } from '../types';

export const BEAT_PRESETS: BeatPreset[] = [
  {
    id: 'techno-drive',
    name: 'Techno Drive',
    genre: 'techno',
    tempo: 132,
    pattern: {
      kick: [0, 4, 8, 12],
      snare: [],
      hihat: [1, 3, 5, 7, 9, 11, 13, 15],
      openhat: [6, 14],
      clap: [4, 12],
    },
    description: 'Driving techno beat with relentless four-on-the-floor kick and tight hi-hats',
    keywords: ['techno', 'driving', 'minimal', 'four on the floor', 'electronic', 'underground', 'berlin', 'open hat', 'clap']
  },
  {
    id: 'hip-hop-groove',
    name: 'Hip Hop Groove',
    genre: 'hip-hop',
    tempo: 90,
    pattern: {
      kick: [0, 6, 10, 14],
      snare: [4, 12],
      hihat: [2, 6, 10, 14],
      openhat: [7, 15],
      clap: [4, 12],
    },
    description: 'Laid-back hip hop groove with syncopated kick and classic boom-bap feel',
    keywords: ['hip hop', 'rap', 'groove', 'syncopated', 'laid back', 'chill', 'boom bap', 'classic', 'clap', 'open hat']
  },
  {
    id: 'house-classic',
    name: 'House Classic',
    genre: 'house',
    tempo: 124,
    pattern: {
      kick: [0, 4, 8, 12],
      snare: [4, 12],
      hihat: [2, 6, 10, 14],
      openhat: [7, 15],
      clap: [4, 12],
    },
    description: 'Classic house beat with four-on-the-floor kick, crisp snare, and signature open hi-hats',
    keywords: ['house', 'classic', 'four on the floor', 'dance', 'club', 'chicago', 'disco', 'groove', 'open hat', 'clap']
  },


  {
    id: 'trap-melodic',
    name: 'Trap Melodic',
    genre: 'trap',
    tempo: 135,
    pattern: {
      kick: [0, 6, 10],
      snare: [8],
      hihat: [1, 2, 4, 5, 6, 7, 9, 11, 13, 14, 15],
      clap: [8],
      openhat: [15],
    },
    description: 'Melodic trap beat with syncopated kick and intricate hi-hat patterns',
    keywords: ['trap', 'melodic', 'modern', 'syncopated', 'intricate', 'atlanta', 'emotional', 'clap', 'open hat']
  },
  {
    id: 'rock-classic',
    name: 'Rock Classic',
    genre: 'rock',
    tempo: 120,
    pattern: {
      kick: [0, 8],
      snare: [4, 12],
      hihat: [0, 2, 4, 6, 8, 10, 12, 14],
    },
    description: 'Classic rock beat at the genre sweet spot of 120 BPM with steady kick and driving hi-hats',
    keywords: ['rock', 'classic', 'driving', 'steady', 'standard', 'guitar', 'powerful', 'beatles', 'stones']
  },
  {
    id: 'metal-blast',
    name: 'Metal Blast',
    genre: 'metal',
    tempo: 160,
    pattern: {
      kick: [0, 2, 4, 6, 8, 10, 12, 14],
      snare: [4, 12],
      hihat: [1, 3, 5, 7, 9, 11, 13, 15],
    },
    description: 'Aggressive metal beat with double bass',
    keywords: ['metal', 'heavy', 'aggressive', 'double bass', 'blast', 'intense']
  },
  {
    id: 'trap-808',
    name: 'Trap 808',
    genre: 'trap',
    tempo: 140,
    pattern: {
      kick: [0, 6, 12],
      snare: [8],
      hihat: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15],
      clap: [8],
      openhat: [15],
    },
    description: 'Modern trap beat at optimal 140 BPM with heavy 808 kicks and signature rapid-fire hi-hats',
    keywords: ['trap', '808', 'modern', 'hip hop', 'atlanta', 'heavy bass', 'rapid', 'snappy', 'mainstream', 'clap', 'open hat']
  },
  {
    id: 'breakbeat',
    name: 'Breakbeat',
    genre: 'breakbeat',
    tempo: 130,
    pattern: {
      kick: [0, 6, 10],
      snare: [4, 13],
      hihat: [2, 8, 12, 14],
      openhat: [10, 14],
      clap: [12],
    },
    description: 'Classic breakbeat pattern with syncopated snare',
    keywords: ['breakbeat', 'amen break', 'jungle', 'drum and bass', 'syncopated', 'open hat', 'clap']
  }
];

export class BeatMapper {
  private presets: BeatPreset[] = BEAT_PRESETS;

  // Map user input to beat patterns using keyword matching
  mapInputToBeat(input: string): BeatPreset | null {
    const normalizedInput = input.toLowerCase().trim();
    
    // Direct genre matching
    const genreMatch = this.presets.find(preset => 
      preset.genre.toLowerCase() === normalizedInput ||
      preset.name.toLowerCase().includes(normalizedInput)
    );
    
    if (genreMatch) {
      return genreMatch;
    }

    // Keyword matching with scoring
    const scores = this.presets.map(preset => {
      let score = 0;
      
      // Check if any keywords match
      preset.keywords.forEach(keyword => {
        if (normalizedInput.includes(keyword.toLowerCase())) {
          score += keyword.length; // Longer matches get higher scores
        }
      });
      
      // Check description matching
      if (preset.description.toLowerCase().includes(normalizedInput)) {
        score += 5;
      }
      
      return { preset, score };
    });

    // Find the best match
    const bestMatch = scores.reduce((best, current) => 
      current.score > best.score ? current : best
    );

    return bestMatch.score > 0 ? bestMatch.preset : null;
  }

  // Get beat suggestions based on partial input
  getSuggestions(input: string, limit: number = 5): BeatPreset[] {
    const normalizedInput = input.toLowerCase().trim();
    
    if (!normalizedInput) {
      return this.presets.slice(0, limit);
    }

    const matches = this.presets.filter(preset => 
      preset.name.toLowerCase().includes(normalizedInput) ||
      preset.genre.toLowerCase().includes(normalizedInput) ||
      preset.keywords.some(keyword => 
        keyword.toLowerCase().includes(normalizedInput)
      )
    );

    return matches.slice(0, limit);
  }

  // Get all presets by genre
  getPresetsByGenre(genre: string): BeatPreset[] {
    return this.presets.filter(preset => 
      preset.genre.toLowerCase() === genre.toLowerCase()
    );
  }

  // Get all available genres
  getGenres(): string[] {
    return [...new Set(this.presets.map(preset => preset.genre))];
  }

  // Get preset by ID
  getPresetById(id: string): BeatPreset | null {
    return this.presets.find(preset => preset.id === id) || null;
  }

  // Add custom preset
  addCustomPreset(preset: BeatPreset): void {
    this.presets.push(preset);
  }

  // Generate random beat based on genre
  generateRandomBeat(genre?: string): BeatPreset {
    const availablePresets = genre 
      ? this.getPresetsByGenre(genre)
      : this.presets;
    
    const randomIndex = Math.floor(Math.random() * availablePresets.length);
    return availablePresets[randomIndex];
  }
}

// Export singleton instance
export const beatMapper = new BeatMapper();
