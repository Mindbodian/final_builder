import React, { useState } from 'react';
import { Gamepad2, FlaskConical } from 'lucide-react';
import SimulatorApp from './App';
import PracticeMode from './PracticeMode';

const MainApp: React.FC = () => {
  const [mode, setMode] = useState<'simulator' | 'practice'>('simulator');

  React.useEffect(() => {
    const onEnterPractice = () => setMode('practice');
    const onEnterSimulator = () => setMode('simulator');
    // Use explicit global event names to avoid conflicting with inline practice overlay
    window.addEventListener('enter-practice-global', onEnterPractice as EventListener);
    window.addEventListener('enter-simulator-global', onEnterSimulator as EventListener);
    return () => {
      window.removeEventListener('enter-practice-global', onEnterPractice as EventListener);
      window.removeEventListener('enter-simulator-global', onEnterSimulator as EventListener);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Mode toggle removed — use in-app Practice button to switch modes via events */}

      {/* Content */}
      {mode === 'practice' ? <PracticeMode /> : <SimulatorApp />}
    </div>
  );
};

export default MainApp;
