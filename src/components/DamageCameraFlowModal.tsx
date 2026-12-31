import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Trash2, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { DamagePhoto } from '../types/ops';
import {
  compressImageFileToDataUrl,
  computeScaledDimensions,
  computeZoomCropRect,
} from '../utils/skiShop';
import { resolveDamagePhotoSrc } from '../utils/demoDamagePhotos';

interface DamageCameraFlowModalProps {
  skiNumber: string;
  studentName: string;
  existingPhotoCount: number;
  onConfirm: (photos: DamagePhoto[]) => void;
  onCancel: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_PRESETS = [1, 2, 3];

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
  const [step, setStep] = useState<'capture' | 'confirm'>('capture');
  const [photos, setPhotos] = useState<DamagePhoto[]>([]);
  const [cameraState, setCameraState] = useState<'starting' | 'live' | 'unavailable'>('starting');
  const [cameraMessage, setCameraMessage] = useState('');
  const [flashActive, setFlashActive] = useState(false);
  const [processingFiles, setProcessingFiles] = useState(false);

  // Zoom state: supports hardware camera zoom where available + digital preview/crop zoom fallback
  const [zoom, setZoom] = useState<number>(1);
  const [maxZoom, setMaxZoom] = useState<number>(MAX_ZOOM);
  const hardwareZoomRangeRef = useRef<{ min: number; max: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);

  const applyZoomLevel = useCallback(async (nextZoomRaw: number) => {
    const clamped = Math.round(Math.max(MIN_ZOOM, Math.min(maxZoom, nextZoomRaw)) * 10) / 10;
    setZoom(clamped);

    const track = streamRef.current?.getVideoTracks()[0];
    const hwRange = hardwareZoomRangeRef.current;
    if (track && hwRange) {
      const hwValue = Math.max(hwRange.min, Math.min(hwRange.max, clamped));
      try {
        await track.applyConstraints({
          advanced: [{ zoom: hwValue } as MediaTrackConstraintSet],
        });
      } catch {
        // Digital CSS + canvas crop zoom remains active smoothly
      }
    }
  }, [maxZoom]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    hardwareZoomRangeRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setZoom(1);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      setCameraMessage('Live camera is not supported on this device. Use the camera or photo buttons below.');
      return;
    }

