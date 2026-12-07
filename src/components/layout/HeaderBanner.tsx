import React from 'react';
import { ClassItem, FilterType, Student, SyncStatus } from '../../types';
import { ClassPicker } from '../../features/classroom/components/ClassPicker';
import { StatsGrid } from '../../features/classroom/components/StatsGrid';
import { SchoolBellButton } from '../../features/classroom/components/SchoolBellButton';
import { SilenceButton } from '../../features/classroom/components/SilenceButton';
import { SyncStatusBadge } from '../../features/supabase-sync/components/SyncStatusBadge';
import { getStudentAssessment } from '../../constants/classroomData';
import { Sparkles, Trophy, CheckCircle, Zap, MinusCircle, Download, FileSpreadsheet, Gauge, Crown, RotateCcw, AlertTriangle } from 'lucide-react';

interface HeaderBannerProps {
  classes: ClassItem[];
  currentClassId: string;
  currentClass: ClassItem;
  students: Student[];
  syncStatus: SyncStatus;
  currentFilter?: FilterType;
  minWheelPoints?: number;
  animationsEnabled?: boolean;
  onToggleAnimations?: () => void;
  onSelectClass: (id: string) => void;
  onOpenClassModal: () => void;
  onEditClassInfo: () => void;
  onOpenWheelModal?: () => void;
  onOpenGameshowWheelModal?: (onlyNotPassed?: boolean) => void;
  onOpenLeaderboardModal: () => void;
  onToggleNotPassedFilter?: () => void;
  onOpenSpotlightModal?: () => void;
  onOpenFindCodeModal?: () => void;
  onOpenImportScoreModal: () => void;
  onMarkAllPresent: () => void;
  onAddAllClassBonus: () => void;
  onDeductAllClassPenalty?: () => void;
  onOpenClassPenaltyModal?: () => void;
  onResetClassPoints?: () => void;
  onExportScoreFile: () => void;
  onManualSync: () => void;
  onOpenSupabaseModal: () => void;
  onShowToast: (msg: string, type?: 'success' | 'danger' | 'wheel' | 'rank' | 'info') => void;
}

