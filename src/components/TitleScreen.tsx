import React from 'react';
import { motion } from 'motion/react';

interface TitleScreenProps {
  onStart: () => void;
  onOptions: () => void;
}

export function TitleScreen({ onStart, onOptions }: TitleScreenProps) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-between py-16 px-8 md:px-20 overflow-hidden">
      <div className="flex-1 w-full flex flex-col items-center justify-center relative z-10">
        {/* Logo and Title */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="flex flex-col items-center gap-6 mb-16"
        >
          <img
            src="https://res.cloudinary.com/dlrlpibmv/image/upload/v1782440212/logo_y9dbee.png"
            alt="Dan Sai Adventure Logo"
            className="w-48 h-auto drop-shadow-[0_0_15px_rgba(244,226,133,0.3)]"
            referrerPolicy="no-referrer"
          />
          <div className="text-center">
            <h1 
              className="text-5xl md:text-7xl font-black tracking-tighter uppercase text-[#f4e285] drop-shadow-lg"
              style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif" }}
            >
              Dan Sai <span className="text-[#c44536]">Adventure</span>
            </h1>
            <p className="text-stone-400 tracking-[0.4em] uppercase text-xs mt-2">Explore the heart of Loei</p>
          </div>
        </motion.div>

        {/* Menu Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-col gap-4 w-64"
        >
          <button
            onClick={onStart}
            className="group flex items-center justify-between px-8 py-5 bg-[#c44536] text-white rounded-tr-3xl transition-all"
          >
            <span className="text-xl font-bold uppercase tracking-widest">เริ่มเกม</span>
            <div className="w-2 h-2 bg-white rotate-45 group-hover:scale-150 transition-transform"></div>
          </button>

          <button
            onClick={onOptions}
            className="group flex items-center justify-between px-8 py-5 border border-stone-700 hover:border-[#f4e285] text-stone-300 hover:text-[#f4e285] transition-all"
          >
            <span className="text-xl font-bold uppercase tracking-widest">ตั้งค่า</span>
            <div className="w-2 h-2 bg-stone-700 rotate-45 group-hover:bg-[#f4e285]"></div>
          </button>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="w-full flex flex-col md:flex-row items-center justify-between border-t border-stone-800 pt-8 gap-4 z-10"
      >
        <div className="flex gap-4 md:gap-8 text-[10px] text-stone-500 uppercase tracking-tighter flex-wrap justify-center">
          <span>Developer: Phi Ta Khon Studio</span>
          <span>Engine: Custom 2.0</span>
          <span>Build: 0.12.24-A</span>
        </div>
        <div className="flex gap-4">
          <div className="w-8 h-8 rounded-full border border-stone-700 flex items-center justify-center opacity-40 text-xs text-stone-500">FB</div>
          <div className="w-8 h-8 rounded-full border border-stone-700 flex items-center justify-center opacity-40 text-xs text-stone-500">IG</div>
          <div className="w-8 h-8 rounded-full border border-stone-700 flex items-center justify-center opacity-40 text-xs text-stone-500">TW</div>
        </div>
      </motion.div>
    </div>
  );
}
