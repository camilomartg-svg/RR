import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Eye,
  EyeOff,
  Film,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import { GameMode, UnlockedVideoRecord } from '../../types';
import {
  getDriveVideoPreviewUrl,
  getDriveVideoUrl,
} from '../../services/driveApi';
import { soundEngine } from '../../services/sound';

const IFRAME_FALLBACK_LOCK_SECONDS = 20;

interface VideoPrizeModalProps {
  video: UnlockedVideoRecord | null;
  gameMode: GameMode;
  isNewUnlock?: boolean;
  mustFinishToClose?: boolean;
  onClose: () => void;
  onCensorChange?: (videoId: string, isCensored: boolean) => void;
  onOpenGalleryVideos?: () => void;
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.ceil(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const VideoPrizeModal: React.FC<VideoPrizeModalProps> = ({
  video,
  gameMode,
  isNewUnlock = false,
  mustFinishToClose = false,
  onClose,
  onCensorChange,
  onOpenGalleryVideos,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const maxWatchedTimeRef = useRef<number>(0);

  const [playerMode, setPlayerMode] = useState<'native' | 'drive'>('native');
  const [hasFinished, setHasFinished] = useState<boolean>(!mustFinishToClose);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [iframeFallbackSeconds, setIframeFallbackSeconds] = useState<number>(
    IFRAME_FALLBACK_LOCK_SECONDS
  );
  const [isCensored, setIsCensored] = useState<boolean>(Boolean(video?.isCensored));
  const [isVideoLoading, setIsVideoLoading] = useState<boolean>(true);
  const [autoplayMutedFallback, setAutoplayMutedFallback] = useState<boolean>(false);

  const canCensor = gameMode === 'light';
  // If a video was previously censored during the match, keep it blurred even when replayed from Gallery
  const isEffectiveCensored = Boolean(video?.isCensored) && !canCensor ? true : isCensored;
  const isCloseLocked = mustFinishToClose && !hasFinished;

  const attemptAutoplay = () => {
    const el = videoRef.current;
    if (!el || !el.paused) return;
    el.muted = false;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Browser blocked unmuted autoplay; retry muted so video always starts automatically
        if (!videoRef.current) return;
        videoRef.current.muted = true;
        setAutoplayMutedFallback(true);
        videoRef.current.play().catch(() => {});
      });
    }
  };

  useEffect(() => {
    setPlayerMode('native');
    setHasFinished(!mustFinishToClose);
    setRemainingSeconds(null);
    setIframeFallbackSeconds(IFRAME_FALLBACK_LOCK_SECONDS);
    setIsVideoLoading(true);
    setAutoplayMutedFallback(false);
    maxWatchedTimeRef.current = 0;
  }, [video?.videoId, mustFinishToClose]);

  useEffect(() => {
    setIsCensored(Boolean(video?.isCensored));
  }, [video?.videoId, video?.isCensored]);

  useEffect(() => {
    if (!video || playerMode !== 'native') return;
    attemptAutoplay();
  }, [video?.videoId, playerMode]);

