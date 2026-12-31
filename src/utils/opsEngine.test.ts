import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedOpsState } from '../data/seedData';
import {
  buildBilingualDriverWhatsApp,
  buildPartyLeaderLocationMsg,
  buildVenueT0WhatsApp,
  buildVenueT1WhatsApp,
  computeClashAlerts,
  computeDailyKpis,
  computeMealLoadMatrix,
  detectSpaceClashes,
  reassignSchoolRepInState,
  reconcileSchoolPax,
  updateMealCellInState,
} from './opsEngine';

test('seed dataset contains all 13 December 2026 groups, Maisie Walker on S09514, and zero Sitting wording', () => {
  const state = createSeedOpsState();
  assert.equal(state.schools.length, 13);
  const gosfield = state.schools.find((s) => s.bookingRef === 'S09514')!;
  assert.equal(gosfield.assignedRep, 'Maisie Walker');
  assert.ok(state.reps.some((r) => r.name === 'Maisie Walker'));
  assert.ok(state.reps.some((r) => r.name === 'Emily Flemming'));
  assert.ok(state.reps.some((r) => r.name === 'Yekta Saidi'));
  assert.ok(state.reps.some((r) => r.name === 'Darcey Beak'));

  // Ensure zero "Sitting" wording in events or alerts
  for (const ev of state.events) {
    assert.equal(ev.title.toLowerCase().includes('sitting'), false, `Unexpected "sitting" in event: ${ev.title}`);
  }
  const alerts = computeClashAlerts(state, '2026-12-18');
  for (const al of alerts) {
    assert.equal(al.title.toLowerCase().includes('sitting'), false, `Unexpected "sitting" in alert title: ${al.title}`);
    assert.equal(al.detail.toLowerCase().includes('sitting'), false, `Unexpected "sitting" in alert detail: ${al.detail}`);
  }
});

test('automated clash alerts detect tight ski fit, pax mismatch, dining & shop congestion, meal vs activity clash, rep coverage gap, and packed meal reminder', () => {
  const state = createSeedOpsState();
  const alerts = computeClashAlerts(state, '2026-12-18');
  const types = new Set(alerts.map((a) => a.type));

  assert.ok(types.has('tight_ski_fit'), 'Expected tight ski fit warning for Gosfield & Crosfields');
  assert.ok(types.has('pax_mismatch'), 'Expected pax mismatch alert for Gosfield S09514');
  assert.ok(types.has('meal_activity_clash'), 'Expected meal vs activity clash for Gosfield Fri 18 Dec Pizza Night');
  assert.ok(types.has('dining_congestion'), 'Expected >150 pax dining congestion alert on Fri 18 Dec');
  assert.ok(types.has('shop_congestion'), 'Expected >150 pax shop congestion alert on Mon 21 Dec 16:00 return wave');
  assert.ok(types.has('rep_coverage_gap'), 'Expected rep coverage gap alert for S09819');
  assert.ok(types.has('packed_meal_reminder'), 'Expected packed meal reminder on Fri 18 Dec');
});

test('reconcileSchoolPax resolves S09514 Pax Mismatch across master, ski hire, and mealCount', () => {
  const state = createSeedOpsState();
  const before = computeClashAlerts(state, '2026-12-18').filter((a) => a.type === 'pax_mismatch');
  assert.equal(before.length, 1);

  const reconciled = reconcileSchoolPax(state, 'S09514');
  const gosfield = reconciled.schools.find((s) => s.bookingRef === 'S09514')!;
  assert.equal(gosfield.pax.master, 46);
  assert.equal(gosfield.pax.skiHire, 46);
  assert.equal(gosfield.pax.mealCount, 46);

  const after = computeClashAlerts(reconciled, '2026-12-18').filter((a) => a.type === 'pax_mismatch');
  assert.equal(after.length, 0);
});

test('reassignSchoolRepInState updates Bookings rep and clears Rep Coverage Gap clash alert', () => {
  const state = createSeedOpsState();
  const gapsBefore = computeClashAlerts(state, '2026-12-18').filter((a) => a.type === 'rep_coverage_gap');
  assert.equal(gapsBefore.length, 1);
  assert.equal(gapsBefore[0].bookingRef, 'S09819');

  const updated = reassignSchoolRepInState(state, 'S09819', 'Maisie Walker');
  const woodbridge = updated.schools.find((s) => s.bookingRef === 'S09819')!;
  assert.equal(woodbridge.assignedRep, 'Maisie Walker');
  assert.equal(woodbridge.repPhone, '+44 7700 900104');

  const gapsAfter = computeClashAlerts(updated, '2026-12-18').filter((a) => a.type === 'rep_coverage_gap');
  assert.equal(gapsAfter.length, 0);
});

test('switching Gosfield Fri 18 Dec Dinner to Eating Out deducts PAX from on-site dinner covers and clears meal clash', () => {
  const state = createSeedOpsState();
  const kpiBefore = computeDailyKpis(state, '2026-12-18');
  const gosfieldMealPax = state.schools.find((s) => s.bookingRef === 'S09514')!.pax.mealCount;

  const updated = updateMealCellInState(state, 'S09514', '2026-12-18', 'dinner', {
    state: 'eating_out',
    time: '19:00',
    label: 'Pizza Night (Igloo Sky Bar)',
  });

  const kpiAfter = computeDailyKpis(updated, '2026-12-18');
  assert.equal(kpiAfter.dinnerOnSite, kpiBefore.dinnerOnSite - gosfieldMealPax);
  assert.equal(kpiAfter.packedAndOffSite, kpiBefore.packedAndOffSite + gosfieldMealPax);

  const remainingMealClashes = computeClashAlerts(updated, '2026-12-18').filter(
    (a) => a.type === 'meal_activity_clash' && a.bookingRef === 'S09514'
  );
  assert.equal(remainingMealClashes.length, 0);
});

