import {
  DamageLogEntry,
  EveningActivity,
  ItineraryEvent,
  LessonAbilityCode,
  MealCell,
  MealType,
  OpsState,
  RESORT_DATES,
  RepDutyBlock,
  RepMember,
  SchoolGroup,
  SkiGroupCard,
  SkiGroupStudent,
  SkiNumberAssignment,
  SkiSession,
  SpaceBooking,
  TransferRecord,
} from '../types/ops';
import { formatAbilityLabel, parseAbilityCode } from '../utils/skiSchool';

export interface TravisDiffItem {
  id: string;
  bookingRef: string;
  schoolName: string;
  field: string;
  currentValue: string;
  incomingTravisValue: string;
  isOverrideConflict?: boolean;
  conflictWarning?: string;
  category: 'Transfer' | 'Pax' | 'Flight' | 'Ski Fit';
}

export const MOCK_TRAVIS_DIFFS: TravisDiffItem[] = [
  {
    id: 'travis-1',
    bookingRef: 'S09514',
    schoolName: 'Gosfield School',
    field: 'Outbound Hotel Coach Time (Tue 22 Dec)',
    currentValue: '10:30 (Resort Manager Confirmed Override)',
    incomingTravisValue: '08:00 (TRAVIS Default Placeholder)',
    isOverrideConflict: true,
    conflictWarning:
      'Protected local override: Hotel Uappala confirmed 10:30 departure after 08:20 Breakfast for FR467 (15:45). Applying 08:00 would clash with Breakfast.',
    category: 'Transfer',
  },
  {
    id: 'travis-2',
    bookingRef: 'S09514',
    schoolName: 'Gosfield School',
    field: 'Ski Hire & Meal Count Pax Reconciliation',
    currentValue: 'Master 46 / Ski Hire 45 / Meals 47',
    incomingTravisValue: '46 Pax across all allocations',
    category: 'Pax',
  },
  {
    id: 'travis-3',
    bookingRef: 'S09574',
    schoolName: 'St Philip Howard Catholic High School',
    field: 'Inbound Flight BA0568 Arrival Slot (Fri 18 Dec)',
    currentValue: 'LIN Arrival 13:15 · Hotel 16:45',
    incomingTravisValue: 'LIN Arrival 13:25 · Hotel 16:55 (+10m slot update)',
    category: 'Flight',
  },
  {
    id: 'travis-4',
    bookingRef: 'S09461',
    schoolName: "The King's School in Macclesfield",
    field: 'Montgenevre Away Day Coach Confirmation (Sun 20 Dec)',
    currentValue: '08:00 Garofalo Coach (TBC)',
    incomingTravisValue: '08:00 Garofalo Coach — Confirmed Plate & Permit',
    category: 'Transfer',
  },
];

function buildInitialReps(): RepMember[] {
  return [
    {
      id: 'rep-maisie',
      name: 'Maisie Walker',
      phone: '+44 7700 900104',
      roleTitle: 'Lead Ski Rep',
      arrivalDate: '2026-12-15',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 104 (Staff Corridor)',
      rotationNote: 'Primary Rep — S09514 Gosfield School',
      stationTransferIn: 'Tue 15 Dec · 13:20 Oulx Station → Uappala (Garofalo Shuttle)',
      stationTransferOut: 'Wed 23 Dec · 11:30 Uappala → Oulx Station (TGV 9244)',
    },
    {
      id: 'rep-emily',
      name: 'Emily Flemming',
      phone: '+44 7700 900101',
      roleTitle: 'Senior Ski Rep (Paired)',
      arrivalDate: '2026-12-11',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 101 (Staff Corridor)',
      rotationNote: 'Paired with Yekta Saidi (Wk 1 Huish 92 pax) · Wk 2 St Monica’s RC',
      stationTransferIn: 'Fri 11 Dec · 14:40 Oulx Station → Uappala (Staff Minibus)',
      stationTransferOut: 'Wed 23 Dec · 11:30 Uappala → Oulx Station',
    },
    {
      id: 'rep-yekta',
      name: 'Yekta Saidi',
      phone: '+44 7700 900108',
      roleTitle: 'Ski Rep (Paired)',
      arrivalDate: '2026-12-11',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 102 (Staff Corridor)',
      rotationNote: 'Paired with Emily Flemming (Wk 1 Huish 92 pax) · Wk 2 St Albans',
      stationTransferIn: 'Fri 11 Dec · 14:40 Oulx Station → Uappala (Staff Minibus)',
      stationTransferOut: 'Wed 23 Dec · 11:30 Uappala → Oulx Station',
    },
    {
      id: 'rep-darcey',
      name: 'Darcey Beak',
      phone: '+44 7700 900102',
      roleTitle: 'Multi-Week Ski Rep',
      arrivalDate: '2026-12-11',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 103 (Staff Corridor)',
      rotationNote: 'Wk 1: S08679 Stamford Welland · Wk 2: S09574 St Philip Howard',
      stationTransferIn: 'Fri 11 Dec · 14:40 Oulx Station → Uappala (Staff Minibus)',
      stationTransferOut: 'Wed 23 Dec · 13:10 Uappala → Turin Porta Susa',
    },
    {
      id: 'rep-liam',
      name: 'Liam McAllister',
      phone: '+44 7700 900103',
      roleTitle: 'Ski Rep',
      arrivalDate: '2026-12-14',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 105 (Staff Corridor)',
      rotationNote: 'S09351 Duchess’s High (Full Stay)',
      stationTransferIn: 'Mon 14 Dec · 16:15 Oulx Station → Uappala (Taxi Transfer)',
      stationTransferOut: 'Wed 23 Dec · 09:00 Uappala → Oulx Station',
    },
    {
      id: 'rep-oliver',
      name: 'Oliver Grant',
      phone: '+44 7700 900105',
      roleTitle: 'Ski Rep',
      arrivalDate: '2026-12-15',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 106 (Staff Corridor)',
      rotationNote: 'S09646 Crosfields & S09461 King’s Macclesfield (Away Day Escort)',
      stationTransferIn: 'Tue 15 Dec · 13:20 Oulx Station → Uappala (Garofalo Shuttle)',
      stationTransferOut: 'Wed 23 Dec · 11:30 Uappala → Oulx Station',
    },
    {
      id: 'rep-toby',
      name: 'Toby Rhys-Evans',
      phone: '+44 7700 900106',
      roleTitle: 'Ski Rep',
      arrivalDate: '2026-12-15',
      departureDate: '2026-12-22',
      hotelRoom: 'Room 107 (Staff Corridor)',
      rotationNote: 'S09077 Pencoed School (Full Stay)',
      stationTransferIn: 'Tue 15 Dec · 17:05 Oulx Station → Uappala (Garofalo Shuttle)',
      stationTransferOut: 'Tue 22 Dec · 12:15 Uappala → Oulx Station',
    },
    {
      id: 'rep-niamh',
      name: 'Niamh O’Connor',
      phone: '+44 7700 900107',
      roleTitle: 'Safeguarding Lead Rep',
      arrivalDate: '2026-12-15',
      departureDate: '2026-12-23',
      hotelRoom: 'Room 108 (Staff Corridor)',
      rotationNote: 'S09727 Ysgol David Hughes (77 pax)',
      stationTransferIn: 'Tue 15 Dec · 17:05 Oulx Station → Uappala (Garofalo Shuttle)',
      stationTransferOut: 'Wed 23 Dec · 11:30 Uappala → Oulx Station',
    },
  ];
}

