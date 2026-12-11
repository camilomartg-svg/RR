import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Film,
  Lock,
  Maximize2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { POINTS_PER_VIDEO_MILESTONE } from '../../data/games';
import { DrivePhoto, GameMode, UnlockedVideoRecord } from '../../types';
import { soundEngine } from '../../services/sound';

const PHOTO_LOCK_SECONDS = 10;

interface RevealedPhotoStageProps {
  photo: DrivePhoto;
  imageUrl: string;
  summaryMetric: string;
  earnedPoints: number | null;
  totalPoints: number;
  nextMilestonePoints: number;
  milestonePointsStep?: number;
  gameMode: GameMode;
  initialCensored?: boolean;
  isLastPhotoInSession: boolean;
  pauseLockTimer?: boolean;
  unlockedVideoPrize: UnlockedVideoRecord | null;
  onPlayVideoPrize: (video: UnlockedVideoRecord) => void;
  onNextTurn: () => void;
  onCensorChange?: (photoId: string, isCensored: boolean) => void;
  onLockStateChange?: (isLocked: boolean) => void;
}

export const RevealedPhotoStage: React.FC<RevealedPhotoStageProps> = ({
  photo,
  imageUrl,
  summaryMetric,
  earnedPoints,
  totalPoints,
  nextMilestonePoints,
  milestonePointsStep = POINTS_PER_VIDEO_MILESTONE,
  gameMode,
  initialCensored = false,
  isLastPhotoInSession,
  pauseLockTimer = false,
  unlockedVideoPrize,
  onPlayVideoPrize,
  onNextTurn,
  onCensorChange,
  onLockStateChange,
}) => {
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  // Photo automatically opens enlarged (fullscreen) during the 10-second lock
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [isPardonedBlur, setIsPardonedBlur] = useState<boolean>(
    gameMode === 'light' ? initialCensored : false
  );
  const [lockSecondsRemaining, setLockSecondsRemaining] = useState<number>(PHOTO_LOCK_SECONDS);

  const canCensor = gameMode === 'light';
  const isPhotoLocked = lockSecondsRemaining > 0;

  // Reset 10-second lock and auto-open enlarged fullscreen view for each new revealed photo
  useEffect(() => {
    setLockSecondsRemaining(PHOTO_LOCK_SECONDS);
    setIsPardonedBlur(gameMode === 'light' ? initialCensored : false);
    setIsFullscreen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id]);

  // Enforce Hard mode has zero blur
  useEffect(() => {
    if (!canCensor && isPardonedBlur) {
      setIsPardonedBlur(false);
    }
  }, [canCensor, isPardonedBlur]);

  // Notify parent when 10-second lock state changes
  useEffect(() => {
    onLockStateChange?.(isPhotoLocked);
  }, [isPhotoLocked, onLockStateChange]);

  // 10-second non-dismissible countdown timer (pauses while a reward video modal is on top)
  useEffect(() => {
    if (pauseLockTimer || lockSecondsRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setLockSecondsRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pauseLockTimer, lockSecondsRemaining]);

  // Allow Escape to close enlarged view ONLY after the 10-second lock finishes
  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPhotoLocked && !pauseLockTimer) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen, isPhotoLocked, pauseLockTimer]);

  const milestoneBase = Math.max(0, nextMilestonePoints - milestonePointsStep);
  const milestoneSpan = Math.max(1, milestonePointsStep);
  const currentInSegment = totalPoints - milestoneBase;
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round((currentInSegment / milestoneSpan) * 100))
  );
  const pointsRemaining = Math.max(0, nextMilestonePoints - totalPoints);

  const lockProgressPct = Math.round(
    ((PHOTO_LOCK_SECONDS - lockSecondsRemaining) / PHOTO_LOCK_SECONDS) * 100
  );

  const handleToggleBlur = () => {
    if (!canCensor) return;
    soundEngine.playDryClick();
    setIsPardonedBlur((prev) => {
      const next = !prev;
      onCensorChange?.(photo.id, next);
      return next;
    });
  };

  return (
    <div className="space-y-6 animate-[fadeIn_280ms_ease-out]">
      {/* Video Reward Banner */}
      {unlockedVideoPrize && (
        <div className="max-w-5xl mx-auto rounded-2xl bg-[#ED1B3E] text-[#FFFFFF] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#FFFFFF]" />
            </div>
            <div>
              <p className="text-sm font-bold">
                Meta de {unlockedVideoPrize.milestonePoints} puntos alcanzada · Recompensa desbloqueada
              </p>
              <p className="mt-0.5 text-xs text-white/85 truncate">
                {unlockedVideoPrize.videoName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPlayVideoPrize(unlockedVideoPrize)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFFFF] text-xs font-bold text-[#ED1B3E] hover:bg-[#FFF1F3] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <Film className="w-4 h-4" />
            <span>Ver recompensa</span>
          </button>
        </div>
      )}

      {/* Clean White Polaroid Evidence Frame */}
      <div className="max-w-5xl mx-auto">
        <div className="relative rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-sm overflow-hidden">
          {/* Clean Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#EFEFF4]">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#ED1B3E]">Foto revelada</span>
              <span className="text-[#D4D4DC]" aria-hidden="true">·</span>
              <span className="font-mono font-medium text-[#636370] tabular-nums">
                {earnedPoints !== null && earnedPoints !== 0
                  ? `${earnedPoints > 0 ? `+${earnedPoints}` : earnedPoints} ${
                      Math.abs(earnedPoints) === 1 ? 'pto' : 'pts'
                    }`
                  : summaryMetric}
              </span>
              <span className="text-[#D4D4DC]" aria-hidden="true">·</span>
              {isPhotoLocked ? (
                <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#ED1B3E] tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {pauseLockTimer
                      ? `Pausada (${lockSecondsRemaining}s)`
                      : `Fija en pantalla ${lockSecondsRemaining}s`}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Lista para avanzar</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {canCensor ? (
                <button
                  type="button"
                  onClick={handleToggleBlur}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isPardonedBlur
                      ? 'border-[#ED1B3E] bg-[#ED1B3E] text-[#FFFFFF]'
                      : 'border-[#E6E6EC] bg-[#FFFFFF] text-[#18181B] hover:border-[#ED1B3E]/40 hover:text-[#ED1B3E]'
                  }`}
                >
                  {isPardonedBlur ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Quitar censura</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Censurar foto</span>
                    </>
                  )}
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#ED1B3E]">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Modo Hard · Sin censura</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                aria-label="Ver fotografía en pantalla completa"
                title="Ver en pantalla completa"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ampliar</span>
              </button>
            </div>
          </div>

          {/* 10-Second Mandatory Display Progress Line */}
          {isPhotoLocked && (
            <div className="h-1 w-full bg-[#FDE7EB]">
              <div
                className="h-full bg-[#ED1B3E] transition-all duration-1000 ease-linear"
                style={{ width: `${lockProgressPct}%` }}
              />
            </div>
          )}

          {/* Full-Resolution Uncropped Photograph Container */}
          <div className="p-3 sm:p-5">
            <div className="relative w-full rounded-xl bg-[#141418] overflow-hidden flex items-center justify-center">
              <img
                src={imageUrl}
                alt={photo.name}
                referrerPolicy="no-referrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
                  }
                }}
                className={`w-full h-auto max-h-[72vh] object-contain mx-auto select-none transition-all duration-300 ${
                  canCensor && isPardonedBlur ? 'blur-2xl brightness-[0.35] scale-105' : ''
                }`}
              />

              {/* Clean Pardon / Censor Overlay (Light mode only) */}
              {canCensor && isPardonedBlur && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/45">
                  <div className="px-5 py-2 rounded-xl bg-[#ED1B3E] text-[#FFFFFF] text-sm font-bold tracking-wider uppercase shadow-lg">
                    Censurada · Modo Light
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleBlur}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#ED1B3E]" />
                    <span>Mostrar foto nuevamente</span>
                  </button>
                </div>
              )}
            </div>

            {/* Subtle Polaroid Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#636370] tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <Camera className="w-4 h-4 text-[#ED1B3E] shrink-0" />
                <span className="font-semibold text-[#18181B] truncate">{photo.name}</span>
                {dimensions && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{dimensions.w} × {dimensions.h} px</span>
                  </>
                )}
              </div>
              <span className="font-mono">{summaryMetric}</span>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-0 bg-white animate-shutter-flash" />
        </div>
      </div>

      {/* Turn Controls & Points Progress Bar */}
      <div className="max-w-5xl mx-auto rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-base font-bold text-[#18181B]">
              {isPhotoLocked
                ? `Foto bloqueada en pantalla (${lockSecondsRemaining}s)`
                : isLastPhotoInSession
                ? 'Última foto de la partida revelada'
                : 'Turno completado'}
            </p>
            <p className="text-xs text-[#636370]">
              {isPhotoLocked
                ? 'Cada fotografía permanece ampliada al menos 10 segundos antes de poder continuar.'
                : isLastPhotoInSession
                ? 'Ya completaste todas las fotos de esta partida. Puedes finalizar para ver el resumen.'
                : 'Pulsa siguiente turno para continuar con la próxima foto de la partida.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNextTurn}
              disabled={isPhotoLocked}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                isPhotoLocked
                  ? 'bg-[#F4F4F6] text-[#636370] cursor-not-allowed'
                  : 'bg-[#ED1B3E] text-[#FFFFFF] hover:bg-[#D41434] cursor-pointer'
              }`}
            >
              {isPhotoLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />
                  <span>Esperar {lockSecondsRemaining}s</span>
                </>
              ) : isLastPhotoInSession ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finalizar partida</span>
                </>
              ) : (
                <>
                  <span>Siguiente turno</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Next Reward Milestone Progress Bar */}
        <div className="pt-3 border-t border-[#EFEFF4] space-y-1.5">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#636370]">
              Acumulado:{' '}
              <strong className={totalPoints < 0 ? 'text-[#ED1B3E]' : 'text-[#18181B]'}>
                {totalPoints} {Math.abs(totalPoints) === 1 ? 'pto' : 'pts'}
              </strong>{' '}
              · Próxima recompensa a los{' '}
              <strong className="text-[#ED1B3E]">{nextMilestonePoints} pts</strong>
            </span>
            <span className="font-mono text-[#636370]">
              {pointsRemaining === 0
                ? 'Meta alcanzada'
                : `Faltan ${pointsRemaining} ${pointsRemaining === 1 ? 'pto' : 'pts'}`}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#EFEFF4] overflow-hidden">
            <div
              className="h-full bg-[#ED1B3E] rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Automatic Fullscreen Enlarged View (Locked on screen for 10 seconds) */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-3 sm:p-6 animate-[fadeIn_220ms_ease-out]"
          role="dialog"
          aria-modal="true"
          aria-label={photo.name}
          onClick={() => {
            if (!isPhotoLocked) setIsFullscreen(false);
          }}
        >
          {/* Top 10-second progress bar inside fullscreen */}
          {isPhotoLocked && (
            <div className="fixed top-0 inset-x-0 h-1.5 bg-white/15 z-10">
              <div
                className="h-full bg-[#ED1B3E] transition-all duration-1000 ease-linear"
                style={{ width: `${lockProgressPct}%` }}
              />
            </div>
          )}

          <div
            className="relative max-w-[96vw] max-h-[95vh] w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 text-xs text-[#FFFFFF]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="truncate font-semibold">
                  {photo.name}
                  {dimensions ? ` (${dimensions.w} × ${dimensions.h} px)` : ''}
                </span>
                {isPhotoLocked && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#ED1B3E] text-[#FFFFFF] font-mono font-bold tabular-nums shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {pauseLockTimer ? `Pausada (${lockSecondsRemaining}s)` : `${lockSecondsRemaining}s`}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canCensor ? (
                  <button
                    type="button"
                    onClick={handleToggleBlur}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                      isPardonedBlur
                        ? 'bg-[#ED1B3E] text-[#FFFFFF]'
                        : 'bg-white/15 text-[#FFFFFF] hover:bg-white/25'
                    }`}
                  >
                    {isPardonedBlur ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{isPardonedBlur ? 'Quitar censura' : 'Censurar'}</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 text-white/85 font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#ED1B3E]" />
                    <span>Modo Hard</span>
                  </span>
                )}

                {!isPhotoLocked && (
                  <>
                    <button
                      type="button"
                      onClick={onNextTurn}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#ED1B3E] text-[#FFFFFF] hover:bg-[#D41434] font-semibold cursor-pointer"
                    >
                      {isLastPhotoInSession ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Finalizar partida</span>
                        </>
                      ) : (
                        <>
                          <span>Siguiente turno</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreen(false)}
                      aria-label="Cerrar pantalla completa"
                      className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-[#FFFFFF] hover:bg-white/25 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl flex items-center justify-center">
              <img
                src={imageUrl}
                alt={photo.name}
                referrerPolicy="no-referrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
                  }
                }}
                className={`max-h-[85vh] max-w-[94vw] w-auto h-auto object-contain select-none transition-all duration-300 ${
                  canCensor && isPardonedBlur ? 'blur-2xl brightness-[0.35] scale-105' : ''
                }`}
              />

              {canCensor && isPardonedBlur && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/40">
                  <div className="px-5 py-2 rounded-xl bg-[#ED1B3E] text-[#FFFFFF] text-sm font-bold tracking-wider uppercase shadow-lg">
                    Censurada · Modo Light
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleBlur}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#ED1B3E]" />
                    <span>Mostrar foto</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
