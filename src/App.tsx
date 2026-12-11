import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  Shield,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PHOTO_DECK_LEVELS,
  TRIVIA_GAME,
  VIDEO_DIFFICULTY_OPTIONS,
  getMilestonePointsForDifficulty,
} from './data/games';
import {
  ActiveSessionState,
  DrivePhoto,
  DriveVideo,
  GameMode,
  GamePhase,
  GameSettings,
  PhotoDeckLevel,
  PointsProgress,
  TriviaQuestionCount,
  UnlockedPhotoRecord,
  UnlockedVideoRecord,
  VideoDifficulty,
} from './types';
import { initAuth, googleSignIn, logout } from './services/driveAuth';
import {
  DEFAULT_DRIVE_FOLDER_URL,
  DriveAuthExpiredError,
  extractDriveFolderId,
  fetchDriveImageBlobUrl,
  listFolderMedia,
  revokeCachedPhotoUrls,
  shufflePhotos,
} from './services/driveApi';
import {
  awardPointsAndCheckMilestone,
  clearActiveSession,
  clearPointsProgress,
  clearUnlockedRecords,
  getActiveSession,
  getGameSettings,
  getPointsProgress,
  getSavedFolderInput,
  getUnlockedRecords,
  saveActiveSession,
  saveFolderInput,
  saveGameSettings,
  saveUnlockedRecord,
  setPhotoCensored,
  setVideoCensored,
  syncPointsMilestoneStep,
} from './services/storage';
import { soundEngine } from './services/sound';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { GallerySubTab, GalleryView } from './components/GalleryView';
import { DriveSourceModal } from './components/DriveSourceModal';
import { RuxaFullLogo, RuxaLogoMark } from './components/RuxaLogoMark';
import { RevealedPhotoStage } from './components/games/RevealedPhotoStage';
import { VideoPrizeModal } from './components/games/VideoPrizeModal';
import { GeneralTriviaGame } from './components/games/GeneralTriviaGame';

type AppTab = 'play' | 'gallery';

function buildPhotoSessionDeck(
  sourcePhotos: DrivePhoto[],
  level: PhotoDeckLevel
): DrivePhoto[] {
  const shuffled = shufflePhotos(sourcePhotos);
  if (level === 'all') return shuffled;
  return shuffled.slice(0, level);
}

