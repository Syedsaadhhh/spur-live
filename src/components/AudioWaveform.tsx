import React from 'react';

interface AudioWaveformProps {
  isActive: boolean;
  audioData: Uint8Array;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({
  isActive,
  audioData,
}) => {
  // 32 frequency bands rendered with dynamic amplitude
  const bars = Array.from(audioData.slice(0, 32));

  return (
    <div className="flex items-center justify-center gap-[3px] h-9 w-full px-2 overflow-hidden">
      {bars.map((amplitude, i) => {
        // Calculate dynamic height between 4px and 32px based on real microphone input
        const normalizedHeight = isActive 
          ? Math.max(4, Math.round((amplitude / 255) * 32))
          : 4;

        return (
          <div
            key={i}
            className={`w-1 rounded-full transition-all duration-75 ${
              isActive
                ? normalizedHeight > 18
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
                : 'bg-slate-700/50'
            }`}
            style={{
              height: `${normalizedHeight}px`,
            }}
          />
        );
      })}
    </div>
  );
};
