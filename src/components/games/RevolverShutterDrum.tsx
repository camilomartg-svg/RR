import React from 'react';

export type DrumState = 'idle' | 'spinning' | 'correct' | 'wrong' | 'revealed';

interface RevolverShutterDrumProps {
  rotationDeg: number;
  drumState: DrumState;
  progressRatio: number; // 0 to 1
  activeChamberIndex: number; // 0..5
  onSpinClick?: () => void;
  disabled?: boolean;
}

const CHAMBER_ANGLES = [0, 60, 120, 180, 240, 300];

export const RevolverShutterDrum: React.FC<RevolverShutterDrumProps> = ({
  rotationDeg,
  drumState,
  progressRatio,
  activeChamberIndex,
  onSpinClick,
  disabled = false,
}) => {
  const apertureScale =
    drumState === 'revealed'
      ? 1.32
      : 0.58 + Math.min(1, Math.max(0, progressRatio)) * 0.32;

  const isRecoiling = drumState === 'wrong';

  return (
    <div
      className={`relative flex flex-col items-center justify-center ${
        isRecoiling ? 'animate-drum-recoil' : ''
      }`}
    >
      {/* Clean minimalist 12-o'clock pointer */}
      <div className="mb-2 pointer-events-none">
        <svg viewBox="0 0 18 11" className="w-4 h-2.5" aria-hidden="true">
          <polygon points="9,10 1,1 17,1" fill="#FFFFFF" opacity="0.92" />
        </svg>
      </div>

      {/* Minimalist Two-Tone White & Ruxa-Red Revolver Shutter Drum */}
      <button
        type="button"
        onClick={onSpinClick}
        disabled={disabled}
        title={disabled ? undefined : 'Girar tambor y cambiar pregunta'}
        aria-label="Tambor obturador de Ruleta Ruxa — pulsar para girar"
        className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[#FFFFFF]/12 p-2 transition-transform duration-200 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          disabled ? 'cursor-default' : 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
        }`}
      >
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="ruxaApertureClip">
              <circle cx="110" cy="110" r="30" />
            </clipPath>
          </defs>

          {/* Subtle outer ring */}
          <circle
            cx="110"
            cy="110"
            r="102"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />

          {/* Rotating 6-chamber white cylinder matching the official Ruleta Ruxa logo */}
          <g
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transformOrigin: '110px 110px',
              transition: 'transform 540ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Pure white cylinder disk */}
            <circle cx="110" cy="110" r="92" fill="#FFFFFF" />

            {/* 6 Red chamber cutouts faithful to the logo */}
            {CHAMBER_ANGLES.map((angle, idx) => {
              const rad = ((angle - 90) * Math.PI) / 180;
              const cx = 110 + Math.cos(rad) * 58;
              const cy = 110 + Math.sin(rad) * 58;
              const isHotChamber = idx === activeChamberIndex % 6;

              return (
                <g key={`chamber-${idx}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="18"
                    fill={isHotChamber ? '#B90E2C' : '#ED1B3E'}
                  />
                  {isHotChamber && (
                    <circle cx={cx} cy={cy} r="5.5" fill="#FFFFFF" />
                  )}
                </g>
              );
            })}
          </g>

          {/* Central Camera Aperture Ring */}
          <circle cx="110" cy="110" r="31" fill="#ED1B3E" />

          {/* Clean Iris Shutter Blades */}
          <g clipPath="url(#ruxaApertureClip)">
            {CHAMBER_ANGLES.map((angle, idx) => (
              <g
                key={`blade-${idx}`}
                style={{
                  transform: `rotate(${
                    angle + (drumState === 'revealed' ? 38 : progressRatio * 20)
                  }deg) translate(${(apertureScale - 0.58) * 14}px, -4px)`,
                  transformOrigin: '110px 110px',
                  transition: 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <path
                  d="M110 78 L142 94 L122 114 L98 104 Z"
                  fill={idx % 2 === 0 ? '#C91232' : '#B50E2B'}
                  stroke="#FFFFFF"
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
              </g>
            ))}

            {/* Clean center axle dot matching the logo */}
            <circle
              cx="110"
              cy="110"
              r={drumState === 'revealed' ? 14 : 9 + progressRatio * 3}
              fill="#FFFFFF"
              style={{ transition: 'all 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
            <circle
              cx="110"
              cy="110"
              r="4.5"
              fill={drumState === 'wrong' ? '#18181B' : '#ED1B3E'}
            />
          </g>
        </svg>
      </button>
    </div>
  );
};