function buildInitialSchools(): SchoolGroup[] {
  return [
    {
      bookingRef: 'S09358',
      name: 'Huish Episcopi Academy',
      shortName: 'Huish Episcopi',
      arrivalDate: '2026-12-12',
      departureDate: '2026-12-17',
      arrivalTime: '15:30',
      departureTime: '19:00',
      firstIncludedMeal: 'Dinner (Sat 12 Dec · 18:45)',
      lastIncludedMeal: 'Packed Dinner (Thu 17 Dec · 18:30)',
      damageDepositPolicy: '€20/pp cash (€1,840 total) held in Reception safe · Refunded after room inspection',
      touristTaxPolicy: 'Included in package (Under 12 exempt · Adults €2.50 pp/night settled by Select)',
      skiFitDate: '2026-12-12',
      skiFitTime: '16:30',
      skiReturnDate: '2026-12-17',
      skiReturnTime: '16:00',
      transportMode: 'Coach',
      transportSummary: '2x Executive Coaches · P&O Ferry (Dover–Calais)',
      baggageSummary: '2x Coach holds + roof ski boxes (92 pax)',
      coachOperatorIn: 'UK Touring Coaches (2x)',
      coachOperatorOut: 'UK Touring Coaches (2x)',
      driversOffSite: 'Drivers accommodated off-site at Olympic Centre Sansicario',
      pax: {
        master: 92,
        pupils: 80,
        adults: 10,
        reps: 2,
        skiHire: 92,
        mealCount: 92,
      },
      rooming: {
        boysRooms: 10,
        girlsRooms: 11,
        maleStaffRooms: 3,
        femaleStaffRooms: 3,
        totalRooms: 27,
        bedBreakdown: '16× Quad · 5× Triple · 4× Twin · 2× Single (Floor 2 & 3)',
        driverAccommodation: '4x UK Coach Drivers at Olympic Centre Sansicario (2× Twin)',
      },
      boardBasis: 'Full Board (Hot Lunch · Final day Packed Dinner)',
      assignedRep: 'Emily Flemming + Yekta Saidi',
      repPhone: '+44 7700 900101',
      partyLeaderName: 'Mr D. Pritchard',
      partyLeaderPhone: '+44 7700 900151',
      skiPlanSummary: '5d × 5h (8 instructors: 7 Ski, 1 Snowboard)',
      instructorCount: 8,
      skiInstructorCount: 7,
      snowboardInstructorCount: 1,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-13',
        validTo: '2026-12-17',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference held by Party Leader',
      },
      kitInventory: {
        skiPackages: 78,
        skisOnly: 4,
        bootsOnly: 2,
        snowboards: 8,
        helmets: 90,
      },
      specialFlags: [
        'Rotating GRP 1 (46) & GRP 2 (46) evening activities',
        'Drivers off-site at Olympic Centre Sansicario',
      ],
      dietaryAlerts: [
        {
          id: 'da-9358-1',
          count: 3,
          description: 'Vegetarian',
          severity: 'moderate',
          separatePrep: false,
        },
        {
          id: 'da-9358-2',
          count: 1,
          description: 'Gluten intolerance (Coeliac-safe pasta)',
          severity: 'severe',
          separatePrep: true,
        },
      ],
      notes: 'Final day Thu 17 Dec Packed Dinner collected at 18:30 prior to overnight coach departure.',
    },
    {
      bookingRef: 'S08679',
      name: 'Stamford Welland Academy',
      shortName: 'Stamford Welland',
      arrivalDate: '2026-12-12',
      departureDate: '2026-12-19',
      arrivalTime: '16:15',
      departureTime: '04:45',
      firstIncludedMeal: 'Dinner (Sat 12 Dec · 19:00)',
      lastIncludedMeal: 'Packed Breakfast (Sat 19 Dec · 04:25)',
      damageDepositPolicy: '€20/pp cash (€1,280 total) held in Reception safe · Refunded evening prior to 04:45 departure',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-12',
      skiFitTime: '17:15',
      skiReturnDate: '2026-12-18',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'Ryanair FR1630 / FR1631 (BHX–TRN)',
      flightRefs: ['K92PLM', 'W44QRT'],
      baggageSummary: '64 hold bags (20kg)',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Garofalo Autoservizi',
      pax: {
        master: 64,
        pupils: 56,
        adults: 7,
        reps: 1,
        skiHire: 64,
        mealCount: 64,
      },
      rooming: {
        boysRooms: 7,
        girlsRooms: 8,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 19,
        bedBreakdown: '11× Quad · 4× Triple · 3× Twin · 1× Single (Floor 2)',
      },
      boardBasis: 'Full Board (Hot Lunch · Sat 19 Packed Breakfast)',
      assignedRep: 'Darcey Beak',
      repPhone: '+44 7700 900102',
      partyLeaderName: 'Ms H. Thornton',
      partyLeaderPhone: '+44 7700 900152',
      skiPlanSummary: '6d × 5h (5 instructors: 5 Ski)',
      instructorCount: 5,
      skiInstructorCount: 5,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '6-Day Via Lattea',
        validFrom: '2026-12-13',
        validTo: '2026-12-18',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 60,
        skisOnly: 2,
        bootsOnly: 2,
        snowboards: 0,
        helmets: 63,
      },
      specialFlags: ['Early Departure Sat 19 Dec: Packed Breakfast 04:25, Coach 04:45'],
      dietaryAlerts: [
        {
          id: 'da-8679-1',
          count: 2,
          description: 'Dairy-free',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09351',
      name: "The Duchess's Community High School",
      shortName: "Duchess's High",
      arrivalDate: '2026-12-15',
      departureDate: '2026-12-22',
      arrivalTime: '22:50',
      departureTime: '04:45',
      firstIncludedMeal: 'Cold Buffet (Tue 15 Dec · 23:00)',
      lastIncludedMeal: 'Packed Breakfast (Tue 22 Dec · 04:30)',
      damageDepositPolicy: '€20/pp cash (€1,140 total) collected Wed morning · Refunded Mon evening',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-16',
      skiFitTime: '11:00',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'EasyJet EJU5422 (EDI–LIN)',
      flightRefs: ['EJU8821K', 'EJU8822M'],
      baggageSummary: '57 hold bags (23kg)',
      coachOperatorIn: 'Furno Bus',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 57,
        pupils: 50,
        adults: 6,
        reps: 1,
        skiHire: 57,
        mealCount: 57,
      },
      rooming: {
        boysRooms: 6,
        girlsRooms: 7,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 17,
        bedBreakdown: '10× Quad · 3× Triple · 3× Twin · 1× Single (Floor 3)',
      },
      boardBasis: 'Full Board (Hot Lunch · Tue 22 Packed Breakfast)',
      assignedRep: 'Liam McAllister',
      repPhone: '+44 7700 900103',
      partyLeaderName: 'Mr G. Armstrong',
      partyLeaderPhone: '+44 7700 900153',
      skiPlanSummary: '5d × 5h (5 instructors: 4 Ski, 1 Snowboard)',
      instructorCount: 5,
      skiInstructorCount: 4,
      snowboardInstructorCount: 1,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '6-Day Via Lattea',
        validFrom: '2026-12-16',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 46,
        skisOnly: 3,
        bootsOnly: 1,
        snowboards: 7,
        helmets: 56,
      },
      specialFlags: [
        'Late Arrival Tue 15 Dec 22:50 → Cold Buffet 23:00',
        'Next-morning Ski Fit Wed 16 Dec 11:00',
        'Departure Tue 22 Dec: Packed Breakfast 04:30',
      ],
      dietaryAlerts: [
        {
          id: 'da-9351-1',
          count: 1,
          description: 'Severe sesame allergy (EpiPen carried)',
          severity: 'severe',
          separatePrep: true,
        },
      ],
    },
    {
      bookingRef: 'S09514',
      name: 'Gosfield School',
      shortName: 'Gosfield School',
      arrivalDate: '2026-12-16',
      departureDate: '2026-12-22',
      arrivalTime: '17:15',
      departureTime: '10:30',
      firstIncludedMeal: 'Dinner (Wed 16 Dec · 18:45)',
      lastIncludedMeal: 'Packed Lunch (Tue 22 Dec · 10:00)',
      damageDepositPolicy: '€20/pp cash (€920 total) collected on arrival · Refunded Tue 22 Dec 09:45 checkout',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-16',
      skiFitTime: '17:45',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'Ryanair FR464 / FR467 (STN–TRN)',
      flightRefs: ['S73TFK', 'ZZ6T7C', 'Y64MMD'],
      baggageSummary: '46 hold bags (20kg)',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 46,
        pupils: 39,
        adults: 6,
        reps: 1,
        skiHire: 45, // Deliberate mismatch for Clash Alert
        mealCount: 47, // Deliberate mismatch for Clash Alert
      },
      rooming: {
        boysRooms: 5,
        girlsRooms: 6,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 15,
        bedBreakdown: '8× Quad · 3× Triple · 3× Twin · 1× Single (Floor 4 East)',
      },
      boardBasis: 'Full Board (Hot Lunch · Mon & Tue Packed Lunch)',
      assignedRep: 'Maisie Walker',
      repPhone: '+44 7700 900104',
      partyLeaderName: 'Mrs E. Whitaker',
      partyLeaderPhone: '+44 7700 900154',
      skiPlanSummary: '5d × 5h (4 instructors: 4 Ski) · Mon Away Day Sauze/Sansicario',
      instructorCount: 4,
      skiInstructorCount: 4,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-17',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference held by Maisie Walker',
      },
      kitInventory: {
        skiPackages: 41,
        skisOnly: 2,
        bootsOnly: 2,
        snowboards: 0,
        helmets: 45,
      },
      specialFlags: [
        'Tight Arrival-to-Ski-Fit Window (17:15 → 17:45, 30 mins)',
        'Outbound Coach 10:30 (Overrides TRAVIS 08:00 placeholder)',
        'Pax Mismatch Pending Reconciliation (46 / 45 / 47)',
      ],
      dietaryAlerts: [
        {
          id: 'da-9514-1',
          count: 1,
          description: 'No dairy, eggs, nuts, soya, or peaches (Anaphylaxis protocol)',
          severity: 'severe',
          separatePrep: true,
        },
        {
          id: 'da-9514-2',
          count: 1,
          description: 'Nut allergy (Confirmed)',
          severity: 'severe',
          separatePrep: true,
        },
        {
          id: 'da-9514-3',
          count: 1,
          description: 'Nut allergy (Suspected — treat as severe)',
          severity: 'severe',
          separatePrep: true,
        },
      ],
      notes:
        'Tue 22 Dec departure: Breakfast 08:20, Packed Lunch collection, Hotel Coach 10:30 (Furno), Ryanair FR467 TRN–STN 15:45–16:45.',
    },
    {
      bookingRef: 'S09819',
      name: 'Woodbridge School',
      shortName: 'Woodbridge',
      arrivalDate: '2026-12-16',
      departureDate: '2026-12-22',
      arrivalTime: '17:15',
      departureTime: '10:30',
      firstIncludedMeal: 'Dinner (Wed 16 Dec · 19:00)',
      lastIncludedMeal: 'Breakfast (Tue 22 Dec · 08:00)',
      damageDepositPolicy: '€20/pp cash (€580 total) held in Reception safe',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-16',
      skiFitTime: '18:45',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'Ryanair FR464 / FR467 (STN–TRN)',
      flightRefs: ['WB410X', 'WB411Y'],
      baggageSummary: '29 hold bags (20kg)',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 29,
        pupils: 26,
        adults: 3,
        reps: 0,
        skiHire: 29,
        mealCount: 29,
      },
      rooming: {
        boysRooms: 4,
        girlsRooms: 4,
        maleStaffRooms: 1,
        femaleStaffRooms: 1,
        totalRooms: 10,
        bedBreakdown: '5× Quad · 2× Triple · 2× Twin · 1× Single (Floor 4 West)',
      },
      boardBasis: 'Full Board (Hot Lunch)',
      assignedRep: 'Unassigned', // Triggers actionable Rep Coverage Gap clash alert
      repPhone: '+44 7700 900100',
      partyLeaderName: 'Mr A. Bellamy',
      partyLeaderPhone: '+44 7700 900155',
      skiPlanSummary: '5d × 5h (3 instructors: 3 Ski)',
      instructorCount: 3,
      skiInstructorCount: 3,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-17',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 27,
        skisOnly: 2,
        bootsOnly: 0,
        snowboards: 0,
        helmets: 29,
      },
      specialFlags: ['Shares STN–TRN flight FR464/FR467 with Gosfield School'],
      dietaryAlerts: [
        {
          id: 'da-9819-1',
          count: 1,
          description: 'Pescatarian',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09646',
      name: 'Crosfields School',
      shortName: 'Crosfields',
      arrivalDate: '2026-12-16',
      departureDate: '2026-12-22',
      arrivalTime: '18:50',
      departureTime: '11:15',
      firstIncludedMeal: 'Dinner (Wed 16 Dec · 19:15)',
      lastIncludedMeal: 'Breakfast (Tue 22 Dec · 08:00)',
      damageDepositPolicy: '€20/pp cash (€640 total) held in Reception safe',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-16',
      skiFitTime: '19:20',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'British Airways BA0570 / BA0569 (LHR–LIN)',
      flightRefs: ['BA773C', 'BA774D'],
      baggageSummary: '32 hold bags (23kg)',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Garofalo Autoservizi',
      pax: {
        master: 32,
        pupils: 27,
        adults: 4,
        reps: 1,
        skiHire: 32,
        mealCount: 32,
      },
      rooming: {
        boysRooms: 4,
        girlsRooms: 4,
        maleStaffRooms: 1,
        femaleStaffRooms: 2,
        totalRooms: 11,
        bedBreakdown: '6× Quad · 2× Triple · 2× Twin · 1× Single (Floor 3 East)',
      },
      boardBasis: 'Full Board (Hot Lunch)',
      assignedRep: 'Oliver Grant',
      repPhone: '+44 7700 900105',
      partyLeaderName: 'Mrs R. Fielding',
      partyLeaderPhone: '+44 7700 900156',
      skiPlanSummary: '5d × 5h (3 instructors: 3 Ski)',
      instructorCount: 3,
      skiInstructorCount: 3,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-17',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 30,
        skisOnly: 1,
        bootsOnly: 1,
        snowboards: 0,
        helmets: 32,
      },
      specialFlags: ['Tight Arrival-to-Ski-Fit Window (18:50 → 19:20, 30 mins)'],
      dietaryAlerts: [
        {
          id: 'da-9646-1',
          count: 1,
          description: 'Tree nut & pumpkin seed allergy',
          severity: 'severe',
          separatePrep: true,
        },
        {
          id: 'da-9646-2',
          count: 2,
          description: 'Vegetarian',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09077',
      name: 'Pencoed School',
      shortName: 'Pencoed',
      arrivalDate: '2026-12-16',
      departureDate: '2026-12-22',
      arrivalTime: '19:45',
      departureTime: '07:00',
      firstIncludedMeal: 'Late Dinner (Wed 16 Dec · 21:00)',
      lastIncludedMeal: 'Packed Breakfast (Tue 22 Dec · 06:45)',
      damageDepositPolicy: '€20/pp cash (€1,160 total) held in Reception safe',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-16',
      skiFitTime: '21:00',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'British Airways BA0578 (LHR–LIN)',
      flightRefs: ['BA509P', 'BA510Q'],
      baggageSummary: '58 hold bags (23kg)',
      coachOperatorIn: 'Furno Bus',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 58,
        pupils: 51,
        adults: 6,
        reps: 1,
        skiHire: 58,
        mealCount: 58,
      },
      rooming: {
        boysRooms: 7,
        girlsRooms: 7,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 18,
        bedBreakdown: '11× Quad · 3× Triple · 3× Twin · 1× Single (Floor 5)',
      },
      boardBasis: 'Full Board (Sun Packed Lunch)',
      assignedRep: 'Toby Rhys-Evans',
      repPhone: '+44 7700 900106',
      partyLeaderName: 'Mr G. Davies',
      partyLeaderPhone: '+44 7700 900157',
      skiPlanSummary: '5d × 5h (5 instructors: 4 Ski, 1 Snowboard)',
      instructorCount: 5,
      skiInstructorCount: 4,
      snowboardInstructorCount: 1,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-17',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 48,
        skisOnly: 2,
        bootsOnly: 1,
        snowboards: 7,
        helmets: 58,
      },
      specialFlags: [
        'Late Arrival Wed 16 Dec 19:45 → Late Dinner 21:00 & Ski Fit 21:00',
        'Departure Tue 22 Dec: Packed Breakfast 06:45',
      ],
      dietaryAlerts: [
        {
          id: 'da-9077-1',
          count: 2,
          description: 'Halal meat preference',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09727',
      name: 'Ysgol David Hughes',
      shortName: 'Ysgol David Hughes',
      arrivalDate: '2026-12-16',
      departureDate: '2026-12-22',
      arrivalTime: '23:10',
      departureTime: '09:30',
      firstIncludedMeal: 'Cold Buffet (Wed 16 Dec · 23:30)',
      lastIncludedMeal: 'Breakfast (Tue 22 Dec · 07:45)',
      damageDepositPolicy: '€20/pp cash (€1,540 total) collected Thu morning · Refunded Tue 08:45',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-17',
      skiFitTime: '11:00',
      skiReturnDate: '2026-12-21',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'Ryanair FR3216 / FR3217 (MAN–BGY)',
      flightRefs: ['DH112V', 'DH113W', 'DH114Z'],
      baggageSummary: '77 hold bags (20kg)',
      coachOperatorIn: 'Garofalo Autoservizi (2x)',
      coachOperatorOut: 'Garofalo Autoservizi (2x)',
      pax: {
        master: 77,
        pupils: 69,
        adults: 7,
        reps: 1,
        skiHire: 77,
        mealCount: 77,
      },
      rooming: {
        boysRooms: 9,
        girlsRooms: 10,
        maleStaffRooms: 2,
        femaleStaffRooms: 3,
        totalRooms: 24,
        bedBreakdown: '14× Quad · 5× Triple · 4× Twin · 1× Single (Floor 1 & 2 Wing)',
      },
      boardBasis: 'Full Board (Hot Lunch)',
      assignedRep: 'Niamh O’Connor',
      repPhone: '+44 7700 900107',
      partyLeaderName: 'Ms C. Roberts',
      partyLeaderPhone: '+44 7700 900158',
      skiPlanSummary: '5d × 5h (6 instructors: 5 Ski, 1 Snowboard)',
      instructorCount: 6,
      skiInstructorCount: 5,
      snowboardInstructorCount: 1,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-17',
        validTo: '2026-12-21',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 65,
        skisOnly: 3,
        bootsOnly: 1,
        snowboards: 8,
        helmets: 76,
      },
      specialFlags: [
        'Late Arrival Wed 16 Dec 23:10 → Cold Buffet 23:30 · Ski Fit Thu 11:00',
      ],
      exclusiveSpace: 'Kids Club Room',
      dietaryAlerts: [
        {
          id: 'da-9727-1',
          count: 1,
          description: 'Coeliac disease (Strict gluten-free kitchen zone)',
          severity: 'severe',
          separatePrep: true,
        },
        {
          id: 'da-9727-2',
          count: 1,
          description: 'Peanut allergy (Severe)',
          severity: 'severe',
          separatePrep: true,
        },
      ],
    },
    {
      bookingRef: 'S09853',
      name: "St Monica's RC High School",
      shortName: "St Monica's RC",
      arrivalDate: '2026-12-17',
      departureDate: '2026-12-22',
      arrivalTime: '14:30',
      departureTime: '18:30',
      firstIncludedMeal: 'Dinner (Thu 17 Dec · 18:45)',
      lastIncludedMeal: 'Packed Dinner (Tue 22 Dec · 18:00)',
      damageDepositPolicy: '€20/pp cash (€1,000 total) held in Reception safe',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-17',
      skiFitTime: '15:30',
      skiReturnDate: '2026-12-22',
      skiReturnTime: '16:00',
      transportMode: 'Coach',
      transportSummary: '1x Executive Coach · Irish Ferries (Dover–Calais)',
      baggageSummary: '1x Full Coach hold + ski box (50 pax)',
      coachOperatorIn: 'Northern Executive Travel',
      coachOperatorOut: 'Northern Executive Travel',
      driversOffSite: 'Drivers accommodated off-site at Olympic Centre Sansicario',
      pax: {
        master: 50,
        pupils: 43,
        adults: 6,
        reps: 1,
        skiHire: 50,
        mealCount: 50,
      },
      rooming: {
        boysRooms: 6,
        girlsRooms: 6,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 16,
        bedBreakdown: '9× Quad · 3× Triple · 3× Twin · 1× Single (Floor 2)',
        driverAccommodation: '2x UK Coach Drivers at Olympic Centre Sansicario (1× Twin)',
      },
      boardBasis: 'Full Board (Final day Packed Dinner 18:00)',
      assignedRep: 'Emily Flemming',
      repPhone: '+44 7700 900101',
      partyLeaderName: 'Mr P. Gallagher',
      partyLeaderPhone: '+44 7700 900159',
      skiPlanSummary: '5d × 5h (4 instructors: 4 Ski)',
      instructorCount: 4,
      skiInstructorCount: 4,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-18',
        validTo: '2026-12-22',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 47,
        skisOnly: 2,
        bootsOnly: 1,
        snowboards: 0,
        helmets: 49,
      },
      specialFlags: [
        'Drivers off-site at Olympic Centre Sansicario',
        'Final Day Tue 22 Dec: Packed Dinner 18:00',
      ],
      dietaryAlerts: [
        {
          id: 'da-9853-1',
          count: 1,
          description: 'Egg-free',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09393',
      name: 'St Albans School',
      shortName: 'St Albans',
      arrivalDate: '2026-12-17',
      departureDate: '2026-12-23',
      arrivalTime: '16:10',
      departureTime: '04:20',
      firstIncludedMeal: 'Dinner (Thu 17 Dec · 19:30)',
      lastIncludedMeal: 'Packed Breakfast (Wed 23 Dec · 04:00)',
      damageDepositPolicy: '€20/pp cash (€1,140 total) held in Reception safe · Refunded Tue evening',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-17',
      skiFitTime: '17:15',
      skiReturnDate: '2026-12-22',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'British Airways BA0582 (LHR–MXP)',
      flightRefs: ['SA901B', 'SA902C'],
      baggageSummary: '57 hold bags (23kg)',
      coachOperatorIn: 'Furno Bus',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 57,
        pupils: 50,
        adults: 6,
        reps: 1,
        skiHire: 57,
        mealCount: 57,
      },
      rooming: {
        boysRooms: 12,
        girlsRooms: 2,
        maleStaffRooms: 3,
        femaleStaffRooms: 1,
        totalRooms: 18,
        bedBreakdown: '11× Quad · 3× Triple · 3× Twin · 1× Single (Floor 5 East)',
      },
      boardBasis: 'Full Board (Mon Packed Lunch)',
      assignedRep: 'Yekta Saidi',
      repPhone: '+44 7700 900108',
      partyLeaderName: 'Mr J. Hawthorne',
      partyLeaderPhone: '+44 7700 900160',
      skiPlanSummary: '5d × 5h (5 instructors: 5 Ski)',
      instructorCount: 5,
      skiInstructorCount: 5,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea',
        validFrom: '2026-12-18',
        validTo: '2026-12-22',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 53,
        skisOnly: 3,
        bootsOnly: 1,
        snowboards: 0,
        helmets: 56,
      },
      specialFlags: ['Departure Wed 23 Dec: Packed Breakfast 04:00'],
      dietaryAlerts: [
        {
          id: 'da-9393-1',
          count: 1,
          description: 'Shellfish allergy',
          severity: 'severe',
          separatePrep: true,
        },
      ],
    },
    {
      bookingRef: 'S09461',
      name: "The King's School in Macclesfield",
      shortName: "King's Macclesfield",
      arrivalDate: '2026-12-17',
      departureDate: '2026-12-23',
      arrivalTime: '21:15',
      departureTime: '03:50',
      firstIncludedMeal: 'Cold Buffet (Thu 17 Dec · 22:00)',
      lastIncludedMeal: 'Packed Breakfast (Wed 23 Dec · 03:30)',
      damageDepositPolicy: '€20/pp cash (€1,160 total) collected Fri morning · Refunded Tue evening',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-18',
      skiFitTime: '09:30',
      skiReturnDate: '2026-12-22',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'EasyJet EJU5420 (MAN–LIN)',
      flightRefs: ['KM701T', 'KM702U'],
      baggageSummary: '58 hold bags (23kg)',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Garofalo Autoservizi',
      pax: {
        master: 58,
        pupils: 51,
        adults: 6,
        reps: 1,
        skiHire: 58,
        mealCount: 58,
      },
      rooming: {
        boysRooms: 7,
        girlsRooms: 7,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 18,
        bedBreakdown: '11× Quad · 3× Triple · 3× Twin · 1× Single (Floor 3 West)',
      },
      boardBasis: 'Full Board (Sun Packed Lunch)',
      assignedRep: 'Oliver Grant',
      repPhone: '+44 7700 900105',
      partyLeaderName: 'Dr S. Wainwright',
      partyLeaderPhone: '+44 7700 900161',
      skiPlanSummary: '5d × 5h (5 instructors: 4 Ski, 1 Snowboard) · Sun Montgenevre Away Ski Day',
      instructorCount: 5,
      skiInstructorCount: 4,
      snowboardInstructorCount: 1,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '5-Day Via Lattea + Montgenevre Extension',
        validFrom: '2026-12-18',
        validTo: '2026-12-22',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference (includes French sector barcode)',
      },
      kitInventory: {
        skiPackages: 49,
        skisOnly: 2,
        bootsOnly: 1,
        snowboards: 6,
        helmets: 57,
      },
      specialFlags: [
        'Late Arrival Thu 17 Dec 21:15 → Cold Buffet 22:00 · Ski Fit Fri 09:30',
        'Sun 20 Dec: Montgenevre Away Day (08:00 Garofalo Coach + Packed Lunch)',
        'Departure Wed 23 Dec: Packed Breakfast 03:30',
      ],
      dietaryAlerts: [
        {
          id: 'da-9461-1',
          count: 2,
          description: 'Vegetarian',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S09574',
      name: 'St Philip Howard Catholic High School',
      shortName: 'St Philip Howard',
      arrivalDate: '2026-12-18',
      departureDate: '2026-12-23',
      arrivalTime: '16:45',
      departureTime: '09:45',
      firstIncludedMeal: 'Dinner (Fri 18 Dec · 19:45)',
      lastIncludedMeal: 'Breakfast (Wed 23 Dec · 08:15)',
      damageDepositPolicy: '€20/pp cash (€1,160 total) held in Reception safe',
      touristTaxPolicy: 'Included in package · Settled directly by Select Resort Manager',
      skiFitDate: '2026-12-18',
      skiFitTime: '17:45',
      skiReturnDate: '2026-12-22',
      skiReturnTime: '16:00',
      transportMode: 'Air',
      transportSummary: 'British Airways BA0568 (LHR–LIN)',
      flightRefs: ['PH304F', 'PH305G'],
      baggageSummary: '58 hold bags (23kg)',
      coachOperatorIn: 'Furno Bus',
      coachOperatorOut: 'Furno Bus',
      pax: {
        master: 58,
        pupils: 51,
        adults: 6,
        reps: 1,
        skiHire: 58,
        mealCount: 58,
      },
      rooming: {
        boysRooms: 7,
        girlsRooms: 7,
        maleStaffRooms: 2,
        femaleStaffRooms: 2,
        totalRooms: 18,
        bedBreakdown: '11× Quad · 3× Triple · 3× Twin · 1× Single (Floor 2 West)',
      },
      boardBasis: 'Full Board (Hot Lunch)',
      assignedRep: 'Darcey Beak',
      repPhone: '+44 7700 900102',
      partyLeaderName: 'Mr M. Byrne',
      partyLeaderPhone: '+44 7700 900162',
      skiPlanSummary: '4d × 5h (5 instructors: 5 Ski)',
      instructorCount: 5,
      skiInstructorCount: 5,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: '4-Day Via Lattea',
        validFrom: '2026-12-19',
        validTo: '2026-12-22',
        photoRequired: true,
        lostPassNote: '€10 replacement fee + keycard serial photo reference',
      },
      kitInventory: {
        skiPackages: 54,
        skisOnly: 2,
        bootsOnly: 2,
        snowboards: 0,
        helmets: 58,
      },
      specialFlags: ['Arrival Fri 18 Dec 16:45 → Ski Fit 17:45 (60 min window)'],
      dietaryAlerts: [
        {
          id: 'da-9574-1',
          count: 1,
          description: 'Lactose intolerance',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
    {
      bookingRef: 'S10451',
      name: 'Select School Travel (Inspection Visit)',
      shortName: 'Select Inspection',
      arrivalDate: '2026-12-20',
      departureDate: '2026-12-23',
      arrivalTime: '15:30',
      departureTime: '11:00',
      firstIncludedMeal: 'Dinner (Sun 20 Dec · 20:00)',
      lastIncludedMeal: 'Breakfast (Wed 23 Dec · 08:20)',
      damageDepositPolicy: 'Waived (Select School Travel Corporate Account)',
      touristTaxPolicy: 'Settled directly on Select Operations account',
      skiFitDate: '',
      skiFitTime: '',
      skiReturnDate: '',
      skiReturnTime: '',
      transportMode: 'Air',
      transportSummary: 'British Airways BA0580 (LHR–MXP)',
      flightRefs: ['SST2026A'],
      baggageSummary: '33 cabin/hold cases',
      coachOperatorIn: 'Garofalo Autoservizi',
      coachOperatorOut: 'Garofalo Autoservizi',
      pax: {
        master: 33,
        pupils: 0,
        adults: 33,
        reps: 0,
        skiHire: 0,
        mealCount: 33,
      },
      rooming: {
        boysRooms: 0,
        girlsRooms: 0,
        maleStaffRooms: 9,
        femaleStaffRooms: 10,
        totalRooms: 19,
        bedBreakdown: '14× Twin · 5× Single (Floor 6 Panorama)',
      },
      isNonSchoolGroup: true,
      boardBasis: 'Half Board (Breakfast 08:20 & Dinner 20:00 only)',
      assignedRep: 'Resort Manager (Direct)',
      repPhone: '+44 7700 900100',
      partyLeaderName: 'Select Operations Director',
      partyLeaderPhone: '+44 7700 900199',
      skiPlanSummary: 'No Ski School (Non-School Inspection Visit)',
      instructorCount: 0,
      skiInstructorCount: 0,
      snowboardInstructorCount: 0,
      liftPass: {
        supplier: 'Sestrieres spa',
        passType: 'None (Inspection Guests)',
        validFrom: '',
        validTo: '',
        photoRequired: false,
        lostPassNote: 'N/A',
      },
      kitInventory: {
        skiPackages: 0,
        skisOnly: 0,
        bootsOnly: 0,
        snowboards: 0,
        helmets: 0,
      },
      specialFlags: ['Non-School Group — Half Board Only (No Lunch, No Ski School)'],
      dietaryAlerts: [
        {
          id: 'da-10451-1',
          count: 2,
          description: 'Gluten-free',
          severity: 'moderate',
          separatePrep: false,
        },
      ],
    },
  ];
}

function buildInitialMeals(
  schools: SchoolGroup[]
): Record<string, Record<string, Record<MealType, MealCell>>> {
  const meals: Record<string, Record<string, Record<MealType, MealCell>>> = {};

  // Default meal times per school (intentionally staggered, with realistic peak congestion at 07:45 on Fri 18 Dec)
  const mealTimes: Record<string, { b: string; l: string; d: string }> = {
    S09358: { b: '07:30', l: '12:15', d: '18:45' },
    S08679: { b: '07:40', l: '12:30', d: '19:00' },
    S09351: { b: '07:30', l: '12:30', d: '19:15' },
    S09514: { b: '07:45', l: '12:30', d: '19:00' },
    S09819: { b: '07:45', l: '12:45', d: '19:00' },
    S09646: { b: '08:00', l: '12:45', d: '19:15' },
    S09077: { b: '07:45', l: '12:30', d: '19:30' },
    S09727: { b: '07:45', l: '13:00', d: '19:15' },
    S09853: { b: '07:30', l: '12:15', d: '18:45' },
    S09393: { b: '07:45', l: '12:45', d: '19:30' },
    S09461: { b: '08:00', l: '13:00', d: '19:30' },
    S09574: { b: '08:10', l: '13:15', d: '19:45' },
    S10451: { b: '08:20', l: '', d: '20:00' },
  };

  for (const s of schools) {
    meals[s.bookingRef] = {};
    const times = mealTimes[s.bookingRef];

    for (const date of RESORT_DATES) {
      if (date < s.arrivalDate || date > s.departureDate) {
        meals[s.bookingRef][date] = {
          breakfast: { state: 'not_included' },
          lunch: { state: 'not_included' },
          dinner: { state: 'not_included' },
        };
        continue;
      }

      const isArrival = date === s.arrivalDate;
      const isDeparture = date === s.departureDate;

      let breakfast: MealCell = isArrival
        ? { state: 'not_included' }
        : { state: 'standard', time: times.b };

      let lunch: MealCell =
        isArrival || isDeparture || s.isNonSchoolGroup
          ? { state: 'not_included' }
          : { state: 'standard', time: times.l };

      let dinner: MealCell = isDeparture
        ? { state: 'not_included' }
        : { state: 'standard', time: times.d };

      if (s.bookingRef === 'S09358' && date === '2026-12-17') {
        lunch = { state: 'standard', time: '12:15' };
        dinner = { state: 'packed', time: '18:30', label: 'Packed Dinner 18:30' };
      }

      if (s.bookingRef === 'S08679' && date === '2026-12-19') {
        breakfast = { state: 'packed', time: '04:25', label: 'Packed Breakfast 04:25' };
      }

      if (s.bookingRef === 'S09351') {
        if (date === '2026-12-15') {
          dinner = { state: 'late_buffet', time: '23:00', label: 'Cold Buffet 23:00' };
        }
        if (date === '2026-12-21') {
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Da Costa)' };
        }
        if (date === '2026-12-22') {
          breakfast = { state: 'packed', time: '04:30', label: 'Packed Breakfast 04:30' };
        }
      }

      if (s.bookingRef === 'S09514') {
        if (date === '2026-12-16') {
          dinner = { state: 'standard', time: '18:45' };
        }
        // NOTE: On Fri 18 Dec, Gosfield has a TBC Pizza Night at Igloo Sky Bar at 19:00,
        // while Hotel Dinner remains Standard 19:00 so the Meal vs Activity Clash fires live.
        if (date === '2026-12-21') {
          lunch = { state: 'packed', time: '08:30', label: 'Packed Lunch (Away Day)' };
        }
        if (date === '2026-12-22') {
          breakfast = { state: 'standard', time: '08:20' };
          lunch = { state: 'packed', time: '10:00', label: 'Packed Lunch (Departure)' };
        }
      }

      if (s.bookingRef === 'S09819') {
        if (date === '2026-12-18') {
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Da Costa)' };
        }
      }

      if (s.bookingRef === 'S09646') {
        if (date === '2026-12-17') {
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Da Costa)' };
        }
      }

      if (s.bookingRef === 'S09077') {
        if (date === '2026-12-16') {
          dinner = { state: 'late_buffet', time: '21:00', label: 'Late Dinner 21:00' };
        }
        if (date === '2026-12-20') {
          lunch = { state: 'packed', time: '08:30', label: 'Packed Lunch' };
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Igloo Sky Bar)' };
        }
        if (date === '2026-12-22') {
          breakfast = { state: 'packed', time: '06:45', label: 'Packed Breakfast 06:45' };
        }
      }

      if (s.bookingRef === 'S09727') {
        if (date === '2026-12-16') {
          dinner = { state: 'late_buffet', time: '23:30', label: 'Cold Buffet 23:30' };
        }
      }

      if (s.bookingRef === 'S09853') {
        if (date === '2026-12-22') {
          lunch = { state: 'standard', time: '12:15' };
          dinner = { state: 'packed', time: '18:00', label: 'Packed Dinner 18:00' };
        }
      }

      if (s.bookingRef === 'S09393') {
        if (date === '2026-12-19') {
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Da Costa)' };
        }
        if (date === '2026-12-21') {
          lunch = { state: 'packed', time: '08:30', label: 'Packed Lunch' };
        }
        if (date === '2026-12-23') {
          breakfast = { state: 'packed', time: '04:00', label: 'Packed Breakfast 04:00' };
        }
      }

      if (s.bookingRef === 'S09461') {
        if (date === '2026-12-17') {
          dinner = { state: 'late_buffet', time: '22:00', label: 'Cold Buffet 22:00' };
        }
        if (date === '2026-12-20') {
          lunch = { state: 'packed', time: '07:45', label: 'Packed Lunch (Montgenevre)' };
        }
        if (date === '2026-12-23') {
          breakfast = { state: 'packed', time: '03:30', label: 'Packed Breakfast 03:30' };
        }
      }

      if (s.bookingRef === 'S09574') {
        if (date === '2026-12-20') {
          dinner = { state: 'eating_out', time: '19:00', label: 'Pizza Night (Da Costa)' };
        }
      }

      meals[s.bookingRef][date] = { breakfast, lunch, dinner };
    }
  }

  return meals;
}

