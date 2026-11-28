import React, { useEffect, useRef } from 'react';

interface AudioWaveformProps {
  isActive: boolean;
  barCount?: number;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  isActive,
  barCount = 36,
}) => {
  const bars = Array.from({ length: barCount }, (_, i) => i);

  return (
    <div className="flex items-center justify-center gap-[3px] h-10 w-full px-2 overflow-hidden">
      {bars.map((i) => {
        // Generate pseudo-harmonic heights
        const delay = (i % 12) * 0.08;
        const baseHeight = 12 + Math.sin(i * 0.4) * 8;
        
        return (
          <div
            key={i}
            className={`w-1 rounded-full transition-all duration-150 ${
              isActive
                ? 'bg-gradient-to-t from-amber-500 via-amber-300 to-emerald-400'
                : 'bg-slate-700/60 light:bg-slate-300'
            }`}
            style={{
              height: isActive ? undefined : `${baseHeight}px`,
              animation: isActive ? `wave-pulse 1.2s ease-in-out infinite alternate` : 'none',
              animationDelay: `${delay}s`,
              minHeight: '4px',
            }}
          />
        );
      })}
    </div>
  );
};