export const HeaderBanner: React.FC<HeaderBannerProps> = ({
  classes,
  currentClassId,
  currentClass,
  students,
  syncStatus,
  currentFilter,
  minWheelPoints = 20,
  animationsEnabled = true,
  onToggleAnimations,
  onSelectClass,
  onOpenClassModal,
  onEditClassInfo,
  onOpenWheelModal,
  onOpenGameshowWheelModal,
  onOpenLeaderboardModal,
  onToggleNotPassedFilter,
  onOpenSpotlightModal,
  onOpenFindCodeModal,
  onOpenImportScoreModal,
  onMarkAllPresent,
  onAddAllClassBonus,
  onDeductAllClassPenalty,
  onOpenClassPenaltyModal,
  onResetClassPoints,
  onExportScoreFile,
  onManualSync,
  onOpenSupabaseModal,
  onShowToast,
}) => {

  const qualifiedCount = students.filter((s) => (s.points || 0) >= minWheelPoints).length;
  const under10Count = React.useMemo(() => {
    return students.filter((s) => (s.points || 0) < 10).length;
  }, [students]);
  const notPassedCount = React.useMemo(() => {
    return students.filter((s) => getStudentAssessment(s).level === 'not_passed').length;
  }, [students]);

  return (
    <header className="bg-gradient-to-r from-sky-600 via-sky-700 to-teal-700 text-white rounded-3xl p-5 md:p-6 shadow-xl mb-6 relative overflow-hidden border border-white/20">
      {/* Top Illustrated Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden mb-6 border border-white/30 shadow-lg">
        <img
          src="/banner-header.png"
          alt="Banner Sổ Tay Quản Lý Lớp Học"
          className="w-full h-auto block object-cover"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      </div>

      {/* Class Selector Bar & Header Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <ClassPicker
          classes={classes}
          currentClassId={currentClassId}
          currentClass={currentClass}
          onSelectClass={onSelectClass}
          onOpenClassModal={onOpenClassModal}
          onEditClassInfo={onEditClassInfo}
        />

        {/* Action Buttons Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Nút Chuông Vào Lớp */}
          <SchoolBellButton onShowToast={onShowToast} />

          {/* Nút Hiệu lệnh Trật tự */}
          <SilenceButton onShowToast={onShowToast} />

          {/* Nút Vòng quay may mắn Gameshow chuyên nghiệp */}
          {onOpenGameshowWheelModal && (
            <button
              type="button"
              onClick={() => onOpenGameshowWheelModal(false)}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500 hover:from-amber-200 hover:to-orange-400 text-slate-950 font-black text-xs md:text-sm border-2 border-white shadow-xl shadow-amber-500/40 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 animate-pulse"
              title="Mở Vòng quay may mắn Gameshow trực tiếp từ danh sách học sinh"
            >
              <span className="text-base">🎡</span>
              <span>Vòng quay may mắn</span>
              {notPassedCount > 0 && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenGameshowWheelModal(true);
                  }}
                  className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black shadow-xs transition-transform hover:scale-110 active:scale-95"
                  title={`Lớp đang có ${notPassedCount} học sinh Chưa đạt (< 10đ). Bấm vào đây để mở ngay vòng quay cho nhóm Chưa đạt!`}
                >
                  {notPassedCount} Chưa đạt
                </span>
              )}
            </button>
          )}

          {/* Leaderboard Button */}
          <button
            type="button"
            onClick={onOpenLeaderboardModal}
            className="px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-600 hover:from-amber-500 hover:to-yellow-700 text-white font-extrabold text-xs md:text-sm border border-white/40 shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
          >
            <Trophy size={16} />
            <span>Top điểm</span>
          </button>

          {/* Nút thống kê & lọc nhanh: Chưa Đạt (<10đ) */}
          {onToggleNotPassedFilter && (
            <button
              type="button"
              onClick={onToggleNotPassedFilter}
              className={`px-3.5 py-2 rounded-full font-extrabold text-xs md:text-sm border transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 ${
                currentFilter === 'not_passed'
                  ? 'bg-rose-600 text-white border-2 border-white ring-2 ring-rose-300 shadow-xl shadow-rose-600/40 scale-105'
                  : under10Count > 0
                  ? 'bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white border-white/40 shadow-lg shadow-rose-500/25'
                  : 'bg-emerald-500/30 hover:bg-emerald-500/40 text-emerald-100 border-emerald-300/40 shadow-sm'
              }`}
              title={
                currentFilter === 'not_passed'
                  ? 'Đang lọc học sinh Chưa Đạt (<10đ) — Bấm để hiển thị lại cả lớp'
                  : `Thống kê lớp có ${under10Count} học sinh Chưa Đạt (<10đ) — Bấm để lọc xem danh sách`
              }
            >
              <AlertTriangle size={15} className={under10Count > 0 ? 'text-yellow-200' : 'text-emerald-200'} />
              <span>Chưa Đạt (&lt;10đ)</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-black ${
                  currentFilter === 'not_passed'
                    ? 'bg-white text-rose-700'
                    : under10Count > 0
                    ? 'bg-slate-950/30 text-yellow-200'
                    : 'bg-white/20 text-white'
                }`}
              >
                {under10Count} em
              </span>
            </button>
          )}

          {/* Spotlight Ceremony Top 1 Button */}
          {onOpenSpotlightModal && (
            <button
              type="button"
              onClick={onOpenSpotlightModal}
              className="px-3.5 py-2 rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-400 hover:from-yellow-400 hover:to-amber-500 text-slate-950 font-black text-xs md:text-sm border-2 border-white shadow-xl shadow-amber-500/30 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 animate-pulse"
              title="Lễ vinh danh Quán Quân: Chiếu luồng sáng vàng Spotlight và nhạc trao giải"
            >
              <Crown size={16} className="text-amber-950 fill-amber-950" />
              <span>Vinh danh Top 1</span>
            </button>
          )}

          {/* Reset All to 2pts / Mark All Present Button */}
          <button
            type="button"
            onClick={() => {
              if (
                confirm(
                  `Thầy/Cô có muốn RESET TẤT CẢ học sinh lớp "${currentClass.name}" về 2 điểm ban đầu (và điểm danh CÓ MẶT) không?\n\n` +
                  `• Toàn bộ ${students.length} học sinh sẽ được điểm danh CÓ MẶT.\n` +
                  `• Điểm của tất cả học sinh sẽ được đặt lại về 2 điểm khởi đầu tiết học.`
                )
              ) {
                onMarkAllPresent();
              }
            }}
            className="px-3.5 py-2 rounded-full bg-emerald-500/80 hover:bg-emerald-600 text-white font-bold text-xs md:text-sm border border-white/30 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-sm"
            title="Điểm danh tất cả học sinh có mặt và reset về 2 điểm ban đầu"
          >
            <RotateCcw size={15} />
            <span>Reset tất cả về 2đ</span>
          </button>

          {/* Whole Class +2pts Button */}
          <button
            type="button"
            onClick={() => {
              if (confirm('Thầy/Cô có muốn cộng thêm +2 ĐIỂM THƯỞNG cho học sinh CÓ MẶT & ĐI MUỘN (học sinh vắng không được cộng) không?')) {
                onAddAllClassBonus();
              }
            }}
            className="px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs md:text-sm border border-white/40 shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
            title="Cộng thêm +2 điểm thưởng cho học sinh có mặt và muộn (học sinh vắng không được cộng)"
          >
            <Zap size={15} />
            <span>Cả lớp +2đ</span>
          </button>

          {/* Whole Class -1pt Button */}
          {(onOpenClassPenaltyModal || onDeductAllClassPenalty) && (
            <button
              type="button"
              onClick={() => {
                if (onOpenClassPenaltyModal) {
                  onOpenClassPenaltyModal();
                } else if (onDeductAllClassPenalty) {
                  if (confirm('Thầy/Cô có muốn TRỪ -1 ĐIỂM của học sinh CÓ MẶT & ĐI MUỘN (học sinh vắng không bị trừ) không?')) {
                    onDeductAllClassPenalty();
                  }
                }
              }}
              className="px-3.5 py-2 rounded-full bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white font-extrabold text-xs md:text-sm border border-white/40 shadow-lg shadow-rose-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
              title="Mở bảng chọn nhanh lý do trừ -1đ nhắc nhở cả lớp (Mất trật tự, chưa làm bài...)"
            >
              <MinusCircle size={15} />
              <span>Cả lớp -1đ</span>
            </button>
          )}

          {/* Whole Class Reset Button (Về 2đ) */}
          {onResetClassPoints && (
            <button
              type="button"
              onClick={() => {
                if (
                  confirm(
                    `Thầy/Cô có chắc chắn muốn đưa ĐIỂM CẢ LỚP "${currentClass.name}" về 2 điểm ban đầu không?\n\n` +
                    `• Toàn bộ ${students.length} học sinh trong lớp sẽ được đặt lại về 2 điểm khởi đầu tiết học.\n` +
                    `• Trạng thái điểm danh (Có mặt / Muộn / Vắng) của học sinh được GIỮ NGUYÊN.`
                  )
                ) {
                  onResetClassPoints();
                }
              }}
              className="px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white font-extrabold text-xs md:text-sm border border-white/40 shadow-lg shadow-amber-600/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
              title="Đưa điểm cả lớp về 2 điểm ban đầu (Giữ nguyên trạng thái điểm danh)"
            >
              <RotateCcw size={15} />
              <span>Cả lớp về 2đ</span>
            </button>
          )}

          {/* Export Score File Button */}
          <button
            type="button"
            onClick={onExportScoreFile}
            className="px-3.5 py-2 rounded-full bg-white/20 hover:bg-white/30 text-white font-bold text-xs md:text-sm border border-white/30 transition-all active:scale-95 flex items-center gap-1.5 shadow-sm"
            title="Xuất file Excel bảng 3 cột: MÃ HS / HỌ VÀ TÊN / TỔNG ĐIỂM"
          >
            <Download size={15} />
            <span>Xuất file điểm</span>
          </button>

          {/* Import Score File Button */}
          <button
            type="button"
            onClick={onOpenImportScoreModal}
            className="px-3.5 py-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-xs md:text-sm border border-white/40 shadow-lg shadow-emerald-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5"
            title="Nạp bảng điểm từ Excel/CSV 3 cột: MÃ HS / HỌ VÀ TÊN / TỔNG ĐIỂM"
          >
            <FileSpreadsheet size={16} />
            <span>Nạp file điểm</span>
          </button>

          {/* Animation Setting Toggle Button */}
          {onToggleAnimations && (
            <button
              type="button"
              onClick={onToggleAnimations}
              className={`px-3.5 py-2 rounded-full font-bold text-xs md:text-sm border transition-all active:scale-95 flex items-center gap-1.5 shadow-sm ${
                animationsEnabled
                  ? 'bg-white/20 hover:bg-white/30 text-white border-white/30'
                  : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black border-amber-300 shadow-md shadow-amber-500/20'
              }`}
              title={
                animationsEnabled
                  ? 'Đang bật đầy đủ hiệu ứng hoạt họa - Bấm để chuyển sang chế độ Siêu nhẹ cho máy cấu hình yếu'
                  : 'Đang ở chế độ Siêu nhẹ mượt (Đã tắt hiệu ứng hoạt họa) - Bấm để bật lại đầy đủ hiệu ứng'
              }
            >
              {animationsEnabled ? (
                <>
                  <Sparkles size={15} className="text-yellow-300" />
                  <span>Hiệu ứng: Bật</span>
                </>
              ) : (
                <>
                  <Gauge size={15} className="text-slate-950" />
                  <span>Hiệu ứng: Tắt (Nhẹ máy)</span>
                </>
              )}
            </button>
          )}

          {/* Supabase Status Button */}
          <SyncStatusBadge status={syncStatus} onClick={onOpenSupabaseModal} />
        </div>
      </div>

      {/* Stats Dashboard Grid */}
      <StatsGrid students={students} minWheelPoints={minWheelPoints} />
    </header>
  );
};

