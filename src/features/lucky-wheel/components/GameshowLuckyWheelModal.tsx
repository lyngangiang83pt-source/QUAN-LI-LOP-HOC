import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Student } from '../../../types';
import { GameshowWheelCanvas } from './GameshowWheelCanvas';
import { audioService } from '../../../services/audioService';
import { getStudentAssessment } from '../../../constants/classroomData';
import {
  X,
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  Users,
  CheckCircle2,
  Flame,
  AlertTriangle,
} from 'lucide-react';

interface GameshowLuckyWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  className: string;
  onApplyBonusScore?: (studentId: string, pts: number, reason: string) => void;
  initialOnlyNotPassed?: boolean;
}

export const GameshowLuckyWheelModal: React.FC<GameshowLuckyWheelModalProps> = ({
  isOpen,
  onClose,
  students = [],
  className,
  initialOnlyNotPassed = false,
}) => {
  // --- TÙY CHỌN DANH SÁCH HỌC SINH (CHỐNG TRÙNG LẶP / LẶP LẠI / CHỈ QUAY CHƯA ĐẠT) ---
  const [filterMode, setFilterMode] = useState<'all' | 'present_only'>('present_only');
  const [allowRepeatSpun, setAllowRepeatSpun] = useState<boolean>(false);
  const [onlyNotPassed, setOnlyNotPassed] = useState<boolean>(initialOnlyNotPassed);
  const [spunStudentIds, setSpunStudentIds] = useState<string[]>([]);
  const [soundMuted, setSoundMuted] = useState<boolean>(audioService.isMuted());

  // Đồng bộ chế độ ban đầu khi mở modal
  useEffect(() => {
    if (isOpen) {
      setOnlyNotPassed(initialOnlyNotPassed);
    }
  }, [isOpen, initialOnlyNotPassed]);

  // --- TRẠNG THÁI VẬT LÝ VÒNG QUAY ---
  const [rotation, setRotation] = useState<number>(0);
  const [needleAngle, setNeedleAngle] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);

  // --- KẾT QUẢ QUAY & POPUP CHIẾN THẮNG ---
  const [winner, setWinner] = useState<Student | null>(null);
  const [showCelebration, setShowCelebration] = useState<boolean>(false);

  // Refs điều khiển vòng lặp vật lý
  const animFrameRef = useRef<number | null>(null);
  const rotationRef = useRef<number>(0);
  const lastSliceIdxRef = useRef<number>(-1);

  // Cập nhật rotationRef theo rotation state
  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  // Lọc chỉ các học sinh có điểm dưới 20 (< 20đ) theo yêu cầu sư phạm
  const under20Students = useMemo(() => {
    return students.filter((s) => (s.points || 0) < 20);
  }, [students]);

  // Lọc danh sách học sinh Chưa đạt (Dưới 10 điểm hoặc bị hạ bậc theo Thông tư 22)
  const notPassedStudents = useMemo(() => {
    return students.filter((s) => getStudentAssessment(s).level === 'not_passed');
  }, [students]);

  // Lọc danh sách học sinh tham gia vòng quay (theo chế độ Chưa đạt và theo chuyên cần)
  const poolStudents = useMemo(() => {
    const baseSource = onlyNotPassed ? notPassedStudents : under20Students;
    if (filterMode === 'present_only') {
      return baseSource.filter((s) => s.attendance !== 'absent');
    }
    return baseSource;
  }, [under20Students, notPassedStudents, onlyNotPassed, filterMode]);

  // Danh sách các ứng viên thực tế trên vòng quay (Hỗ trợ tùy chọn Cho phép lặp lại học sinh)
  const activeCandidates = useMemo(() => {
    if (allowRepeatSpun) {
      return poolStudents;
    }
    return poolStudents.filter((s) => !spunStudentIds.includes(s.id));
  }, [poolStudents, spunStudentIds, allowRepeatSpun]);

  const spunStudentsList = useMemo(() => {
    return spunStudentIds
      .map((id) => students.find((s) => s.id === id))
      .filter((s): s is Student => s !== undefined);
  }, [spunStudentIds, students]);

  // Bật / Tắt âm thanh
  const handleToggleMute = () => {
    const newMuted = audioService.toggleMute();
    setSoundMuted(newMuted);
  };

  // Chơi lại (Reset toàn bộ lượt đã quay)
  const handleResetSpun = () => {
    if (spunStudentIds.length === 0) return;
    if (confirm('Thầy/Cô có muốn làm mới lại danh sách vòng quay để tất cả học sinh đều được tham gia từ đầu không?')) {
      setSpunStudentIds([]);
      setWinner(null);
      setShowCelebration(false);
    }
  };

  // BẮT ĐẦU QUAY VÒNG MAY MẮN
  const handleStartSpin = useCallback(() => {
    if (isSpinning || activeCandidates.length === 0) return;

    // Reset trạng thái popup trước đó
    setShowCelebration(false);
    setIsSpinning(true);

    // Kích hoạt ngay tiếng tick đầu tiên để đánh thức AudioContext
    audioService.play('wheelTick', 120);

    const numSlices = activeCandidates.length;
    const sliceAngle = (2 * Math.PI) / numSlices;

    // Chọn ngẫu nhiên học sinh chiến thắng
    const targetIdx = Math.floor(Math.random() * numSlices);
    const chosenStudent = activeCandidates[targetIdx];

    // Tính toán góc đích đến chính xác tại vị trí kim chỉ 12h (-PI/2)
    // Tâm của nan quạt targetIdx là: (targetIdx + 0.5) * sliceAngle
    // Ta cần: (targetIdx + 0.5) * sliceAngle + finalRotation = 3*PI/2 (mod 2PI)
    // => finalRotation = 3*PI/2 - (targetIdx + 0.5) * sliceAngle (mod 2PI)
    const targetLocalAngle = (targetIdx + 0.5) * sliceAngle;
    const targetModulo = ((1.5 * Math.PI - targetLocalAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);

    const startRot = rotationRef.current;
    const currentModulo = ((startRot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    let diff = (targetModulo - currentModulo + 2 * Math.PI) % (2 * Math.PI);
    if (diff < Math.PI / 3) {
      diff += 2 * Math.PI;
    }

    // Quay từ 7 đến 10 vòng tròn ngẫu nhiên tạo sự hồi hộp cho lớp học
    const fullSpins = 7 + Math.floor(Math.random() * 4); // 7, 8, 9 hoặc 10 vòng
    const totalDelta = fullSpins * 2 * Math.PI + diff;
    const finalRot = startRot + totalDelta;

    const duration = 6200; // 6.2 giây chuẩn Gameshow
    const startTime = performance.now();

    // Theo dõi số lượng nan quạt (chốt) đã quét qua kim chỉ 12h theo tích lũy
    let lastPinCount = 0;
    let currentNeedle = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Easing mượt mà: Quartic Ease-Out 1 - (1 - t)^4
      const ease = 1 - Math.pow(1 - progress, 4);
      const currentRot = startRot + totalDelta * ease;
      const deltaAngle = currentRot - startRot;

      // Đếm số lượng chốt nan quạt đã vượt qua kim chỉ 12h
      const currentPinCount = Math.floor(deltaAngle / sliceAngle);

      if (currentPinCount > lastPinCount) {
        lastPinCount = currentPinCount;
        // Biến thiên cao độ theo tốc độ quay (nhanh thì thanh cao, chậm thì trầm ấm cơ học)
        const speedFactor = 1 - progress;
        const pitchVar = speedFactor * 150 - 30;
        audioService.play('wheelTick', pitchVar);
        // Kim chỉ bị gạt rung nảy
        currentNeedle = -0.36;
      }

      // Kim chỉ đàn hồi dần về vị trí cân bằng
      currentNeedle *= 0.8;

      setRotation(currentRot);
      setNeedleAngle(currentNeedle);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        // DỪNG CHÍNH XÁC TẠI Ô HỌC SINH CHIẾN THẮNG
        setRotation(finalRot);
        setNeedleAngle(0);
        setIsSpinning(false);

        setWinner(chosenStudent);

        // Lưu học sinh đã quay vào danh sách chống trùng
        setSpunStudentIds((prev) => [...prev, chosenStudent.id]);

        // Kích hoạt âm thanh chiến thắng & mở popup chúc mừng
        audioService.play('fanfare');
        setTimeout(() => {
          audioService.play('win');
        }, 300);

        setShowCelebration(true);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  }, [activeCandidates, isSpinning]);

  // Hủy animation frame khi unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Bắt phím Space để quay nhanh cho Thầy/Cô
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen || isSpinning || showCelebration) return;
      if (e.code === 'Space' && activeCandidates.length > 0) {
        e.preventDefault();
        handleStartSpin();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSpinning, showCelebration, activeCandidates, handleStartSpin]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      {/* Vỏ Modal Gameshow sang trọng */}
      <div className="relative w-full max-w-4xl bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white rounded-3xl shadow-2xl border border-white/20 overflow-hidden flex flex-col my-auto max-h-[95vh]">
        
        {/* ========================================== */}
        {/* HEADER GAMESHOW TOP BAR                    */}
        {/* ========================================== */}
        <div className="px-5 py-4 border-b border-white/15 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
              <Sparkles className="w-6 h-6 text-slate-950 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-black tracking-wide bg-gradient-to-r from-amber-300 via-yellow-200 to-white bg-clip-text text-transparent uppercase flex items-center gap-2">
                <span>VÒNG QUAY MAY MẮN</span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  LỚP {className}
                </span>
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
                {onlyNotPassed ? (
                  <span className="text-rose-300 font-extrabold flex items-center gap-1 bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-400/40">
                    <AlertTriangle size={12} className="animate-pulse" />
                    <span>Chỉ quay học sinh Chưa đạt (&lt; 10đ)</span>
                  </span>
                ) : (
                  <span>Chỉ quay học sinh dưới 20 điểm (&lt; 20đ)</span>
                )}
                <span>•</span>
                <span>{allowRepeatSpun ? 'Cho phép lặp lại' : 'Chống trùng lặp lượt quay'}</span>
              </div>
            </div>
          </div>

          {/* Quick Action Toolbar */}
          <div className="flex items-center gap-2">
            {/* Sound Toggle */}
            <button
              type="button"
              onClick={handleToggleMute}
              className={`p-2.5 rounded-xl border transition-all ${
                soundMuted
                  ? 'bg-rose-500/20 text-rose-300 border-rose-400/40 hover:bg-rose-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30'
              }`}
              title={soundMuted ? 'Đang tắt âm thanh (Bấm để bật)' : 'Đang bật âm thanh (Bấm để tắt)'}
            >
              {soundMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              disabled={isSpinning}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white/80 hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              title="Đóng bảng quay"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* ========================================== */}
        {/* BODY: VÒNG QUAY & BẢNG ĐIỀU KHIỂN          */}
        {/* ========================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-center">
          <div className="w-full flex flex-col items-center">
            
            {/* Thanh lọc chế độ tham gia & Tùy chọn lặp lại / Quay HS Chưa đạt */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
              <div className="bg-slate-800/80 p-1 rounded-2xl border border-white/15 flex items-center gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterMode('present_only')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
                    filterMode === 'present_only'
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users size={14} />
                  <span>
                    Có mặt & đi muộn (
                    {onlyNotPassed
                      ? notPassedStudents.filter((s) => s.attendance !== 'absent').length
                      : under20Students.filter((s) => s.attendance !== 'absent').length}{' '}
                    em {onlyNotPassed ? 'Chưa đạt' : '< 20đ'})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
                    filterMode === 'all'
                      ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <span>
                    Toàn bộ danh sách ({onlyNotPassed ? notPassedStudents.length : under20Students.length} em{' '}
                    {onlyNotPassed ? 'Chưa đạt' : '< 20đ'})
                  </span>
                </button>
              </div>

              {/* Nút tick chọn: Chỉ quay học sinh Chưa đạt */}
              <button
                type="button"
                onClick={() => {
                  setOnlyNotPassed((prev) => !prev);
                  audioService.play('plus');
                }}
                disabled={isSpinning}
                className={`px-3.5 py-1.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 border shadow-sm active:scale-95 ${
                  onlyNotPassed
                    ? 'bg-gradient-to-r from-rose-500 via-rose-600 to-red-600 text-white border-rose-300 ring-2 ring-rose-400/60 scale-105 shadow-rose-500/30'
                    : 'bg-slate-800/90 text-slate-300 hover:text-white hover:bg-slate-800 border-white/20'
                }`}
                title={onlyNotPassed ? 'Đang BẬT chỉ quay học sinh Chưa đạt (Bấm để tắt)' : 'Đang TẮT chỉ quay học sinh Chưa đạt (Bấm để bật)'}
              >
                <span className="text-sm">{onlyNotPassed ? '✅' : '⚪'}</span>
                <span className="flex items-center gap-1">
                  <span>Quay HS Chưa đạt</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      onlyNotPassed ? 'bg-white text-rose-700' : 'bg-rose-500/30 text-rose-300 border border-rose-400/30'
                    }`}
                  >
                    {notPassedStudents.length} em
                  </span>
                </span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold uppercase ${
                    onlyNotPassed ? 'bg-slate-950/30 text-white' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {onlyNotPassed ? 'Bật' : 'Tắt'}
                </span>
              </button>

              {/* Nút click chọn: Lặp lại học sinh */}
              <button
                type="button"
                onClick={() => setAllowRepeatSpun((prev) => !prev)}
                disabled={isSpinning}
                className={`px-3.5 py-1.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 border shadow-sm active:scale-95 ${
                  allowRepeatSpun
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 border-amber-300 ring-2 ring-amber-400/50 scale-105'
                    : 'bg-slate-800/90 text-slate-300 hover:text-white hover:bg-slate-800 border-white/20'
                }`}
                title={allowRepeatSpun ? 'Đang BẬT lặp lại học sinh (Click để tắt)' : 'Đang TẮT lặp lại học sinh (Click để bật)'}
              >
                <span className="text-sm">{allowRepeatSpun ? '✅' : '⚪'}</span>
                <span>Lặp lại học sinh</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold uppercase ${
                    allowRepeatSpun ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {allowRepeatSpun ? 'Bật' : 'Tắt'}
                </span>
              </button>

              {/* Nút Chơi lại (Reset) */}
              <button
                type="button"
                onClick={handleResetSpun}
                disabled={spunStudentIds.length === 0 || isSpinning}
                className="px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Khôi phục lại danh sách ban đầu để tất cả các em đều được quay lại"
              >
                <RotateCcw size={14} />
                <span>Chơi lại ({spunStudentIds.length} đã quay)</span>
              </button>
            </div>

            {/* Thông số lượt quay */}
            <div className="text-center mb-1 flex items-center gap-3 text-xs text-slate-300">
              <span className="font-semibold">
                🎯 Trên vòng quay:{' '}
                <strong className={`font-extrabold text-sm ${onlyNotPassed ? 'text-rose-300' : 'text-amber-300'}`}>
                  {activeCandidates.length}
                </strong>{' '}
                {onlyNotPassed ? 'học sinh CHƯA ĐẠT (< 10đ)' : 'học sinh < 20đ'}{' '}
                {allowRepeatSpun ? '(chế độ lặp lại)' : '(chống trùng lặp)'}
              </span>
              <span>•</span>
              <span className="text-slate-400">
                Phím tắt: Nhấn <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 rounded text-[10px] text-white">Space</kbd> để Quay
              </span>
            </div>

            {/* CẢNH BÁO NẾU CẢ LỚP ĐỀU ĐÃ ĐẠT TRÊN 20 ĐIỂM */}
            {under20Students.length === 0 ? (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/20 to-amber-500/20 border-2 border-amber-400/50 text-center max-w-lg mx-auto my-6 animate-scaleUp">
                <div className="text-4xl mb-2">🎉👑✨</div>
                <h3 className="text-amber-300 font-black text-lg mb-1">
                  CẢ LỚP ĐỀU ĐÃ ĐẠT TỪ 20 ĐIỂM TRỞ LÊN!
                </h3>
                <p className="text-xs text-slate-200">
                  Tất cả các bạn học sinh trong danh sách đều đã hoàn thành mục tiêu điểm số. Không còn học sinh nào dưới 20 điểm để quay.
                </p>
              </div>
            ) : onlyNotPassed && notPassedStudents.length === 0 ? (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-emerald-500/20 border-2 border-emerald-400/50 text-center max-w-lg mx-auto my-6 animate-scaleUp">
                <div className="text-4xl mb-2">🎉👏🌟</div>
                <h3 className="text-emerald-300 font-black text-lg mb-1">
                  LỚP KHÔNG CÓ HỌC SINH NÀO CHƯA ĐẠT!
                </h3>
                <p className="text-xs text-slate-200 mb-3">
                  Tất cả các em học sinh trong lớp đều đã đạt từ mức "Đạt" trở lên (&ge; 10 điểm và chuyên cần tốt).
                </p>
                <button
                  type="button"
                  onClick={() => setOnlyNotPassed(false)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
                >
                  Quay lại chế độ tất cả học sinh (&lt; 20đ)
                </button>
              </div>
            ) : onlyNotPassed && notPassedStudents.length > 0 && poolStudents.length === 0 ? (
              <div className="p-6 rounded-2xl bg-rose-500/20 border-2 border-rose-400/50 text-center max-w-lg mx-auto my-6 animate-scaleUp">
                <div className="text-4xl mb-2">⚠️📋</div>
                <h3 className="text-rose-300 font-black text-lg mb-1">
                  TẤT CẢ {notPassedStudents.length} HỌC SINH CHƯA ĐẠT ĐỀU ĐANG VẮNG MẶT!
                </h3>
                <p className="text-xs text-slate-200 mb-3">
                  Chế độ hiện tại chỉ quay các bạn có mặt. Thầy/Cô có thể chuyển sang "Toàn bộ danh sách" để quay cả bạn vắng.
                </p>
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-400 to-blue-500 text-slate-950 font-black text-xs shadow-lg hover:scale-105 active:scale-95 transition-all"
                >
                  Chuyển sang "Toàn bộ danh sách"
                </button>
              </div>
            ) : (
              <>
                {/* BÁNH XE GAMESHOW HTML5 CANVAS */}
                <div className="relative">
                  <GameshowWheelCanvas
                    candidates={activeCandidates}
                    rotation={rotation}
                    needleAngle={needleAngle}
                    isSpinning={isSpinning}
                    onCenterClick={handleStartSpin}
                  />
                </div>

                {/* NÚT BẤM QUAY LỚN NỔI BẬT DƯỚI BÁNH XE */}
                <div className="mt-4 flex flex-col items-center gap-2.5">
                  {activeCandidates.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={handleStartSpin}
                        disabled={isSpinning}
                        className={`group relative px-8 py-3.5 rounded-full font-black text-sm md:text-base tracking-wider uppercase transition-all duration-300 flex items-center gap-2 shadow-2xl ${
                          isSpinning
                            ? 'bg-slate-700 text-slate-400 cursor-not-allowed border border-slate-600'
                            : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 text-slate-950 hover:from-amber-300 hover:to-orange-400 hover:scale-105 active:scale-95 shadow-amber-500/40 border-2 border-white'
                        }`}
                      >
                        {isSpinning ? (
                          <>
                            <Sparkles className="w-5 h-5 animate-spin text-amber-300" />
                            <span>Đang quay hồi hộp... ✨</span>
                          </>
                        ) : (
                          <>
                            <Flame className="w-5 h-5 text-amber-950 animate-bounce" />
                            <span>QUAY NGAY BÂY GIỜ</span>
                            <Sparkles className="w-5 h-5 text-amber-950" />
                          </>
                        )}
                      </button>

                      {/* Cụm tùy chọn tick chọn dưới nút Quay */}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {/* Nút click chọn Lặp lại học sinh */}
                        <button
                          type="button"
                          onClick={() => setAllowRepeatSpun((prev) => !prev)}
                          disabled={isSpinning}
                          className={`px-3.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 shadow-xs ${
                            allowRepeatSpun
                              ? 'bg-amber-400/25 text-amber-300 border-amber-400/50 hover:bg-amber-400/35'
                              : 'bg-slate-800/70 text-slate-400 border-white/10 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                          title="Click để bật / tắt lặp lại học sinh đã quay"
                        >
                          <span>{allowRepeatSpun ? '✅' : '⚪'}</span>
                          <span>Lặp lại học sinh: <strong>{allowRepeatSpun ? 'ĐANG BẬT' : 'ĐANG TẮT'}</strong></span>
                        </button>

                        {/* Nút click chọn Quay học sinh Chưa đạt */}
                        <button
                          type="button"
                          onClick={() => {
                            setOnlyNotPassed((prev) => !prev);
                            audioService.play('plus');
                          }}
                          disabled={isSpinning}
                          className={`px-3.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 shadow-xs ${
                            onlyNotPassed
                              ? 'bg-rose-500/30 text-rose-200 border-rose-400/60 hover:bg-rose-500/40'
                              : 'bg-slate-800/70 text-slate-400 border-white/10 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                          title="Click để bật / tắt chỉ quay học sinh Chưa đạt"
                        >
                          <span>{onlyNotPassed ? '✅' : '⚪'}</span>
                          <span>Quay HS Chưa đạt: <strong>{onlyNotPassed ? `ĐANG BẬT (${notPassedStudents.length} em)` : 'ĐANG TẮT'}</strong></span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-500/20 border border-amber-400/40 text-center animate-scaleUp">
                      <p className="text-amber-200 font-bold text-sm mb-2">
                        {onlyNotPassed
                          ? '🎉 Tất cả học sinh Chưa đạt trong danh sách đã được quay trúng!'
                          : '🎉 Tất cả học sinh dưới 20 điểm trong danh sách đã được quay trúng!'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetSpun}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-extrabold text-xs shadow-lg transition-all flex items-center gap-2"
                        >
                          <RotateCcw size={16} />
                          <span>Bấm vào đây để Chơi lại vòng mới</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllowRepeatSpun(true)}
                          className="px-4 py-2.5 rounded-xl bg-amber-500/30 hover:bg-amber-500/40 text-amber-200 border border-amber-400/30 font-bold text-xs transition-all flex items-center gap-1.5"
                        >
                          <span>🔁 Bật lặp lại học sinh</span>
                        </button>
                        {onlyNotPassed && (
                          <button
                            type="button"
                            onClick={() => setOnlyNotPassed(false)}
                            className="px-4 py-2.5 rounded-xl bg-sky-500/30 hover:bg-sky-500/40 text-sky-200 border border-sky-400/30 font-bold text-xs transition-all flex items-center gap-1.5"
                          >
                            <span>👥 Quay toàn bộ HS &lt; 20đ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* LỊCH SỬ CÁC HỌC SINH ĐÃ ĐƯỢC CHỌN */}
            {spunStudentsList.length > 0 && (
              <div className="w-full mt-5 pt-4 border-t border-white/10">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-400" />
                  <span>Học sinh đã được gọi hôm nay ({spunStudentsList.length} lượt):</span>
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {spunStudentsList.map((stu, index) => (
                    <span
                      key={`${stu.id}-${index}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-white/10 text-xs font-semibold text-slate-200 shadow-sm"
                    >
                      <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span>{stu.name}</span>
                      <span className="text-[10px] text-amber-400">({stu.points}đ)</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ========================================== */}
        {/* POPUP CHIẾN THẮNG & CHÚC MỪNG             */}
        {/* ========================================== */}
        {showCelebration && winner && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-lg animate-fadeIn">
            {/* Pháo hoa & hiệu ứng chúc mừng rơi */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-1/4 left-1/4 w-3 h-3 rounded-full bg-yellow-400 animate-ping" />
              <div className="absolute top-1/3 right-1/4 w-4 h-4 rounded-full bg-pink-400 animate-ping delay-150" />
              <div className="absolute top-1/2 left-1/3 w-3 h-3 rounded-full bg-cyan-400 animate-ping delay-300" />
              <div className="absolute top-2/3 right-1/3 w-4 h-4 rounded-full bg-emerald-400 animate-ping delay-200" />
            </div>

            <div className="relative w-full max-w-md bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 border-2 border-amber-400/60 rounded-3xl p-6 sm:p-7 text-center shadow-2xl shadow-amber-500/20 animate-scaleUp overflow-hidden">
              
              {/* Nút đóng nhanh popup */}
              <button
                type="button"
                onClick={() => setShowCelebration(false)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
                title="Đóng"
              >
                <X size={18} />
              </button>

              {/* Vương miện & Banner Vinh danh */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 font-black text-xs tracking-wider uppercase mb-4 animate-pulse">
                <Sparkles size={16} />
                <span>👉 Chúc mừng bạn đã được chọn 👈</span>
                <Sparkles size={16} />
              </div>

              {/* Avatar & Tên Học Sinh Chiến Thắng */}
              <div className="my-3">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-400 via-yellow-300 to-orange-500 p-1 shadow-xl shadow-amber-500/40 mb-3 flex items-center justify-center">
                  <div className="w-full h-full rounded-[22px] bg-slate-900 flex items-center justify-center text-3xl">
                    👑
                  </div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-300 bg-clip-text text-transparent drop-shadow-md">
                  {winner.name}
                </h3>
                <div className="text-xs font-bold text-slate-300 mt-1">
                  Mã số: <span className="text-amber-300 font-mono">{winner.id}</span> • Điểm hiện tại:{' '}
                  <span className="text-emerald-400 font-bold">{winner.points} điểm</span>
                </div>
                {getStudentAssessment(winner).level === 'not_passed' && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold animate-pulse">
                    <span>⚠️</span>
                    <span>Học sinh Chưa đạt ({winner.points}đ) - Cơ hội trả lời bài để gỡ điểm! ⭐</span>
                  </div>
                )}
              </div>

              {/* Tùy chọn click lặp lại học sinh & quay HS Chưa đạt ngay trong popup chiến thắng */}
              <div className="flex flex-wrap justify-center gap-2 my-3">
                <button
                  type="button"
                  onClick={() => setAllowRepeatSpun((prev) => !prev)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 ${
                    allowRepeatSpun
                      ? 'bg-amber-400/25 text-amber-300 border-amber-400/50 hover:bg-amber-400/35 shadow-xs'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-slate-200'
                  }`}
                  title="Click để bật / tắt lặp lại học sinh cho các lượt quay tiếp theo"
                >
                  <span>{allowRepeatSpun ? '✅' : '⚪'}</span>
                  <span>Lặp lại học sinh: <strong>{allowRepeatSpun ? 'ĐANG BẬT' : 'ĐANG TẮT'}</strong></span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyNotPassed((prev) => !prev);
                    audioService.play('plus');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 ${
                    onlyNotPassed
                      ? 'bg-rose-500/30 text-rose-200 border-rose-400/50 hover:bg-rose-500/40 shadow-xs'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:bg-white/10 hover:text-slate-200'
                  }`}
                  title="Click để bật / tắt chỉ quay học sinh Chưa đạt"
                >
                  <span>{onlyNotPassed ? '✅' : '⚪'}</span>
                  <span>Quay HS Chưa đạt: <strong>{onlyNotPassed ? `ĐANG BẬT (${notPassedStudents.length} em)` : 'ĐANG TẮT'}</strong></span>
                </button>
              </div>

              {/* Nút Quay Tiếp hoặc Đóng */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 mt-6 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setShowCelebration(false);
                    // Sẵn sàng quay tiếp cho bạn khác ngay lập tức
                  }}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/30 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                >
                  <Sparkles size={16} className="text-slate-950" />
                  <span>Quay tiếp cho bạn khác 🎡</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCelebration(false)}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
