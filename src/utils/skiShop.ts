import { DamageLogEntry, DamagePhoto, SkiNumberAssignment } from '../types/ops';

/**
 * Strips non-digit characters and caps at 3 digits for Ski Shop 3-digit labels.
 */
export function normalizeSkiNumberInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 3);
}

/**
 * Validates that a ski/boot equipment label is an exact 3-digit number (e.g. "104").
 */
export function isValidThreeDigitSkiNumber(val: string): boolean {
  return /^\d{3}$/.test(val.trim());
}

/**
 * Finds the assigned student for a given school and 3-digit ski/boot number.
 */
export function findStudentBySkiNumber(
  assignments: readonly SkiNumberAssignment[],
  bookingRef: string,
  skiNumber: string
): SkiNumberAssignment | undefined {
  const clean = normalizeSkiNumberInput(skiNumber);
  if (!isValidThreeDigitSkiNumber(clean)) return undefined;
  return assignments.find(
    (a) => a.bookingRef === bookingRef && a.skiNumber === clean
  );
}

/**
 * Filters sequential ski number assignments by 3-digit number or student name.
 */
export function filterSkiNumberAssignments(
  assignments: readonly SkiNumberAssignment[],
  query: string
): SkiNumberAssignment[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...assignments];
  return assignments.filter(
    (a) =>
      a.skiNumber.toLowerCase().includes(q) ||
      a.studentName.toLowerCase().includes(q)
  );
}

/**
 * Adds a new photo-based Pre-Hire Damage Log item, or appends photos onto an
 * existing item when the same school + 3-digit ski number is already logged.
 */
export function upsertDamageLogEntry(
  logs: readonly DamageLogEntry[],
  input: {
    bookingRef: string;
    skiNumber: string;
    studentName: string;
    photos: DamagePhoto[];
    loggedBy: string;
    timestamp: string;
    idFactory?: () => string;
  }
): DamageLogEntry[] {
  const cleanNum = normalizeSkiNumberInput(input.skiNumber);
  const existingIdx = logs.findIndex(
    (d) => d.bookingRef === input.bookingRef && d.skiNumber === cleanNum
  );

  if (existingIdx >= 0) {
    const existing = logs[existingIdx];
    const updated: DamageLogEntry = {
      ...existing,
      studentName: input.studentName.trim() || existing.studentName,
      photos: [...existing.photos, ...input.photos],
      loggedBy: input.loggedBy,
      timestamp: input.timestamp,
    };
    return [
      updated,
      ...logs.slice(0, existingIdx),
      ...logs.slice(existingIdx + 1),
    ];
  }

  const created: DamageLogEntry = {
    id: input.idFactory ? input.idFactory() : `dmg-${Date.now()}`,
    bookingRef: input.bookingRef,
    skiNumber: cleanNum,
    studentName: input.studentName.trim(),
    photos: [...input.photos],
    loggedBy: input.loggedBy,
    timestamp: input.timestamp,
  };
  return [created, ...logs];
}

/**
 * Appends one or more photos onto an existing damage log entry by ID.
 */
export function appendPhotosToDamageLog(
  logs: readonly DamageLogEntry[],
  entryId: string,
  photos: DamagePhoto[],
  timestamp: string
): DamageLogEntry[] {
  if (photos.length === 0) return [...logs];
  return logs.map((entry) =>
    entry.id === entryId
      ? {
          ...entry,
          photos: [...entry.photos, ...photos],
          timestamp,
        }
      : entry
  );
}

/**
 * Removes a single photo from a damage log entry. Removes the entry itself
 * if its last remaining photo is removed.
 */
export function removePhotoFromDamageLog(
  logs: readonly DamageLogEntry[],
  entryId: string,
  photoId: string
): DamageLogEntry[] {
  const result: DamageLogEntry[] = [];
  for (const entry of logs) {
    if (entry.id !== entryId) {
      result.push(entry);
      continue;
    }
    const remaining = entry.photos.filter((p) => p.id !== photoId);
    if (remaining.length > 0) {
      result.push({ ...entry, photos: remaining });
    }
  }
  return result;
}

/**
 * Computes aspect-ratio-preserving target dimensions capped at maxDimension.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension = 1000
): { width: number; height: number } {
  const safeW = Math.max(1, width || 1);
  const safeH = Math.max(1, height || 1);
  const scale = Math.min(1, maxDimension / Math.max(safeW, safeH));
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

/**
 * Computes the centered source crop rectangle for a given camera zoom factor (>= 1).
 */
export function computeZoomCropRect(
  sourceWidth: number,
  sourceHeight: number,
  zoom: number
): { sx: number; sy: number; sw: number; sh: number } {
  const safeW = Math.max(1, sourceWidth || 1);
  const safeH = Math.max(1, sourceHeight || 1);
  const clampedZoom = Math.max(1, Math.min(5, zoom || 1));
  const sw = safeW / clampedZoom;
  const sh = safeH / clampedZoom;
  return {
    sx: (safeW - sw) / 2,
    sy: (safeH - sh) / 2,
    sw,
    sh,
  };
}

/**
 * Compresses an uploaded or camera-captured image file into a compact JPEG
 * data URL so multiple pre-hire photos persist reliably in localStorage.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1000,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty photo file.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const { width: targetW, height: targetH } = computeScaledDimensions(
            img.width,
            img.height,
            maxDimension
          );
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
