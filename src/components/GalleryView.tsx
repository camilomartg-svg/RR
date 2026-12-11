import React, { useEffect, useState } from 'react';
import {
  EyeOff,
  Film,
  Image as ImageIcon,
  Lock,
  Maximize2,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import {
  DrivePhoto,
  DriveVideo,
  PointsProgress,
  UnlockedPhotoRecord,
  UnlockedVideoRecord,
} from '../types';
import {
  fetchDriveImageBlobUrl,
  getDriveVideoThumbnailUrl,
} from '../services/driveApi';
import { POINTS_PER_VIDEO_MILESTONE } from '../data/games';
import { RuxaFullLogo } from './RuxaLogoMark';

export type GallerySubTab = 'photos' | 'videos';

interface GalleryViewProps {
  photos: DrivePhoto[];
  totalFolderPhotosCount?: number;
  videos: DriveVideo[];
  unlockedRecords: Record<string, UnlockedPhotoRecord>;
  pointsProgress: PointsProgress;
  milestonePointsStep?: number;
  subTab: GallerySubTab;
  onSubTabChange: (tab: GallerySubTab) => void;
  onPlayPhoto: (photoIndex: number) => void;
  onPlayVideo: (video: UnlockedVideoRecord) => void;
  onClearProgress: () => void;
  onAuthExpired: () => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  photos,
  totalFolderPhotosCount,
  videos,
  unlockedRecords,
  pointsProgress,
  milestonePointsStep = POINTS_PER_VIDEO_MILESTONE,
  subTab,
  onSubTabChange,
  onPlayPhoto,
  onPlayVideo,
  onClearProgress,
  onAuthExpired,
}) => {
  const [loadedUrls, setLoadedUrls] = useState<Record<string, string>>({});
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const [lightboxPhoto, setLightboxPhoto] = useState<DrivePhoto | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadUnlocked = async () => {
      for (const photo of photos) {
        if (!unlockedRecords[photo.id]) continue;
        if (photo.objectUrl || loadedUrls[photo.id]) continue;
        try {
          const url = await fetchDriveImageBlobUrl(photo.id);
          if (!cancelled) {
            setLoadedUrls((prev) => ({ ...prev, [photo.id]: url }));
          }
        } catch (err) {
          if (err instanceof Error && err.name === 'DriveAuthExpiredError') {
            onAuthExpired();
            break;
          }
        }
      }
    };
    loadUnlocked();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, unlockedRecords]);

  const unlockedCount = photos.filter((p) => Boolean(unlockedRecords[p.id])).length;
  const unlockedVideoMap = new Map<string, UnlockedVideoRecord>(
    pointsProgress.unlockedVideos.map((v) => [v.videoId, v])
  );
  const unlockedVideosCount = videos.filter((v) => unlockedVideoMap.has(v.id)).length;
  const lockedVideosCount = Math.max(0, videos.length - unlockedVideosCount);
  const pointsRemaining = Math.max(
    0,
    pointsProgress.nextMilestonePoints - pointsProgress.totalPoints
  );

  const hasAnyProgress =
    unlockedCount > 0 ||
    pointsProgress.totalPoints !== 0 ||
    pointsProgress.unlockedVideos.length > 0;

  const isLightboxCensored = lightboxPhoto
    ? Boolean(unlockedRecords[lightboxPhoto.id]?.isCensored)
    : false;

  return (
    <section className="space-y-8">
      {/* Header & Sub-tab Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E6E6EC] pb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
            {subTab === 'videos' ? 'Recompensas en video' : 'Galería de fotografías'}
          </h2>
          <p className="mt-1 text-sm text-[#636370] tabular-nums">
            {subTab === 'videos'
              ? `${unlockedVideosCount} de ${videos.length} recompensas desbloqueadas · ${pointsProgress.totalPoints} pts acumulados`
              : `${unlockedCount} de ${photos.length} fotos reveladas en esta partida${
                  totalFolderPhotosCount && totalFolderPhotosCount > photos.length
                    ? ` (de ${totalFolderPhotosCount} en carpeta)`
                    : ''
                } · ${pointsProgress.totalPoints} pts acumulados`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F6]">
            <button
              type="button"
              onClick={() => onSubTabChange('photos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                subTab === 'photos'
                  ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                  : 'text-[#636370] hover:text-[#18181B]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>
                Fotografías ({unlockedCount}/{photos.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSubTabChange('videos')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                subTab === 'videos'
                  ? 'bg-[#ED1B3E] text-[#FFFFFF] shadow-2xs'
                  : 'text-[#636370] hover:text-[#18181B]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>
                Recompensas ({unlockedVideosCount}/{videos.length})
              </span>
            </button>
          </div>

          {hasAnyProgress && (
            <button
              type="button"
              onClick={onClearProgress}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E6E6EC] bg-[#FFFFFF] text-xs font-semibold text-[#636370] hover:text-[#ED1B3E] hover:border-[#ED1B3E]/40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reiniciar progreso</span>
            </button>
          )}
        </div>
      </div>

      {subTab === 'videos' ? (
        /* Video Rewards View */
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#18181B]">
                Cada {milestonePointsStep} puntos desbloqueas la siguiente recompensa en video
              </p>
              <p className="text-xs text-[#636370] tabular-nums">
                Tienes {pointsProgress.totalPoints} pts · Próxima recompensa al llegar a{' '}
                {pointsProgress.nextMilestonePoints} pts (faltan {pointsRemaining} pts)
              </p>
            </div>
            <div className="w-full sm:w-64 shrink-0">
              <div className="h-2 rounded-full bg-[#EFEFF4] overflow-hidden">
                <div
                  className="h-full bg-[#ED1B3E] rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        Math.round(
                          ((pointsProgress.totalPoints -
                            Math.max(
                              0,
                              pointsProgress.nextMilestonePoints - milestonePointsStep
                            )) /
                            Math.max(1, milestonePointsStep)) *
                            100
                        )
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {videos.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] p-12 text-center">
              <p className="text-base font-semibold text-[#18181B]">
                No se detectaron videos en esta carpeta de Google Drive.
              </p>
              <p className="mt-1 text-sm text-[#636370]">
                Agrega archivos MP4 o WebM a tu carpeta para desbloquearlos como recompensas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pointsProgress.unlockedVideos.map((record) => {
                const thumbUrl = getDriveVideoThumbnailUrl(record.videoId);
                const thumbFailed = Boolean(failedThumbs[record.videoId]);
                const isVideoCensored = Boolean(record.isCensored);
                return (
                  <div
                    key={record.videoId}
                    className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayVideo(record)}
                      className="relative aspect-video w-full bg-[#141418] overflow-hidden group cursor-pointer"
                      aria-label={`Reproducir ${record.videoName}`}
                    >
                      {thumbFailed ? (
                        <div className="w-full h-full flex items-center justify-center bg-[#18181B]">
                          <Film className="w-10 h-10 text-white/40" />
                        </div>
                      ) : (
                        <img
                          src={thumbUrl}
                          alt={record.videoName}
                          loading="lazy"
                          onError={() =>
                            setFailedThumbs((prev) => ({
                              ...prev,
                              [record.videoId]: true,
                            }))
                          }
                          className={`w-full h-full object-contain bg-[#141418] transition-all duration-300 ${
                            isVideoCensored ? 'blur-2xl brightness-[0.25] scale-105' : ''
                          }`}
                        />
                      )}
                      <div
                        className={`absolute inset-0 transition-colors flex flex-col items-center justify-center gap-2 ${
                          isVideoCensored
                            ? 'bg-black/45'
                            : 'bg-black/25 group-hover:bg-black/15'
                        }`}
                      >
                        {isVideoCensored ? (
                          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#ED1B3E] text-[#FFFFFF] text-xs font-bold tracking-wider uppercase shadow-md">
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Video censurado</span>
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#ED1B3E] text-[#FFFFFF] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        )}
                      </div>
                    </button>

                    <div className="p-4 flex items-center justify-between gap-3 mt-auto">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#18181B] truncate">
                          {record.videoName}
                        </p>
                        <p className="mt-0.5 text-xs text-[#636370] truncate tabular-nums">
                          {isVideoCensored
                            ? `Censurado · Meta ${record.milestonePoints} pts`
                            : `Meta ${record.milestonePoints} pts · ${record.gameTitle}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onPlayVideo(record)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Ver</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Locked mystery reward slots */}
              {Array.from({ length: lockedVideosCount }).map((_, idx) => {
                const unlockTarget =
                  pointsProgress.nextMilestonePoints + idx * milestonePointsStep;
                return (
                  <div
                    key={`locked-video-${idx}`}
                    className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-video w-full bg-[#FFF5F7] flex flex-col items-center justify-center p-6 text-center">
                      <div className="w-11 h-11 rounded-full bg-[#FFFFFF] border border-[#ED1B3E]/20 flex items-center justify-center mb-3">
                        <Lock className="w-4 h-4 text-[#ED1B3E]" />
                      </div>
                      <p className="text-xs font-mono tabular-nums text-[#636370]">
                        Recompensa #{unlockedVideosCount + idx + 1}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#ED1B3E] tabular-nums">
                        Se desbloquea al alcanzar {unlockTarget} pts
                      </p>
                    </div>
                    <div className="p-4 flex items-center justify-between gap-3 mt-auto">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#18181B]">Recompensa oculta</p>
                        <p className="mt-0.5 text-xs text-[#636370] tabular-nums">
                          Acumula puntos en Ruleta Ruxa
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : photos.length === 0 ? (
        <div className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] p-12 text-center">
          <p className="text-base font-semibold text-[#18181B]">No hay fotografías cargadas todavía.</p>
          <p className="mt-1 text-sm text-[#636370]">
            Conecta Google Drive para listar las imágenes de tu carpeta.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((photo, index) => {
            const record = unlockedRecords[photo.id];
            const imageUrl = photo.objectUrl || loadedUrls[photo.id];
            const isUnlocked = Boolean(record);
            const isPhotoCensored = Boolean(record?.isCensored);

            return (
              <div
                key={photo.id}
                className="rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] shadow-xs overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full bg-[#141418] overflow-hidden">
                  {isUnlocked && imageUrl ? (
                    <>
                      <img
                        src={imageUrl}
                        alt={photo.name}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        className={`w-full h-full object-contain bg-[#141418] select-none transition-all duration-300 ${
                          isPhotoCensored ? 'blur-2xl brightness-[0.3] scale-105' : ''
                        }`}
                      />
                      {isPhotoCensored && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-4">
                          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#ED1B3E] text-[#FFFFFF] text-xs font-bold tracking-wider uppercase shadow-md">
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Censurada</span>
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto({ ...photo, objectUrl: imageUrl })}
                        aria-label={`Ampliar ${photo.name}`}
                        className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/90 text-[#18181B] flex items-center justify-center hover:bg-white transition-colors shadow-sm cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#ED1B3E]">
                      <RuxaFullLogo className="h-32 w-auto select-none" />
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-white/80">
                        Foto #{String(index + 1).padStart(2, '0')}
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-4 flex items-center justify-between gap-3 mt-auto">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#18181B] truncate">
                      {isUnlocked ? photo.name : `Foto oculta ${index + 1}`}
                    </p>
                    <p className="mt-0.5 text-xs text-[#636370] truncate tabular-nums">
                      {record
                        ? isPhotoCensored
                          ? `Censurada · ${record.movesOrScore}`
                          : record.movesOrScore
                        : 'Pendiente por revelar'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlayPhoto(index)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
                      isUnlocked
                        ? 'border border-[#E6E6EC] bg-[#FFFFFF] text-[#18181B] hover:bg-[#F4F4F6]'
                        : 'bg-[#ED1B3E] text-[#FFFFFF] hover:bg-[#D41434]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isUnlocked ? 'Rejugar' : 'Revelar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal for Photos */}
      {lightboxPhoto?.objectUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.name}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-6xl w-full rounded-2xl bg-[#FFFFFF] border border-[#E6E6EC] p-4 sm:p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-[#18181B] truncate">
                {lightboxPhoto.name}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="Cerrar vista ampliada"
                  className="w-8 h-8 rounded-lg border border-[#E6E6EC] flex items-center justify-center text-[#636370] hover:text-[#18181B] hover:bg-[#F4F4F6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative rounded-xl bg-[#141418] p-2 sm:p-3 flex items-center justify-center max-h-[82vh] overflow-hidden">
              <img
                src={lightboxPhoto.objectUrl}
                alt={lightboxPhoto.name}
                referrerPolicy="no-referrer"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                className={`max-h-[78vh] w-auto max-w-full object-contain rounded select-none transition-all duration-300 ${
                  isLightboxCensored ? 'blur-2xl brightness-[0.3] scale-105' : ''
                }`}
              />
              {isLightboxCensored && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-6">
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ED1B3E] text-[#FFFFFF] text-sm font-bold tracking-wider uppercase shadow-lg">
                    <EyeOff className="w-4 h-4" />
                    <span>Foto censurada en la partida</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