export default function App() {
  const [requiresPrivateAuth, setRequiresPrivateAuth] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Restore any unfinished locked match so refreshing cannot abandon an active match
  const [initialSession] = useState<ActiveSessionState | null>(() => {
    const saved = getActiveSession();
    if (!saved) return null;
    if (saved.revealedPhotoIds.length >= saved.photos.length) {
      clearActiveSession();
      return null;
    }
    return saved;
  });

  const [gamePhase, setGamePhase] = useState<GamePhase>(() =>
    initialSession ? 'playing' : 'setup'
  );
  const [gameSettings, setGameSettings] = useState<GameSettings>(() =>
    initialSession ? initialSession.settings : getGameSettings()
  );
  const [lockedSettings, setLockedSettings] = useState<GameSettings>(() =>
    initialSession ? initialSession.settings : getGameSettings()
  );

  const activeSettings = gamePhase === 'playing' ? lockedSettings : gameSettings;
  const milestonePointsStep = getMilestonePointsForDifficulty(activeSettings.videoDifficulty);

  const [folderInput, setFolderInput] = useState<string>(
    () => getSavedFolderInput() || DEFAULT_DRIVE_FOLDER_URL
  );
  const [allFolderPhotos, setAllFolderPhotos] = useState<DrivePhoto[]>([]);
  const [photos, setPhotos] = useState<DrivePhoto[]>(() => initialSession?.photos ?? []);
  const [sessionRevealedIds, setSessionRevealedIds] = useState<string[]>(
    () => initialSession?.revealedPhotoIds ?? []
  );
  const [videos, setVideos] = useState<DriveVideo[]>([]);
  const [sessionVideos, setSessionVideos] = useState<DriveVideo[]>(
    () => initialSession?.videos ?? []
  );
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [gallerySubTab, setGallerySubTab] = useState<GallerySubTab>('photos');
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(
    () => initialSession?.currentPhotoIndex ?? 0
  );
  const [activePhotoUrl, setActivePhotoUrl] = useState<string | null>(null);
  const [isLoadingActiveImage, setIsLoadingActiveImage] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<string | null>(null);
  const [lastEarnedPoints, setLastEarnedPoints] = useState<number | null>(null);
  const [lastUnlockedVideo, setLastUnlockedVideo] = useState<UnlockedVideoRecord | null>(null);
  const [activeModalVideo, setActiveModalVideo] = useState<{
    video: UnlockedVideoRecord;
    isNewUnlock: boolean;
    mustFinishToClose: boolean;
  } | null>(null);
  const [isPhotoDisplayLocked, setIsPhotoDisplayLocked] = useState(false);

  const [unlockedRecords, setUnlockedRecords] = useState<Record<string, UnlockedPhotoRecord>>(() =>
    getUnlockedRecords()
  );
  const [pointsProgress, setPointsProgress] = useState<PointsProgress>(() =>
    getPointsProgress(getMilestonePointsForDifficulty(activeSettings.videoDifficulty))
  );
  const [isMuted, setIsMuted] = useState(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);

  const isMatchActive = gamePhase === 'playing';

  // Warn user if attempting to close/refresh tab while a locked match is in progress
  useEffect(() => {
    if (!isMatchActive) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isMatchActive]);

  const loadMediaFromDrive = useCallback(async (targetFolderInput: string) => {
    const folderId = extractDriveFolderId(targetFolderInput);
    setIsLoadingPhotos(true);
    setDriveError(null);
    setRequiresPrivateAuth(false);
    try {
      const { photos: loadedPhotos, videos: loadedVideos } = await listFolderMedia(folderId);
      setAllFolderPhotos(loadedPhotos);
      setVideos(loadedVideos);
      if (loadedPhotos.length === 0) {
        setDriveError('No se encontraron fotografías en esta carpeta de Google Drive.');
      }
    } catch (err) {
      if (err instanceof DriveAuthExpiredError) {
        setRequiresPrivateAuth(true);
      }
      setDriveError(
        err instanceof Error
          ? err.message
          : 'No se pudieron extraer los archivos de Google Drive.'
      );
    } finally {
      setIsLoadingPhotos(false);
    }
  }, []);

  // Load directly on startup without requiring reconnect or login
  useEffect(() => {
    loadMediaFromDrive(folderInput);

    const unsubscribe = initAuth(
      (signedUser) => {
        setUser(signedUser);
      },
      () => {
        setUser(null);
      }
    );

    return () => {
      unsubscribe();
      revokeCachedPhotoUrls();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePhotoDeckLevelChange = (nextLevel: PhotoDeckLevel) => {
    if (isMatchActive) return;
    soundEngine.playClick();
    const updatedSettings = saveGameSettings({
      ...gameSettings,
      photoDeckLevel: nextLevel,
    });
    setGameSettings(updatedSettings);
  };

  const handleVideoDifficultyChange = (nextDifficulty: VideoDifficulty) => {
    if (isMatchActive) return;
    soundEngine.playClick();
    const updatedSettings = saveGameSettings({
      ...gameSettings,
      videoDifficulty: nextDifficulty,
    });
    setGameSettings(updatedSettings);
    const nextStep = getMilestonePointsForDifficulty(nextDifficulty);
    const synced = syncPointsMilestoneStep(nextStep);
    setPointsProgress(synced);
  };

  const handleDefaultTriviaCountChange = useCallback(
    (nextCount: TriviaQuestionCount) => {
      if (isMatchActive) return;
      soundEngine.playClick();
      setGameSettings((prev) => {
        if (prev.defaultTriviaCount === nextCount) return prev;
        return saveGameSettings({
          ...prev,
          defaultTriviaCount: nextCount,
        });
      });
    },
    [isMatchActive]
  );

  const handleGameModeChange = (nextMode: GameMode) => {
    if (isMatchActive) return;
    soundEngine.playClick();
    const updatedSettings = saveGameSettings({
      ...gameSettings,
      gameMode: nextMode,
    });
    setGameSettings(updatedSettings);
  };

  const handleStartMatch = () => {
    if (allFolderPhotos.length === 0 || isLoadingPhotos) return;
    soundEngine.playDrumSpin();

    const sessionDeck = buildPhotoSessionDeck(allFolderPhotos, gameSettings.photoDeckLevel);
    const freshSessionVideos = shufflePhotos(videos);
    const nextStep = getMilestonePointsForDifficulty(gameSettings.videoDifficulty);

    // Renew gallery, points, and rewards on every new match
    clearUnlockedRecords();
    setUnlockedRecords({});
    const freshPoints = clearPointsProgress(nextStep);
    setPointsProgress(freshPoints);

    setLockedSettings(gameSettings);
    setPhotos(sessionDeck);
    setSessionVideos(freshSessionVideos);
    setSessionRevealedIds([]);
    setActivePhotoIndex(0);
    setCompletedSummary(null);
    setLastEarnedPoints(null);
    setLastUnlockedVideo(null);
    setActiveModalVideo(null);
    setIsPhotoDisplayLocked(false);
    setActiveTab('play');
    setGamePhase('playing');

    saveActiveSession({
      folderId: extractDriveFolderId(folderInput),
      photos: sessionDeck,
      videos: freshSessionVideos,
      revealedPhotoIds: [],
      currentPhotoIndex: 0,
      settings: gameSettings,
      startedAt: new Date().toISOString(),
    });
  };

  const handleReturnToSetup = () => {
    if (isMatchActive) return;
    soundEngine.playClick();
    setCompletedSummary(null);
    setLastEarnedPoints(null);
    setLastUnlockedVideo(null);
    setGamePhase('setup');
    setActiveTab('play');
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setDriveError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setRequiresPrivateAuth(false);
        await loadMediaFromDrive(folderInput);
      }
    } catch (err) {
      setDriveError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    await loadMediaFromDrive(folderInput);
  };

  const handleApplyFolder = async (nextInput: string) => {
    if (isMatchActive) return;
    setFolderInput(nextInput);
    saveFolderInput(nextInput);
    setActivePhotoUrl(null);
    setCompletedSummary(null);
    setLastEarnedPoints(null);
    setLastUnlockedVideo(null);
    await loadMediaFromDrive(nextInput);
  };

  const activePhoto = gamePhase === 'playing' ? photos[activePhotoIndex] ?? null : null;

  // Fetch active photo blob URL whenever the active photo changes during an active match
  useEffect(() => {
    if (!activePhoto || gamePhase !== 'playing') return;
    let cancelled = false;
    setIsLoadingActiveImage(true);
    setCompletedSummary(null);
    setLastEarnedPoints(null);
    setLastUnlockedVideo(null);
    setIsPhotoDisplayLocked(false);

    fetchDriveImageBlobUrl(activePhoto.id)
      .then((url) => {
        if (!cancelled) {
          setActivePhotoUrl(url);
          setPhotos((prev) =>
            prev.map((p) => (p.id === activePhoto.id ? { ...p, objectUrl: url } : p))
          );
          setAllFolderPhotos((prev) =>
            prev.map((p) => (p.id === activePhoto.id ? { ...p, objectUrl: url } : p))
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof DriveAuthExpiredError) {
            setRequiresPrivateAuth(true);
          }
          setDriveError(
            err instanceof Error ? err.message : 'Error al descargar la fotografía de Drive.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingActiveImage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activePhoto?.id, gamePhase]);

  const activeVideos = sessionVideos.length > 0 ? sessionVideos : videos;

  const handleScoreDelta = useCallback(
    (delta: number) => {
      const rewardResult = awardPointsAndCheckMilestone(
        delta,
        TRIVIA_GAME.title,
        activeVideos,
        milestonePointsStep
      );
      setPointsProgress(rewardResult.progress);
      setLastEarnedPoints(rewardResult.earnedPoints);

      if (rewardResult.newlyUnlockedVideo) {
        const unlocked = rewardResult.newlyUnlockedVideo;
        setLastUnlockedVideo(unlocked);
        // Open immediately inside user interaction so video autoplays reliably
        setActiveModalVideo({
          video: unlocked,
          isNewUnlock: true,
          mustFinishToClose: true,
        });
      }
    },
    [activeVideos, milestonePointsStep]
  );

  const handlePhotoCensorChange = useCallback((photoId: string, isCensored: boolean) => {
    const updated = setPhotoCensored(photoId, isCensored);
    setUnlockedRecords(updated);
  }, []);

  const handleVideoCensorChange = useCallback(
    (videoId: string, isCensored: boolean) => {
      const updated = setVideoCensored(videoId, isCensored, milestonePointsStep);
      setPointsProgress(updated);
      setLastUnlockedVideo((prev) =>
        prev && prev.videoId === videoId ? { ...prev, isCensored } : prev
      );
      setActiveModalVideo((prev) =>
        prev && prev.video.videoId === videoId
          ? { ...prev, video: { ...prev.video, isCensored } }
          : prev
      );
    },
    [milestonePointsStep]
  );

  const handleGameComplete = useCallback(
    (summaryMetric: string) => {
      if (!activePhoto) return;
      setCompletedSummary(summaryMetric);

      const updated = saveUnlockedRecord({
        photoId: activePhoto.id,
        photoName: activePhoto.name,
        unlockedAt: new Date().toISOString(),
        gameId: TRIVIA_GAME.id,
        gameTitle: TRIVIA_GAME.title,
        movesOrScore: summaryMetric,
      });
      setUnlockedRecords(updated);

      setSessionRevealedIds((prev) => {
        const nextRevealed = prev.includes(activePhoto.id) ? prev : [...prev, activePhoto.id];
        saveActiveSession({
          folderId: extractDriveFolderId(folderInput),
          photos,
          videos: activeVideos,
          revealedPhotoIds: nextRevealed,
          currentPhotoIndex: activePhotoIndex,
          settings: lockedSettings,
          startedAt: new Date().toISOString(),
        });
        return nextRevealed;
      });
    },
    [activePhoto, activePhotoIndex, activeVideos, folderInput, lockedSettings, photos]
  );

  const handleNextTurnInMatch = () => {
    if (isPhotoDisplayLocked) return;

    const isLast = activePhotoIndex >= photos.length - 1;
    if (isLast) {
      soundEngine.playMatch();
      clearActiveSession();
      setCompletedSummary(null);
      setLastEarnedPoints(null);
      setLastUnlockedVideo(null);
      setIsPhotoDisplayLocked(false);
      setGamePhase('finished');
      return;
    }

    soundEngine.playDrumSpin();
    const nextIdx = activePhotoIndex + 1;
    setCompletedSummary(null);
    setLastEarnedPoints(null);
    setLastUnlockedVideo(null);
    setIsPhotoDisplayLocked(false);
    setActivePhotoIndex(nextIdx);

    saveActiveSession({
      folderId: extractDriveFolderId(folderInput),
      photos,
      videos: activeVideos,
      revealedPhotoIds: sessionRevealedIds,
      currentPhotoIndex: nextIdx,
      settings: lockedSettings,
      startedAt: new Date().toISOString(),
    });
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  const galleryPhotos = photos.length > 0 ? photos : allFolderPhotos;
  const unlockedCount = galleryPhotos.filter((p) => Boolean(unlockedRecords[p.id])).length;
  const unlockedVideoMap = new Set(pointsProgress.unlockedVideos.map((v) => v.videoId));
  const unlockedVideosCount = activeVideos.filter((v) => unlockedVideoMap.has(v.id)).length;

  const milestoneBase = Math.max(0, pointsProgress.nextMilestonePoints - milestonePointsStep);
  const currentInSegment = pointsProgress.totalPoints - milestoneBase;
  const milestonePct = Math.max(
    0,
    Math.min(100, Math.round((currentInSegment / Math.max(1, milestonePointsStep)) * 100))
  );
  const pointsToNextVideo = Math.max(
    0,
    pointsProgress.nextMilestonePoints - pointsProgress.totalPoints
  );

  const activeDifficultyInfo =
    VIDEO_DIFFICULTY_OPTIONS.find((opt) => opt.id === activeSettings.videoDifficulty) ??
    VIDEO_DIFFICULTY_OPTIONS[0];

  const plannedPhotoCount =
    gameSettings.photoDeckLevel === 'all'
      ? allFolderPhotos.length
      : Math.min(gameSettings.photoDeckLevel, allFolderPhotos.length);

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#18181B] flex flex-col">
      {/* Clean Minimal 3-Zone Top Bar */}
      <header className="border-b border-[#E6E6EC] bg-[#FFFFFF] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Official Ruleta Ruxa Logo + Clean Lowercase Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (!isMatchActive) setActiveTab('play');
            }}
            className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${
              isMatchActive ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <span className="w-10 h-10 rounded-xl bg-[#ED1B3E] flex items-center justify-center shrink-0 p-1.5">
              <RuxaLogoMark inverted className="w-full h-full" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-[#18181B]">
              ruleta <span className="text-[#ED1B3E]">ruxa</span>
            </span>
          </button>

          {/* Zone 2: Navigation (Locked while a match is running) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#636370]">
            {isMatchActive ? (
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#636370] tabular-nums">
                <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />
                <span>
                  Partida en curso · Foto {activePhotoIndex + 1} de {photos.length} · Modo{' '}
                  {lockedSettings.gameMode === 'hard' ? 'Hard' : 'Light'}
                </span>
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('play')}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === 'play'
                      ? 'text-[#ED1B3E] font-semibold'
                      : 'hover:text-[#18181B]'
                  }`}
                >
                  Partida
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('gallery');
                    setGallerySubTab('photos');
                  }}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === 'gallery' && gallerySubTab === 'photos'
                      ? 'text-[#ED1B3E] font-semibold'
                      : 'hover:text-[#18181B]'
                  }`}
                >
                  Galería
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('gallery');
                    setGallerySubTab('videos');
                  }}
                  className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === 'gallery' && gallerySubTab === 'videos'
                      ? 'text-[#ED1B3E] font-semibold'
                      : 'hover:text-[#18181B]'
                  }`}
                >
                  Recompensas
                </button>
                <button
                  type="button"
                  onClick={() => setIsFolderModalOpen(true)}
                  className="whitespace-nowrap shrink-0 hover:text-[#18181B] transition-colors cursor-pointer"
                >
                  Carpeta Drive
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Single contextual right action */}
          <div className="shrink-0">
            {isMatchActive ? (
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                title={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isMuted
                    ? 'border-[#ED1B3E] bg-[#FFF1F3] text-[#ED1B3E]'
                    : 'border-[#E6E6EC] bg-[#FFFFFF] text-[#18181B] hover:bg-[#F4F4F6]'
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isMuted ? 'Silenciado' : 'Sonido'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartMatch}
                disabled={allFolderPhotos.length === 0 || isLoadingPhotos}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Arrancar partida</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-7 sm:py-9">
        {/* Mobile secondary tab strip (only when NOT in an active locked match) */}
        {!isMatchActive && (
          <div className="flex md:hidden items-center justify-between gap-2 mb-6 border-b border-[#E6E6EC] pb-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('play')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  activeTab === 'play'
                    ? 'bg-[#ED1B3E] text-[#FFFFFF]'
                    : 'text-[#636370]'
                }`}
              >
                Partida
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gallery');
                  setGallerySubTab('photos');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  activeTab === 'gallery' && gallerySubTab === 'photos'
                    ? 'bg-[#ED1B3E] text-[#FFFFFF]'
                    : 'text-[#636370]'
                }`}
              >
                Fotos ({unlockedCount}/{galleryPhotos.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('gallery');
                  setGallerySubTab('videos');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  activeTab === 'gallery' && gallerySubTab === 'videos'
                    ? 'bg-[#ED1B3E] text-[#FFFFFF]'
                    : 'text-[#636370]'
                }`}
              >
                Recompensas ({unlockedVideosCount}/{activeVideos.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsFolderModalOpen(true)}
              className="text-xs font-medium text-[#636370] hover:text-[#ED1B3E] shrink-0"
            >
              Carpeta
            </button>
          </div>
        )}

        {activeTab === 'gallery' && !isMatchActive ? (
          <GalleryView
            photos={galleryPhotos}
            totalFolderPhotosCount={allFolderPhotos.length}
            videos={activeVideos}
            unlockedRecords={unlockedRecords}
            pointsProgress={pointsProgress}
            milestonePointsStep={milestonePointsStep}
            subTab={gallerySubTab}
            onSubTabChange={setGallerySubTab}
            onPlayPhoto={() => {
              setActiveTab('play');
              setGamePhase('setup');
            }}
            onPlayVideo={(video) =>
              setActiveModalVideo({
                video,
                isNewUnlock: false,
                mustFinishToClose: true,
              })
            }
            onClearProgress={() => {
              clearUnlockedRecords();
              setUnlockedRecords({});
              const resetPoints = clearPointsProgress(milestonePointsStep);
              setPointsProgress(resetPoints);
              setLastEarnedPoints(null);
              setLastUnlockedVideo(null);
            }}
            onAuthExpired={() => setRequiresPrivateAuth(true)}
          />
        ) : gamePhase === 'setup' ? (
          /* PRE-GAME SETUP SCREEN: Choose all rules before launching locked match */
          <section className="max-w-4xl mx-auto space-y-6">
            <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs overflow-hidden">
              {/* Top Brand Banner */}
              <div className="bg-[#ED1B3E] text-[#FFFFFF] px-6 py-7 sm:px-8 sm:py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-5">
                  <div className="w-20 h-22 sm:w-22 sm:h-24 rounded-2xl bg-[#ED1B3E] border border-white/25 overflow-hidden shrink-0">
                    <RuxaFullLogo className="w-full h-full" />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                      Configura tu partida
                    </h1>
                    <p className="mt-1 text-sm text-white/85">
                      Elige las reglas antes de comenzar. Una vez iniciada, la partida no se puede cancelar hasta terminar todas las fotos.
                    </p>
                  </div>
                </div>
              </div>

              {/* Drive Status Strip */}
              <div className="px-6 py-4 sm:px-8 border-b border-[#EFEFF4] bg-[#FAFAFB] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#636370] tabular-nums">
                  {isLoadingPhotos ? (
                    <>
                      <Loader2 className="w-4 h-4 text-[#ED1B3E] animate-spin" />
                      <span>Leyendo carpeta de Google Drive...</span>
                    </>
                  ) : (
                    <>
                      <FolderOpen className="w-4 h-4 text-[#ED1B3E]" />
                      <span>
                        <strong className="text-[#18181B]">{allFolderPhotos.length}</strong> fotos disponibles ·{' '}
                        <strong className="text-[#18181B]">{videos.length}</strong> recompensas en video
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadMediaFromDrive(folderInput)}
                    disabled={isLoadingPhotos}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] disabled:opacity-40 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Actualizar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFolderModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:border-[#ED1B3E]/40 hover:text-[#ED1B3E] cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Cambiar carpeta</span>
                  </button>
                </div>
              </div>

              {driveError && !isLoadingPhotos && (
                <div className="mx-6 mt-5 sm:mx-8 rounded-xl border border-[#ED1B3E]/25 bg-[#FFF1F3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-[#ED1B3E] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#18181B]">
                        Problema al leer la carpeta de Google Drive
                      </p>
                      <p className="mt-0.5 text-xs text-[#9F1239]">{driveError}</p>
                    </div>
                  </div>
                  {requiresPrivateAuth && (
                    <GoogleSignInButton
                      onClick={handleLogin}
                      disabled={isLoggingIn}
                      label={isLoggingIn ? 'Conectando...' : 'Conectar cuenta'}
                    />
                  )}
                </div>
              )}

              {/* 4 Initial Configuration Blocks */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* 1. Number of random photos */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                        <ImageIcon className="w-4 h-4 text-[#ED1B3E]" />
                        <span>Número de fotos</span>
                      </span>
                      <span className="text-[#636370] tabular-nums">
                        {allFolderPhotos.length > 0
                          ? `Se elegirán ${plannedPhotoCount} al azar`
                          : '5 niveles'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F6]">
                      {PHOTO_DECK_LEVELS.map((lvl) => (
                        <button
                          key={String(lvl.value)}
                          type="button"
                          onClick={() => handlePhotoDeckLevelChange(lvl.value)}
                          className={`flex-1 px-2 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            gameSettings.photoDeckLevel === lvl.value
                              ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                              : 'text-[#636370] hover:text-[#18181B]'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Video Prize Level */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                        <Film className="w-4 h-4 text-[#ED1B3E]" />
                        <span>Nivel de recompensas</span>
                      </span>
                      <span className="text-[#636370] tabular-nums">
                        Cada {activeDifficultyInfo.points} pts una recompensa
                      </span>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F6]">
                      {VIDEO_DIFFICULTY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleVideoDifficultyChange(opt.id)}
                          className={`flex-1 px-2 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            gameSettings.videoDifficulty === opt.id
                              ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                              : 'text-[#636370] hover:text-[#18181B]'
                          }`}
                        >
                          {opt.label} ({opt.points})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#EFEFF4]">
                  {/* 3. Default Trivia Count */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                        <HelpCircle className="w-4 h-4 text-[#ED1B3E]" />
                        <span>Trivia por defecto</span>
                      </span>
                      <span className="text-[#636370]">Aciertos por foto</span>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F6]">
                      {([1, 3] as TriviaQuestionCount[]).map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => handleDefaultTriviaCountChange(count)}
                          className={`flex-1 px-3 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            gameSettings.defaultTriviaCount === count
                              ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                              : 'text-[#636370] hover:text-[#18181B]'
                          }`}
                        >
                          {count === 1 ? '1 pregunta' : '3 preguntas'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4. Game Mode: Light vs Hard */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                        <Shield className="w-4 h-4 text-[#ED1B3E]" />
                        <span>Modo de censura</span>
                      </span>
                      <span className="text-[#636370]">
                        {gameSettings.gameMode === 'light'
                          ? 'Permite censurar fotos y videos'
                          : 'Sin censura en fotos ni videos'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleGameModeChange('light')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          gameSettings.gameMode === 'light'
                            ? 'border-[#ED1B3E] bg-[#FFF5F7]'
                            : 'border-[#E6E6EC] bg-[#FFFFFF] hover:bg-[#FAFAFB]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                          <EyeOff
                            className={`w-3.5 h-3.5 ${
                              gameSettings.gameMode === 'light'
                                ? 'text-[#ED1B3E]'
                                : 'text-[#636370]'
                            }`}
                          />
                          <span>Modo Light</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#636370] leading-snug">
                          Puedes censurar fotos y videos si la mesa perdona.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGameModeChange('hard')}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          gameSettings.gameMode === 'hard'
                            ? 'border-[#ED1B3E] bg-[#FFF5F7]'
                            : 'border-[#E6E6EC] bg-[#FFFFFF] hover:bg-[#FAFAFB]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                          <ShieldAlert
                            className={`w-3.5 h-3.5 ${
                              gameSettings.gameMode === 'hard'
                                ? 'text-[#ED1B3E]'
                                : 'text-[#636370]'
                            }`}
                          />
                          <span>Modo Hard</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#636370] leading-snug">
                          No se pueden censurar fotos ni videos.
                        </p>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rules Summary & Start CTA */}
                <div className="pt-5 border-t border-[#EFEFF4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs text-[#636370]">
                    <p className="font-semibold text-[#18181B]">Reglas activas durante la partida:</p>
                    <p>
                      · La partida no se puede cerrar hasta completar las {plannedPhotoCount || 0} fotos.
                    </p>
                    <p>
                      · Cada foto aparece ampliada 10 segundos y cada recompensa se reproduce automáticamente hasta el final.
                    </p>
                    <p>
                      · La galería, los puntos y las recompensas se renuevan en cada partida.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartMatch}
                    disabled={allFolderPhotos.length === 0 || isLoadingPhotos}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#ED1B3E] text-sm font-bold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer disabled:opacity-40 shrink-0 whitespace-nowrap shadow-xs"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Arrancar partida</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : gamePhase === 'finished' ? (
          /* MATCH COMPLETED SUMMARY SCREEN */
          <section className="max-w-2xl mx-auto">
            <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs p-8 text-center space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF1F3] text-[#ED1B3E] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
                  ¡Partida completada!
                </h1>
                <p className="text-sm text-[#636370]">
                  Completaste todas las fotografías seleccionadas en modo{' '}
                  <strong className="text-[#18181B]">
                    {lockedSettings.gameMode === 'hard' ? 'Hard' : 'Light'}
                  </strong>
                  .
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="rounded-xl border border-[#EFEFF4] bg-[#FAFAFB] p-4">
                  <p className="text-2xl font-extrabold text-[#18181B] tabular-nums">
                    {photos.length}
                  </p>
                  <p className="mt-0.5 text-xs text-[#636370]">Fotos jugadas</p>
                </div>
                <div className="rounded-xl border border-[#EFEFF4] bg-[#FAFAFB] p-4">
                  <p className="text-2xl font-extrabold text-[#ED1B3E] tabular-nums">
                    {pointsProgress.totalPoints}
                  </p>
                  <p className="mt-0.5 text-xs text-[#636370]">Puntos totales</p>
                </div>
                <div className="rounded-xl border border-[#EFEFF4] bg-[#FAFAFB] p-4">
                  <p className="text-2xl font-extrabold text-[#18181B] tabular-nums">
                    {unlockedVideosCount}
                  </p>
                  <p className="mt-0.5 text-xs text-[#636370]">Recompensas</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReturnToSetup}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Nueva partida</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('gallery');
                    setGallerySubTab('photos');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ver galería</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('gallery');
                    setGallerySubTab('videos');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#18181B] hover:bg-[#F4F4F6] transition-colors cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5 text-[#ED1B3E]" />
                  <span>Ver recompensas</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          /* ACTIVE LOCKED MATCH WORKSPACE (Config bar removed; cannot exit until finished) */
          <section className="space-y-6">
            {/* Compact Locked Session Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E6EC] pb-5">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#636370] tabular-nums">
                  Foto {activePhotoIndex + 1} de {photos.length} · Modo{' '}
                  <strong className="text-[#ED1B3E]">
                    {lockedSettings.gameMode === 'hard' ? 'Hard (sin censura)' : 'Light (con censura)'}
                  </strong>{' '}
                  · {lockedSettings.defaultTriviaCount === 1 ? '1 pregunta' : '3 preguntas'} · Recompensa cada{' '}
                  {milestonePointsStep} pts
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
                  Trivia Cultural
                </h1>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs font-mono font-semibold text-[#18181B] tabular-nums">
                <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />
                <span>
                  Progreso: {sessionRevealedIds.length} / {photos.length}
                </span>
              </div>
            </div>

            {/* Clean Points & Video Rewards Bar */}
            <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FFF1F3] text-[#ED1B3E] flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-[#18181B] tabular-nums">
                    <span className={pointsProgress.totalPoints < 0 ? 'text-[#ED1B3E]' : ''}>
                      {pointsProgress.totalPoints}{' '}
                      {Math.abs(pointsProgress.totalPoints) === 1 ? 'punto' : 'puntos'}
                    </span>{' '}
                    acumulados ·{' '}
                    <span className="text-[#ED1B3E]">
                      {unlockedVideosCount} de {activeVideos.length} recompensas desbloqueadas
                    </span>
                  </p>
                  <p className="text-xs text-[#636370] tabular-nums">
                    +1 pto por acierto · -2 pts por fallo · Nivel {activeDifficultyInfo.label} (cada{' '}
                    {milestonePointsStep} pts una recompensa; faltan {pointsToNextVideo}{' '}
                    {pointsToNextVideo === 1 ? 'pto' : 'pts'} para{' '}
                    {pointsProgress.nextMilestonePoints} pts).
                  </p>
                </div>
              </div>

              <div className="w-full lg:w-56 space-y-1.5 shrink-0">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#636370]">
                  <span className={currentInSegment < 0 ? 'text-[#ED1B3E]' : ''}>
                    {currentInSegment} pts
                  </span>
                  <span>Meta: {milestonePointsStep} pts</span>
                </div>
                <div className="h-2 rounded-full bg-[#EFEFF4] overflow-hidden">
                  <div
                    className="h-full bg-[#ED1B3E] rounded-full transition-all duration-500"
                    style={{ width: `${milestonePct}%` }}
                  />
                </div>
              </div>
            </div>

            {driveError && !isLoadingPhotos && (
              <div className="rounded-2xl border border-[#ED1B3E]/25 bg-[#FFF1F3] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#ED1B3E] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#18181B]">
                      Problema al leer la fotografía de Google Drive
                    </p>
                    <p className="mt-0.5 text-xs text-[#9F1239]">{driveError}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {requiresPrivateAuth ? (
                    <GoogleSignInButton
                      onClick={handleLogin}
                      disabled={isLoggingIn}
                      label={isLoggingIn ? 'Conectando...' : 'Conectar cuenta'}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => loadMediaFromDrive(folderInput)}
                      className="px-4 py-2 rounded-xl bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer"
                    >
                      Reintentar
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Game Canvas / Loading / Error */}
            {isLoadingActiveImage || !activePhoto || !activePhotoUrl ? (
              <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] p-16 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="w-7 h-7 text-[#ED1B3E] animate-spin" />
                <p className="text-sm text-[#636370]">
                  Cargando fotografía {activePhotoIndex + 1} de {photos.length}...
                </p>
              </div>
            ) : (
              <div>
                {completedSummary ? (
                  <RevealedPhotoStage
                    photo={activePhoto}
                    imageUrl={activePhotoUrl}
                    summaryMetric={completedSummary}
                    earnedPoints={lastEarnedPoints}
                    totalPoints={pointsProgress.totalPoints}
                    nextMilestonePoints={pointsProgress.nextMilestonePoints}
                    milestonePointsStep={milestonePointsStep}
                    gameMode={lockedSettings.gameMode}
                    initialCensored={Boolean(unlockedRecords[activePhoto.id]?.isCensored)}
                    isLastPhotoInSession={activePhotoIndex >= photos.length - 1}
                    pauseLockTimer={Boolean(activeModalVideo)}
                    unlockedVideoPrize={lastUnlockedVideo}
                    onPlayVideoPrize={(video) =>
                      setActiveModalVideo({
                        video,
                        isNewUnlock: false,
                        mustFinishToClose: true,
                      })
                    }
                    onCensorChange={handlePhotoCensorChange}
                    onNextTurn={handleNextTurnInMatch}
                    onLockStateChange={setIsPhotoDisplayLocked}
                  />
                ) : (
                  <GeneralTriviaGame
                    key={activePhoto.id}
                    photo={activePhoto}
                    imageUrl={activePhotoUrl}
                    defaultTargetStreak={lockedSettings.defaultTriviaCount}
                    lockedMode
                    onRevealComplete={handleGameComplete}
                    onScoreDelta={handleScoreDelta}
                  />
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-[#E6E6EC] bg-[#FFFFFF] py-6 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#636370]">
          <span className="inline-flex items-center gap-2 text-[#18181B] font-semibold">
            <RuxaLogoMark className="w-5 h-4 shrink-0" />
            <span>ruleta ruxa · Trivia &amp; Fotos</span>
          </span>
          {!isMatchActive ? (
            <button
              type="button"
              onClick={() => setIsFolderModalOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#ED1B3E] transition-colors cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Carpeta origen: {extractDriveFolderId(folderInput)}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#636370]">
              <Lock className="w-3.5 h-3.5 text-[#ED1B3E]" />
              <span>Partida bloqueada hasta completar todas las fotos</span>
            </span>
          )}
        </div>
      </footer>

      <DriveSourceModal
        isOpen={isFolderModalOpen && !isMatchActive}
        onClose={() => setIsFolderModalOpen(false)}
        currentFolderInput={folderInput}
        userEmail={user?.email}
        photoCount={allFolderPhotos.length}
        isLoggingIn={isLoggingIn}
        onApplyFolder={handleApplyFolder}
        onGoogleLogin={handleLogin}
        onLogout={handleLogout}
      />

      <VideoPrizeModal
        video={activeModalVideo?.video ?? null}
        gameMode={activeSettings.gameMode}
        isNewUnlock={activeModalVideo?.isNewUnlock ?? false}
        mustFinishToClose={activeModalVideo?.mustFinishToClose ?? true}
        onClose={() => setActiveModalVideo(null)}
        onCensorChange={handleVideoCensorChange}
        onOpenGalleryVideos={
          !isMatchActive
            ? () => {
                setActiveModalVideo(null);
                setActiveTab('gallery');
                setGallerySubTab('videos');
              }
            : undefined
        }
      />
    </div>
  );
}
