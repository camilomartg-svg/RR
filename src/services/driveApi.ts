import { DrivePhoto, DriveVideo } from '../types';
import { getDriveAccessToken } from './driveAuth';

export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/u/0/folders/1Aiayr2BFl9wf7ky3kW87-uifyBcyHlN0';

export class DriveAuthExpiredError extends Error {
  constructor(message = 'La carpeta requiere iniciar sesión con Google.') {
    super(message);
    this.name = 'DriveAuthExpiredError';
  }
}

const imageBlobCache = new Map<string, string>();

export function extractDriveFolderId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return '1Aiayr2BFl9wf7ky3kW87-uifyBcyHlN0';
  }
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch) return idParamMatch[1];
  return trimmed;
}

export function shufflePhotos<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function listFolderMedia(
  folderId: string
): Promise<{ photos: DrivePhoto[]; videos: DriveVideo[] }> {
  const token = getDriveAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const resp = await fetch(`/api/drive/folder/${encodeURIComponent(folderId)}`, { headers });
  if (resp.status === 401 || resp.status === 403) {
    const body = await resp.json().catch(() => ({}));
    throw new DriveAuthExpiredError(
      (body as { error?: string }).error ||
        'La carpeta es privada o la sesión expiró. Conecta tu cuenta de Google.'
    );
  }
  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ||
        `No se pudo leer la carpeta de Google Drive (${resp.status}).`
    );
  }

  const data = (await resp.json()) as {
    photos?: DrivePhoto[];
    videos?: DriveVideo[];
  };
  return {
    photos: Array.isArray(data.photos) ? data.photos : [],
    videos: Array.isArray(data.videos) ? data.videos : [],
  };
}

export async function fetchDriveImageBlobUrl(fileId: string): Promise<string> {
  const cached = imageBlobCache.get(fileId);
  if (cached) return cached;

  const token = getDriveAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const resp = await fetch(`/api/drive/image/${encodeURIComponent(fileId)}`, { headers });
  if (resp.status === 401 || resp.status === 403) {
    throw new DriveAuthExpiredError('No tienes permiso para ver esta imagen.');
  }
  if (!resp.ok) {
    throw new Error(`No se pudo descargar la imagen (${resp.status}).`);
  }

  const blob = await resp.blob();
  const objectUrl = URL.createObjectURL(blob);
  imageBlobCache.set(fileId, objectUrl);
  return objectUrl;
}

export function revokeCachedPhotoUrls(): void {
  for (const url of imageBlobCache.values()) {
    URL.revokeObjectURL(url);
  }
  imageBlobCache.clear();
}

export function getDriveVideoUrl(videoId: string): string {
  const token = getDriveAccessToken();
  const base = `/api/drive/video/${encodeURIComponent(videoId)}`;
  return token ? `${base}?token=${encodeURIComponent(token)}` : base;
}

export function getDriveVideoPreviewUrl(videoId: string): string {
  return `https://drive.google.com/file/d/${encodeURIComponent(videoId)}/preview`;
}

export function getDriveVideoDownloadUrl(videoId: string): string {
  return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(videoId)}`;
}

export function getDriveVideoThumbnailUrl(videoId: string): string {
  return `/api/drive/thumbnail/${encodeURIComponent(videoId)}`;
}
