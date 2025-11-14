import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Square, Mic, MicOff } from 'lucide-react';
import { DrumEngine } from '../utils/drumEngine';
import type { DrumPattern, BeatPreset } from '../types';
import { beatMapper } from '../utils/beatPatterns';
import { modalService } from '../utils/modalService';

interface BeatMachineProps {
  className?: string;
}

export const BeatMachine: React.FC<BeatMachineProps> = ({ className = '' }) => {
  const [drumEngine] = useState(() => new DrumEngine());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [pattern, setPattern] = useState<DrumPattern>({ kick: [], snare: [], hihat: [] });
  const [tempo, setTempo] = useState(120);
  const [currentPreset, setCurrentPreset] = useState<BeatPreset | null>(null);
  const [textInput, setTextInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [suggestions, setSuggestions] = useState<BeatPreset[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isOpenAIConfigured, setIsOpenAIConfigured] = useState(false);
  const [moodInput, setMoodInput] = useState('');
  const [intensity, setIntensity] = useState(0.6);
  const [useMoodGenerator, setUseMoodGenerator] = useState(true);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Initialize drum engine
  useEffect(() => {
    const initEngine = async () => {
      await drumEngine.initialize();
      
      // Set up step callback
      const stepCallback = (step: number) => {
        setCurrentStep(step);
      };
      
      drumEngine.onStepChange(stepCallback);
      
      setIsOpenAIConfigured(modalService.isConfigured());
      
      // Load default preset
      const defaultPreset = beatMapper.getPresetById('rock-classic');
      if (defaultPreset) {
        loadPreset(defaultPreset);
      }
      
      return () => {
        drumEngine.removeStepCallback(stepCallback);
      };
    };
    
    initEngine();
  }, [drumEngine]);

  // Load a preset into the machine
  const loadPreset = useCallback((preset: BeatPreset) => {
    setCurrentPreset(preset);
    setPattern(preset.pattern);
    setTempo(preset.tempo);
    drumEngine.setPattern(preset.pattern);
    drumEngine.setTempo(preset.tempo);
    drumEngine.setSwing(preset.swing ?? 0);
  }, [drumEngine]);

  // Handle play/pause
  const handlePlayPause = () => {
    if (isPlaying) {
      drumEngine.pause();
      setIsPlaying(false);
    } else {
      drumEngine.play();
      setIsPlaying(true);
    }
  };

  // Handle stop
  const handleStop = () => {
    drumEngine.stop();
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const handleClear = () => {
    const empty: DrumPattern = { kick: [], snare: [], hihat: [], openhat: [], clap: [], crash: [], ride: [], accents: {} };
    setPattern(empty);
    drumEngine.setPattern(empty);
  };

  // Handle tempo change
  const handleTempoChange = (newTempo: number) => {
    setTempo(newTempo);
    drumEngine.setTempo(newTempo);
  };

  // Toggle step in pattern
  const toggleStep = (drum: keyof DrumPattern, step: number) => {
    if (drum === 'accents') return;
    const newPattern = { ...pattern } as DrumPattern;
    const drumSteps: number[] = (newPattern[drum] as number[]) || [];
    
    if (drumSteps.includes(step)) {
      newPattern[drum] = drumSteps.filter((s: number) => s !== step) as any;
    } else {
      newPattern[drum] = ([...drumSteps, step] as number[]).sort((a, b) => a - b) as any;
    }
    
    setPattern(newPattern);
    drumEngine.setPattern(newPattern);
  };

  // Handle text input for beat generation
  const handleTextSubmit = async () => {
    const input = useMoodGenerator ? moodInput : textInput;
    if (!input.trim()) return;
    setIsProcessing(true);
    try {
      if (useMoodGenerator) {
        const preset = await modalService.generateBeatFromMood(input, intensity);
        if (preset) loadPreset(preset);
      } else {
        const preset = await modalService.generateBeatFromText(input);
        if (preset) loadPreset(preset);
      }
    } catch (error) {
      console.error('Error generating beat:', error);
      const fallback = beatMapper.mapInputToBeat(input);
      if (fallback) loadPreset(fallback);
    } finally {
      setIsProcessing(false);
      setShowSuggestions(false);
    }
  };

  // Handle text input change with suggestions
  const handleTextInputChange = (value: string) => {
    setTextInput(value);
    if (value.trim()) {
      const newSuggestions = beatMapper.getSuggestions(value, 3);
      setSuggestions(newSuggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  // Start voice recording
  const startRecording = async () => {
    if (!isOpenAIConfigured) {
      alert('Voice input requires Modal service configuration. Please set VITE_MODAL_BASE_URL.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        await processVoiceInput(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Error accessing microphone. Please check your browser permissions.');
    }
  };

  // Stop voice recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Process voice input
  const processVoiceInput = async (audioBlob: Blob) => {
    setIsProcessing(true);
    try {
      const transcription = await modalService.transcribeAudio(audioBlob);
      if (useMoodGenerator) {
        setMoodInput(transcription);
        const preset = await modalService.generateBeatFromMood(transcription, intensity);
        if (preset) loadPreset(preset);
      } else {
        setTextInput(transcription);
        const preset = await modalService.generateBeatFromText(transcription);
        if (preset) loadPreset(preset);
      }
    } catch (error) {
      console.error('Error processing voice input:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Manual drum trigger
  const triggerDrum = (drum: keyof DrumPattern) => {
    if (drum === 'accents') return;
    drumEngine.triggerDrum(drum as any);
  };

  const drumTracks = [
    { name: 'KICK', key: 'kick' as keyof DrumPattern, color: 'bg-green-500' },
    { name: 'SNARE', key: 'snare' as keyof DrumPattern, color: 'bg-green-500' },
    { name: 'HI-HAT', key: 'hihat' as keyof DrumPattern, color: 'bg-green-500' },
    { name: 'OPEN-HAT', key: 'openhat' as keyof DrumPattern, color: 'bg-green-500' },
    { name: 'CLAP', key: 'clap' as keyof DrumPattern, color: 'bg-green-500' },
  ];

  return (
    <div className={`bg-gray-100 border-2 border-gray-400 rounded-lg p-6 font-mono ${className}`}>
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold text-neon-green mb-2">BEAT MACHINE</h1>
        <div className="text-gray-600 text-sm">
          {currentPreset ? `${currentPreset.name} - ${currentPreset.genre.toUpperCase()}` : 'NO PRESET LOADED'}
        </div>
      </div>

      {/* Input Section */}
      <div className="mb-6 space-y-4">
        <div className="relative">
          <div className="flex gap-2">
            <input
              type="text"
              value={useMoodGenerator ? moodInput : textInput}
              onChange={(e) => {
                const v = e.target.value;
                if (useMoodGenerator) {
                  setMoodInput(v);
                } else {
                  handleTextInputChange(v);
                }
              }}
              placeholder={useMoodGenerator ? "Describe the mood (e.g., 'uplifting dreamy', 'dark aggressive')" : "Describe the beat (e.g., 'hip hop groove', 'techno drive')"}
              className="flex-1 bg-retro-purple border border-electric-blue px-4 py-2 text-white placeholder-light-gray focus:outline-none focus:ring-2 focus:ring-neon-green"
              onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit()}
            />
            <button
              onClick={handleTextSubmit}
              disabled={isProcessing || !(useMoodGenerator ? moodInput.trim() : textInput.trim())}
              className="pixel-button disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'GENERATING...' : 'GENERATE'}
            </button>
            <button
              onClick={() => setUseMoodGenerator(!useMoodGenerator)}
              className={`pixel-button ${useMoodGenerator ? 'bg-neon-green text-black' : ''}`}
            >
              {useMoodGenerator ? 'MOOD (GPT-4o)' : 'GENRE'}
            </button>
          </div>
          {useMoodGenerator && (
            <div className="flex items-center gap-3 text-gray-700 mt-2">
              <span>Intensity</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={intensity}
                onChange={(e) => setIntensity(parseFloat(e.target.value))}
                className="w-40"
              />
              <span className="w-12 text-gray-700">{intensity.toFixed(2)}</span>
            </div>
          )}
          
          {/* Suggestions dropdown */}
          {!useMoodGenerator && showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-gray-100 border border-gray-400 mt-1 z-10">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  onClick={() => {
                    loadPreset(suggestion);
                    setTextInput(suggestion.name);
                    setShowSuggestions(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-200 text-gray-700 border-b border-gray-300 last:border-b-0"
                >
                  <div className="font-bold">{suggestion.name}</div>
                  <div className="text-sm text-gray-600">{suggestion.description}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Voice Input */}
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing || !isOpenAIConfigured}
            className={`pixel-button flex items-center gap-2 ${
              isRecording ? 'bg-red-500 animate-pulse' : ''
            } disabled:opacity-50`}
          >
            {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
            {isRecording ? 'STOP RECORDING' : 'VOICE INPUT'}
          </button>
          {!isOpenAIConfigured && (
            <div className="text-xs text-gray-600 text-center">
              Voice input requires Modal service configuration
            </div>
          )}
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex justify-center items-center gap-4 mb-6">
        <button onClick={handlePlayPause} className="pixel-button flex items-center gap-2">
          {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          {isPlaying ? 'PAUSE' : 'PLAY'}
        </button>
        <button onClick={handleStop} className="pixel-button flex items-center gap-2">
          <Square size={20} />
          STOP
        </button>
        <button onClick={handleClear} className="pixel-button flex items-center gap-2">
          CLEAR
        </button>
        <div className="flex items-center gap-2 text-gray-700">
          <span>BPM:</span>
          <input
            type="range"
            min="60"
            max="200"
            value={tempo}
            onChange={(e) => handleTempoChange(parseInt(e.target.value))}
            className="w-20"
          />
          <span className="w-12 text-gray-700">{tempo}</span>
        </div>
      </div>

      {/* Sequencer Grid */}
      <div className="mb-6">
        <div className="grid grid-cols-17 gap-3 mb-4">
          {/* Header row */}
          <div></div>
          {Array.from({ length: 16 }, (_, i) => (
            <div key={i} className="text-center text-xs text-gray-600 font-bold">
              {i + 1}
            </div>
          ))}
          
          {/* Drum tracks */}
          {drumTracks.map((track) => (
            <React.Fragment key={track.key}>
              <div className="flex items-center mr-10">
                <button
                  onClick={() => triggerDrum(track.key)}
                  className={`pixel-button text-xs px-2 py-1 ${track.color} text-white whitespace-nowrap min-w-fit`}
                >
                  {track.name}
                </button>
              </div>
              {Array.from({ length: 16 }, (_, step) => {
                const isActive = Array.isArray(pattern[track.key]) && (pattern[track.key] as number[]).includes(step);
                const isCurrentStep = isPlaying && currentStep === step;
                
                return (
                  <button
                    key={step}
                    onClick={() => toggleStep(track.key, step)}
                    className={`sequencer-step ${isActive ? 'active' : ''} ${
                      isCurrentStep ? 'playing' : ''
                    }`}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Preset Quick Access */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {beatMapper.getGenres().slice(0, 5).map((genre) => {
          const preset = beatMapper.getPresetsByGenre(genre)[0];
          const isSelected = currentPreset?.genre === genre;
          return (
            <button
              key={genre}
              onClick={() => preset && loadPreset(preset)}
              className={`pixel-button text-xs py-1 transition-colors ${
                isSelected 
                  ? 'bg-neon-green text-black border-neon-green shadow-lg' 
                  : 'hover:bg-gray-600'
              }`}
            >
              {genre.toUpperCase()}
            </button>
          );
        })}
      </div>
    </div>
  );
};