test('Shared Private Cinema booking on Mon 21 Dec totals 162 pax across 3 schools', () => {
  const state = createSeedOpsState();
  const cinema = state.activities.filter((a) => a.sharedBookingGroup === 'MON_21_CINEMA');
  assert.equal(cinema.length, 3);
  const totalPax = cinema.reduce((sum, a) => sum + (a.paxOverride || 0), 0);
  assert.equal(totalPax, 162);
});

test('detectSpaceClashes flags unauthorized Kids Club Room booking during Ysgol David Hughes stay', () => {
  const state = createSeedOpsState();
  assert.equal(detectSpaceClashes(state.spaceBookings, state.schools).length, 0);

  const withConflict = [
    ...state.spaceBookings,
    {
      id: 'sp-test-conflict',
      space: 'Kids Club Room' as const,
      date: '2026-12-18',
      startTime: '17:00',
      endTime: '18:00',
      bookingRef: 'S09514',
      title: 'Unauthorized Board Games',
      status: 'TBC' as const,
    },
  ];
  const clashes = detectSpaceClashes(withConflict, state.schools);
  assert.ok(clashes.some((c) => c.bookingId === 'sp-test-conflict'));

  const spaceAlerts = computeClashAlerts(
    { ...state, spaceBookings: withConflict },
    '2026-12-18'
  ).filter((a) => a.type === 'space_conflict');
  assert.ok(spaceAlerts.length > 0);
  assert.equal(spaceAlerts[0].targetTab, 'evening_entertainment');
  assert.equal(spaceAlerts[0].targetSubTab, 'spaces');
});

test('computeMealLoadMatrix outputs 2D Chronological Times Matrix with school+PAX cells and Peak Daily Covers', () => {
  const state = createSeedOpsState();
  const { rows, peakDailyCovers } = computeMealLoadMatrix(state);
  const b0745 = rows.find((r) => r.slotKey === 'breakfast_07:45');
  assert.ok(b0745, 'Expected 07:45 Breakfast slot');
  assert.equal(b0745.mealLabel, 'Breakfast');
  assert.equal(b0745.timeLabel, '07:45');
  assert.ok(b0745.byDate['2026-12-18'].pax > 150, 'Expected >150 pax at 07:45 on Fri 18 Dec');
  assert.ok(b0745.byDate['2026-12-18'].schools.some((s) => s.bookingRef === 'S09514'));
  assert.ok(peakDailyCovers > 1400, 'Expected peak daily covers > 1400');
});

test('bilingual Driver WhatsApp, PL Live Location, and Venue T-1/T-0 templates format cleanly', () => {
  const state = createSeedOpsState();
  const school = state.schools.find((s) => s.bookingRef === 'S09514')!;
  const transfer = state.transfers.find((t) => t.id === 'tr-9514-out')!;
  const activity = state.activities.find((a) => a.id === 'act-9514-2')!;

  const drvMsg = buildBilingualDriverWhatsApp(transfer, school);
  assert.ok(drvMsg.includes('[IT]') && drvMsg.includes('[EN]'));
  assert.ok(drvMsg.includes('S09514') && drvMsg.includes('10:30') && drvMsg.includes('FR467'));

  const plMsg = buildPartyLeaderLocationMsg(transfer, school);
  assert.ok(plMsg.includes('WhatsApp Live Location') && plMsg.includes('S09514'));

  const t1Msg = buildVenueT1WhatsApp(activity, school);
  assert.ok(t1Msg.includes('T-1 Day') && t1Msg.includes('SEPARATE PREP'));

  const t0Msg = buildVenueT0WhatsApp(activity, school);
  assert.ok(t0Msg.includes('leaving Hotel Uappala now') && t0Msg.includes('Maisie Walker'));
});

test('itinerary splits morning and afternoon ski lessons with lunch chronologically in between', () => {
  const state = createSeedOpsState();
  const friEvents = state.events
    .filter((e) => e.bookingRef === 'S09514' && e.date === '2026-12-18')
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const titles = friEvents.map((e) => e.title);
  const amIdx = titles.findIndex((t) => t.startsWith('Morning Ski Lessons'));
  const lunchIdx = titles.findIndex((t) => t === 'Lunch');
  const pmIdx = titles.findIndex((t) => t.startsWith('Afternoon Ski Lessons'));

  assert.ok(amIdx >= 0, 'Expected separate Morning Ski Lessons event');
  assert.ok(lunchIdx > amIdx, 'Expected Lunch after Morning Ski Lessons');
  assert.ok(pmIdx > lunchIdx, 'Expected separate Afternoon Ski Lessons event after Lunch');
  assert.equal(friEvents[amIdx].startTime, '09:00');
  assert.equal(friEvents[amIdx].endTime, '12:00');
  assert.equal(friEvents[pmIdx].startTime, '14:00');
  assert.equal(friEvents[pmIdx].endTime, '16:30');

  // Continuous Away Ski Day remains a single continuous session
  const awaySkiEvents = state.events.filter(
    (e) => e.bookingRef === 'S09514' && e.date === '2026-12-21' && e.category === 'Ski'
  );
  assert.equal(awaySkiEvents.length, 1);
  assert.ok(awaySkiEvents[0].title.startsWith('Away Ski Day'));
});

