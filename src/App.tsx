
import { BeatMachine } from './components/BeatMachine';

function App() {
  return (
    <div className="min-h-screen retro-grid p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-light-gray text-lg font-mono">
            Create beats with AI-powered voice commands and manual sequencing
          </p>
        </div>
        
        <BeatMachine className="max-w-4xl mx-auto" />
        
        <div className="text-center mt-8 text-light-gray text-sm font-mono">
          <p>Try saying: "Create a heavy metal beat" or "Make some chill hip hop drums"</p>
          <p className="mt-2">Click the sequencer grid to manually edit your beats</p>
        </div>
      </div>
    </div>
  );
}

export default App;
