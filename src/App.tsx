/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { TriangleInputs, SolvedTriangle, VisualOptions } from './types';
import { solveFromInputs } from './utils/triangleSolver';
import { TRIANGLE_PRESETS } from './utils/presets';
import TriangleVisualizer from './components/TriangleVisualizer';
import { motion, AnimatePresence } from 'motion/react';
import {
  Triangle,
  Ruler,
  Compass,
  RefreshCw,
  Sparkles,
  BookOpen,
  Calculator,
  ChevronRight,
  Info,
  Sliders,
  FileText,
  HelpCircle,
} from 'lucide-react';

export default function App() {
  // Initial inputs (defaulting to Egyptian 3-4-5 triangle)
  const [inputs, setInputs] = useState<TriangleInputs>({
    a: '3',
    b: '4',
    c: '5',
    A: '',
    B: '',
    C: '',
  });

  // Current solving result
  const [activeSolutionIdx, setActiveSolutionIdx] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);

  // Solving core
  const solvedData = useMemo(() => {
    // Parse input strings safely
    const parsedInputs: Partial<Record<keyof TriangleInputs, number>> = {};
    Object.keys(inputs).forEach((k) => {
      const key = k as keyof TriangleInputs;
      const val = inputs[key];
      const num = parseFloat(val.trim());
      if (!isNaN(num) && num > 0) {
        parsedInputs[key] = num;
      }
    });

    const result = solveFromInputs(parsedInputs);
    return result;
  }, [inputs]);

  // Adjust current solution index if solution length changes
  const solutions = solvedData.triangles;
  const currentTriangle = solutions[activeSolutionIdx] || solutions[0] || null;

  useEffect(() => {
    if (solutions.length > 0) {
      if (activeSolutionIdx >= solutions.length) {
        setActiveSolutionIdx(0);
      }
      setErrorMessage(null);
      setWarningMessage(solvedData.warning);
    } else {
      setErrorMessage(solvedData.error);
      setWarningMessage(null);
    }
  }, [solutions, solvedData, activeSolutionIdx]);

  // Visual options state
  const [visualOptions, setVisualOptions] = useState<VisualOptions>({
    showAltitudes: true,
    showMedians: false,
    showBisectors: false,
    showPerpBisectors: false,
    showIncircle: false,
    showCircumcircle: false,
    showEulerLine: false,
    showLabels: true,
    showValues: true,
  });

  // Handle preset loading
  const handleLoadPreset = (presetInputs: TriangleInputs) => {
    setInputs(presetInputs);
    setActiveSolutionIdx(0);
  };

  // Safe input handler
  const handleInputChange = (field: keyof TriangleInputs, value: string) => {
    // Only allow numbers and decimal point
    if (value === '' || /^[0-9]*\.?[0-9]*$/.test(value)) {
      setInputs((prev) => ({ ...prev, [field]: value }));
    }
  };

  // Reset inputs to blank
  const handleReset = () => {
    setInputs({ a: '', b: '', c: '', A: '', B: '', C: '' });
    setActiveSolutionIdx(0);
    setErrorMessage('Vui lòng nhập các thông số để dựng tam giác.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
      
      {/* BRAND HEADER */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200/60 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-md shadow-slate-900/10 hover:rotate-12 transition">
              <Triangle className="w-5 h-5 stroke-[2.2]" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white"></div>
            </div>
            <div>
              <h1 className="font-sans font-bold text-base sm:text-lg text-slate-900 tracking-tight leading-none">
                Bộ Thiết Kế &amp; Mô Phỏng Tam Giác
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5 sm:mt-1">
                Công cụ trực quan hóa &amp; kiểm tra đặc tính hình học tam giác chuẩn SGK
              </p>
            </div>
          </div>
          <div className="hidden md:flex gap-3 text-xs items-center">
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 font-semibold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Thể tích, Đường Cao, Trung Tuyến, Euler
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-medium">
              V1.2.0 (Ổn định)
            </span>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT SIDE: VISUAL SIMULATOR (8 Columns on desktop) */}
          <section className="lg:col-span-7 flex flex-col gap-6" id="simulator-section">
            <AnimatePresence mode="wait">
              {currentTriangle ? (
                <motion.div
                  key="sim-active"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.25 }}
                  className="w-full flex flex-col gap-6"
                >
                  <TriangleVisualizer
                    triangle={currentTriangle}
                    options={visualOptions}
                    setOptions={setVisualOptions}
                    warning={warningMessage}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="sim-inactive"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="border-2 border-dashed border-slate-200 rounded-3xl bg-white p-12 text-center flex flex-col items-center justify-center min-h-[460px] shadow-xs"
                >
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4 animate-bounce">
                    <Compass className="w-10 h-10 stroke-[1.5]" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-800">Không có hình ảnh tam giác nào</h3>
                  <p className="text-slate-400 text-xs max-w-sm mt-1 leading-relaxed">
                    Vui lòng cung cấp tối thiểu 3 tham số hình học hợp lệ (có ít nhất một cạnh) trong bảng điều khiển bên phải để dựng và vẽ các đường đặc trưng.
                  </p>
                  <button
                    onClick={() => handleLoadPreset(TRIANGLE_PRESETS[0].inputs)}
                    className="mt-5 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 font-semibold text-xs transition shadow-md shadow-slate-905/10 flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Tải nhanh tam giác Đều mẫu</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            
            {/* AMBIGUOUS SOLUTIONS TOGGLER (SSA CASE) */}
            {solutions.length > 1 && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
                <div className="flex gap-2 items-start text-xs text-amber-800 leading-relaxed max-w-md">
                  <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Trường hợp Lưỡng nghĩa (SSA):</span> Bạn đã nhập 2 cạnh và góc đối diện (Ví dụ $a, b, A$). Có <span className="font-bold">2 tam giác khác nhau</span> cùng thỏa mãn dữ kiện này.
                  </div>
                </div>
                <div className="flex gap-1.5 p-1 rounded-xl bg-amber-100 shrink-0 border border-amber-200">
                  {solutions.map((tr, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSolutionIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition outline-none ${
                        activeSolutionIdx === idx
                          ? 'bg-white text-amber-900 shadow-xs'
                          : 'text-amber-700 hover:bg-white/50'
                      }`}
                    >
                      Dạng #{idx + 1} ({tr.types.includes('Tù') ? 'Góc Tù' : 'Góc Nhọn'})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT SIDE: CONTROL INPUTS & CALCULATOR (5 Columns on desktop) */}
          <section className="lg:col-span-5 flex flex-col gap-6" id="controls-section">
            
            {/* 1. INPUT INPUT MATRIX CARD */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-slate-800" />
                  <h2 className="text-sm font-bold text-slate-900">Thiết Lập Dữ Kiện Tam Giác</h2>
                </div>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 text-slate-600 px-2.5 py-1 rounded-lg text-xs font-semibold transition"
                  id="btn-reset-inputs"
                >
                  <RefreshCw className="w-3 w-3" />
                  <span>Xóa hết</span>
                </button>
              </div>

              {/* Informative Help */}
              <div className="mb-4 bg-slate-50/80 p-3 rounded-xl text-[11px] leading-relaxed text-slate-500 flex gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <p>
                  Nhập giá trị vào các ô dưới của cạnh và góc tương ứng. Tam giác sẽ được tính toán và dựng <span className="font-bold text-slate-700">tự động trong thời gian thực</span> khi bạn điền đủ ít nhất 3 tham số (phải có ít nhất 1 cạnh).
                </p>
              </div>

              {/* Six Field Input Matrix */}
              <div className="grid grid-cols-2 gap-4">
                
                {/* Sides Column */}
                <div className="flex flex-col gap-3.5">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">CẠNH (cm / đơn vị)</span>
                  
                  {/* Side a */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-a" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Cạnh đối đỉnh A (a)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">B-C</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-a"
                        type="text"
                        inputMode="decimal"
                        value={inputs.a}
                        onChange={(e) => handleInputChange('a', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-[10px] font-extrabold text-slate-400">cm</span>
                    </div>
                  </div>

                  {/* Side b */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-b" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Cạnh đối đỉnh B (b)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">A-C</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-b"
                        type="text"
                        inputMode="decimal"
                        value={inputs.b}
                        onChange={(e) => handleInputChange('b', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-[10px] font-extrabold text-slate-400">cm</span>
                    </div>
                  </div>

                  {/* Side c */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-c" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Cạnh đối đỉnh C (c)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">A-B</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-c"
                        type="text"
                        inputMode="decimal"
                        value={inputs.c}
                        onChange={(e) => handleInputChange('c', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-[10px] font-extrabold text-slate-400">cm</span>
                    </div>
                  </div>

                </div>

                {/* Angles Column */}
                <div className="flex flex-col gap-3.5">
                  <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">GÓC (độ / °)</span>

                  {/* Angle A */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-A" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Góc tại đỉnh A (A)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">∠b,c</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-A"
                        type="text"
                        inputMode="decimal"
                        value={inputs.A}
                        onChange={(e) => handleInputChange('A', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">°</span>
                    </div>
                  </div>

                  {/* Angle B */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-B" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Góc tại đỉnh B (B)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">∠a,c</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-B"
                        type="text"
                        inputMode="decimal"
                        value={inputs.B}
                        onChange={(e) => handleInputChange('B', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">°</span>
                    </div>
                  </div>

                  {/* Angle C */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="input-C" className="text-xs font-bold text-slate-700 flex justify-between items-center">
                      <span>Góc tại đỉnh C (C)</span>
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.2 rounded border border-slate-100">∠a,b</span>
                    </label>
                    <div className="relative">
                      <input
                        id="input-C"
                        type="text"
                        inputMode="decimal"
                        value={inputs.C}
                        onChange={(e) => handleInputChange('C', e.target.value)}
                        placeholder="Trống"
                        className="w-full text-sm font-medium font-mono pl-3 pr-8 py-2 border border-slate-200 focus:border-slate-800 focus:ring-1 focus:ring-slate-800 rounded-xl outline-none transition bg-slate-50/30"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-bold">°</span>
                    </div>
                  </div>

                </div>

              </div>

              {/* Solve Error Display */}
              {errorMessage && (
                <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-700 text-xs font-medium leading-normal animate-fade-in flex gap-2">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* 2. GEOMETRY PRESETS GRID */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-slate-900 mb-3 uppercase tracking-wider text-slate-400">Hình Học Mẫu Sách Giáo Khoa</h3>
              <div className="grid grid-cols-2 gap-2.5">
                {TRIANGLE_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleLoadPreset(p.inputs)}
                    className="p-2.5 text-left rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50 outline-none transition cursor-pointer"
                  >
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Triangle className="w-3 h-3 text-slate-500 shrink-0" />
                      {p.name}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-tight line-clamp-1">
                      {p.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. DETAILED CALCULATED PROPERTIES (Only shows if solved) */}
            <AnimatePresence>
              {currentTriangle && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm overflow-hidden"
                  id="solved-properties-card"
                >
                  <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-800" />
                      <h2 className="text-sm font-bold text-slate-900">Báo Cáo Trị Số Hình Học Tam Giác</h2>
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {currentTriangle.types.map((t, index) => (
                        <span
                          key={index}
                          className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase border border-emerald-100"
                        >
                          Tam giác {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Core Properties Stats */}
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Diện tích (Area)</span>
                      <span className="text-base font-extrabold text-slate-900 mt-0.5">
                        {currentTriangle.area.toFixed(4)}{' '}
                        <span className="text-xs font-medium text-slate-400">cm²</span>
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Chu vi (Perimeter)</span>
                      <span className="text-base font-extrabold text-slate-900 mt-0.5">
                        {currentTriangle.perimeter.toFixed(3)}{' '}
                        <span className="text-xs font-medium text-slate-400">cm</span>
                      </span>
                    </div>
                  </div>

                  {/* Accordion list items categorized nicely */}
                  <div className="flex flex-col gap-4">
                    
                    {/* Sides and angles details */}
                    <div>
                      <h4 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Thông Số Cơ Bản Đầy Đủ</h4>
                      <div className="grid grid-cols-3 gap-2.5 font-mono text-xs">
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">Cạnh a</span>
                          <span className="font-bold text-slate-850">{currentTriangle.a.toFixed(3)} cm</span>
                        </div>
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">Cạnh b</span>
                          <span className="font-bold text-slate-850">{currentTriangle.b.toFixed(3)} cm</span>
                        </div>
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">Cạnh c</span>
                          <span className="font-bold text-slate-850">{currentTriangle.c.toFixed(3)} cm</span>
                        </div>
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">GÓC A (∠A)</span>
                          <span className="font-bold text-emerald-700">{currentTriangle.angleA.toFixed(2)}°</span>
                        </div>
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">GÓC B (∠B)</span>
                          <span className="font-bold text-emerald-700">{currentTriangle.angleB.toFixed(2)}°</span>
                        </div>
                        <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/20 text-center">
                          <span className="text-slate-400 block mb-0.5">GÓC C (∠C)</span>
                          <span className="font-bold text-emerald-700">{currentTriangle.angleC.toFixed(2)}°</span>
                        </div>
                      </div>
                    </div>

                    {/* Geometrical Lines Length */}
                    <div>
                      <h4 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Độ Dài Các Đường Hình Học Trực Quan</h4>
                      <div className="space-y-1.5 text-xs">
                        
                        {/* Altitudes */}
                        <div className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-50">
                          <span className="font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            Bộ 3 Đường cao
                          </span>
                          <span className="font-mono text-slate-500 font-medium">
                            h_a = <span className="font-bold text-slate-800">{currentTriangle.altitudes.a.toFixed(2)}</span> | 
                            h_b = <span className="font-bold text-slate-800">{currentTriangle.altitudes.b.toFixed(2)}</span> | 
                            h_c = <span className="font-bold text-slate-800">{currentTriangle.altitudes.c.toFixed(2)}</span>
                          </span>
                        </div>

                        {/* Medians */}
                        <div className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-50">
                          <span className="font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Bộ 3 Đường trung tuyến
                          </span>
                          <span className="font-mono text-slate-500 font-medium">
                            m_a = <span className="font-bold text-slate-800">{currentTriangle.medians.a.toFixed(2)}</span> | 
                            m_b = <span className="font-bold text-slate-800">{currentTriangle.medians.b.toFixed(2)}</span> | 
                            m_c = <span className="font-bold text-slate-800">{currentTriangle.medians.c.toFixed(2)}</span>
                          </span>
                        </div>

                        {/* Bisectors */}
                        <div className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-50">
                          <span className="font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
                            Bộ 3 Đường phân giác
                          </span>
                          <span className="font-mono text-slate-500 font-medium">
                            d_a = <span className="font-bold text-slate-800">{currentTriangle.bisectors.a.toFixed(2)}</span> | 
                            d_b = <span className="font-bold text-slate-800">{currentTriangle.bisectors.b.toFixed(2)}</span> | 
                            d_c = <span className="font-bold text-slate-800">{currentTriangle.bisectors.c.toFixed(2)}</span>
                          </span>
                        </div>

                        {/* Circle Radii */}
                        <div className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-50">
                          <span className="font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                            Bán kính đường tròn ngoại tiếp (R)
                          </span>
                          <span className="font-mono font-bold text-slate-800">{currentTriangle.circumradius.toFixed(3)} cm</span>
                        </div>

                        <div className="flex justify-between items-center p-2 rounded-lg hover:bg-slate-50 transition border-b border-slate-50">
                          <span className="font-medium text-slate-600 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Bán kính đường tròn nội tiếp (r)
                          </span>
                          <span className="font-mono font-bold text-slate-800">{currentTriangle.inradius.toFixed(3)} cm</span>
                        </div>

                      </div>
                    </div>

                    {/* Educational Extra: Special Center Coordinates */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-120 flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">
                        <Sliders className="w-3.5 h-3.5 text-slate-400" />
                        <span>Tọa Độ Đỉnh &amp; Các Điểm Đặc Biệt (Giao Điểm)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 font-mono text-[9.5px] leading-tight text-slate-500">
                        <div>
                          <span className="font-bold text-slate-650 block">Các Đỉnh Tam Giác:</span>
                          A({currentTriangle.vertices.A.x.toFixed(2)}, {currentTriangle.vertices.A.y.toFixed(2)})<br />
                          B({currentTriangle.vertices.B.x.toFixed(2)}, {currentTriangle.vertices.B.y.toFixed(2)})<br />
                          C({currentTriangle.vertices.C.x.toFixed(2)}, {currentTriangle.vertices.C.y.toFixed(2)})
                        </div>
                        <div>
                          <span className="font-bold text-slate-650 block">Hội Tụ Đặc Biệt:</span>
                          Trọng tâm G({currentTriangle.centroid.x.toFixed(2)}, {currentTriangle.centroid.y.toFixed(2)})<br />
                          Trực tâm H({currentTriangle.orthocenter.x.toFixed(2)}, {currentTriangle.orthocenter.y.toFixed(2)})<br />
                          Tròn ngoại O({currentTriangle.circumcenter.x.toFixed(2)}, {currentTriangle.circumcenter.y.toFixed(2)})<br />
                          Tròn nội I({currentTriangle.incenter.x.toFixed(2)}, {currentTriangle.incenter.y.toFixed(2)})
                        </div>
                      </div>
                    </div>

                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </section>

        </div>

        {/* SECTION 4: EDUCATIONAL GLOSSARY & MATHEMATICAL PRINCIPLES */}
        <section className="mt-8 p-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs" id="glossary-section">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
            <BookOpen className="w-5 h-5 text-slate-700" />
            <span>Kiến Thức Sách Giáo Khoa Thường Thức</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed text-slate-600">
            
            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1">
                <ChevronRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                Định Lý Hàm Số Cosine &amp; Hàm Số Sine
              </h4>
              <p className="mb-2">
                Hỗ trợ giải chính xác tam giác khi biết 2 cạnh 1 góc (SAS / SSA) hoặc 3 cạnh (SSS):
              </p>
              <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-120/60 mb-2 text-center text-slate-700">
                a² = b² + c² - 2bc · cos(A)<br />
                b² = a² + c² - 2ac · cos(B)
              </div>
              <p>
                Định lý Hàm số Sine định danh độ dài sang góc thông qua bán kính R đường tròn ngoại tiếp:
              </p>
              <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-120/60 text-center text-slate-700">
                a / sin(A) = b / sin(B) = c / sin(C) = 2R
              </div>
            </div>

            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1">
                <ChevronRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                Công Thức Heron Tính Diện Tích
              </h4>
              <p className="mb-2">
                Công thức giúp giải diện tích trực tiếp từ 3 cạnh của tam giác thông qua nửa chu vi <span className="font-mono font-bold">$s$</span> mà không cần chiều cao trước:
              </p>
              <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-120/60 mb-2 text-center text-slate-700">
                 Diện tích S = √[s · (s - a) · (s - b) · (s - c)]
              </div>
              <p>
                Trong đó, nửa chu vi được tính bằng:
              </p>
              <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-120/60 text-center text-slate-700">
                s = (a + b + c) / 2
              </div>
            </div>

            <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1">
                <ChevronRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                Đường Thẳng Euler Độc Đáo
              </h4>
              <p className="mb-3">
                Trong mọi tam giác không đều, ba điểm đặc trưng gồm <span className="font-bold text-rose-600">Trực tâm H</span> (giao 3 đường cao), <span className="font-bold text-amber-600">Trọng tâm G</span> (giao 3 đường trung tuyến), và <span className="font-bold text-cyan-600">Tâm đường ngoại tiếp O</span> (giao 3 đường trung trực) luôn <span className="font-bold text-slate-800">thẳng hàng với nhau</span>.
              </p>
              <p className="mb-2">
                Đường nối liền 3 điểm này gọi là <span className="font-extrabold text-blue-600">Đường thẳng Euler</span>. Khoảng cách được bảo toàn tỉ lệ vàng theo hệ thức vectơ:
              </p>
              <div className="font-mono text-[11px] bg-white p-2 rounded border border-slate-120/60 text-center text-slate-700">
                HG = 2 · GO (hay H - O = 3(G - O))
              </div>
            </div>

          </div>
        </section>

      </main>

      {/* COMPACT FOOTER */}
      <footer className="w-full text-center py-6 text-xs text-slate-400 border-t border-slate-200/50 bg-white">
        <p>© 2026 Bộ Thiết Kế &amp; Mô Phỏng Tam Giác. Thiết kế cho mục đích giảng dạy và học tập phổ thông.</p>
        <p className="mt-1 text-[11px] font-mono text-slate-350">Platform: Google AI Studio applet • React 19 + TypeScript + Motion</p>
      </footer>

    </div>
  );
}
