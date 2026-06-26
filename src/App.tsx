import React, { useState } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { OptionsScreen } from './components/OptionsScreen';
import { GameScreen } from './components/GameScreen';
import { EndingScreen } from './components/EndingScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Screen, Controls, defaultControls } from './types';
import { AnimatePresence } from 'motion/react';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('title');
  const [controls, setControls] = useState<Controls>(defaultControls);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#1a1c18] font-sans selection:bg-[#c44536]/30 text-stone-100 relative overflow-hidden">
      {/* Background Decorative Elements */}
      {currentScreen !== 'game' && currentScreen !== 'ending' && (
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none z-0">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full border-[20px] border-[#c44536]"></div>
          <div className="absolute -bottom-24 -right-24 w-[500px] h-[500px] rounded-full border-[1px] border-[#f4e285]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-center justify-center">
            <div className="w-full h-[1px] bg-stone-500 rotate-12 absolute"></div>
            <div className="w-full h-[1px] bg-stone-500 -rotate-12 absolute"></div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {currentScreen === 'title' && (
          <TitleScreen
            key="title"
            onStart={() => setCurrentScreen('game')}
            onOptions={() => setCurrentScreen('options')}
          />
        )}
        
        {currentScreen === 'options' && (
          <OptionsScreen
            key="options"
            controls={controls}
            onSave={(newControls) => setControls(newControls)}
            onBack={() => setCurrentScreen('title')}
          />
        )}

        {currentScreen === 'game' && (
          <GameScreen key="game" onBack={() => setCurrentScreen('title')} onEnding={() => setCurrentScreen('ending')} />
        )}

        {currentScreen === 'ending' && (
          <EndingScreen key="ending" onBackToTitle={() => setCurrentScreen('title')} />
        )}
      </AnimatePresence>
    </div>
    </ErrorBoundary>
  );
}