function buildInitialActivities(): EveningActivity[] {
  return [
    {
      id: 'act-9358-1',
      bookingRef: 'S09358',
      date: '2026-12-13',
      startTime: '17:00',
      endTime: '19:00',
      title: 'Winter Activities (Snowtubing & Sledging)',
      venue: 'Sauze di Cesana Activity Park',
      venueAddress: 'Via Roma 14, Sauze di Cesana',
      venuePhone: '+39 0122 799210',
      cohort: 'GRP 1',
      paxOverride: 46,
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Warm waterproof gloves', 'Snow boots', 'Helmet recommended'],
    },
    {
      id: 'act-9358-2',
      bookingRef: 'S09358',
      date: '2026-12-13',
      startTime: '17:15',
      endTime: '18:30',
      title: 'Ice Cream Parlour Visit',
      venue: 'Gelateria Sestriere Centro',
      venueAddress: 'Piazza Agnelli 6, Sestriere',
      venuePhone: '+39 0122 799211',
      cohort: 'GRP 2',
      paxOverride: 46,
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9358-3',
      bookingRef: 'S09358',
      date: '2026-12-14',
      startTime: '17:00',
      endTime: '19:00',
      title: 'Winter Activities (Snowtubing & Sledging)',
      venue: 'Sauze di Cesana Activity Park',
      venueAddress: 'Via Roma 14, Sauze di Cesana',
      venuePhone: '+39 0122 799210',
      cohort: 'GRP 2',
      paxOverride: 46,
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Warm waterproof gloves', 'Snow boots', 'Helmet recommended'],
    },
    {
      id: 'act-9358-4',
      bookingRef: 'S09358',
      date: '2026-12-14',
      startTime: '17:15',
      endTime: '18:30',
      title: 'Ice Cream Parlour Visit',
      venue: 'Gelateria Sestriere Centro',
      venueAddress: 'Piazza Agnelli 6, Sestriere',
      venuePhone: '+39 0122 799211',
      cohort: 'GRP 1',
      paxOverride: 46,
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9358-5',
      bookingRef: 'S09358',
      date: '2026-12-15',
      startTime: '20:30',
      endTime: '22:00',
      title: 'Tabata School Disco',
      venue: 'Tabata Club Sestriere',
      venueAddress: 'Via Louset 10, Sestriere',
      venuePhone: '+39 0122 799212',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9358-6',
      bookingRef: 'S09358',
      date: '2026-12-16',
      startTime: '20:00',
      endTime: '21:30',
      title: 'Giant Kahoot Quiz (with Prizes)',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Theatre projector + wireless mic + Select chocolate hamper prizes',
    },
    {
      id: 'act-8679-1',
      bookingRef: 'S08679',
      date: '2026-12-16',
      startTime: '17:30',
      endTime: '18:45',
      title: 'Hot Chocolate & Crepes Social',
      venue: 'Igloo Sky Bar',
      venueAddress: 'Piazzale Kandahar 2, Sestriere',
      venuePhone: '+39 0122 799214',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-8679-2',
      bookingRef: 'S08679',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '21:30',
      title: 'End-of-Week Awards & Presentation',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'PA mic + school certificate presentation pack',
    },
    {
      id: 'act-9351-1',
      bookingRef: 'S09351',
      date: '2026-12-16',
      startTime: '17:30',
      endTime: '18:30',
      title: 'Sweet Focaccia & Hot Chocolate',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9351-2',
      bookingRef: 'S09351',
      date: '2026-12-17',
      startTime: '20:15',
      endTime: '21:30',
      title: 'In-House Quiz (No Prizes)',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Handheld mic + printed answer sheets (No prizes)',
    },
    {
      id: 'act-9351-3',
      bookingRef: 'S09351',
      date: '2026-12-18',
      startTime: '20:30',
      endTime: '22:00',
      title: 'Tabata School Disco',
      venue: 'Tabata Club Sestriere',
      venueAddress: 'Via Louset 10, Sestriere',
      venuePhone: '+39 0122 799212',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9351-4',
      bookingRef: 'S09351',
      date: '2026-12-21',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
    // Gosfield School (S09514)
    {
      id: 'act-9514-1',
      bookingRef: 'S09514',
      date: '2026-12-17',
      startTime: '17:00',
      endTime: '19:00',
      title: 'Sports Hall Session (2h · 2 Courts)',
      venue: 'Palazzetto dello Sport Sestriere',
      venueAddress: 'Via Azzurri d’Italia 17, Sestriere',
      venuePhone: '+39 0122 799218',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Clean indoor trainers (non-marking)', 'Sports kit', 'Water bottle'],
    },
    {
      id: 'act-9514-2',
      bookingRef: 'S09514',
      date: '2026-12-18',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night (External Dinner)',
      venue: 'Igloo Sky Bar',
      venueAddress: 'Piazzale Kandahar 2, Sestriere',
      venuePhone: '+39 0122 799214',
      cohort: 'ALL',
      prePaid: true,
      status: 'TBC',
      isExternalDinner: true,
      notes: 'Confirm nut/dairy/egg/soya/peach-free separate prep with Igloo chef before switching hotel Dinner to Eating Out.',
    },
    {
      id: 'act-9514-3',
      bookingRef: 'S09514',
      date: '2026-12-19',
      startTime: '16:20',
      endTime: '18:00',
      title: 'Snowshoeing (Rental 7) + 16:20 Garnel Chairlift + 16:30 Hot Chocolate',
      venue: 'Rental 7 → Garnel Chairlift → Rifugio Alpette',
      venueAddress: 'Piazzale Kandahar / Rifugio Alpette (2,280m)',
      venuePhone: '+39 0122 799220',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: [
        'Valid Ski Pass (Mandatory for 16:20 Garnel Chairlift)',
        'Ski Helmet',
        'Ski Poles',
        'Waterproof snow boots',
      ],
      notes: '16:00 collect snowshoes at Rental 7 → 16:20 sharp Garnel chairlift uplink → 16:30 Hot Chocolate at Rifugio Alpette.',
    },
    {
      id: 'act-9514-4',
      bookingRef: 'S09514',
      date: '2026-12-20',
      startTime: '16:30',
      endTime: '18:15',
      title: 'Hot Chocolate (Igloo) + 17:00 Ski Torchlight Descent + Borgata Return Coach',
      venue: 'Igloo Sky Bar → Sestriere Slopes → Borgata',
      venueAddress: 'Piazzale Kandahar → Borgata di Sestriere',
      venuePhone: '+39 0122 799214',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Skis & boots', 'Helmet', 'Warm ski jacket & gloves'],
      notes: 'Return shuttle coach picks up group at Borgata base at 18:00.',
    },
    {
      id: 'act-9514-5',
      bookingRef: 'S09514',
      date: '2026-12-21',
      startTime: '17:30',
      endTime: '18:45',
      title: 'Sweet Focaccia & Hot Chocolate',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    // Woodbridge School (S09819)
    {
      id: 'act-9819-1',
      bookingRef: 'S09819',
      date: '2026-12-18',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
    {
      id: 'act-9819-2',
      bookingRef: 'S09819',
      date: '2026-12-19',
      startTime: '20:15',
      endTime: '21:30',
      title: 'In-House Quiz (with Prizes)',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Theatre projector + wireless mic + Select ski-theme prize bag',
    },
    {
      id: 'act-9819-3',
      bookingRef: 'S09819',
      date: '2026-12-21',
      startTime: '20:30',
      endTime: '22:15',
      title: 'Shared Private Cinema Viewing',
      venue: 'Cinema Fraiteve Sestriere',
      venueAddress: 'Via Louset 2, Sestriere',
      venuePhone: '+39 0122 799225',
      cohort: 'ALL',
      paxOverride: 29,
      prePaid: true,
      status: 'Confirmed',
      sharedBookingGroup: 'MON_21_CINEMA',
    },
    // Crosfields School (S09646)
    {
      id: 'act-9646-1',
      bookingRef: 'S09646',
      date: '2026-12-17',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
    {
      id: 'act-9646-2',
      bookingRef: 'S09646',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '21:30',
      title: 'School Talent Show',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Theatre stage lighting + 2× wireless mics + Bluetooth AUX speaker',
    },
    {
      id: 'act-9646-3',
      bookingRef: 'S09646',
      date: '2026-12-19',
      startTime: '17:30',
      endTime: '18:30',
      title: 'Sweet Focaccia Social',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'TBC',
    },
    // Pencoed School (S09077)
    {
      id: 'act-9077-1',
      bookingRef: 'S09077',
      date: '2026-12-20',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Igloo Sky Bar',
      venueAddress: 'Piazzale Kandahar 2, Sestriere',
      venuePhone: '+39 0122 799214',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
    // Ysgol David Hughes (S09727)
    {
      id: 'act-9727-1',
      bookingRef: 'S09727',
      date: '2026-12-17',
      startTime: '17:00',
      endTime: '18:30',
      title: 'Sestriere Town Trail',
      venue: 'Sestriere Village Centre',
      venueAddress: 'Piazza Agnelli, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Warm boots', 'Hi-vis lanyards (staff)'],
    },
    {
      id: 'act-9727-2',
      bookingRef: 'S09727',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '21:15',
      title: 'In-House Quiz',
      venue: 'Hotel Uappala — Kids Club Room',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Portable speaker + printed quiz pack + spot prizes',
    },
    {
      id: 'act-9727-3',
      bookingRef: 'S09727',
      date: '2026-12-20',
      startTime: '20:00',
      endTime: '21:15',
      title: 'Evening Bingo',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'TBC',
      avPrizeInfo: 'Bingo caller cards + mic + line/full-house prizes',
    },
    {
      id: 'act-9727-4',
      bookingRef: 'S09727',
      date: '2026-12-21',
      startTime: '20:30',
      endTime: '22:15',
      title: 'Shared Private Cinema Viewing',
      venue: 'Cinema Fraiteve Sestriere',
      venueAddress: 'Via Louset 2, Sestriere',
      venuePhone: '+39 0122 799225',
      cohort: 'ALL',
      paxOverride: 76,
      prePaid: true,
      status: 'Confirmed',
      sharedBookingGroup: 'MON_21_CINEMA',
    },
    // St Albans School (S09393)
    {
      id: 'act-9393-1',
      bookingRef: 'S09393',
      date: '2026-12-18',
      startTime: '17:30',
      endTime: '18:30',
      title: 'Sweet Focaccia Social',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
    },
    {
      id: 'act-9393-2',
      bookingRef: 'S09393',
      date: '2026-12-19',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
    {
      id: 'act-9393-3',
      bookingRef: 'S09393',
      date: '2026-12-20',
      startTime: '16:30',
      endTime: '18:00',
      title: 'Hot Chocolate + Ski Torchlight Descent',
      venue: 'Igloo Sky Bar → Sestriere Slopes',
      venueAddress: 'Piazzale Kandahar 2, Sestriere',
      venuePhone: '+39 0122 799214',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Skis & boots', 'Helmet', 'Warm ski gloves'],
    },
    {
      id: 'act-9393-4',
      bookingRef: 'S09393',
      date: '2026-12-21',
      startTime: '20:00',
      endTime: '21:30',
      title: 'In-House Quiz (with Prizes)',
      venue: 'Hotel Uappala — Theatre Area',
      venueAddress: 'Via Monterotta 18, Sestriere',
      venuePhone: '+39 0122 799200',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      avPrizeInfo: 'Theatre projector + wireless mic + Select prize hamper',
    },
    {
      id: 'act-9393-5',
      bookingRef: 'S09393',
      date: '2026-12-22',
      startTime: '17:00',
      endTime: '19:00',
      title: 'Sports Hall Session',
      venue: 'Palazzetto dello Sport Sestriere',
      venueAddress: 'Via Azzurri d’Italia 17, Sestriere',
      venuePhone: '+39 0122 799218',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      mandatoryKit: ['Indoor trainers', 'Sports kit'],
    },
    // King's Macclesfield (S09461)
    {
      id: 'act-9461-1',
      bookingRef: 'S09461',
      date: '2026-12-20',
      startTime: '17:00',
      endTime: '18:00',
      title: 'Ski Torchlight Descent',
      venue: 'Sestriere Main Slopes',
      venueAddress: 'Piazzale Kandahar, Sestriere',
      venuePhone: '+39 0122 799220',
      cohort: 'ALL',
      prePaid: true,
      status: 'TBC',
      mandatoryKit: ['Skis & boots', 'Helmet'],
    },
    {
      id: 'act-9461-2',
      bookingRef: 'S09461',
      date: '2026-12-21',
      startTime: '20:30',
      endTime: '22:15',
      title: 'Shared Private Cinema Viewing',
      venue: 'Cinema Fraiteve Sestriere',
      venueAddress: 'Via Louset 2, Sestriere',
      venuePhone: '+39 0122 799225',
      cohort: 'ALL',
      paxOverride: 57,
      prePaid: true,
      status: 'Confirmed',
      sharedBookingGroup: 'MON_21_CINEMA',
    },
    // St Philip Howard (S09574)
    {
      id: 'act-9574-1',
      bookingRef: 'S09574',
      date: '2026-12-20',
      startTime: '19:00',
      endTime: '20:30',
      title: 'Pizza Night',
      venue: 'Pizzeria Da Costa',
      venueAddress: 'Via Pinerolo 12, Sestriere',
      venuePhone: '+39 0122 799215',
      cohort: 'ALL',
      prePaid: true,
      status: 'Confirmed',
      isExternalDinner: true,
    },
  ];
}

function buildInitialSpaceBookings(): SpaceBooking[] {
  return [
    {
      id: 'sp-1',
      space: 'Theatre Area',
      date: '2026-12-16',
      startTime: '20:00',
      endTime: '21:30',
      bookingRef: 'S09358',
      title: 'Giant Kahoot Quiz (with Prizes)',
      status: 'Confirmed',
    },
    {
      id: 'sp-2',
      space: 'Theatre Area',
      date: '2026-12-17',
      startTime: '20:15',
      endTime: '21:30',
      bookingRef: 'S09351',
      title: 'In-House Quiz (No Prizes)',
      status: 'Confirmed',
    },
    {
      id: 'sp-3',
      space: 'Theatre Area',
      date: '2026-12-18',
      startTime: '20:00',
      endTime: '21:30',
      bookingRef: 'S09646',
      title: 'Crosfields Talent Show',
      status: 'Confirmed',
    },
    {
      id: 'sp-4',
      space: 'Theatre Area',
      date: '2026-12-19',
      startTime: '20:15',
      endTime: '21:30',
      bookingRef: 'S09819',
      title: 'Woodbridge Quiz Night',
      status: 'Confirmed',
    },
    {
      id: 'sp-5',
      space: 'Theatre Area',
      date: '2026-12-20',
      startTime: '20:00',
      endTime: '21:15',
      bookingRef: 'S09727',
      title: 'Ysgol David Hughes Bingo',
      status: 'TBC',
    },
    {
      id: 'sp-6',
      space: 'Theatre Area',
      date: '2026-12-21',
      startTime: '20:00',
      endTime: '21:30',
      bookingRef: 'S09393',
      title: 'St Albans Quiz (with Prizes)',
      status: 'Confirmed',
    },
    {
      id: 'sp-7',
      space: 'Kids Club Room',
      date: '2026-12-17',
      startTime: '16:30',
      endTime: '21:30',
      bookingRef: 'S09727',
      title: 'Evening Social & Games — Ysgol David Hughes',
      status: 'Confirmed',
    },
    {
      id: 'sp-8',
      space: 'Kids Club Room',
      date: '2026-12-18',
      startTime: '19:45',
      endTime: '21:30',
      bookingRef: 'S09727',
      title: 'In-House Quiz',
      status: 'Confirmed',
    },
    {
      id: 'sp-9',
      space: 'Kids Club Room',
      date: '2026-12-19',
      startTime: '16:30',
      endTime: '21:30',
      bookingRef: 'S09727',
      title: 'Group Lounge Session — Ysgol David Hughes',
      status: 'Confirmed',
    },
    {
      id: 'sp-10',
      space: 'Luggage Storage Room',
      date: '2026-12-17',
      startTime: '08:30',
      endTime: '18:30',
      bookingRef: 'S09358',
      title: 'Final-Day Luggage Hold (92 pax)',
      status: 'Confirmed',
    },
    {
      id: 'sp-11',
      space: 'Luggage Storage Room',
      date: '2026-12-22',
      startTime: '08:30',
      endTime: '18:00',
      bookingRef: 'S09853',
      title: 'Final-Day Luggage Hold (50 pax)',
      status: 'Confirmed',
    },
    {
      id: 'sp-12',
      space: 'Luggage Storage Room',
      date: '2026-12-22',
      startTime: '08:30',
      endTime: '10:30',
      bookingRef: 'S09514',
      title: 'Morning Departure Bag Hold (46 bags)',
      status: 'Confirmed',
    },
  ];
}

function buildInitialTransfers(schools: SchoolGroup[]): TransferRecord[] {
  const transfers: TransferRecord[] = [
    {
      id: 'tr-9514-in',
      bookingRef: 'S09514',
      direction: 'Inbound',
      date: '2026-12-16',
      pickupTime: '15:00',
      flightTime: '14:10',
      flightCode: 'FR464 (STN–TRN)',
      flightRefs: ['S73TFK', 'ZZ6T7C', 'Y64MMD'],
      route: 'Turin Airport (TRN) → Hotel Uappala Sestriere (ETA 17:15)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '54-Seat Executive Coach',
      driverName: 'Marco Bellini',
      driverPhone: '+39 0122 799104',
      bagsSummary: '46 hold bags (20kg)',
      airportWalkInstructions: 'Exit TRN Arrivals Gate B → turn left 80m to Coach Park Bay 4 (Garofalo sign in windscreen).',
      status: 'Confirmed',
    },
    {
      id: 'tr-9514-out',
      bookingRef: 'S09514',
      direction: 'Outbound',
      date: '2026-12-22',
      pickupTime: '10:30',
      flightTime: '15:45–16:45',
      flightCode: 'FR467 (TRN–STN)',
      flightRefs: ['S73TFK', 'ZZ6T7C', 'Y64MMD'],
      route: 'Hotel Uappala Sestriere → Turin Airport (TRN)',
      operator: 'Furno Bus',
      vehicleSize: '54-Seat Executive Coach',
      driverName: 'Luca Ferrero',
      driverPhone: '+39 0122 799118',
      bagsSummary: '46 hold bags (20kg)',
      airportWalkInstructions: 'Drop-off at TRN Departures Level 1 (Ryanair Desk Zone C).',
      travisOverrideNote: 'Overrides TRAVIS 08:00 placeholder — Breakfast 08:20, Packed Lunch',
      status: 'Confirmed',
    },
    {
      id: 'tr-9819-in',
      bookingRef: 'S09819',
      direction: 'Inbound',
      date: '2026-12-16',
      pickupTime: '15:00',
      flightTime: '14:10',
      flightCode: 'FR464 (STN–TRN)',
      flightRefs: ['WB410X', 'WB411Y'],
      route: 'Turin Airport (TRN) → Hotel Uappala Sestriere (ETA 17:15)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '36-Seat Midi Coach',
      driverName: 'Andrea Conti',
      driverPhone: '+39 0122 799105',
      bagsSummary: '29 hold bags (20kg)',
      airportWalkInstructions: 'Exit TRN Arrivals Gate B → Coach Park Bay 5.',
      status: 'Confirmed',
    },
    {
      id: 'tr-9646-in',
      bookingRef: 'S09646',
      direction: 'Inbound',
      date: '2026-12-16',
      pickupTime: '15:30',
      flightTime: '14:40',
      flightCode: 'BA0570 (LHR–LIN)',
      flightRefs: ['BA773C', 'BA774D'],
      route: 'Milan Linate (LIN) → Hotel Uappala Sestriere (ETA 18:50)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '49-Seat Coach',
      driverName: 'Matteo Gallo',
      driverPhone: '+39 0122 799106',
      bagsSummary: '32 hold bags (23kg)',
      airportWalkInstructions: 'Exit LIN Arrivals Door 4 → cross walkway to Bus Area East (Bay 7).',
      status: 'Confirmed',
    },
    {
      id: 'tr-9077-in',
      bookingRef: 'S09077',
      direction: 'Inbound',
      date: '2026-12-16',
      pickupTime: '16:20',
      flightTime: '15:35',
      flightCode: 'BA0578 (LHR–LIN)',
      route: 'Milan Linate (LIN) → Hotel Uappala Sestriere (ETA 19:45)',
      operator: 'Furno Bus',
      vehicleSize: '63-Seat Coach',
      driverName: 'Davide Russo',
      driverPhone: '+39 0122 799107',
      bagsSummary: '58 hold bags (23kg)',
      airportWalkInstructions: 'Exit LIN Arrivals Door 4 → Bus Area East (Bay 9).',
      status: 'Confirmed',
    },
    {
      id: 'tr-9727-in',
      bookingRef: 'S09727',
      direction: 'Inbound',
      date: '2026-12-16',
      pickupTime: '19:30',
      flightTime: '18:45',
      flightCode: 'FR3216 (MAN–BGY)',
      route: 'Milan Bergamo (BGY) → Hotel Uappala Sestriere (ETA 23:10)',
      operator: 'Garofalo Autoservizi (2x)',
      vehicleSize: '2× 50-Seat Coaches',
      driverName: 'Paolo Moretti',
      driverPhone: '+39 0122 799108',
      bagsSummary: '77 hold bags (20kg)',
      airportWalkInstructions: 'Exit BGY Arrivals → right 120m to Charter Coach Park Bays 12–13.',
      status: 'Confirmed',
    },
    {
      id: 'tr-9574-in',
      bookingRef: 'S09574',
      direction: 'Inbound',
      date: '2026-12-18',
      pickupTime: '13:45',
      flightTime: '13:15',
      flightCode: 'BA0568 (LHR–LIN)',
      flightRefs: ['PH304F', 'PH305G'],
      route: 'Milan Linate (LIN) → Hotel Uappala Sestriere (ETA 16:45)',
      operator: 'Furno Bus',
      vehicleSize: '63-Seat Coach',
      driverName: 'Stefano Lombardi',
      driverPhone: '+39 0122 799112',
      bagsSummary: '58 hold bags (23kg)',
      airportWalkInstructions: 'Exit LIN Arrivals Door 4 → Bus Area East (Bay 8).',
      status: 'Confirmed',
    },
    {
      id: 'tr-8679-out',
      bookingRef: 'S08679',
      direction: 'Outbound',
      date: '2026-12-19',
      pickupTime: '04:45',
      flightTime: '09:30',
      flightCode: 'FR1631 (TRN–BHX)',
      route: 'Hotel Uappala Sestriere → Turin Airport (TRN)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '74-Seat Double Decker',
      driverName: 'Marco Bellini',
      driverPhone: '+39 0122 799104',
      bagsSummary: '64 hold bags (20kg)',
      airportWalkInstructions: 'Drop-off at TRN Departures Level 1.',
      status: 'Confirmed',
    },
    {
      id: 'tr-9358-exc-1',
      bookingRef: 'S09358',
      direction: 'Excursion',
      date: '2026-12-13',
      pickupTime: '16:45',
      route: 'Hotel Uappala Sestriere ↔ Sauze di Cesana Winter Activities (GRP 1)',
      operator: 'Garofalo Local Shuttle',
      vehicleSize: '50-Seat Coach',
      driverName: 'Andrea Conti',
      driverPhone: '+39 0122 799105',
      bagsSummary: '46 pax · daypacks only',
      status: 'Confirmed',
    },
    {
      id: 'tr-9461-exc',
      bookingRef: 'S09461',
      direction: 'Excursion',
      date: '2026-12-20',
      pickupTime: '08:00',
      route: 'Hotel Uappala Sestriere ↔ Montgenevre Away Ski Day',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '63-Seat Alpine Coach',
      driverName: 'Andrea Conti',
      driverPhone: '+39 0122 799105',
      bagsSummary: '58 pax + skis & poles in hold',
      status: 'TBC',
    },
    {
      id: 'tr-9514-borgata',
      bookingRef: 'S09514',
      direction: 'Excursion',
      date: '2026-12-20',
      pickupTime: '18:00',
      route: 'Borgata Base → Hotel Uappala Sestriere (Torchlight Return Shuttle)',
      operator: 'Garofalo Local Shuttle',
      vehicleSize: '50-Seat Coach',
      driverName: 'Luca Ferrero',
      driverPhone: '+39 0122 799118',
      bagsSummary: '46 pax + ski equipment',
      status: 'Confirmed',
    },
    {
      id: 'tr-10451-in',
      bookingRef: 'S10451',
      direction: 'Inbound',
      date: '2026-12-20',
      pickupTime: '12:45',
      flightTime: '12:05',
      flightCode: 'BA0580 (LHR–MXP)',
      route: 'Milan Malpensa (MXP) → Hotel Uappala Sestriere (ETA 15:30)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '49-Seat Executive Coach',
      driverName: 'Matteo Gallo',
      driverPhone: '+39 0122 799106',
      bagsSummary: '33 cases',
      airportWalkInstructions: 'Exit MXP T1 Gate 6 → Coach Park Stall 14.',
      status: 'Confirmed',
    },
    {
      id: 'tr-9351-out',
      bookingRef: 'S09351',
      direction: 'Outbound',
      date: '2026-12-22',
      pickupTime: '04:45',
      flightTime: '10:15',
      flightCode: 'EJU5423 (LIN–EDI)',
      route: 'Hotel Uappala Sestriere → Milan Linate (LIN)',
      operator: 'Furno Bus',
      vehicleSize: '63-Seat Coach',
      driverName: 'Davide Russo',
      driverPhone: '+39 0122 799107',
      bagsSummary: '57 hold bags (23kg)',
      status: 'Confirmed',
    },
    {
      id: 'tr-9077-out',
      bookingRef: 'S09077',
      direction: 'Outbound',
      date: '2026-12-22',
      pickupTime: '07:00',
      flightTime: '12:30',
      flightCode: 'BA0579 (LIN–LHR)',
      route: 'Hotel Uappala Sestriere → Milan Linate (LIN)',
      operator: 'Furno Bus',
      vehicleSize: '63-Seat Coach',
      driverName: 'Stefano Lombardi',
      driverPhone: '+39 0122 799112',
      bagsSummary: '58 hold bags (23kg)',
      status: 'Confirmed',
    },
    {
      id: 'tr-9393-out',
      bookingRef: 'S09393',
      direction: 'Outbound',
      date: '2026-12-23',
      pickupTime: '04:20',
      flightTime: '09:45',
      flightCode: 'BA0583 (MXP–LHR)',
      route: 'Hotel Uappala Sestriere → Milan Malpensa (MXP)',
      operator: 'Furno Bus',
      vehicleSize: '63-Seat Coach',
      driverName: 'Davide Russo',
      driverPhone: '+39 0122 799107',
      bagsSummary: '57 hold bags (23kg)',
      status: 'Confirmed',
    },
    {
      id: 'tr-9461-out',
      bookingRef: 'S09461',
      direction: 'Outbound',
      date: '2026-12-23',
      pickupTime: '03:50',
      flightTime: '09:20',
      flightCode: 'EJU5421 (LIN–MAN)',
      route: 'Hotel Uappala Sestriere → Milan Linate (LIN)',
      operator: 'Garofalo Autoservizi',
      vehicleSize: '63-Seat Coach',
      driverName: 'Paolo Moretti',
      driverPhone: '+39 0122 799108',
      bagsSummary: '58 hold bags (23kg)',
      status: 'Confirmed',
    },
  ];

  for (const s of schools.filter((g) => g.transportMode === 'Coach')) {
    transfers.push({
      id: `tr-${s.bookingRef}-out`,
      bookingRef: s.bookingRef,
      direction: 'Outbound',
      date: s.departureDate,
      pickupTime: s.departureTime,
      ferryRef: s.bookingRef === 'S09358' ? 'P&O-DOV-9941A' : 'IF-DOV-7720C',
      route: `Hotel Uappala Sestriere → Calais Ferry Terminal (${s.transportSummary})`,
      operator: s.coachOperatorOut || 'UK Touring Coach',
      vehicleSize: s.bookingRef === 'S09358' ? '2× 53-Seat Executive Coaches' : '57-Seat Executive Coach',
      driverName: 'Lead UK Coach Crew',
      driverPhone: '+44 7700 900180',
      bagsSummary: s.baggageSummary || `${s.pax.master} pax luggage`,
      status: 'Confirmed',
    });
  }

  return transfers;
}

function buildInitialSkiSessions(schools: SchoolGroup[]): SkiSession[] {
  const sessions: SkiSession[] = [];

  for (const s of schools) {
    if (s.isNonSchoolGroup || s.instructorCount === 0) continue;

    const activeDates = RESORT_DATES.filter((d) => d > s.arrivalDate && d < s.departureDate);
    if (s.bookingRef === 'S09358') activeDates.push('2026-12-17');
    if (s.bookingRef === 'S09853') activeDates.push('2026-12-22');

    for (const date of activeDates) {
      if (s.bookingRef === 'S09514') {
        if (date === '2026-12-17') {
          sessions.push({
            id: `ski-${s.bookingRef}-${date}`,
            bookingRef: s.bookingRef,
            date,
            morningStart: '09:00',
            morningEnd: '12:00',
            afternoonStart: '14:00',
            afternoonEnd: '16:00',
            meetingPoint: 'Scuola Sci Via Lattea — Lollipop 4',
            instructors: 4,
            studentCount: s.pax.pupils,
            status: 'Confirmed',
          });
        } else if (date === '2026-12-18') {
          sessions.push({
            id: `ski-${s.bookingRef}-${date}`,
            bookingRef: s.bookingRef,
            date,
            morningStart: '09:00',
            morningEnd: '12:00',
            afternoonStart: '14:00',
            afternoonEnd: '16:30',
            meetingPoint: 'Scuola Sci Via Lattea — Lollipop 4',
            instructors: 4,
            studentCount: s.pax.pupils,
            status: 'Confirmed',
          });
        } else if (date === '2026-12-19') {
          sessions.push({
            id: `ski-${s.bookingRef}-${date}`,
            bookingRef: s.bookingRef,
            date,
            morningStart: '09:00',
            morningEnd: '12:00',
            afternoonStart: '14:00',
            afternoonEnd: '15:00',
            meetingPoint: 'Scuola Sci Via Lattea — Lollipop 4 (Early finish for Snowshoeing)',
            instructors: 4,
            studentCount: s.pax.pupils,
            status: 'Confirmed',
          });
        } else if (date === '2026-12-20') {
          sessions.push({
            id: `ski-${s.bookingRef}-${date}`,
            bookingRef: s.bookingRef,
            date,
            morningStart: '09:00',
            morningEnd: '12:00',
            afternoonStart: '14:00',
            afternoonEnd: '16:30',
            meetingPoint: 'Scuola Sci Via Lattea — Lollipop 4 (17:00 Torchlight Descent)',
            instructors: 4,
            studentCount: s.pax.pupils,
            hasTorchlight: true,
            status: 'Confirmed',
          });
        } else if (date === '2026-12-21') {
          sessions.push({
            id: `ski-${s.bookingRef}-${date}`,
            bookingRef: s.bookingRef,
            date,
            morningStart: '09:30',
            morningEnd: '16:30',
            meetingPoint: 'Away Ski Day — Sauze d’Oulx or Sansicario (Packed Lunch)',
            instructors: 4,
            studentCount: s.pax.pupils,
            isAwayDay: true,
            awayDestination: 'Sauze d’Oulx / Sansicario',
            status: 'Confirmed',
          });
        }
        continue;
      }

      if (s.bookingRef === 'S09461' && date === '2026-12-20') {
        sessions.push({
          id: `ski-${s.bookingRef}-${date}`,
          bookingRef: s.bookingRef,
          date,
          morningStart: '09:15',
          morningEnd: '15:45',
          meetingPoint: 'Montgenevre Front de Neige (08:00 Garofalo Coach)',
          instructors: s.instructorCount,
          studentCount: s.pax.pupils,
          isAwayDay: true,
          awayDestination: 'Montgenevre (France)',
          awayCoachTime: '08:00',
          hasTorchlight: true,
          status: 'Confirmed',
        });
        continue;
      }

      if (s.skiFitDate === date && s.skiFitTime >= '09:30') {
        sessions.push({
          id: `ski-${s.bookingRef}-${date}`,
          bookingRef: s.bookingRef,
          date,
          morningStart: '13:30',
          morningEnd: '16:30',
          meetingPoint: 'Scuola Sci Via Lattea — Afternoon First-Day Assessment',
          instructors: s.instructorCount,
          studentCount: s.pax.pupils,
          status: 'Confirmed',
        });
        continue;
      }

      sessions.push({
        id: `ski-${s.bookingRef}-${date}`,
        bookingRef: s.bookingRef,
        date,
        morningStart: '09:00',
        morningEnd: '12:00',
        afternoonStart: '14:00',
        afternoonEnd: '16:00',
        meetingPoint: 'Scuola Sci Via Lattea — Kandahar Base',
        instructors: s.instructorCount,
        studentCount: s.pax.pupils,
        hasTorchlight: s.bookingRef === 'S09393' && date === '2026-12-20',
        status: 'Confirmed',
      });
    }
  }

  return sessions;
}

function pickAbilityCodesForGroupCount(count: number): LessonAbilityCode[] {
  if (count <= 1) return ['A'];
  if (count === 2) return ['A', 'B'];
  if (count === 3) return ['A', 'B', 'C'];
  if (count === 4) return ['A', 'B', 'C', 'D'];
  // 5+ ski groups: extra beginner/lower-intermediate groups matching real school ratios
  const result: LessonAbilityCode[] = ['A', 'A', 'B', 'C', 'D'];
  while (result.length < count) {
    result.splice(2, 0, result.length % 2 === 0 ? 'B' : 'A');
  }
  return result.slice(0, count);
}

function buildInitialSkiGroups(schools: SchoolGroup[]): SkiGroupCard[] {
  const cards: SkiGroupCard[] = [];
  const instructorPool = [
    ['Lorenzo Ferri', '+39 0122 799301'],
    ['Chiara Valente', '+39 0122 799302'],
    ['Matteo Rossi', '+39 0122 799303'],
    ['Giulia Bruno', '+39 0122 799304'],
    ['Alessandro Conti', '+39 0122 799305'],
    ['Elena Ricci', '+39 0122 799306'],
    ['Federico Marino', '+39 0122 799307'],
    ['Sofia Barbieri', '+39 0122 799308'],
  ];

  let poolIdx = 0;
  let lollipopBase = 1;

  for (const s of schools) {
    if (s.isNonSchoolGroup || s.instructorCount === 0) continue;

    const skiCount = s.skiInstructorCount;
    const sbCount = s.snowboardInstructorCount;
    const sbStudents = sbCount > 0 ? Math.min(8 * sbCount, Math.round(s.pax.pupils * 0.14)) : 0;
    const skiStudents = Math.max(0, s.pax.pupils - sbStudents);
    const abilityCodes = pickAbilityCodesForGroupCount(skiCount);

    // Distribute pupils across ski groups (front-loading Group 1 up to 12 where realistic)
    const skiSizes: number[] = Array.from({ length: skiCount }, (_, i) =>
      Math.floor(skiStudents / skiCount) + (i < skiStudents % skiCount ? 1 : 0)
    );
    if (skiCount >= 2 && skiSizes[0] < 12 && skiSizes[skiCount - 1] > 6) {
      const shift = Math.min(12 - skiSizes[0], skiSizes[skiCount - 1] - 6);
      skiSizes[0] += shift;
      skiSizes[skiCount - 1] -= shift;
    }

    for (let i = 0; i < skiCount; i++) {
      const [name, phone] = instructorPool[poolIdx % instructorPool.length];
      poolIdx++;
      cards.push({
        id: `skigrp-${s.bookingRef}-ski-${i + 1}`,
        bookingRef: s.bookingRef,
        groupLabel: `Group ${i + 1}`,
        discipline: 'Ski',
        abilityLevel: formatAbilityLabel(abilityCodes[i]),
        studentCount: skiSizes[i],
        instructorName: name,
        instructorPhone: phone,
        lollipopNumber: `Lollipop ${lollipopBase + i}`,
      });
    }

    for (let j = 0; j < sbCount; j++) {
      const [name, phone] = instructorPool[poolIdx % instructorPool.length];
      poolIdx++;
      const sbAbility: LessonAbilityCode = j === 0 ? 'A' : 'B';
      cards.push({
        id: `skigrp-${s.bookingRef}-sb-${j + 1}`,
        bookingRef: s.bookingRef,
        groupLabel: `Board ${j + 1}`,
        discipline: 'Snowboard',
        abilityLevel: formatAbilityLabel(sbAbility),
        studentCount: Math.max(4, Math.round(sbStudents / sbCount)),
        instructorName: name,
        instructorPhone: phone,
        lollipopNumber: `Board Flag ${j + 1}`,
      });
    }

    lollipopBase = (lollipopBase + 3) % 18 + 1;
  }

  return cards;
}

function buildInitialSkiGroupStudents(
  schools: SchoolGroup[],
  skiGroups: SkiGroupCard[],
  skiNumberAssignments: SkiNumberAssignment[]
): SkiGroupStudent[] {
  const students: SkiGroupStudent[] = [];

  for (let schoolIdx = 0; schoolIdx < schools.length; schoolIdx++) {
    const s = schools[schoolIdx];
    const groups = skiGroups.filter((g) => g.bookingRef === s.bookingRef);
    if (groups.length === 0) continue;

    // Reuse demo student names from this school's Ski Numbers list for cross-hub consistency
    const namePool = skiNumberAssignments
      .filter((a) => a.bookingRef === s.bookingRef)
      .map((a) => a.studentName);

    let nameCursor = 0;
    const nextDemoName = (): string => {
      if (nameCursor < namePool.length) {
        return namePool[nameCursor++];
      }
      const idx = nameCursor++;
      const first = DEMO_FIRST_NAMES[(idx * 7 + schoolIdx * 13 + 3) % DEMO_FIRST_NAMES.length];
      const last = DEMO_SURNAMES[(idx + schoolIdx * 5 + 11) % DEMO_SURNAMES.length];
      return `${first} ${last}`;
    };

    for (const grp of groups) {
      const abilityCode = parseAbilityCode(grp.abilityLevel);
      for (let i = 0; i < grp.studentCount; i++) {
        students.push({
          id: `st-${grp.id}-${i + 1}`,
          bookingRef: s.bookingRef,
          groupId: grp.id,
          studentName: nextDemoName(),
          abilityCode,
        });
      }
    }
  }

  return students;
}

const DEMO_FIRST_NAMES = [
  'Oliver', 'Amelia', 'Noah', 'Isla', 'George', 'Ava', 'Arthur', 'Freya', 'Leo', 'Mia',
  'Harry', 'Grace', 'Oscar', 'Poppy', 'Charlie', 'Lily', 'Jack', 'Evie', 'Theo', 'Sophia',
  'Alfie', 'Emily', 'Henry', 'Ella', 'Freddie', 'Chloe', 'Archie', 'Daisy', 'Lucas', 'Ruby',
  'Thomas', 'Sienna', 'Finley', 'Florence', 'Jacob', 'Willow', 'Max', 'Phoebe', 'Isaac', 'Hannah',
  'Edward', 'Maya', 'Samuel', 'Rosie', 'Ethan', 'Alice', 'Joseph', 'Jessica', 'Daniel', 'Imogen',
  'William', 'Matilda', 'James', 'Harper', 'Benjamin', 'Evelyn', 'Sebastian', 'Charlotte', 'Harrison', 'Scarlett',
  'Toby', 'Esme', 'Reuben', 'Erin', 'Jude', 'Millie', 'Zachary', 'Layla', 'Dylan', 'Maisie',
  'Rory', 'Holly', 'Callum', 'Amber', 'Fraser', 'Niamh', 'Owen', 'Clara', 'Caleb', 'Maddie',
  'Luke', 'Zoe', 'Nathan', 'Georgia', 'Adam', 'Megan', 'Harvey', 'Lydia', 'Elliot', 'Abigail',
];

const DEMO_SURNAMES = [
  'Abbott', 'Aldridge', 'Atkinson', 'Bailey', 'Baker', 'Barker', 'Barnes', 'Bennett', 'Bradley', 'Brooks',
  'Brown', 'Burgess', 'Burton', 'Campbell', 'Carter', 'Chapman', 'Clarke', 'Cole', 'Collins', 'Cook',
  'Cooper', 'Cox', 'Davies', 'Dawson', 'Dixon', 'Edwards', 'Elliott', 'Ellis', 'Evans', 'Fisher',
  'Fletcher', 'Ford', 'Foster', 'Fox', 'Gibson', 'Graham', 'Grant', 'Gray', 'Green', 'Griffiths',
  'Hall', 'Hamilton', 'Harris', 'Harrison', 'Hart', 'Harvey', 'Hawkins', 'Hayes', 'Henderson', 'Hill',
  'Holmes', 'Howard', 'Hughes', 'Hunt', 'Hunter', 'Jackson', 'James', 'Jenkins', 'Johnson', 'Jones',
  'Kelly', 'Kennedy', 'King', 'Knight', 'Lawrence', 'Lee', 'Lewis', 'Lloyd', 'Marshall', 'Martin',
  'Mason', 'Matthews', 'Miller', 'Mills', 'Mitchell', 'Moore', 'Morgan', 'Morris', 'Murphy', 'Murray',
  'Newman', 'Nicholls', 'Owen', 'Palmer', 'Parker', 'Patel', 'Payne', 'Pearce', 'Pearson', 'Perry',
];

const SCHOOL_NUMBER_BASES: Record<string, number> = {
  S09514: 101,
  S09727: 201,
  S09393: 301,
  S09461: 401,
  S09493: 501,
  S09542: 601,
  S09574: 701,
  S09612: 801,
  S09655: 901,
};

function buildInitialSkiNumberAssignments(schools: SchoolGroup[]): SkiNumberAssignment[] {
  const assignments: SkiNumberAssignment[] = [];
  let fallbackBase = 151;

  for (let schoolIdx = 0; schoolIdx < schools.length; schoolIdx++) {
    const s = schools[schoolIdx];
    if (s.isNonSchoolGroup || s.pax.skiHire === 0) continue;

    const count = Math.min(s.pax.skiHire, 95);
    const startNum = SCHOOL_NUMBER_BASES[s.bookingRef] ?? fallbackBase;
    if (!SCHOOL_NUMBER_BASES[s.bookingRef]) {
      fallbackBase = ((fallbackBase + 100 - 101) % 800) + 101;
    }

    const rosterNames: string[] = [];
    for (let i = 0; i < count; i++) {
      const first = DEMO_FIRST_NAMES[(i * 7 + schoolIdx * 13) % DEMO_FIRST_NAMES.length];
      const last = DEMO_SURNAMES[(i + schoolIdx * 5) % DEMO_SURNAMES.length];
      rosterNames.push(`${first} ${last}`);
    }
    rosterNames.sort((a, b) => {
      const la = a.split(' ').slice(1).join(' ');
      const lb = b.split(' ').slice(1).join(' ');
      return la.localeCompare(lb) || a.localeCompare(b);
    });

    for (let i = 0; i < rosterNames.length; i++) {
      const numeric = Math.min(999, startNum + i);
      const skiNumber = String(numeric).padStart(3, '0');
      assignments.push({
        id: `sn-${s.bookingRef}-${skiNumber}`,
        bookingRef: s.bookingRef,
        skiNumber,
        studentName: rosterNames[i],
      });
    }
  }
  return assignments;
}

function buildInitialDamageLogs(assignments: SkiNumberAssignment[]): DamageLogEntry[] {
  const lookup = (bookingRef: string, skiNumber: string, fallback: string) =>
    assignments.find((a) => a.bookingRef === bookingRef && a.skiNumber === skiNumber)?.studentName ??
    fallback;

  return [
    {
      id: 'dmg-1',
      bookingRef: 'S09514',
      skiNumber: '104',
      studentName: lookup('S09514', '104', 'Isla Bailey'),
      photos: [
        {
          id: 'dmg-1-p1',
          dataUrl: 'demo:ski_base_scratch',
          capturedAt: '2026-12-16 17:58',
        },
      ],
      loggedBy: 'Maisie Walker',
      timestamp: '2026-12-16 17:58',
    },
    {
      id: 'dmg-2',
      bookingRef: 'S09514',
      skiNumber: '118',
      studentName: lookup('S09514', '118', 'Evie Cole'),
      photos: [
        {
          id: 'dmg-2-p1',
          dataUrl: 'demo:ski_boot_buckle',
          capturedAt: '2026-12-16 18:10',
        },
      ],
      loggedBy: 'Maisie Walker',
      timestamp: '2026-12-16 18:10',
    },
    {
      id: 'dmg-3',
      bookingRef: 'S09727',
      skiNumber: '207',
      studentName: lookup('S09727', '207', 'Harry Brooks'),
      photos: [
        {
          id: 'dmg-3-p1',
          dataUrl: 'demo:ski_base_scratch',
          capturedAt: '2026-12-17 11:25',
        },
      ],
      loggedBy: 'Niamh O’Connor',
      timestamp: '2026-12-17 11:25',
    },
  ];
}

function buildInitialRepDutyBlocks(reps: RepMember[], schools: SchoolGroup[]): RepDutyBlock[] {
  const blocks: RepDutyBlock[] = [];
  const repByName = new Map(reps.map((r) => [r.name, r]));

  for (const s of schools) {
    if (s.isNonSchoolGroup || !s.assignedRep || s.assignedRep === 'Unassigned') continue;
    const matchedNames = s.assignedRep.split('+').map((n) => n.trim());

    for (const date of RESORT_DATES) {
      if (date < s.arrivalDate || date > s.departureDate) continue;
      for (const repName of matchedNames) {
        const rep = repByName.get(repName);
        if (!rep) continue;

        blocks.push(
          {
            id: `duty-${rep.id}-${date}-ski-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: '06:45 Ski Moving',
            assignment: `Prep locker racks & ski room flow (${s.shortName})`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-brk-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Breakfast',
            assignment: `Breakfast duty & headcount (${s.shortName} · ${s.pax.master} pax)`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-lun-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Lunch',
            assignment: `Lunch supervision / Packed Lunch handover (${s.shortName})`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-early-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Early Evening 16:20–17:30',
            assignment:
              date === s.skiFitDate
                ? `Ski Fit escort at Rental 7 (${s.skiFitTime})`
                : `Après-ski slope meet & evening activity escort (${s.shortName})`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-din-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Dinner',
            assignment: `Dinner liaison & dietary check with kitchen (${s.shortName})`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-late-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Late Evening 18:30–20:30',
            assignment: `Evening entertainment host / venue escort (${s.shortName})`,
            bookingRef: s.bookingRef,
          },
          {
            id: `duty-${rep.id}-${date}-sup-${s.bookingRef}`,
            repId: rep.id,
            date,
            slot: 'Support / Notes',
            assignment:
              date === s.arrivalDate
                ? `Airport/Coach welcome & €20/pp deposit collection`
                : date === s.departureDate
                ? `Coach departure load & luggage count (${s.departureTime})`
                : `20:45 Party Leader briefing for next-day ski timings`,
            bookingRef: s.bookingRef,
          }
        );
      }
    }
  }

  return blocks;
}

function buildInitialEvents(
  schools: SchoolGroup[],
  meals: Record<string, Record<string, Record<MealType, MealCell>>>,
  activities: EveningActivity[],
  skiSessions: SkiSession[],
  transfers: TransferRecord[]
): ItineraryEvent[] {
  const events: ItineraryEvent[] = [];

  for (const s of schools) {
    events.push({
      id: `ev-arr-${s.bookingRef}`,
      bookingRef: s.bookingRef,
      date: s.arrivalDate,
      startTime: s.arrivalTime,
      category: 'Travel',
      title: `Hotel Arrival (${s.transportMode}: ${s.transportSummary})`,
      location: 'Hotel Uappala Reception',
      status: 'Confirmed',
      notes: s.driversOffSite,
    });

    events.push({
      id: `ev-dep-${s.bookingRef}`,
      bookingRef: s.bookingRef,
      date: s.departureDate,
      startTime: s.departureTime,
      category: 'Travel',
      title: `Hotel Coach Departure (${s.transportSummary})`,
      location: 'Hotel Uappala Forecourt',
      status: 'Confirmed',
    });

    if (s.skiFitDate && s.skiFitTime) {
      events.push({
        id: `ev-fit-${s.bookingRef}`,
        bookingRef: s.bookingRef,
        date: s.skiFitDate,
        startTime: s.skiFitTime,
        endTime: addMinutesStr(s.skiFitTime, 45),
        category: 'Logistics',
        title: `Ski & Boot Fit (${s.pax.skiHire} pax)`,
        location: 'Rental 7 / Hotel Ski Locker Room',
        status: 'Confirmed',
      });
    }

    if (s.skiReturnDate && s.skiReturnTime) {
      events.push({
        id: `ev-ret-${s.bookingRef}`,
        bookingRef: s.bookingRef,
        date: s.skiReturnDate,
        startTime: s.skiReturnTime,
        endTime: addMinutesStr(s.skiReturnTime, 45),
        category: 'Logistics',
        title: `Ski & Boot Return (${s.pax.skiHire} pax)`,
        location: 'Rental 7 / Hotel Ski Locker Room',
        status: 'Confirmed',
      });
    }

    for (const date of RESORT_DATES) {
      const dayMeals = meals[s.bookingRef]?.[date];
      if (!dayMeals) continue;
      (['breakfast', 'lunch', 'dinner'] as MealType[]).forEach((mealType) => {
        const cell = dayMeals[mealType];
        if (!cell || cell.state === 'not_included') return;
        const cap = mealType.charAt(0).toUpperCase() + mealType.slice(1);
        const title =
          cell.state === 'standard'
            ? cap
            : cell.label || `${cap} (${cell.state.replace('_', ' ')})`;
        events.push({
          id: `ev-meal-${s.bookingRef}-${date}-${mealType}`,
          bookingRef: s.bookingRef,
          date,
          startTime:
            cell.time ||
            (mealType === 'breakfast' ? '07:45' : mealType === 'lunch' ? '12:30' : '19:00'),
          category: 'Meal',
          title,
          location: cell.state === 'eating_out' ? 'External Restaurant' : 'Hotel Uappala Restaurant',
          status: 'Confirmed',
          mealType,
        });
      });
    }
  }

  for (const sk of skiSessions) {
    if (!sk.isAwayDay && sk.afternoonStart && sk.afternoonEnd) {
      events.push({
        id: `ev-ski-${sk.id}-am`,
        bookingRef: sk.bookingRef,
        date: sk.date,
        startTime: sk.morningStart,
        endTime: sk.morningEnd,
        category: 'Ski',
        title: `Morning Ski Lessons (${sk.instructors} instr.)`,
        location: sk.meetingPoint,
        status: sk.status,
      });
      events.push({
        id: `ev-ski-${sk.id}-pm`,
        bookingRef: sk.bookingRef,
        date: sk.date,
        startTime: sk.afternoonStart,
        endTime: sk.afternoonEnd,
        category: 'Ski',
        title: `Afternoon Ski Lessons (${sk.instructors} instr.)`,
        location: sk.meetingPoint,
        status: sk.status,
      });
    } else {
      events.push({
        id: `ev-ski-${sk.id}`,
        bookingRef: sk.bookingRef,
        date: sk.date,
        startTime: sk.morningStart,
        endTime: sk.morningEnd,
        category: 'Ski',
        title: sk.isAwayDay
          ? `Away Ski Day: ${sk.awayDestination} (${sk.instructors} instr.)`
          : sk.morningStart >= '12:00'
          ? `Afternoon Ski Lessons (${sk.instructors} instr.)`
          : `Morning Ski Lessons (${sk.instructors} instr.)`,
        location: sk.meetingPoint,
        status: sk.status,
      });
    }
  }

  for (const tr of transfers.filter((t) => t.direction === 'Excursion')) {
    events.push({
      id: `ev-tr-${tr.id}`,
      bookingRef: tr.bookingRef,
      date: tr.date,
      startTime: tr.pickupTime,
      category: 'Travel',
      title: `Excursion Coach: ${tr.route}`,
      location: tr.operator,
      status: tr.status,
    });
  }

  for (const act of activities) {
    events.push({
      id: `ev-act-${act.id}`,
      bookingRef: act.bookingRef,
      date: act.date,
      startTime: act.startTime,
      endTime: act.endTime,
      category: 'Activity',
      title: act.title,
      location: act.venue,
      status: act.status,
      cohort: act.cohort,
      notes: act.notes,
    });
  }

  return events;
}

function addMinutesStr(hhmm: string, mins: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = h * 60 + m + mins;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function createSeedOpsState(): OpsState {
  const reps = buildInitialReps();
  const schools = buildInitialSchools();
  const meals = buildInitialMeals(schools);
  const activities = buildInitialActivities();
  const spaceBookings = buildInitialSpaceBookings();
  const transfers = buildInitialTransfers(schools);
  const skiSessions = buildInitialSkiSessions(schools);
  const skiGroups = buildInitialSkiGroups(schools);
  const skiNumberAssignments = buildInitialSkiNumberAssignments(schools);
  const skiGroupStudents = buildInitialSkiGroupStudents(schools, skiGroups, skiNumberAssignments);
  const damageLogs = buildInitialDamageLogs(skiNumberAssignments);
  const repDutyBlocks = buildInitialRepDutyBlocks(reps, schools);
  const events = buildInitialEvents(schools, meals, activities, skiSessions, transfers);

  return {
    schools,
    meals,
    events,
    activities,
    spaceBookings,
    transfers,
    skiSessions,
    skiGroups,
    skiGroupStudents,
    skiNumberAssignments,
    damageLogs,
    reps,
    repDutyBlocks,
    flaggedClashes: [],
    travisAppliedIds: [],
  };
}
