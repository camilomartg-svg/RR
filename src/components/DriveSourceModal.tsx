import React, { useEffect, useState } from 'react';
import { FolderOpen, RefreshCw, LogOut, X } from 'lucide-react';
import { DEFAULT_DRIVE_FOLDER_URL } from '../services/driveApi';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RuxaFullLogo } from './RuxaLogoMark';

interface DriveSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFolderInput: string;
  userEmail?: string | null;
  photoCount: number;
  isLoggingIn: boolean;
  onApplyFolder: (folderUrlOrId: string) => void;
  onGoogleLogin: () => void;
  onLogout: () => void;
}

export const DriveSourceModal: React.FC<DriveSourceModalProps> = ({
  isOpen,
  onClose,
  currentFolderInput,
  userEmail,
  photoCount,
  isLoggingIn,
  onApplyFolder,
  onGoogleLogin,
  onLogout,
}) => {
  const [inputVal, setInputVal] = useState(currentFolderInput);

  useEffect(() => {
    if (isOpen) {
      setInputVal(currentFolderInput);
    }
  }, [isOpen, currentFolderInput]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyFolder(inputVal || DEFAULT_DRIVE_FOLDER_URL);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Origen de fotografías en Google Drive"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E6E6EC] bg-[#FFFFFF] p-6 space-y-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-16 rounded-xl bg-[#ED1B3E] shrink-0 overflow-hidden flex items-center justify-center">
              <RuxaFullLogo className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#18181B]">
                Carpeta de Google Drive
              </h2>
              <p className="mt-0.5 text-xs text-[#636370] tabular-nums">
                {userEmail
                  ? `Sesión activa (${userEmail}) · `
                  : 'Lectura automática directa · '}
                {photoCount} imágenes detectadas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg border border-[#E6E6EC] flex items-center justify-center text-[#636370] hover:text-[#18181B] hover:bg-[#F4F4F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="drive-folder-url"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              Enlace o ID de la carpeta de Google Drive
            </label>
            <div className="relative">
              <FolderOpen className="w-4 h-4 text-[#ED1B3E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="drive-folder-url"
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder={DEFAULT_DRIVE_FOLDER_URL}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#D4D4DC] text-sm text-[#18181B] focus:outline-none focus:border-[#ED1B3E] focus:ring-2 focus:ring-[#ED1B3E]/15"
              />
            </div>
            <p className="mt-1.5 text-xs text-[#636370]">
              Las carpetas públicas se leen automáticamente sin necesidad de reconectar.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFEFF4]">
            <button
              type="button"
              onClick={() => setInputVal(DEFAULT_DRIVE_FOLDER_URL)}
              className="px-2 py-2 rounded-lg text-xs font-medium text-[#636370] hover:text-[#ED1B3E] cursor-pointer"
            >
              Restaurar carpeta original
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#ED1B3E] text-xs font-semibold text-[#FFFFFF] hover:bg-[#D41434] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Actualizar y mezclar</span>
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-[#EFEFF4] flex flex-wrap items-center justify-between gap-3">
          {userEmail ? (
            <>
              <span className="text-xs text-[#636370]">
                Cuenta conectada: {userEmail}
              </span>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E6E6EC] text-xs font-semibold text-[#636370] hover:text-[#ED1B3E] hover:border-[#ED1B3E]/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cerrar sesión</span>
              </button>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-[#636370]">
                ¿Usar una carpeta privada?
              </span>
              <GoogleSignInButton
                onClick={onGoogleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Conectando...' : 'Conectar cuenta'}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
