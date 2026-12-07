import React, { useState, useRef } from 'react';
import { useClassroom } from './hooks/useClassroom';
import { HeaderBanner } from './components/layout/HeaderBanner';
import { ControlsBar } from './components/layout/ControlsBar';
import { StudentGrid } from './features/students/components/StudentGrid';
import { PodiumTop3Banner } from './features/leaderboard/components/PodiumTop3Banner';
import { ToastContainer } from './components/common/ToastContainer';
import { UndoNotificationBanner } from './components/common/UndoNotificationBanner';
import { ClassManagerModal } from './features/classroom/components/ClassManagerModal';
import { ClassPenaltyModal } from './features/classroom/components/ClassPenaltyModal';
import { GameshowLuckyWheelModal } from './features/lucky-wheel/components/GameshowLuckyWheelModal';
import { LeaderboardModal } from './features/leaderboard/components/LeaderboardModal';
import { SpotlightCeremonyModal } from './features/leaderboard/components/SpotlightCeremonyModal';
import { ImportModal } from './features/import-export/components/ImportModal';
import { ImportScoreModal } from './features/import-export/components/ImportScoreModal';
import { AddStudentModal } from './features/students/components/AddStudentModal';
import { ScoreModal } from './features/students/components/ScoreModal';
import { FindStudentByCodeModal } from './features/students/components/FindStudentByCodeModal';
import { TT22AssessmentModal } from './features/students/components/TT22AssessmentModal';
import { ResetHonorModal } from './features/classroom/components/ResetHonorModal';
import { SupabaseConfigModal } from './features/supabase-sync/components/SupabaseConfigModal';
import { exportScoreFileExcel, exportNotPassedExcel } from './features/import-export/utils/csvExporter';
import { FileSpreadsheet } from 'lucide-react';
import { Student } from './types';

