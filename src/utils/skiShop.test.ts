import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendPhotosToDamageLog,
  computeScaledDimensions,
  computeZoomCropRect,
  filterSkiNumberAssignments,
  findStudentBySkiNumber,
  isValidThreeDigitSkiNumber,
  normalizeSkiNumberInput,
  removePhotoFromDamageLog,
  upsertDamageLogEntry,
} from './skiShop';
import { DamageLogEntry, SkiNumberAssignment } from '../types/ops';

const sampleAssignments: SkiNumberAssignment[] = [
  { id: 'sn-1', bookingRef: 'S09514', skiNumber: '101', studentName: 'Oliver Abbott' },
  { id: 'sn-2', bookingRef: 'S09514', skiNumber: '102', studentName: 'Amelia Baker' },
  { id: 'sn-3', bookingRef: 'S09514', skiNumber: '103', studentName: 'Noah Carter' },
  { id: 'sn-4', bookingRef: 'S09727', skiNumber: '201', studentName: 'Freya Davies' },
];

test('normalizeSkiNumberInput and isValidThreeDigitSkiNumber enforce 3-digit format', () => {
  assert.equal(normalizeSkiNumberInput('#104a'), '104');
  assert.equal(normalizeSkiNumberInput('12345'), '123');
  assert.equal(isValidThreeDigitSkiNumber('104'), true);
  assert.equal(isValidThreeDigitSkiNumber('04'), false);
  assert.equal(isValidThreeDigitSkiNumber('1045'), false);
  assert.equal(isValidThreeDigitSkiNumber('abc'), false);
});

test('findStudentBySkiNumber and filterSkiNumberAssignments locate students by 3-digit number or name', () => {
  const match = findStudentBySkiNumber(sampleAssignments, 'S09514', '102');
  assert.equal(match?.studentName, 'Amelia Baker');
  assert.equal(findStudentBySkiNumber(sampleAssignments, 'S09514', '201'), undefined);

  assert.equal(filterSkiNumberAssignments(sampleAssignments, '103').length, 1);
  assert.equal(filterSkiNumberAssignments(sampleAssignments, 'baker')[0].skiNumber, '102');
  assert.equal(filterSkiNumberAssignments(sampleAssignments, '').length, 4);
});

test('upsertDamageLogEntry groups multiple photos under the same school and 3-digit ski number', () => {
  const initial: DamageLogEntry[] = [];
  const step1 = upsertDamageLogEntry(initial, {
    bookingRef: 'S09514',
    skiNumber: '104',
    studentName: 'Isla Edwards',
    photos: [{ id: 'p1', dataUrl: 'data:image/jpeg;base64,AAA', capturedAt: '2026-12-16 17:58' }],
    loggedBy: 'Maisie Walker',
    timestamp: '2026-12-16 17:58',
    idFactory: () => 'dmg-104',
  });
  assert.equal(step1.length, 1);
  assert.equal(step1[0].photos.length, 1);

  // Logging a second photo for the same ski #104 merges onto the same item
  const step2 = upsertDamageLogEntry(step1, {
    bookingRef: 'S09514',
    skiNumber: '104',
    studentName: 'Isla Edwards',
    photos: [
      { id: 'p2', dataUrl: 'data:image/jpeg;base64,BBB', capturedAt: '2026-12-16 18:01' },
      { id: 'p3', dataUrl: 'data:image/jpeg;base64,CCC', capturedAt: '2026-12-16 18:01' },
    ],
    loggedBy: 'Maisie Walker',
    timestamp: '2026-12-16 18:01',
  });
  assert.equal(step2.length, 1);
  assert.equal(step2[0].id, 'dmg-104');
  assert.equal(step2[0].photos.length, 3);

  // Append photos directly by entry ID and remove a photo cleanly
  const step3 = appendPhotosToDamageLog(
    step2,
    'dmg-104',
    [{ id: 'p4', dataUrl: 'data:image/jpeg;base64,DDD', capturedAt: '2026-12-16 18:05' }],
    '2026-12-16 18:05'
  );
  assert.equal(step3[0].photos.length, 4);

  const step4 = removePhotoFromDamageLog(step3, 'dmg-104', 'p2');
  assert.equal(step4[0].photos.length, 3);
  assert.equal(step4[0].photos.some((p) => p.id === 'p2'), false);
});

test('computeScaledDimensions and computeZoomCropRect scale and crop camera frames accurately', () => {
  assert.deepEqual(computeScaledDimensions(2000, 1000, 1000), { width: 1000, height: 500 });
  assert.deepEqual(computeScaledDimensions(800, 600, 1000), { width: 800, height: 600 });
  assert.deepEqual(computeScaledDimensions(1500, 3000, 1000), { width: 500, height: 1000 });

  assert.deepEqual(computeZoomCropRect(1200, 900, 1), { sx: 0, sy: 0, sw: 1200, sh: 900 });
  assert.deepEqual(computeZoomCropRect(1200, 900, 2), { sx: 300, sy: 225, sw: 600, sh: 450 });
  assert.deepEqual(computeZoomCropRect(1200, 900, 3), { sx: 400, sy: 300, sw: 400, sh: 300 });
});