  // Fallback countdown ONLY if native video fails and falls back to Drive iframe
  useEffect(() => {
    if (!video || !isCloseLocked || playerMode !== 'drive') return;
    if (iframeFallbackSeconds <= 0) {
      setHasFinished(true);
      return;
    }
    const timer = window.setInterval(() => {
      setIframeFallbackSeconds((prev) => {
        if (prev <= 1) {
          setHasFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [video, isCloseLocked, playerMode, iframeFallbackSeconds]);

  useEffect(() => {
    if (!video) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCloseLocked) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [video, isCloseLocked, onClose]);

  if (!video) return null;

  const streamUrl = getDriveVideoUrl(video.videoId);
  const previewUrl = getDriveVideoPreviewUrl(video.videoId);

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.currentTime > maxWatchedTimeRef.current && el.currentTime - maxWatchedTimeRef.current < 2) {
      maxWatchedTimeRef.current = el.currentTime;
    }
    if (Number.isFinite(el.duration) && el.duration > 0) {
      const left = Math.max(0, el.duration - el.currentTime);
      setRemainingSeconds(left);
    }
  };

  const handleSeeking = () => {
    const el = videoRef.current;
    if (!el || !isCloseLocked) return;
    if (el.currentTime > maxWatchedTimeRef.current + 1.2) {
      el.currentTime = maxWatchedTimeRef.current;
    }
  };

  const handleRateChange = () => {
    const el = videoRef.current;
    if (!el || !isCloseLocked) return;
    if (el.playbackRate > 1) {
      el.playbackRate = 1;
    }
  };

  const handleToggleCensor = () => {
    if (!canCensor) return;
    soundEngine.playDryClick();
    setIsCensored((prev) => {
      const next = !prev;
      onCensorChange?.(video.videoId, next);
      return next;
    });
  };

  const handleUnmute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    setAutoplayMutedFallback(false);
    el.play().catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 animate-[fadeIn_240ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label={`Recompensa: ${video.videoName}`}
      onClick={() => {
        if (!isCloseLocked) onClose();
      }}
    >
      <div
        className="relative max-w-4xl w-full rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Ruxa-Red Header */}
        <div className="bg-[#ED1B3E] text-[#FFFFFF] p-4 sm:px-6 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/90">
              {isNewUnlock ? (
                <Award className="w-4 h-4 shrink-0" />
              ) : (
                <Film className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isNewUnlock
                  ? `Recompensa desbloqueada · Meta de ${video.milestonePoints} pts`
                  : `Recompensa · Desbloqueada a los ${video.milestonePoints} pts`}
              </span>
            </div>
            <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#FFFFFF] truncate">
              {video.videoName}
            </h3>
            <p className="text-xs text-white/80 truncate">
              Obtenida en ruleta ruxa · {video.gameTitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canCensor ? (
              <button
                type="button"
                onClick={handleToggleCensor}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isEffectiveCensored
                    ? 'bg-[#FFFFFF] text-[#ED1B3E]'
                    : 'bg-white/15 text-[#FFFFFF] hover:bg-white/25'
                }`}
              >
                {isEffectiveCensored ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Quitar censura</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Censurar video</span>
                  </>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/12 text-xs font-semibold text-white/95 whitespace-nowrap">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Modo Hard</span>
              </span>
            )}

            {!isCloseLocked && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar reproductor de video"
                className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center text-[#FFFFFF] hover:bg-white/25 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Uncropped Cinema Video Player */}
          <div className="relative rounded-xl bg-[#141418] overflow-hidden flex items-center justify-center min-h-[280px]">
            {playerMode === 'drive' ? (
              <iframe
                key={`drive-${video.videoId}`}
                src={previewUrl}
                title={video.videoName}
                allow="autoplay; fullscreen"
                allowFullScreen
                className={`w-full h-[65vh] max-h-[620px] border-0 bg-black transition-all duration-300 ${
                  isEffectiveCensored ? 'blur-2xl brightness-[0.25] scale-105' : ''
                }`}
              />
            ) : (
              <>
                <video
                  key={`native-${video.videoId}`}
                  ref={videoRef}
                  src={streamUrl}
                  controls
                  controlsList={isCloseLocked ? 'nodownload noplaybackrate' : 'nodownload'}
                  disablePictureInPicture
                  onContextMenu={(e) => e.preventDefault()}
                  autoPlay
                  playsInline
                  preload="auto"
                  onLoadedMetadata={attemptAutoplay}
                  onCanPlay={attemptAutoplay}
                  onPlaying={() => setIsVideoLoading(false)}
                  onTimeUpdate={handleTimeUpdate}
                  onSeeking={handleSeeking}
                  onRateChange={handleRateChange}
                  onEnded={() => {
                    setIsVideoLoading(false);
                    setHasFinished(true);
                    setRemainingSeconds(0);
                  }}
                  onError={() => {
                    setIsVideoLoading(false);
                    setPlayerMode('drive');
                    setIframeFallbackSeconds(IFRAME_FALLBACK_LOCK_SECONDS);
                  }}
                  className={`w-full max-h-[70vh] object-contain bg-black transition-all duration-300 ${
                    isEffectiveCensored ? 'blur-2xl brightness-[0.25] scale-105' : ''
                  }`}
                />

                {isVideoLoading && !isEffectiveCensored && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 pointer-events-none">
                    <div className="w-7 h-7 rounded-full border-2 border-white/25 border-t-[#ED1B3E] animate-spin" />
                    <span className="text-xs font-medium text-white/85">
                      Iniciando reproducción...
                    </span>
                  </div>
                )}

                {autoplayMutedFallback && !isEffectiveCensored && (
                  <button
                    type="button"
                    onClick={handleUnmute}
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-[#ED1B3E] text-[#FFFFFF] text-xs font-semibold shadow-md hover:bg-[#D41434] transition-colors cursor-pointer"
                  >
                    Activar sonido
                  </button>
                )}
              </>
            )}

            {/* Video Censor Overlay */}
            {isEffectiveCensored && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/45 pointer-events-auto">
                <div className="px-5 py-2 rounded-xl bg-[#ED1B3E] text-[#FFFFFF] text-sm font-bold tracking-wider uppercase shadow-lg">
                  Video censurado
                </div>
                {canCensor && (
                  <button
                    type="button"
                    onClick={handleToggleCensor}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#ED1B3E]" />
                    <span>Mostrar video</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {isCloseLocked ? (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#ED1B3E] tabular-nums">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {playerMode === 'drive'
                      ? `Reproduciendo desde Drive · Se habilitará cerrar en ${iframeFallbackSeconds}s`
                      : remainingSeconds !== null
                      ? `No se puede cerrar hasta que termine (${formatSeconds(remainingSeconds)} restantes)`
                      : 'No se puede cerrar hasta que el video termine de reproducirse'}
                  </span>
                </span>
              ) : (
                <span className="text-xs text-[#636370]">Reproducción completada</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isCloseLocked && onOpenGalleryVideos && (
                <button
                  type="button"
                  onClick={onOpenGalleryVideos}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5 text-[#ED1B3E]" />
                  <span>Ver recompensas</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                disabled={isCloseLocked}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  isCloseLocked
                    ? 'bg-[#F4F4F6] text-[#636370] cursor-not-allowed'
                    : 'bg-[#ED1B3E] text-[#FFFFFF] hover:bg-[#D41434] cursor-pointer'
                }`}
              >
                {isCloseLocked && <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />}
                <span>
                  {isCloseLocked
                    ? 'Esperando fin del video...'
                    : isNewUnlock
                    ? 'Continuar'
                    : 'Cerrar'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