export const App: React.FC = () => {
  const {
    classes,
    currentClassId,
    currentClass,
    students,
    currentFilter,
    setCurrentFilter,
    searchQuery,
    setSearchQuery,
    toasts,
    showToast,
    resetHonorData,
    isResetHonorModalOpen,
    setIsResetHonorModalOpen,
    undoRecord,
    undoLastAction,
    dismissUndo,
    animationsEnabled,
    toggleAnimations,
    syncStatus,
    switchClass,
    addNewClass,
    editClass,
    deleteClass,
    resetClassPoints,
    resetStudentScore,
    toggleAttendance,
    updateScore,
    updateStudentStats,
    markAllPresent,
    setAllDefault2Points,
    addAllClassBonus,
    deductAllClassPenalty,
    addStudent,
    deleteStudent,
    importStudents,
    importScores,
    manualSync,
  } = useClassroom();

  // Modal Visibility States
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isClassPenaltyModalOpen, setIsClassPenaltyModalOpen] = useState(false);
  const [isGameshowWheelOpen, setIsGameshowWheelOpen] = useState(false);
  const [wheelInitialOnlyNotPassed, setWheelInitialOnlyNotPassed] = useState(false);
  const [isLeaderboardModalOpen, setIsLeaderboardModalOpen] = useState(false);
  const [isSpotlightModalOpen, setIsSpotlightModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImportScoreModalOpen, setIsImportScoreModalOpen] = useState(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [isFindCodeModalOpen, setIsFindCodeModalOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isTT22ModalOpen, setIsTT22ModalOpen] = useState(false);
  const [selectedStudentForTT22, setSelectedStudentForTT22] = useState<string | null>(null);

  const handleOpenTT22Modal = (studentId?: string) => {
    setSelectedStudentForTT22(studentId || null);
    setIsTT22ModalOpen(true);
  };

  const [scoreModalData, setScoreModalData] = useState<{
    student: Student | null;
    mode: 'plus' | 'minus';
  }>({ student: null, mode: 'plus' });

  const handleOpenScoreModal = (student: Student, mode: 'plus' | 'minus') => {
    setScoreModalData({ student, mode });
  };

  const handleCloseScoreModal = () => {
    setScoreModalData({ student: null, mode: 'plus' });
  };

  const handleEditClassInfo = () => {
    const newName = prompt('Nhập tên lớp mới:', currentClass.name);
    if (newName && newName.trim()) {
      const newSubject = prompt('Nhập tên môn học:', currentClass.subject || 'Tin học');
      editClass(currentClassId, newName.trim(), newSubject?.trim() || 'Tin học');
    }
  };

  const handleExportScoreFile = () => {
    exportScoreFileExcel(students, currentClass.name);
    showToast(`Đã xuất file Excel (.xlsx) bảng điểm 3 cột lớp ${currentClass.name} thành công! 📥`, 'success');
  };

  const handleExportNotPassedExcel = () => {
    const exportedCount = exportNotPassedExcel(students, currentClass.name);
    if (exportedCount > 0) {
      showToast(`Đã xuất file Excel (.xlsx) danh sách ${exportedCount} học sinh Chưa Đạt (<10đ) lớp ${currentClass.name}! 📥`, 'success');
    } else {
      showToast('Lớp hiện không có học sinh nào Chưa Đạt (<10đ) để xuất Excel! 🎉', 'info');
    }
  };

  const studentGridSectionRef = useRef<HTMLDivElement | null>(null);
  const under10Count = students.filter((s) => (s.points || 0) < 10).length;

  const handleToggleNotPassedFilter = () => {
    if (currentFilter === 'not_passed') {
      setCurrentFilter('all');
      showToast('Đã hiển thị lại toàn bộ danh sách lớp! 👥', 'info');
    } else {
      setCurrentFilter('not_passed');
      showToast(
        under10Count > 0
          ? `⚠️ Đang lọc ${under10Count} học sinh Chưa Đạt (<10đ) để Thầy/Cô theo dõi!`
          : '🎉 Tuyệt vời! Lớp hiện không có học sinh nào Chưa Đạt (<10đ).',
        under10Count > 0 ? 'info' : 'success'
      );
      setTimeout(() => {
        studentGridSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };


  return (
    <div className="max-w-7xl mx-auto px-4 py-5 md:py-6">
      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} />

      {/* Floating Undo Notification Banner */}
      <UndoNotificationBanner
        undoData={undoRecord}
        onUndo={undoLastAction}
        onDismiss={dismissUndo}
        durationMs={7000}
      />

      {/* Header with Mascot Hero Banner */}
      <HeaderBanner
        classes={classes}
        currentClassId={currentClassId}
        currentClass={currentClass}
        students={students}
        syncStatus={syncStatus}
        currentFilter={currentFilter}
        minWheelPoints={20}
        animationsEnabled={animationsEnabled}
        onToggleAnimations={toggleAnimations}
        onSelectClass={(id) => switchClass(id, false)}
        onOpenClassModal={() => setIsClassModalOpen(true)}
        onEditClassInfo={handleEditClassInfo}
        onOpenGameshowWheelModal={(onlyNotPassed = false) => {
          setWheelInitialOnlyNotPassed(onlyNotPassed);
          setIsGameshowWheelOpen(true);
        }}
        onOpenLeaderboardModal={() => {
          setCurrentFilter('top');
          setIsLeaderboardModalOpen(true);
        }}
        onToggleNotPassedFilter={handleToggleNotPassedFilter}
        onOpenSpotlightModal={() => setIsSpotlightModalOpen(true)}
        onOpenFindCodeModal={() => setIsFindCodeModalOpen(true)}
        onOpenImportScoreModal={() => setIsImportScoreModalOpen(true)}
        onMarkAllPresent={markAllPresent}
        onAddAllClassBonus={() => addAllClassBonus(2, 'Thưởng cả lớp')}
        onDeductAllClassPenalty={() => deductAllClassPenalty(2, 'Nhắc nhở cả lớp')}
        onOpenClassPenaltyModal={() => setIsClassPenaltyModalOpen(true)}
        onResetClassPoints={() => resetClassPoints(currentClassId)}
        onExportScoreFile={handleExportScoreFile}
        onManualSync={manualSync}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        onShowToast={showToast}
      />

      {/* Controls & Filter Bar */}
      <div ref={studentGridSectionRef}>
        <ControlsBar
          currentFilter={currentFilter}
          searchQuery={searchQuery}
          minWheelPoints={20}
          onSetFilter={setCurrentFilter}
          onSearchChange={setSearchQuery}
          onOpenImportModal={() => setIsImportModalOpen(true)}
          onOpenAddModal={() => setIsAddStudentModalOpen(true)}
          onOpenFindCodeModal={() => setIsFindCodeModalOpen(true)}
          onOpenTT22Modal={() => handleOpenTT22Modal()}
        />
      </div>

      {/* Active Filter Banner for Not Passed (<10đ) */}
      {currentFilter === 'not_passed' && (
        <div className="mb-4 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs md:text-sm font-bold text-rose-900">
            <span className="text-base">⚠️</span>
            <span>
              Đang lọc danh sách <strong className="text-rose-700">Chưa Đạt (&lt;10đ)</strong>:{' '}
              <strong className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-black">
                {under10Count} em
              </strong>
              <span className="hidden sm:inline text-rose-700/80 font-semibold ml-1.5">
                (Xếp thứ tự điểm từ thấp đến cao để dễ kèm cặp)
              </span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {under10Count > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportNotPassedExcel}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs shadow-xs transition-transform active:scale-95 flex items-center gap-1.5"
                  title="Xuất file Excel (.xlsx) danh sách riêng nhóm học sinh Chưa Đạt (<10đ)"
                >
                  <FileSpreadsheet size={14} />
                  <span>Xuất Excel Chưa Đạt (&lt;10đ)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWheelInitialOnlyNotPassed(true);
                    setIsGameshowWheelOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-slate-950 font-black text-xs shadow-xs transition-transform active:scale-95 flex items-center gap-1"
                >
                  <span>🎡</span>
                  <span>Quay nhóm Chưa Đạt</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setCurrentFilter('all')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 font-bold text-xs transition-colors"
            >
              ✕ Xem tất cả lớp
            </button>
          </div>
        </div>
      )}

      {/* Podium Top 3 Banner (Visible when Top filter is active) */}
      {currentFilter === 'top' && students.length > 0 && (
        <PodiumTop3Banner
          students={students}
          onOpenLeaderboardModal={() => setIsLeaderboardModalOpen(true)}
          onOpenSpotlightModal={() => setIsSpotlightModalOpen(true)}
          onOpenTT22Modal={handleOpenTT22Modal}
          onShowToast={showToast}
        />
      )}

      {/* Student Cards Grid */}
      <StudentGrid
        students={students}
        currentFilter={currentFilter}
        searchQuery={searchQuery}
        minWheelPoints={20}
        animationsEnabled={animationsEnabled}
        onToggleAttendance={toggleAttendance}
        onOpenScoreModal={handleOpenScoreModal}
        onApplyScore={updateScore}
        onResetStudentScore={resetStudentScore}
        onDeleteStudent={deleteStudent}
        onOpenImportModal={() => setIsImportModalOpen(true)}
        onOpenAddModal={() => setIsAddStudentModalOpen(true)}
        onOpenTT22Modal={handleOpenTT22Modal}
        onShowToast={showToast}
      />

      {/* --- ALL MODALS --- */}
      <FindStudentByCodeModal
        isOpen={isFindCodeModalOpen}
        onClose={() => setIsFindCodeModalOpen(false)}
        students={students}
        className={currentClass.name}
        minWheelPoints={20}
        onToggleAttendance={toggleAttendance}
        onApplyScore={updateScore}
        onResetScore={resetStudentScore}
        onOpenDetailedScoreModal={handleOpenScoreModal}
        onLocateStudent={(studentId) => {
          setSearchQuery(studentId);
          showToast(`Đã lọc hiển thị học sinh mã ${studentId} 🔍`, 'info');
        }}
      />

      <ClassManagerModal
        isOpen={isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        classes={classes}
        currentClassId={currentClassId}
        onSwitchClass={switchClass}
        onAddNewClass={addNewClass}
        onEditClass={editClass}
        onDeleteClass={deleteClass}
        onResetPoints={resetClassPoints}
      />

      <ClassPenaltyModal
        isOpen={isClassPenaltyModalOpen}
        onClose={() => setIsClassPenaltyModalOpen(false)}
        students={students}
        className={currentClass.name}
        onDeductAllClassPenalty={deductAllClassPenalty}
      />

      <GameshowLuckyWheelModal
        isOpen={isGameshowWheelOpen}
        onClose={() => setIsGameshowWheelOpen(false)}
        students={students}
        className={currentClass.name}
        onApplyBonusScore={updateScore}
        initialOnlyNotPassed={wheelInitialOnlyNotPassed}
      />

      <LeaderboardModal
        isOpen={isLeaderboardModalOpen}
        onClose={() => setIsLeaderboardModalOpen(false)}
        students={students}
        className={currentClass.name}
        minWheelPoints={20}
        onOpenTT22Modal={handleOpenTT22Modal}
        onShowToast={showToast}
      />

      <TT22AssessmentModal
        isOpen={isTT22ModalOpen}
        onClose={() => {
          setIsTT22ModalOpen(false);
          setSelectedStudentForTT22(null);
        }}
        students={students}
        className={currentClass.name}
        initialSelectedStudentId={selectedStudentForTT22}
        onShowToast={showToast}
        onUpdateStudentStats={updateStudentStats}
      />

      <SpotlightCeremonyModal
        isOpen={isSpotlightModalOpen}
        onClose={() => setIsSpotlightModalOpen(false)}
        students={students}
        className={currentClass.name}
        onApplyBonusScore={updateScore}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportStudents={importStudents}
      />

      <ImportScoreModal
        isOpen={isImportScoreModalOpen}
        onClose={() => setIsImportScoreModalOpen(false)}
        students={students}
        className={currentClass.name}
        onImportScores={importScores}
      />

      <AddStudentModal
        isOpen={isAddStudentModalOpen}
        onClose={() => setIsAddStudentModalOpen(false)}
        onAddStudent={addStudent}
      />

      <ScoreModal
        isOpen={!!scoreModalData.student}
        onClose={handleCloseScoreModal}
        student={scoreModalData.student}
        mode={scoreModalData.mode}
        onApplyScore={updateScore}
        onResetScore={resetStudentScore}
      />

      <ResetHonorModal
        isOpen={isResetHonorModalOpen}
        onClose={() => setIsResetHonorModalOpen(false)}
        data={resetHonorData}
        onShowToast={showToast}
      />

      <SupabaseConfigModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
        classes={classes}
        onReloadData={manualSync}
        onShowToast={showToast}
      />
    </div>
  );
};

