import {
  ActiveSessionState,
  DriveVideo,
  GameSettings,
  PointsProgress,
  UnlockedPhotoRecord,
  UnlockedVideoRecord,
} from '../types';
import { POINTS_PER_VIDEO_MILESTONE } from '../data/games';

const FOLDER_KEY = 'ruxa_drive_folder_v1';
const SETTINGS_KEY = 'ruxa_game_settings_v1';
const UNLOCKED_KEY = 'ruxa_unlocked_photos_v1';
const POINTS_KEY = 'ruxa_points_progress_v1';
const ACTIVE_SESSION_KEY = 'ruxa_active_session_v1';

const DEFAULT_SETTINGS: GameSettings = {
  photoDeckLevel: 20,
  videoDifficulty: 'easy',
  defaultTriviaCount: 1,
  gameMode: 'light',
};

export function getSavedFolderInput(): string | null {
  try {
    return localStorage.getItem(FOLDER_KEY);
  } catch {
    return null;
  }
}

export function saveFolderInput(input: string): void {
  try {
    localStorage.setItem(FOLDER_KEY, input);
  } catch {
    // ignore storage quota errors
  }
}

export function getGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validLevels = [10, 20, 30, 50, 'all'];
    const validDiffs = ['easy', 'medium', 'hard'];
    const validCounts = [1, 3];
    const validModes = ['light', 'hard'];
    return {
      photoDeckLevel: validLevels.includes(parsed.photoDeckLevel as never)
        ? (parsed.photoDeckLevel as GameSettings['photoDeckLevel'])
        : DEFAULT_SETTINGS.photoDeckLevel,
      videoDifficulty: validDiffs.includes(parsed.videoDifficulty as never)
        ? (parsed.videoDifficulty as GameSettings['videoDifficulty'])
        : DEFAULT_SETTINGS.videoDifficulty,
      defaultTriviaCount: validCounts.includes(parsed.defaultTriviaCount as never)
        ? (parsed.defaultTriviaCount as GameSettings['defaultTriviaCount'])
        : DEFAULT_SETTINGS.defaultTriviaCount,
      gameMode: validModes.includes(parsed.gameMode as never)
        ? (parsed.gameMode as GameSettings['gameMode'])
        : DEFAULT_SETTINGS.gameMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveGameSettings(settings: GameSettings): GameSettings {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
  return settings;
}

export function getActiveSession(): ActiveSessionState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveSessionState>;
    if (
      !parsed ||
      !Array.isArray(parsed.photos) ||
      parsed.photos.length === 0 ||
      !parsed.settings
    ) {
      return null;
    }
    return {
      folderId: typeof parsed.folderId === 'string' ? parsed.folderId : '',
      photos: parsed.photos.map((p) => ({
        id: p.id,
        name: p.name,
        mimeType: p.mimeType,
      })),
      videos: Array.isArray(parsed.videos)
        ? parsed.videos.map((v) => ({
            id: v.id,
            name: v.name,
            mimeType: v.mimeType,
          }))
        : undefined,
      revealedPhotoIds: Array.isArray(parsed.revealedPhotoIds) ? parsed.revealedPhotoIds : [],
      currentPhotoIndex:
        typeof parsed.currentPhotoIndex === 'number'
          ? Math.max(0, Math.min(parsed.photos.length - 1, parsed.currentPhotoIndex))
          : 0,
      settings: {
        photoDeckLevel: parsed.settings.photoDeckLevel ?? DEFAULT_SETTINGS.photoDeckLevel,
        videoDifficulty: parsed.settings.videoDifficulty ?? DEFAULT_SETTINGS.videoDifficulty,
        defaultTriviaCount:
          parsed.settings.defaultTriviaCount ?? DEFAULT_SETTINGS.defaultTriviaCount,
        gameMode: parsed.settings.gameMode === 'hard' ? 'hard' : 'light',
      },
      startedAt: parsed.startedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveActiveSession(session: ActiveSessionState): void {
  try {
    const clean: ActiveSessionState = {
      ...session,
      photos: session.photos.map((p) => ({
        id: p.id,
        name: p.name,
        mimeType: p.mimeType,
      })),
      videos: session.videos?.map((v) => ({
        id: v.id,
        name: v.name,
        mimeType: v.mimeType,
      })),
    };
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
}

export function clearActiveSession(): void {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getUnlockedRecords(): Record<string, UnlockedPhotoRecord> {
  try {
    const raw = localStorage.getItem(UNLOCKED_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UnlockedPhotoRecord>) : {};
  } catch {
    return {};
  }
}

export function saveUnlockedRecord(
  record: UnlockedPhotoRecord
): Record<string, UnlockedPhotoRecord> {
  const current = getUnlockedRecords();
  const prev = current[record.photoId];
  const next = {
    ...current,
    [record.photoId]: {
      ...record,
      isCensored: record.isCensored ?? prev?.isCensored ?? false,
    },
  };
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function setPhotoCensored(
  photoId: string,
  isCensored: boolean
): Record<string, UnlockedPhotoRecord> {
  const current = getUnlockedRecords();
  const existing = current[photoId];
  if (!existing) return current;
  const next = {
    ...current,
    [photoId]: {
      ...existing,
      isCensored,
    },
  };
  try {
    localStorage.setItem(UNLOCKED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearUnlockedRecords(): void {
  try {
    localStorage.removeItem(UNLOCKED_KEY);
  } catch {
    // ignore
  }
}

function persistPointsProgress(progress: PointsProgress): PointsProgress {
  try {
    localStorage.setItem(POINTS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
  return progress;
}

export function getPointsProgress(
  milestoneStep: number = POINTS_PER_VIDEO_MILESTONE
): PointsProgress {
  try {
    const raw = localStorage.getItem(POINTS_KEY);
    if (!raw) {
      return {
        totalPoints: 0,
        nextMilestonePoints: milestoneStep,
        unlockedVideos: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PointsProgress>;
    const unlockedVideos = Array.isArray(parsed.unlockedVideos) ? parsed.unlockedVideos : [];
    const totalPoints = typeof parsed.totalPoints === 'number' ? parsed.totalPoints : 0;
    const computedNext = (unlockedVideos.length + 1) * milestoneStep;
    const nextMilestonePoints =
      typeof parsed.nextMilestonePoints === 'number' && parsed.nextMilestonePoints > 0
        ? parsed.nextMilestonePoints
        : computedNext;
    return {
      totalPoints,
      nextMilestonePoints,
      unlockedVideos,
    };
  } catch {
    return {
      totalPoints: 0,
      nextMilestonePoints: milestoneStep,
      unlockedVideos: [],
    };
  }
}

export function syncPointsMilestoneStep(nextStep: number): PointsProgress {
  const current = getPointsProgress(nextStep);
  const unlockedCount = current.unlockedVideos.length;
  const recalculatedNext = Math.max(
    (unlockedCount + 1) * nextStep,
    Math.floor(Math.max(0, current.totalPoints) / nextStep + 1) * nextStep
  );
  return persistPointsProgress({
    ...current,
    nextMilestonePoints: recalculatedNext,
  });
}

export function setVideoCensored(
  videoId: string,
  isCensored: boolean,
  milestoneStep: number = POINTS_PER_VIDEO_MILESTONE
): PointsProgress {
  const current = getPointsProgress(milestoneStep);
  const nextVideos = current.unlockedVideos.map((v) =>
    v.videoId === videoId ? { ...v, isCensored } : v
  );
  return persistPointsProgress({
    ...current,
    unlockedVideos: nextVideos,
  });
}

export function awardPointsAndCheckMilestone(
  delta: number,
  gameTitle: string,
  videos: DriveVideo[],
  milestoneStep: number = POINTS_PER_VIDEO_MILESTONE
): {
  progress: PointsProgress;
  earnedPoints: number;
  newlyUnlockedVideo: UnlockedVideoRecord | null;
} {
  const current = getPointsProgress(milestoneStep);
  const totalPoints = current.totalPoints + delta;
  let nextMilestonePoints = current.nextMilestonePoints;
  const unlockedVideos = [...current.unlockedVideos];
  let newlyUnlockedVideo: UnlockedVideoRecord | null = null;

  if (totalPoints >= nextMilestonePoints) {
    const unlockedIds = new Set(unlockedVideos.map((v) => v.videoId));
    const nextVideo = videos.find((v) => !unlockedIds.has(v.id));
    if (nextVideo) {
      newlyUnlockedVideo = {
        videoId: nextVideo.id,
        videoName: nextVideo.name,
        unlockedAt: new Date().toISOString(),
        milestonePoints: nextMilestonePoints,
        gameTitle,
        isCensored: false,
      };
      unlockedVideos.push(newlyUnlockedVideo);
    }
    while (totalPoints >= nextMilestonePoints) {
      nextMilestonePoints += milestoneStep;
    }
  }

  const progress = persistPointsProgress({
    totalPoints,
    nextMilestonePoints,
    unlockedVideos,
  });

  return {
    progress,
    earnedPoints: delta,
    newlyUnlockedVideo,
  };
}

export function clearPointsProgress(
  milestoneStep: number = POINTS_PER_VIDEO_MILESTONE
): PointsProgress {
  const fresh: PointsProgress = {
    totalPoints: 0,
    nextMilestonePoints: milestoneStep,
    unlockedVideos: [],
  };
  return persistPointsProgress(fresh);
}
