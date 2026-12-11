import { PhotoDeckLevel, VideoDifficulty } from '../types';

export const POINTS_PER_VIDEO_MILESTONE = 10;

export const TRIVIA_GAME = {
  id: 'general-trivia',
  title: 'Trivia Cultural',
  description: 'Responde preguntas de cultura general para revelar cada fotografía confidencial.',
} as const;

export const PHOTO_DECK_LEVELS: Array<{ value: PhotoDeckLevel; label: string }> = [
  { value: 10, label: '10' },
  { value: 20, label: '20' },
  { value: 30, label: '30' },
  { value: 50, label: '50' },
  { value: 'all', label: 'Todas' },
];

export const VIDEO_DIFFICULTY_OPTIONS: Array<{
  id: VideoDifficulty;
  label: string;
  points: number;
}> = [
  { id: 'easy', label: 'Fácil', points: 10 },
  { id: 'medium', label: 'Medio', points: 20 },
  { id: 'hard', label: 'Difícil', points: 30 },
];

export function getMilestonePointsForDifficulty(difficulty: VideoDifficulty): number {
  const found = VIDEO_DIFFICULTY_OPTIONS.find((opt) => opt.id === difficulty);
  return found ? found.points : POINTS_PER_VIDEO_MILESTONE;
}
