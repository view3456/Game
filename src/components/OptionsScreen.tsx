import React, { useState, useEffect } from 'react';
import { Controls, defaultControls } from '../types';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';

interface OptionsScreenProps {
  controls: Controls;
  onSave: (controls: Controls) => void;
  onBack: () => void;
}

export function OptionsScreen({ controls, onSave, onBack }: OptionsScreenProps) {
  const [localControls, setLocalControls] = useState<Controls>(controls);
  const [editingKey, setEditingKey] = useState<keyof Controls | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (editingKey) {
        e.preventDefault();
        setLocalControls((prev) => ({ ...prev, [editingKey]: e.code }));
        setEditingKey(null);
      }
    };

    if (editingKey) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [editingKey]);

  const handleSave = () => {
    onSave(localControls);
    onBack();
  };

  const controlLabels: Record<keyof Controls, string> = {
    up: 'เดินหน้า',
    down: 'ถอยหลัง',
    left: 'เลี้ยวซ้าย',
    right: 'เลี้ยวขวา',
    action: 'ใช้ความสามารถ',
    jump: 'กระโดด',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center justify-center min-h-screen p-6 relative z-10"
    >
      <div className="w-full max-w-[480px] bg-stone-900/80 border border-stone-700 p-8 rounded-sm backdrop-blur-sm">
        <div className="flex items-center justify-between mb-8 border-b border-stone-800 pb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-stone-800 rounded-full transition-colors text-stone-400"
              title="กลับ"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-2xl font-bold text-stone-100 uppercase tracking-wider">ตั้งค่าการควบคุม</h2>
          </div>
          <span className="text-[10px] bg-stone-700 px-2 py-1 text-stone-400 rounded">GAMEPAD READY</span>
        </div>

        <div className="grid grid-cols-2 gap-y-6 gap-x-12">
          {(Object.keys(localControls) as Array<keyof Controls>).map((key) => (
            <div key={key} className="flex flex-col gap-2">
              <span className="text-[10px] text-stone-500 uppercase tracking-widest">{controlLabels[key]}</span>
              <button
                onClick={() => setEditingKey(key)}
                className={`h-12 border flex items-center justify-center text-xl font-bold transition-all ${
                  editingKey === key
                    ? 'bg-[#c44536]/20 border-[#c44536] text-[#c44536] animate-pulse'
                    : 'bg-stone-800 border-stone-600 hover:border-stone-500 text-stone-100'
                }`}
              >
                {editingKey === key ? '...' : formatKeyCode(localControls[key])}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={() => setLocalControls(defaultControls)}
            className="px-6 py-2 text-xs font-bold uppercase tracking-widest text-stone-400 hover:text-white"
          >
            รีเซ็ตทั้งหมด
          </button>
          <button
            onClick={handleSave}
            className="px-8 py-2 bg-[#f4e285] text-stone-900 text-xs font-bold uppercase tracking-widest ml-4 hover:bg-yellow-200 transition-colors"
          >
            บันทึกค่า
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function formatKeyCode(code: string): string {
  if (code.startsWith('Arrow')) {
    return code.replace('Arrow', 'ลูกศร ');
  }
  if (code.startsWith('Key')) {
    return code.replace('Key', '');
  }
  if (code === 'Space') return 'Space';
  return code;
}
