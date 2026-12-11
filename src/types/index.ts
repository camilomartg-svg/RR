export interface DrivePhoto {
  id: string;
  name: string;
  mimeType?: string;
  thumbnailLink?: string;
  objectUrl?: string;
}

export interface DriveVideo {
  id: string;
  name: string;
  mimeType?: string;
}

export type PhotoDeckLevel = 10 | 20 | 30 | 50 | 'all';
export type VideoDifficulty = 'easy' | 'medium' | 'hard';
export type TriviaQuestionCount = 1 | 3;
export type GameMode = 'light' | 'hard';
export type GamePhase = 'setup' | 'playing' | 'finished';

export interface GameSettings {
  photoDeckLevel: PhotoDeckLevel;
  videoDifficulty: VideoDifficulty;
  defaultTriviaCount: TriviaQuestionCount;
  gameMode: GameMode;
}

export interface ActiveSessionState {
  folderId: string;
  photos: DrivePhoto[];
  videos?: DriveVideo[];
  revealedPhotoIds: string[];
  currentPhotoIndex: number;
  settings: GameSettings;
  startedAt: string;
}

export interface UnlockedPhotoRecord {
  photoId: string;
  photoName: string;
  unlockedAt: string;
  gameId: string;
  gameTitle: string;
  movesOrScore: string;
  isCensored?: boolean;
}

export interface UnlockedVideoRecord {
  videoId: string;
  videoName: string;
  unlockedAt: string;
  milestonePoints: number;
  gameTitle: string;
  isCensored?: boolean;
}

export interface PointsProgress {
  totalPoints: number;
  nextMilestonePoints: number;
  unlockedVideos: UnlockedVideoRecord[];
}
