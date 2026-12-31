import { useState } from 'react';
import { BrandHeader } from './components/BrandHeader';
import { HomeView } from './components/HomeView';
import { SchoolMasterProfile } from './components/SchoolMasterProfile';
import { AccommodationHubView } from './components/AccommodationHubView';
import { SkiSchoolHubView } from './components/SkiSchoolHubView';
import { SkiShopHubView } from './components/SkiShopHubView';
import { EveningEntertainmentHubView } from './components/EveningEntertainmentHubView';
import { TravelHubView } from './components/TravelHubView';
import { RepManagementHubView } from './components/RepManagementHubView';
import { TimetablePdfModal } from './components/TimetablePdfModal';
import { TravisImportModal } from './components/TravisImportModal';
import { SettingsModal } from './components/SettingsModal';
import { useOpsStore } from './hooks/useOpsStore';
import {
  AccommodationSubTab,
  DEFAULT_SELECTED_DATE,
  DEFAULT_SKI_REP_SCHOOL_REF,
  EveningSubTab,
  NavTab,
  PARTY_LEADER_SCHOOL_REF,
  RepSubTab,
  SkiSchoolSubTab,
  SkiShopSubTab,
  TravelSubTab,
  UserRole,
} from './types/ops';

export default function App() {
  const store = useOpsStore();
  // Default role set to Ski Rep as requested
  const [role, setRole] = useState<UserRole>('ski_rep');
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [subTabHint, setSubTabHint] = useState<{ tab: NavTab; subTab?: string; nonce: number }>({
    tab: 'home',
    nonce: 0,
  });
  const [selectedDate, setSelectedDate] = useState<string>(DEFAULT_SELECTED_DATE);
  const [selectedSchoolRef, setSelectedSchoolRef] = useState<string | null>(
    DEFAULT_SKI_REP_SCHOOL_REF
  );
  const [skiRepSchoolRef, setSkiRepSchoolRef] = useState<string>(DEFAULT_SKI_REP_SCHOOL_REF);

  const [pdfBookingRefs, setPdfBookingRefs] = useState<string[] | null>(null);
  const [showTravisModal, setShowTravisModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setShowTravisModal(false);
    if (nextRole === 'party_leader') {
      setActiveTab('home');
      setSelectedSchoolRef(PARTY_LEADER_SCHOOL_REF);
    } else if (nextRole === 'ski_school') {
      setActiveTab('ski_school');
      setSelectedSchoolRef(null);
    } else if (nextRole === 'ski_rep') {
      setActiveTab('home');
      setSkiRepSchoolRef(DEFAULT_SKI_REP_SCHOOL_REF);
      setSelectedSchoolRef(DEFAULT_SKI_REP_SCHOOL_REF);
    } else {
      setActiveTab('home');
      setSelectedSchoolRef(null);
    }
  };

  const handleTabChange = (tab: NavTab) => {
    if (role === 'ski_school') {
      setActiveTab('ski_school');
      return;
    }
    if (
      role === 'party_leader' &&
      (tab === 'ski_shop' || tab === 'rep_management' || tab === 'my_school')
    ) {
      setActiveTab('home');
      return;
    }
    if (role === 'ski_rep' && tab === 'rep_management') {
      setActiveTab('home');
      return;
    }
    if (role === 'resort_manager' && tab === 'my_school') {
      setActiveTab('home');
      return;
    }
    setActiveTab(tab);
    if (role === 'resort_manager' && tab === 'home') {
      setSelectedSchoolRef(null);
    }
  };

  const handleJumpToSchool = (bookingRef: string) => {
    if (role === 'ski_school') return;
    if (role === 'party_leader') {
      setActiveTab('home');
      setSelectedSchoolRef(PARTY_LEADER_SCHOOL_REF);
      return;
    }
    if (role === 'ski_rep') {
      setSkiRepSchoolRef(bookingRef);
      setSelectedSchoolRef(bookingRef);
      setActiveTab('my_school');
      return;
    }
    setSelectedSchoolRef(bookingRef);
    setActiveTab('home');
  };

  const handleJumpToHub = (tab: NavTab, subTab?: string, date?: string) => {
    if (date) setSelectedDate(date);
    setActiveTab(tab);
    setSubTabHint((prev) => ({ tab, subTab, nonce: prev.nonce + 1 }));
    if (tab !== 'home' && tab !== 'my_school') {
      setSelectedSchoolRef(null);
    }
  };

  const handleChangeSkiRepSchool = (bookingRef: string) => {
    setSkiRepSchoolRef(bookingRef);
    setSelectedSchoolRef(bookingRef);
  };

  const scopedRef =
    role === 'party_leader'
      ? PARTY_LEADER_SCHOOL_REF
      : role === 'ski_rep'
      ? skiRepSchoolRef
      : undefined;

  const activeRepSchool =
    store.state.schools.find((s) => s.bookingRef === skiRepSchoolRef) ||
    store.state.schools[0];

  const openFlagsCount = store.state.flaggedClashes.filter((f) => !f.resolved).length;
  const isRepHubHome = role === 'ski_rep' && activeTab === 'home';

  return (
    <div
      className={`${
        isRepHubHome ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#F7FAFA] text-[#343739]`}
    >
      <BrandHeader
        role={role}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        activeRepSchool={activeRepSchool}
        onOpenTravisImport={() => setShowTravisModal(true)}
        onOpenBatchPdf={() =>
          setPdfBookingRefs(store.state.schools.map((s) => s.bookingRef))
        }
        onOpenSettings={() => setShowSettingsModal(true)}
        openFlagsCount={openFlagsCount}
      />

      <main
        className={
          isRepHubHome
            ? 'no-print flex-1 min-h-0 flex flex-col max-w-[1440px] w-full mx-auto px-3 sm:px-5 pt-2.5 sm:pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 overflow-hidden'
            : 'no-print flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 py-4 sm:py-6 pb-20 xl:pb-8'
        }
      >
        {activeTab === 'home' && role !== 'ski_school' && (
          <HomeView
            state={store.state}
            role={role}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            selectedSchoolRef={selectedSchoolRef}
            onSelectSchool={setSelectedSchoolRef}
            skiRepSchoolRef={skiRepSchoolRef}
            onChangeSkiRepSchool={handleChangeSkiRepSchool}
            onOpenTimetablePdf={(ref) => setPdfBookingRefs([ref])}
            onJumpToHub={handleJumpToHub}
            onReconcilePax={store.reconcilePax}
          />
        )}

        {activeTab === 'my_school' && role === 'ski_rep' && activeRepSchool && (
          <SchoolMasterProfile
            state={store.state}
            school={activeRepSchool}
            role={role}
            onOpenTimetablePdf={(ref) => setPdfBookingRefs([ref])}
          />
        )}

        {activeTab === 'accommodation' && role !== 'ski_school' && (
          <AccommodationHubView
            key={`acc-${subTabHint.tab === 'accommodation' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'accommodation'
                ? (subTabHint.subTab as AccommodationSubTab | undefined)
                : 'rooming'
            }
            scopedSchoolRef={scopedRef}
            onUpdateMealCell={store.updateMealCell}
            onSubmitMealClashFlag={store.submitMealClashFlag}
            onUpdateArrivalDeparture={store.updateSchoolArrivalDeparture}
            onJumpToSchool={handleJumpToSchool}
          />
        )}

        {activeTab === 'ski_school' && (
          <SkiSchoolHubView
            key={`ski-${subTabHint.tab === 'ski_school' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'ski_school'
                ? (subTabHint.subTab as SkiSchoolSubTab | undefined)
                : 'lessons'
            }
            scopedSchoolRef={scopedRef}
            onUpdateSkiGroup={store.updateSkiGroup}
            onReallocateSkiStudent={store.reallocateSkiStudent}
            onReallocateSkiStudents={store.reallocateSkiStudents}
          />
        )}

        {activeTab === 'ski_shop' && (role === 'resort_manager' || role === 'ski_rep') && (
          <SkiShopHubView
            key={`shop-${subTabHint.tab === 'ski_shop' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'ski_shop'
                ? (subTabHint.subTab as SkiShopSubTab | undefined)
                : role === 'ski_rep'
                ? 'ski_numbers'
                : 'fits_returns'
            }
            scopedSchoolRef={scopedRef}
            onAddDamageLogEntry={store.addDamageLogEntry}
            onAddPhotosToDamageLog={store.addPhotosToDamageLog}
            onRemoveDamageLogPhoto={store.removeDamageLogPhoto}
            onJumpToSchool={handleJumpToSchool}
          />
        )}

        {activeTab === 'evening_entertainment' && role !== 'ski_school' && (
          <EveningEntertainmentHubView
            key={`eve-${subTabHint.tab === 'evening_entertainment' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'evening_entertainment'
                ? (subTabHint.subTab as EveningSubTab | undefined)
                : 'timetable'
            }
            scopedSchoolRef={scopedRef}
            onAddActivity={store.addActivity}
            onAddSpaceBooking={store.addSpaceBooking}
            onUpdateSpaceBooking={store.updateSpaceBooking}
            onDeleteSpaceBooking={store.deleteSpaceBooking}
            onJumpToSchool={handleJumpToSchool}
          />
        )}

        {activeTab === 'travel' && role !== 'ski_school' && (
          <TravelHubView
            key={`trv-${subTabHint.tab === 'travel' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'travel'
                ? (subTabHint.subTab as TravelSubTab | undefined)
                : 'uk_to_resort'
            }
            scopedSchoolRef={scopedRef}
            onJumpToSchool={handleJumpToSchool}
          />
        )}

        {activeTab === 'rep_management' && role === 'resort_manager' && (
          <RepManagementHubView
            key={`rep-${subTabHint.tab === 'rep_management' ? subTabHint.nonce : 0}`}
            state={store.state}
            role={role}
            initialSubTab={
              subTabHint.tab === 'rep_management'
                ? (subTabHint.subTab as RepSubTab | undefined)
                : 'timetabling'
            }
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onReassignSchoolRep={store.reassignSchoolRep}
            onUpdateRepDutyBlock={store.updateRepDutyBlock}
            onJumpToSchool={handleJumpToSchool}
          />
        )}
      </main>

      <footer className="no-print hidden xl:block border-t border-[#DCEBEF] bg-white">
        <div className="max-w-[1440px] mx-auto px-5 py-3 flex items-center justify-between text-xs text-[#54595F]">
          <span>
            Select School Travel · Hotel Uappala Sestriere Resort Ops (December 2026)
          </span>
          <span className="font-ui text-[11px]">
            Employee Owned · Six-Hub Operations Platform
          </span>
        </div>
      </footer>

      {pdfBookingRefs && (
        <TimetablePdfModal
          state={store.state}
          bookingRefs={pdfBookingRefs}
          onClose={() => setPdfBookingRefs(null)}
        />
      )}

      {showTravisModal && role === 'resort_manager' && (
        <TravisImportModal
          appliedIds={store.state.travisAppliedIds}
          onApplyDiffs={store.applyTravisDiffs}
          onClose={() => setShowTravisModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          role={role}
          onRoleChange={handleRoleChange}
          schools={store.state.schools}
          skiRepSchoolRef={skiRepSchoolRef}
          onChangeSkiRepSchool={handleChangeSkiRepSchool}
          flaggedClashes={store.state.flaggedClashes}
          onResolveFlag={store.resolveFlaggedClash}
          onResetDemoData={store.resetDemoData}
          onOpenTravisImport={() => setShowTravisModal(true)}
          onOpenBatchPdf={() =>
            setPdfBookingRefs(store.state.schools.map((s) => s.bookingRef))
          }
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}
