export type UserRole =
  | 'resort_manager'
  | 'ski_rep'
  | 'party_leader'
  | 'ski_school';

export type NavTab =
  | 'home'
  | 'my_school'
  | 'accommodation'
  | 'ski_school'
  | 'ski_shop'
  | 'evening_entertainment'
  | 'travel'
  | 'rep_management';

export type AccommodationSubTab =
  | 'rooming'
  | 'meals'
  | 'arrivals_departures';

export type SkiSchoolSubTab = 'lessons' | 'roster' | 'lift_passes';
export type SkiShopSubTab = 'fits_returns' | 'ski_numbers' | 'damage_log';
export type EveningSubTab = 'timetable' | 'spaces' | 'venues_comms';
export type TravelSubTab = 'uk_to_resort' | 'resort_to_uk' | 'excursions' | 'rep_travel';
export type RepSubTab = 'timetabling' | 'roster';

export type EventCategory =
  | 'Travel'
  | 'Logistics'
  | 'Meal'
  | 'Ski'
  | 'Activity';

export type ConfirmationStatus = 'Confirmed' | 'TBC';

export type TransportMode = 'Air' | 'Coach';

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type MealStateType =
  | 'standard'
  | 'late_buffet'
  | 'packed'
  | 'eating_out'
  | 'not_included';

export interface MealCell {
  state: MealStateType;
  time?: string; // HH:MM
  label?: string; // e.g., "Cold Buffet 23:00", "Packed Lunch", "Pizza Night (Igloo Sky Bar)"
  notes?: string;
}

export interface DietaryAlert {
  id: string;
  count: number;
  description: string;
  severity: 'severe' | 'moderate';
  separatePrep: boolean;
}

export interface PaxCounts {
  master: number; // Accommodation / Master PAX
  pupils: number;
  adults: number;
  reps: number;
  skiHire: number; // May intentionally diverge (e.g. Gosfield 45) to trigger clash alert
  mealCount: number; // May intentionally diverge (e.g. Gosfield 47) to trigger clash alert
}

export interface RoomingPlan {
  boysRooms: number;
  girlsRooms: number;
  maleStaffRooms: number;
  femaleStaffRooms: number;
  totalRooms: number;
  bedBreakdown: string;
  driverAccommodation?: string;
}

export interface LiftPassRecord {
  supplier: string;
  passType: string;
  validFrom: string;
  validTo: string;
  photoRequired: boolean;
  lostPassNote: string;
}

export interface KitInventory {
  skiPackages: number;
  skisOnly: number;
  bootsOnly: number;
  snowboards: number;
  helmets: number;
}

export interface SchoolGroup {
  bookingRef: string;
  name: string;
  shortName: string;
  arrivalDate: string; // YYYY-MM-DD
  departureDate: string; // YYYY-MM-DD
  arrivalTime: string; // HH:MM at Hotel Uappala
  departureTime: string; // HH:MM hotel coach departure
  firstIncludedMeal: string;
  lastIncludedMeal: string;
  damageDepositPolicy: string;
  touristTaxPolicy: string;
  skiFitDate: string; // YYYY-MM-DD or '' if no ski hire
  skiFitTime: string; // HH:MM or ''
  skiReturnDate: string; // YYYY-MM-DD or ''
  skiReturnTime: string; // HH:MM or ''
  transportMode: TransportMode;
  transportSummary: string;
  flightRefs?: string[];
  baggageSummary?: string;
  coachOperatorIn?: string;
  coachOperatorOut?: string;
  driversOffSite?: string;
  pax: PaxCounts;
  rooming: RoomingPlan;
  isNonSchoolGroup?: boolean;
  boardBasis: string;
  assignedRep: string;
  repPhone: string;
  partyLeaderName: string;
  partyLeaderPhone: string;
  skiPlanSummary: string;
  instructorCount: number;
  skiInstructorCount: number;
  snowboardInstructorCount: number;
  liftPass: LiftPassRecord;
  kitInventory: KitInventory;
  specialFlags: string[];
  exclusiveSpace?: 'Kids Club Room';
  dietaryAlerts: DietaryAlert[];
  notes?: string;
}

export interface ItineraryEvent {
  id: string;
  bookingRef: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime?: string; // HH:MM
  category: EventCategory;
  title: string;
  location: string;
  status: ConfirmationStatus;
  cohort?: 'ALL' | 'GRP 1' | 'GRP 2';
  mealType?: MealType;
  notes?: string;
}

export interface EveningActivity {
  id: string;
  bookingRef: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime?: string; // HH:MM
  title: string;
  venue: string;
  venueAddress: string;
  venuePhone: string;
  cohort: 'ALL' | 'GRP 1' | 'GRP 2';
  paxOverride?: number;
  prePaid: boolean;
  status: ConfirmationStatus;
  isExternalDinner?: boolean; // e.g., Pizza Night
  sharedBookingGroup?: string; // e.g., "MON_21_CINEMA"
  mandatoryKit?: string[];
  avPrizeInfo?: string;
  notes?: string;
}

export interface SpaceBooking {
  id: string;
  space: 'Theatre Area' | 'Kids Club Room' | 'Luggage Storage Room';
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  bookingRef: string;
  title: string;
  status: ConfirmationStatus;
}

