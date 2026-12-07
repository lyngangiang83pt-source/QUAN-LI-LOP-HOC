import React from 'react';
import { FilterType, Student } from '../../../types';

interface StatsGridProps {
  students: Student[];
  minWheelPoints?: number;
  currentFilter?: FilterType;
  onToggleNotPassedFilter?: () => void;
}

export const StatsGrid: React.FC<StatsGridProps> = ({
  students,
  minWheelPoints = 20,
  currentFilter,
  onToggleNotPassedFilter,
}) => {
  const total = students.length;
  const presentCount = students.filter((s) => s.attendance === 'present').length;
  const qualifiedCount = students.filter((s) => (s.points || 0) >= minWheelPoints).length;
  const under10Count = students.filter((s) => (s.points || 0) < 10).length;
  const totalPoints = students.reduce((acc, cur) => acc + (cur.points || 0), 0);
  const isNotPassedActive = currentFilter === 'not_passed';

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5">
      {/* Stat 1 */}
      <div className="bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/25 shadow-sm">
        <div className="text-xs uppercase tracking-wider font-bold text-sky-100">Sĩ số lớp</div>
        <div className="text-2xl font-extrabold text-white mt-1">{total}</div>
      </div>

      {/* Stat 2 */}
      <div className="bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/25 shadow-sm">
        <div className="text-xs uppercase tracking-wider font-bold text-sky-100">Có mặt hôm nay</div>
        <div className="text-2xl font-extrabold text-emerald-300 mt-1">{presentCount}</div>
      </div>

      {/* Stat 3 */}
      <div className="bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/25 shadow-sm">
        <div className="text-xs uppercase tracking-wider font-bold text-sky-100">Hoàn thành (≥{minWheelPoints}đ)</div>
        <div className="text-2xl font-extrabold text-pink-200 mt-1">{qualifiedCount} em</div>
      </div>

      {/* Stat 4: Nút thống kê & lọc nhanh Chưa Đạt (<10đ) */}
      <button
        type="button"
        onClick={onToggleNotPassedFilter}
        className={`backdrop-blur-md rounded-xl p-3.5 border shadow-sm text-left transition-all cursor-pointer active:scale-95 ${
          isNotPassedActive
            ? 'bg-rose-600/85 border-2 border-white ring-2 ring-rose-300 shadow-lg scale-[1.02]'
            : under10Count > 0
            ? 'bg-rose-500/25 hover:bg-rose-500/40 border-rose-300/60 hover:scale-[1.02]'
            : 'bg-white/15 hover:bg-white/25 border-white/25 hover:scale-[1.02]'
        }`}
        title={
          isNotPassedActive
            ? 'Đang lọc học sinh Chưa Đạt (<10đ) — Bấm để hiển thị lại cả lớp'
            : `Thống kê lớp có ${under10Count} học sinh Chưa Đạt (<10đ) — Bấm để lọc danh sách & xuất Excel`
        }
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs uppercase tracking-wider font-bold text-rose-100">
            Chưa Đạt (&lt;10đ)
          </span>
          <span
            className={`text-[10px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
              isNotPassedActive
                ? 'bg-white text-rose-700'
                : under10Count > 0
                ? 'bg-rose-950/35 text-rose-100 border border-rose-200/30'
                : 'bg-white/15 text-sky-100'
            }`}
          >
            {isNotPassedActive ? 'Đang lọc ✕' : 'Lọc ▾'}
          </span>
        </div>
        <div
          className={`text-2xl font-extrabold mt-1 ${
            isNotPassedActive || under10Count > 0 ? 'text-rose-200' : 'text-emerald-200'
          }`}
        >
          {under10Count} em
        </div>
      </button>

      {/* Stat 5 */}
      <div className="col-span-2 md:col-span-1 bg-white/15 backdrop-blur-md rounded-xl p-3.5 border border-white/25 shadow-sm">
        <div className="text-xs uppercase tracking-wider font-bold text-sky-100">Tổng Sao / Điểm</div>
        <div className="text-2xl font-extrabold text-amber-300 mt-1">{totalPoints} ⭐</div>
      </div>
    </div>
  );
};
