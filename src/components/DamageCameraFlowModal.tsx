import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { DamagePhoto } from '../types/ops';
import { compressImageFileToDataUrl } from '../utils/skiShop';
import { resolveDamagePhotoSrc } from '../utils/demoDamagePhotos';

interface DamageCameraFlowModalProps {
  skiNumber: string;
  studentName: string;
  existingPhotoCount: number;
  onConfirm: (photos: DamagePhoto[]) => void;
  onCancel: () => void;
}

function makeTimestampNow(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export const DamageCameraFlowModal: React.FC<DamageCameraFlowModalProps> = ({
  skiNumber,
  studentName,
  existingPhotoCount,
  onConfirm,
  onCancel,
}) => {
  const [photos, setPhotos] = useState<DamagePhoto[]>([]);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setProcessingFiles(true);
    setErrorMessage('');
    try {
      const list = Array.from(files).filter((f) => f.type.startsWith('image/') || f.size > 0);
      const stamp = makeTimestampNow();
      const added: DamagePhoto[] = [];
      for (let i = 0; i < list.length; i++) {
        const dataUrl = await compressImageFileToDataUrl(list[i]);
        added.push({
          id: `ph-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          capturedAt: stamp,
        });
      }
      if (added.length > 0) {
        setPhotos((prev) => [...prev, ...added]);
      }
    } catch {
      setErrorMessage('Could not process one or more photos. Please try again.');
    } finally {
      setProcessingFiles(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleConfirmSave = () => {
    if (photos.length === 0) return;
    onConfirm(photos);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pre-hire damage photos for ski #${skiNumber} ${studentName}`}
      data-testid="damage-camera-modal"
      className="fixed inset-0 z-50 flex flex-col bg-[#F5F9FA] text-[#111B19]"
    >
      {/* Hidden native device camera & photo library inputs */}
      <input
        ref={nativeCameraInputRef}
        data-testid="damage-camera-native-input"
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        onChange={handleFileSelection}
        className="hidden"
      />
      <input
        ref={libraryInputRef}
        data-testid="damage-camera-upload-input"
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelection}
        className="hidden"
      />

      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#1F3C47] text-white shrink-0">
        <div className="min-w-0">
          <div className="font-ui text-[10px] font-bold uppercase tracking-[0.7px] text-[#5AC5F1]">
            PRE-HIRE DAMAGE LOG
          </div>
          <div className="font-ui text-base font-bold truncate tabular-nums">
            #{skiNumber} · {studentName}
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel damage capture"
          className="min-h-[40px] min-w-[40px] rounded-[4px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 max-w-2xl w-full mx-auto space-y-4">
        <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.5px] text-[#54595F]">
                EQUIPMENT ITEM
              </div>
              <div className="font-ui text-lg font-bold text-[#1F3C47] tabular-nums">
                #{skiNumber}{' '}
                <span className="font-sans text-base font-semibold text-[#111B19]">
                  {studentName}
                </span>
              </div>
            </div>
            <span className="font-ui text-xs font-bold text-[#1F3C47] tabular-nums">
              {photos.length} {photos.length === 1 ? 'photo' : 'photos'} ready
            </span>
          </div>

          {existingPhotoCount > 0 && (
            <div className="px-2.5 py-2 rounded-[4px] bg-[#E9FFFF] border border-[#5AC5F1]/40 text-xs text-[#1F3C47]">
              #{skiNumber} already has <strong>{existingPhotoCount}</strong> logged{' '}
              {existingPhotoCount === 1 ? 'photo' : 'photos'} — saving will add new photos to the
              same item.
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="px-2.5 py-2 rounded-[4px] bg-[#FEF2F2] border border-[#CF2E2E]/30 text-xs text-[#CF2E2E] font-semibold"
            >
              {errorMessage}
            </div>
          )}

          {/* Native Camera & Library Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              data-testid="damage-camera-shutter"
              onClick={() => nativeCameraInputRef.current?.click()}
              disabled={processingFiles}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[5px] bg-[#1F3C47] hover:bg-[#162C34] text-white font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors disabled:opacity-50"
            >
              <Camera className="w-4 h-4 text-[#5AC5F1] shrink-0" />
              {photos.length > 0 ? 'Take Another Photo' : 'Open Device Camera'}
            </button>

            <button
              type="button"
              onClick={() => libraryInputRef.current?.click()}
              disabled={processingFiles}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[5px] border border-[#CFE0E5] bg-white hover:bg-[#E9FFFF] hover:border-[#5AC5F1] text-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors disabled:opacity-50"
            >
              <Upload className="w-4 h-4 text-[#5AC5F1] shrink-0" />
              Choose from Library
            </button>
          </div>

          {processingFiles && (
            <div className="text-xs text-[#54595F]">Preparing photos…</div>
          )}
        </div>

        {/* Captured Photo Previews */}
        {photos.length === 0 ? (
          <div className="bg-white border border-dashed border-[#CFE0E5] rounded-[6px] p-8 text-center space-y-2">
            <div className="w-11 h-11 rounded-[6px] bg-[#E9FFFF] border border-[#5AC5F1]/40 mx-auto flex items-center justify-center">
              <ImagePlus className="w-5 h-5 text-[#1F3C47]" />
            </div>
            <div className="font-ui text-xs font-bold uppercase tracking-[0.5px] text-[#1F3C47]">
              No Photos Captured Yet
            </div>
            <p className="text-xs text-[#54595F] max-w-sm mx-auto">
              Tap <strong>Open Device Camera</strong> to photograph pre-existing marks on skis or
              boots, or select images from your library.
            </p>
          </div>
        ) : (
          <div
            data-testid="damage-camera-filmstrip"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
          >
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="relative aspect-[4/3] rounded-[5px] overflow-hidden border border-[#DCE6E9] bg-white"
              >
                <img
                  src={resolveDamagePhotoSrc(photo.dataUrl)}
                  alt={`Captured photo ${idx + 1} for ski #${skiNumber} (${studentName})`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(photo.id)}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 w-7 h-7 rounded-[4px] bg-[#111B19]/80 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#CF2E2E] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sticky Confirm Action Bar */}
      <div className="bg-white border-t border-[#DCE6E9] p-4 shrink-0">
        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 rounded-[5px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#343739] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            data-testid="damage-confirm-save-btn"
            onClick={handleConfirmSave}
            disabled={photos.length === 0 || processingFiles}
            className="min-h-[48px] sm:flex-[2] inline-flex items-center justify-center gap-2 px-5 rounded-[5px] bg-[#5AC5F1] hover:bg-[#49B5E2] disabled:opacity-45 text-white font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" />
            Confirm &amp; Save Damage Log ({photos.length})
          </button>
        </div>
      </div>
    </div>
  );
};