export interface TransferRecord {
  id: string;
  bookingRef: string;
  direction: 'Inbound' | 'Outbound' | 'Excursion';
  date: string; // YYYY-MM-DD
  pickupTime: string; // HH:MM
  flightTime?: string;
  flightCode?: string;
  flightRefs?: string[];
  ferryRef?: string;
  route: string;
  operator: string;
  vehicleSize: string;
  driverName: string;
  driverPhone: string;
  bagsSummary: string;
  airportWalkInstructions?: string;
  travisOverrideNote?: string;
  status: ConfirmationStatus;
}

export interface SkiSession {
  id: string;
  bookingRef: string;
  date: string; // YYYY-MM-DD
  morningStart: string;
  morningEnd: string;
  afternoonStart?: string;
  afternoonEnd?: string;
  meetingPoint: string;
  instructors: number;
  studentCount: number;
  isAwayDay?: boolean;
  awayDestination?: string;
  awayCoachTime?: string;
  hasTorchlight?: boolean;
  status: ConfirmationStatus;
}

export type LessonAbilityCode = 'A' | 'B' | 'C' | 'D';
export type SkiAbilityCode = LessonAbilityCode | 'X';

export interface SkiGroupCard {
  id: string;
  bookingRef: string;
  groupLabel: string;
  discipline: 'Ski' | 'Snowboard';
  abilityLevel: string; // Canonical PDF label e.g. "A - Absolute Beginner"
  studentCount: number;
  instructorName: string;
  instructorPhone: string;
  lollipopNumber: string;
}

export interface SkiGroupStudent {
  id: string;
  bookingRef: string;
  groupId: string;
  studentName: string;
  abilityCode: LessonAbilityCode;
}

export interface SkiNumberAssignment {
  id: string;
  bookingRef: string;
  skiNumber: string; // Sequential 3-digit number (shared by skis & boots; poles/helmets unnumbered)
  studentName: string;
}

export interface DamagePhoto {
  id: string;
  dataUrl: string;
  capturedAt: string;
}

export interface DamageLogEntry {
  id: string;
  bookingRef: string;
  skiNumber: string; // 3-digit ski/boot number, e.g. '104'
  studentName: string;
  photos: DamagePhoto[];
  loggedBy: string;
  timestamp: string;
}

export type RepDutySlot =
  | '06:45 Ski Moving'
  | 'Breakfast'
  | 'Lunch'
  | 'Early Evening 16:20–17:30'
  | 'Dinner'
  | 'Late Evening 18:30–20:30'
  | 'Support / Notes';

export const REP_DUTY_SLOTS: RepDutySlot[] = [
  '06:45 Ski Moving',
  'Breakfast',
  'Lunch',
  'Early Evening 16:20–17:30',
  'Dinner',
  'Late Evening 18:30–20:30',
  'Support / Notes',
];

export interface RepMember {
  id: string;
  name: string;
  phone: string;
  roleTitle: string;
  arrivalDate: string;
  departureDate: string;
  hotelRoom: string;
  rotationNote: string;
  stationTransferIn: string;
  stationTransferOut: string;
}

export interface RepDutyBlock {
  id: string;
  repId: string;
  date: string;
  slot: RepDutySlot;
  assignment: string;
  bookingRef?: string;
}

export interface FlaggedClashRequest {
  id: string;
  bookingRef: string;
  date: string;
  mealType: MealType;
  submittedBy: string;
  submittedAt: string;
  reason: string;
  resolved: boolean;
}

export type ClashAlertType =
  | 'tight_ski_fit'
  | 'meal_activity_clash'
  | 'dining_congestion'
  | 'shop_congestion'
  | 'pax_mismatch'
  | 'packed_meal_reminder'
  | 'space_conflict'
  | 'rep_coverage_gap';

export interface ClashAlert {
  id: string;
  type: ClashAlertType;
  severity: 'urgent' | 'warning' | 'info';
  title: string;
  detail: string;
  date?: string;
  bookingRef?: string;
  targetTab: NavTab;
  targetSubTab?: string;
  actionLabel?: string;
  reconcileRef?: string;
}

export interface OpsState {
  schools: SchoolGroup[];
  meals: Record<string, Record<string, Record<MealType, MealCell>>>; // meals[bookingRef][date][mealType]
  events: ItineraryEvent[];
  activities: EveningActivity[];
  spaceBookings: SpaceBooking[];
  transfers: TransferRecord[];
  skiSessions: SkiSession[];
  skiGroups: SkiGroupCard[];
  skiGroupStudents: SkiGroupStudent[];
  skiNumberAssignments: SkiNumberAssignment[];
  damageLogs: DamageLogEntry[];
  reps: RepMember[];
  repDutyBlocks: RepDutyBlock[];
  flaggedClashes: FlaggedClashRequest[];
  travisAppliedIds: string[];
}

export const RESORT_DATES: string[] = [
  '2026-12-12',
  '2026-12-13',
  '2026-12-14',
  '2026-12-15',
  '2026-12-16',
  '2026-12-17',
  '2026-12-18',
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
];

export const DEFAULT_SELECTED_DATE = '2026-12-18';
export const PARTY_LEADER_SCHOOL_REF = 'S09514';
export const DEFAULT_SKI_REP_SCHOOL_REF = 'S09514';
export const DEFAULT_SKI_REP_NAME = 'Maisie Walker';
export const DEFAULT_SKI_REP_ID = 'rep-maisie';