    setCameraState('starting');
    setCameraMessage('');

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;

      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as
        | (MediaTrackCapabilities & { zoom?: { min?: number; max?: number } })
        | undefined;
      if (caps?.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number' && caps.zoom.max > caps.zoom.min) {
        hardwareZoomRangeRef.current = { min: caps.zoom.min, max: caps.zoom.max };
        setMaxZoom(Math.min(5, Math.max(MAX_ZOOM, Math.floor(caps.zoom.max))));
      } else {
        hardwareZoomRangeRef.current = null;
        setMaxZoom(MAX_ZOOM);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraState('live');
    } catch {
      setCameraState('unavailable');
      setCameraMessage('Camera permission was unavailable. Capture with device camera or select photos below.');
    }
  }, [stopCamera]);

  useEffect(() => {
    if (step === 'capture') {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [step, startCamera, stopCamera]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, stopCamera]);

  const handleTouchStartViewfinder = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy) || 1, startZoom: zoom };
    }
  };

  const handleTouchMoveViewfinder = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDist = Math.hypot(dx, dy);
      const ratio = currentDist / pinchStartRef.current.dist;
      void applyZoomLevel(pinchStartRef.current.startZoom * ratio);
    }
  };

  const handleTouchEndViewfinder = () => {
    pinchStartRef.current = null;
  };

  // Digital scale factor when hardware zoom is absent or exceeded
  const hwMax = hardwareZoomRangeRef.current?.max ?? 1;
  const digitalScale = hardwareZoomRangeRef.current
    ? Math.max(1, zoom / hwMax)
    : zoom;

  const handleSnapLiveFrame = () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'live') return;
    const vw = video.videoWidth || 1280;
    const vh = video.videoHeight || 720;
    const crop = computeZoomCropRect(vw, vh, digitalScale);
    const { width, height } = computeScaledDimensions(crop.sw, crop.sh, 1000);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    const newPhoto: DamagePhoto = {
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dataUrl,
      capturedAt: makeTimestampNow(),
    };
    setPhotos((prev) => [...prev, newPhoto]);
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 140);
  };

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setProcessingFiles(true);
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
    } finally {
      setProcessingFiles(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleCancelClick = () => {
    stopCamera();
    onCancel();
  };

  const handleConfirmSave = () => {
    if (photos.length === 0) return;
    stopCamera();
    onConfirm(photos);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pre-hire damage camera for ski #${skiNumber} ${studentName}`}
      data-testid="damage-camera-modal"
      className="fixed inset-0 z-50 flex flex-col bg-[#111B19]"
    >
      {/* Hidden native camera & multi-photo library fallbacks */}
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

      {step === 'capture' ? (
        <>
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#111B19]/95 border-b border-white/10 text-white shrink-0">
            <div className="min-w-0">
              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.7px] text-[#5AC5F1]">
                PRE-HIRE DAMAGE LOG
              </div>
              <div className="font-ui text-sm font-bold truncate tabular-nums">
                #{skiNumber} · {studentName}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancelClick}
              aria-label="Cancel damage capture"
              className="min-h-[40px] min-w-[40px] rounded-[4px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Viewfinder / Fallback Surface (with pinch-to-zoom) */}
          <div
            onTouchStart={handleTouchStartViewfinder}
            onTouchMove={handleTouchMoveViewfinder}
            onTouchEnd={handleTouchEndViewfinder}
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-black"
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                transform: digitalScale > 1 ? `scale(${digitalScale})` : undefined,
                transition: 'transform 120ms ease-out',
              }}
              className={`w-full h-full object-cover ${cameraState === 'live' ? 'block' : 'hidden'}`}
            />

            {flashActive && (
              <div className="absolute inset-0 bg-white/80 pointer-events-none transition-opacity" />
            )}

            {cameraState === 'starting' && (
              <div className="text-center px-6 text-white/85 space-y-2">
                <Camera className="w-8 h-8 mx-auto text-[#5AC5F1]" />
                <div className="font-ui text-xs font-bold uppercase tracking-[0.6px]">
                  Starting Camera…
                </div>
              </div>
            )}

            {cameraState === 'unavailable' && (
              <div className="max-w-sm mx-auto px-5 py-6 text-center text-white space-y-4">
                <div className="w-12 h-12 rounded-[6px] bg-white/10 border border-white/15 mx-auto flex items-center justify-center">
                  <Camera className="w-6 h-6 text-[#5AC5F1]" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-lg text-white">
                    Capture Photos for #{skiNumber}
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed">{cameraMessage}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => nativeCameraInputRef.current?.click()}
                    disabled={processingFiles}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] bg-[#5AC5F1] hover:bg-[#49B5E2] text-[#111B19] font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-4 h-4 shrink-0" />
                    Device Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => libraryInputRef.current?.click()}
                    disabled={processingFiles}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[5px] bg-white/10 hover:bg-white/20 border border-white/20 text-white font-ui text-[11px] font-bold uppercase tracking-[0.4px] cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    Choose Photos
                  </button>
                </div>
              </div>
            )}

            {/* Subtle photo count indicator */}
            {photos.length > 0 && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-[4px] bg-[#111B19]/80 border border-white/15 text-white font-ui text-[11px] font-bold tabular-nums">
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'} taken
              </div>
            )}

            {/* Camera Zoom Control Overlay */}
            <div
              data-testid="camera-zoom-controls"
              className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-xs bg-[#111B19]/85 backdrop-blur-sm border border-white/15 rounded-[6px] px-2.5 py-2 space-y-1.5 text-white"
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {ZOOM_PRESETS.filter((p) => p <= maxZoom).map((preset) => {
                    const active = Math.abs(zoom - preset) < 0.06;
                    return (
                      <button
                        key={preset}
                        type="button"
                        data-testid={`camera-zoom-preset-${preset}x`}
                        onClick={() => void applyZoomLevel(preset)}
                        className={`min-h-[30px] min-w-[36px] px-2 rounded-[4px] font-ui text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#5AC5F1] text-[#111B19]'
                            : 'bg-white/10 text-white/85 hover:bg-white/20'
                        }`}
                      >
                        {preset}×
                      </button>
                    );
                  })}
                </div>
                <span
                  data-testid="camera-zoom-value"
                  className="font-ui text-[11px] font-bold text-[#5AC5F1] tabular-nums"
                >
                  {zoom.toFixed(1)}×
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Zoom out"
                  data-testid="camera-zoom-out"
                  onClick={() => void applyZoomLevel(zoom - 0.5)}
                  disabled={zoom <= MIN_ZOOM}
                  className="w-7 h-7 rounded-[4px] bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  aria-label="Camera zoom level"
                  data-testid="camera-zoom-slider"
                  min={MIN_ZOOM}
                  max={maxZoom}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => void applyZoomLevel(parseFloat(e.target.value))}
                  className="flex-1 accent-[#5AC5F1] cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Zoom in"
                  data-testid="camera-zoom-in"
                  onClick={() => void applyZoomLevel(zoom + 0.5)}
                  disabled={zoom >= maxZoom}
                  className="w-7 h-7 rounded-[4px] bg-white/10 hover:bg-white/20 disabled:opacity-35 inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Filmstrip & Shutter Bar */}
          <div className="bg-[#111B19] border-t border-white/10 px-4 pt-3 pb-5 space-y-3 shrink-0">
            {photos.length > 0 && (
              <div
                data-testid="damage-camera-filmstrip"
                className="flex items-center gap-2 overflow-x-auto pb-1"
              >
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="relative w-16 h-12 rounded-[4px] overflow-hidden border border-white/25 shrink-0 bg-black"
                  >
                    <img
                      src={resolveDamagePhotoSrc(photo.dataUrl)}
                      alt={`Captured photo ${idx + 1} for ski #${skiNumber}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Remove captured photo ${idx + 1}`}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-[3px] bg-[#111B19]/85 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#CF2E2E]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => libraryInputRef.current?.click()}
                disabled={processingFiles}
                className="min-h-[44px] px-3 rounded-[5px] bg-white/10 hover:bg-white/20 text-white font-ui text-[11px] font-bold uppercase tracking-[0.4px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-4 h-4 text-[#5AC5F1]" />
                <span>Add</span>
              </button>

              <button
                type="button"
                onClick={
                  cameraState === 'live'
                    ? handleSnapLiveFrame
                    : () => nativeCameraInputRef.current?.click()
                }
                disabled={processingFiles || cameraState === 'starting'}
                aria-label="Take photo"
                data-testid="damage-camera-shutter"
                className="w-16 h-16 rounded-full border-4 border-white bg-[#5AC5F1] hover:bg-[#49B5E2] active:scale-95 transition-transform inline-flex items-center justify-center cursor-pointer disabled:opacity-40 shrink-0"
              >
                <Camera className="w-6 h-6 text-[#111B19]" />
              </button>

              <button
                type="button"
                data-testid="damage-camera-done-btn"
                onClick={() => setStep('confirm')}
                disabled={photos.length === 0 || processingFiles}
                className="min-h-[44px] px-3.5 rounded-[5px] bg-[#5AC5F1] hover:bg-[#49B5E2] disabled:bg-white/10 disabled:text-white/40 text-[#111B19] font-ui text-[11px] font-bold uppercase tracking-[0.4px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>Done{photos.length > 0 ? ` (${photos.length})` : ''}</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* CONFIRM STEP: Review photographs & confirm damage log */
        <div
          data-testid="damage-confirm-step"
          className="flex-1 flex flex-col bg-[#F5F9FA] text-[#111B19] overflow-hidden"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#1F3C47] text-white shrink-0">
            <div className="min-w-0">
              <div className="font-ui text-[10px] font-bold uppercase tracking-[0.7px] text-[#5AC5F1]">
                STEP 2 · CONFIRM PRE-HIRE DAMAGE
              </div>
              <div className="font-ui text-base font-bold truncate tabular-nums">
                #{skiNumber} · {studentName}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancelClick}
              aria-label="Cancel and discard photos"
              className="min-h-[40px] min-w-[40px] rounded-[4px] bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 max-w-2xl w-full mx-auto space-y-4">
            <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-4 space-y-2">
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
                  {existingPhotoCount === 1 ? 'photo' : 'photos'} — confirming will add these{' '}
                  {photos.length} new {photos.length === 1 ? 'photo' : 'photos'} to the same item.
                </div>
              )}
            </div>

            {photos.length === 0 ? (
              <div className="bg-white border border-[#DCE6E9] rounded-[6px] p-6 text-center space-y-3">
                <p className="text-xs text-[#54595F]">
                  No photos remaining. Take at least one photo to log pre-hire damage.
                </p>
                <button
                  type="button"
                  onClick={() => setStep('capture')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-[5px] bg-[#1F3C47] text-white font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#5AC5F1]" />
                  Open Camera
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="relative aspect-[4/3] rounded-[5px] overflow-hidden border border-[#DCE6E9] bg-white"
                  >
                    <img
                      src={resolveDamagePhotoSrc(photo.dataUrl)}
                      alt={`Review photo ${idx + 1} for ski #${skiNumber} (${studentName})`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-[4px] bg-[#111B19]/80 text-white inline-flex items-center justify-center cursor-pointer hover:bg-[#CF2E2E]"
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
                onClick={() => setStep('capture')}
                className="min-h-[44px] sm:flex-1 inline-flex items-center justify-center gap-1.5 px-4 rounded-[5px] border border-[#CFE0E5] bg-white hover:bg-[#F2FBFA] text-[#1F3C47] font-ui text-xs font-bold uppercase tracking-[0.5px] cursor-pointer"
              >
                <Camera className="w-4 h-4 text-[#5AC5F1]" />
                Take More Photos
              </button>
              <button
                type="button"
                data-testid="damage-confirm-save-btn"
                onClick={handleConfirmSave}
                disabled={photos.length === 0}
                className="min-h-[48px] sm:flex-[2] inline-flex items-center justify-center gap-2 px-5 rounded-[5px] bg-[#5AC5F1] hover:bg-[#49B5E2] disabled:opacity-45 text-white font-ui text-xs font-bold uppercase tracking-[0.6px] cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                Confirm & Save Damage Log ({photos.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
