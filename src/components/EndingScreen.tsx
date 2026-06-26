import React from 'react';
import { motion } from 'motion/react';

interface EndingScreenProps {
  onBackToTitle: () => void;
}

export function EndingScreen({ onBackToTitle }: EndingScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 2 }}
      className="w-full h-screen flex flex-col items-center justify-center bg-black relative z-10 p-8 text-center"
    >
      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1, duration: 2 }}
        className="text-6xl md:text-8xl font-black text-[#f4e285] tracking-[0.2em] uppercase mb-8"
      >
        Victory
      </motion.h1>
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 3, duration: 2 }}
        className="text-stone-300 text-lg md:text-2xl max-w-2xl font-light leading-relaxed tracking-wider"
      >
        You have vanquished the final guardian and claimed your place among the stars. The realm is safe, for now.
      </motion.p>
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 5, duration: 1 }}
        onClick={onBackToTitle}
        className="mt-16 px-8 py-4 border-2 border-[#c44536] text-[#c44536] hover:bg-[#c44536] hover:text-white transition-all font-bold uppercase tracking-[0.3em] text-sm md:text-base rounded-sm"
      >
        Return
      </motion.button>
    </motion.div>
  );
}
