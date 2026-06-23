/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { Point, SolvedTriangle, VisualOptions } from '../types';
import { Download, ToggleLeft, Check, Grid, Info } from 'lucide-react';

interface TriangleVisualizerProps {
  triangle: SolvedTriangle;
  options: VisualOptions;
  setOptions: React.Dispatch<React.SetStateAction<VisualOptions>>;
  warning: string | null;
}

export default function TriangleVisualizer({
  triangle,
  options,
  setOptions,
  warning,
}: TriangleVisualizerProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  // SVG dimensions
  const width = 800;
  const height = 480;
  const padding = 65;

  // Compute bounding box of the triangle in local coordinates
  // where C is at (0,0), B at (a,0), A at (b*cosC, b*sinC)
  const xMin = Math.min(0, triangle.a, triangle.vertices.A.x);
  const xMax = Math.max(0, triangle.a, triangle.vertices.A.x);
  const yMin = 0;
  const yMax = triangle.vertices.A.y;

  const wTri = xMax - xMin;
  const hTri = yMax - yMin;

  // Scale factor to fit inside SVG bounds
  const scale = Math.min(
    (width - 2 * padding) / (wTri || 1),
    (height - 2 * padding) / (hTri || 1)
  );

  // Map 2D point from local space to screen space
  const map = (p: Point): Point => {
    return {
      x: (p.x - xMin) * scale + padding,
      y: height - padding - p.y * scale,
    };
  };

  // Mapped Vertices
  const pA = map(triangle.vertices.A);
  const pB = map(triangle.vertices.B);
  const pC = map(triangle.vertices.C);

  // Mapped Special Points
  const pG = map(triangle.centroid);
  const pH = map(triangle.orthocenter);
  const pI = map(triangle.incenter);
  const pO = map(triangle.circumcenter);

  // Mapped Feet points
  const pHa = map(triangle.feet.H_a);
  const pHb = map(triangle.feet.H_b);
  const pHc = map(triangle.feet.H_c);

  const pMa = map(triangle.feet.M_a);
  const pMb = map(triangle.feet.M_b);
  const pMc = map(triangle.feet.M_c);

  const pDa = map(triangle.feet.D_a);
  const pDb = map(triangle.feet.D_b);
  const pDc = map(triangle.feet.D_c);

  // Helper: vector operators
  const distance = (p1: Point, p2: Point) =>
    Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);

  const normalize = (v: Point): Point => {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
  };

  // Helper: Get outward offset for vertex label
  const getOutwardLabelPos = (V: Point, P1: Point, P2: Point, dist: number = 24): Point => {
    const u1 = normalize({ x: P1.x - V.x, y: P1.y - V.y });
    const u2 = normalize({ x: P2.x - V.x, y: P2.y - V.y });
    let bis = { x: u1.x + u2.x, y: u1.y + u2.y };
    if (Math.abs(bis.x) < 0.01 && Math.abs(bis.y) < 0.01) {
      // Degenerated straight line, use normal vector
      bis = { x: -u1.y, y: u1.x };
    }
    const uOut = normalize({ x: -bis.x, y: -bis.y });
    return {
      x: V.x + uOut.x * dist,
      y: V.y + uOut.y * dist,
    };
  };

  // Helper: Get inward offset for side length text
  const getSideTextPos = (P1: Point, P2: Point, VOpposite: Point, offsetDist: number = 18): Point => {
    const mid = { x: (P1.x + P2.x) / 2, y: (P1.y + P2.y) / 2 };
    // Normal to side
    const dSide = { x: P2.x - P1.x, y: P2.y - P1.y };
    let normal = normalize({ x: -dSide.y, y: dSide.x });
    
    // Project vector (VOpposite - mid) onto normal to check if normal points inwards
    const proj = (VOpposite.x - mid.x) * normal.x + (VOpposite.y - mid.y) * normal.y;
    // We want the text to be slightly outwards (away from VOpposite)
    if (proj > 0) {
      normal = { x: -normal.x, y: -normal.y };
    }
    return {
      x: mid.x + normal.x * offsetDist,
      y: mid.y + normal.y * offsetDist,
    };
  };

  // Helper: Render beautiful right angle symbol (Ký hiệu góc vuông)
  const drawRightAngle = (Pf: Point, Pvertex: Point, Padjacent: Point, size: number = 12) => {
    const uVert = normalize({ x: Pvertex.x - Pf.x, y: Pvertex.y - Pf.y });
    const uAdj = normalize({ x: Padjacent.x - Pf.x, y: Padjacent.y - Pf.y });
    
    // Coordinates of square vertices
    const p1 = { x: Pf.x + uVert.x * size, y: Pf.y + uVert.y * size };
    const p2 = { x: Pf.x + uVert.x * size + uAdj.x * size, y: Pf.y + uVert.y * size + uAdj.y * size };
    const p3 = { x: Pf.x + uAdj.x * size, y: Pf.y + uAdj.y * size };

    return (
      <polygon
        id="right-angle"
        points={`${Pf.x},${Pf.y} ${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
        className="fill-slate-500/10 stroke-slate-400"
        strokeWidth="1"
      />
    );
  };

  // Helper: Draw equal segment dash markers (Ký hiệu bằng nhau trên trung tuyến)
  const drawSegmentSlashes = (P1: Point, P2: Point, count: 1 | 2 = 1) => {
    const mid = { x: (P1.x + P2.x) / 2, y: (P1.y + P2.y) / 2 };
    const d = { x: P2.x - P1.x, y: P2.y - P1.y };
    const perp = normalize({ x: -d.y, y: d.x });
    const dNorm = normalize(d);
    const size = 5; // half length of tick mark

    if (count === 1) {
      return (
        <line
          x1={mid.x - perp.x * size}
          y1={mid.y - perp.y * size}
          x2={mid.x + perp.x * size}
          y2={mid.y + perp.y * size}
          className="stroke-amber-500/80"
          strokeWidth="1.5"
        />
      );
    } else {
      // 2 parallel slashes
      const o1 = { x: mid.x - dNorm.x * 2, y: mid.y - dNorm.y * 2 };
      const o2 = { x: mid.x + dNorm.x * 2, y: mid.y + dNorm.y * 2 };
      return (
        <g>
          <line
            x1={o1.x - perp.x * size}
            y1={o1.y - perp.y * size}
            x2={o1.x + perp.x * size}
            y2={o1.y + perp.y * size}
            className="stroke-amber-500/80"
            strokeWidth="1.5"
          />
          <line
            x1={o2.x - perp.x * size}
            y1={o2.y - perp.y * size}
            x2={o2.x + perp.x * size}
            y2={o2.y + perp.y * size}
            className="stroke-amber-500/80"
            strokeWidth="1.5"
          />
        </g>
      );
    }
  };

  // Helper: Draw arc for angles (Cung tròn biểu thị góc)
  const drawAngleArc = (V: Point, P1: Point, P2: Point, r: number = 22, colorClass: string = 'stroke-rose-500/60') => {
    const d1 = { x: P1.x - V.x, y: P1.y - V.y };
    const d2 = { x: P2.x - V.x, y: P2.y - V.y };
    const a1 = Math.atan2(d1.y, d1.x);
    const a2 = Math.atan2(d2.y, d2.x);
    
    let diff = a2 - a1;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    
    const sweepFlag = diff > 0 ? 1 : 0;
    const sX = V.x + r * Math.cos(a1);
    const sY = V.y + r * Math.sin(a1);
    const eX = V.x + r * Math.cos(a1 + diff);
    const eY = V.y + r * Math.sin(a1 + diff);

    return (
      <path
        d={`M ${sX} ${sY} A ${r} ${r} 0 0 ${sweepFlag} ${eX} ${eY}`}
        fill="none"
        className={colorClass}
        strokeWidth="1.5"
      />
    );
  };

  // Label Outward Positions
  const lblA = getOutwardLabelPos(pA, pB, pC);
  const lblB = getOutwardLabelPos(pB, pA, pC);
  const lblC = getOutwardLabelPos(pC, pA, pB);

  // Side Names Positioning (Offset outwards)
  // Side a (opposite A) is BC
  const lblSideA = getSideTextPos(pB, pC, pA);
  // Side b (opposite B) is AC
  const lblSideB = getSideTextPos(pA, pC, pB);
  // Side c (opposite C) is AB
  const lblSideC = getSideTextPos(pA, pB, pC);

  // Export as SVG file function
  const handleDownloadSVG = () => {
    if (!svgRef.current) return;
    const svgContent = svgRef.current.outerHTML;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tam_giac_${triangle.types.join('_').toLowerCase() || 'mophong'}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Simulation Box */}
      <div className="relative border border-slate-200/80 rounded-2xl bg-white/60 backdrop-blur-md overflow-hidden shadow-sm">
        <div className="absolute top-4 left-4 flex gap-2 items-center z-10 px-3 py-1.5 rounded-lg bg-white/80 border border-slate-100 shadow-sm text-xs font-medium text-slate-500">
          <Grid className="w-3.5 h-3.5 text-slate-400" />
          <span>Mô Phỏng Hình Học Trực Quan</span>
        </div>

        {warning && (
          <div className="absolute top-14 left-4 right-4 flex gap-2 items-start z-10 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100 text-[11px] leading-relaxed text-amber-700 animate-fade-in shadow-sm">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{warning}</span>
          </div>
        )}

        <button
          onClick={handleDownloadSVG}
          className="absolute top-4 right-4 flex gap-1.5 items-center z-10 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 shadow-sm text-xs font-semibold text-slate-700 transition"
          title="Tải tam giác về dạng file Vector SVG"
          id="btn-download-svg"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Tải file SVG</span>
        </button>

        {/* SVG Render Viewport */}
        <div className="w-full flex justify-center items-center p-3 sm:p-5 bg-gradient-to-b from-slate-50/50 to-white">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto max-w-3xl aspect-[800/480]"
          >
            {/* Grid Accents in background */}
            <defs>
              <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#f1f5f9" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#gridPattern)" />

            {/* Sub-group for interactive helper overlays */}
            
            {/* 1. Circumcircle (Ngoại tiếp) */}
            {options.showCircumcircle && triangle.circumradius && (
              <g id="circumcircle-elements">
                <circle
                  cx={pO.x}
                  cy={pO.y}
                  r={triangle.circumradius * scale}
                  fill="none"
                  className="stroke-cyan-400/55"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle cx={pO.x} cy={pO.y} r="3" className="fill-cyan-600" />
                <text x={pO.x + 6} y={pO.y - 6} className="fill-cyan-600 font-mono text-[11px] font-semibold">O (Tâm ngoại tiếp)</text>
                {/* Outlines of radius R to vertices */}
                <line x1={pO.x} y1={pO.y} x2={pC.x} y2={pC.y} className="stroke-cyan-300/40" strokeWidth="1" strokeDasharray="2 2" />
              </g>
            )}

            {/* 2. Incircle (Nội tiếp) */}
            {options.showIncircle && triangle.inradius && (
              <g id="incircle-elements">
                <circle
                  cx={pI.x}
                  cy={pI.y}
                  r={triangle.inradius * scale}
                  fill="none"
                  className="stroke-emerald-400/50"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <circle cx={pI.x} cy={pI.y} r="3" className="fill-emerald-600" />
                <text x={pI.x + 6} y={pI.y - 6} className="fill-emerald-600 font-mono text-[11px] font-semibold">I (Tâm nội tiếp)</text>
              </g>
            )}

            {/* 3. Perpendicular Bisectors (Đường trung trực) */}
            {options.showPerpBisectors && (
              <g id="perp-bisectors" className="opacity-80">
                {/* Side BC midpoint Perp */}
                <line x1={pMa.x} y1={height} x2={pMa.x} y2={0} className="stroke-teal-400" strokeWidth="1" strokeDasharray="3 3" />
                {drawRightAngle(pMa, { x: pMa.x, y: pMa.y - 20 }, pB, 10)}
                {/* Side AC midpoint Perp */}
                {(() => {
                  const dAC = { x: pA.x - pC.x, y: pA.y - pC.y };
                  const perp = normalize({ x: -dAC.y, y: dAC.x });
                  return (
                    <line
                      x1={pMb.x - perp.x * 200}
                      y1={pMb.y - perp.y * 200}
                      x2={pMb.x + perp.x * 200}
                      y2={pMb.y + perp.y * 200}
                      className="stroke-teal-400"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  );
                })()}
                {drawRightAngle(pMb, { x: pMb.x + (pC.y - pA.y), y: pMb.y - (pC.x - pA.x) }, pA, 10)}
                {/* Side AB midpoint Perp */}
                {(() => {
                  const dAB = { x: pA.x - pB.x, y: pA.y - pB.y };
                  const perp = normalize({ x: -dAB.y, y: dAB.x });
                  return (
                    <line
                      x1={pMc.x - perp.x * 200}
                      y1={pMc.y - perp.y * 200}
                      x2={pMc.x + perp.x * 200}
                      y2={pMc.y + perp.y * 200}
                      className="stroke-teal-400"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  );
                })()}
                {drawRightAngle(pMc, { x: pMc.x + (pB.y - pA.y), y: pMc.y - (pB.x - pA.x) }, pA, 10)}
              </g>
            )}

            {/* 4. Altitudes (Đường cao + Chân đường cao + Ký hiệu vuông góc) */}
            {options.showAltitudes && (
              <g id="altitudes" className="opacity-90">
                {/* Altitude from A to BC */}
                <line x1={pA.x} y1={pA.y} x2={pHa.x} y2={pHa.y} className="stroke-rose-500" strokeWidth="1.2" strokeDasharray="3 1.5" />
                {drawRightAngle(pHa, pA, pB, 11)}
                <circle cx={pHa.x} cy={pHa.y} r="2.5" className="fill-rose-500" />
                <text x={pHa.x - 3} y={pHa.y + 13} className="fill-rose-600 font-mono text-[9px] font-bold">Ha</text>

                {/* Altitude from B to AC */}
                <line x1={pB.x} y1={pB.y} x2={pHb.x} y2={pHb.y} className="stroke-rose-500" strokeWidth="1.2" strokeDasharray="3 1.5" />
                {drawRightAngle(pHb, pB, pA, 11)}
                <circle cx={pHb.x} cy={pHb.y} r="2.5" className="fill-rose-500" />
                <text x={pHb.x - 12} y={pHb.y - 3} className="fill-rose-600 font-mono text-[9px] font-bold">Hb</text>

                {/* Altitude from C to AB */}
                <line x1={pC.x} y1={pC.y} x2={pHc.x} y2={pHc.y} className="stroke-rose-500" strokeWidth="1.2" strokeDasharray="3 1.5" />
                {drawRightAngle(pHc, pC, pA, 11)}
                <circle cx={pHc.x} cy={pHc.y} r="2.5" className="fill-rose-500" />
                <text x={pHc.x - 3} y={pHc.y - 6} className="fill-rose-600 font-mono text-[9px] font-bold">Hc</text>

                {/* Orthocenter dot (H) */}
                <circle cx={pH.x} cy={pH.y} r="3" className="fill-rose-600" />
                <text x={pH.x + 6} y={pH.y - 4} className="fill-rose-600 font-mono text-[11px] font-semibold">H (Trực tâm)</text>
              </g>
            )}

            {/* 5. Medians (Đường trung tuyến + Trung điểm + Ký hiệu bằng nhau) */}
            {options.showMedians && (
              <g id="medians" className="opacity-90">
                {/* Median A to Ma */}
                <line x1={pA.x} y1={pA.y} x2={pMa.x} y2={pMa.y} className="stroke-amber-500" strokeWidth="1.2" strokeDasharray="4 2" />
                <circle cx={pMa.x} cy={pMa.y} r="2.5" className="fill-amber-500" />
                <text x={pMa.x - 3} y={pMa.y + 13} className="fill-amber-600 font-mono text-[9px] font-bold">Ma</text>
                {/* Slashes showing segment equality for BC (midpoint Ma splits BC in 2) */}
                {drawSegmentSlashes(pC, pMa, 1)}
                {drawSegmentSlashes(pMa, pB, 1)}

                {/* Median B to Mb */}
                <line x1={pB.x} y1={pB.y} x2={pMb.x} y2={pMb.y} className="stroke-amber-500" strokeWidth="1.2" strokeDasharray="4 2" />
                <circle cx={pMb.x} cy={pMb.y} r="2.5" className="fill-amber-500" />
                <text x={pMb.x - 12} y={pMb.y - 3} className="fill-amber-600 font-mono text-[9px] font-bold">Mb</text>
                {/* Slashes for AC (divided by Mb) - 2 dashes */}
                {drawSegmentSlashes(pC, pMb, 2)}
                {drawSegmentSlashes(pMb, pA, 2)}

                {/* Median C to Mc */}
                <line x1={pC.x} y1={pC.y} x2={pMc.x} y2={pMc.y} className="stroke-amber-500" strokeWidth="1.2" strokeDasharray="4 2" />
                <circle cx={pMc.x} cy={pMc.y} r="2.5" className="fill-amber-500" />
                <text x={pMc.x - 4} y={pMc.y - 6} className="fill-amber-600 font-mono text-[9px] font-bold">Mc</text>

                {/* Centroid dot (G) */}
                <circle cx={pG.x} cy={pG.y} r="3" className="fill-amber-600" />
                <text x={pG.x + 6} y={pG.y + 11} className="fill-amber-600 font-mono text-[11px] font-semibold">G (Trọng tâm)</text>
              </g>
            )}

            {/* 6. Angle Bisectors (Đường phân giác trong) */}
            {options.showBisectors && (
              <g id="bisectors" className="opacity-90">
                {/* Bisector code */}
                <line x1={pA.x} y1={pA.y} x2={pDa.x} y2={pDa.y} className="stroke-violet-500" strokeWidth="1.2" strokeDasharray="5 2.5" />
                <circle cx={pDa.x} cy={pDa.y} r="2.5" className="fill-violet-400" />
                <text x={pDa.x - 3} y={pDa.y + 13} className="fill-violet-600 font-mono text-[9px] font-bold">Da</text>

                <line x1={pB.x} y1={pB.y} x2={pDb.x} y2={pDb.y} className="stroke-violet-500" strokeWidth="1.2" strokeDasharray="5 2.5" />
                <circle cx={pDb.x} cy={pDb.y} r="2.5" className="fill-violet-400" />
                <text x={pDb.x - 12} y={pDb.y - 3} className="fill-violet-600 font-mono text-[9px] font-bold">Db</text>

                <line x1={pC.x} y1={pC.y} x2={pDc.x} y2={pDc.y} className="stroke-violet-500" strokeWidth="1.2" strokeDasharray="5 2.5" />
                <circle cx={pDc.x} cy={pDc.y} r="2.5" className="fill-violet-400" />
                <text x={pDc.x - 3} y={pDc.y - 6} className="fill-violet-600 font-mono text-[9px] font-bold">Dc</text>

                {/* Double Arcs at corners to show angle bisection */}
                {drawAngleArc(pA, pDa, pC, 15, 'stroke-violet-400/40')}
                {drawAngleArc(pA, pB, pDa, 18, 'stroke-violet-400/40')}

                {drawAngleArc(pB, pDb, pC, 15, 'stroke-violet-400/40')}
                {drawAngleArc(pB, pA, pDb, 18, 'stroke-violet-400/40')}

                {drawAngleArc(pC, pDc, pB, 15, 'stroke-violet-400/40')}
                {drawAngleArc(pC, pA, pDc, 18, 'stroke-violet-400/40')}
              </g>
            )}

            {/* 7. Euler Line (Đường thẳng Euler: O, G, H thẳng hàng) */}
            {options.showEulerLine && (
              <g id="euler-line">
                {/* Thick blue line passing through pH and pO */}
                {(() => {
                  const d = { x: pO.x - pH.x, y: pO.y - pH.y };
                  // Extend line outwards
                  const len = Math.sqrt(d.x * d.x + d.y * d.y);
                  const extend = 150 / (len || 1);
                  const x1 = pH.x - d.x * extend;
                  const y1 = pH.y - d.y * extend;
                  const x2 = pO.x + d.x * extend;
                  const y2 = pO.y + d.y * extend;
                  return (
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      className="stroke-blue-600"
                      strokeWidth="2.2"
                      strokeDasharray="8 4"
                    />
                  );
                })()}
                {/* Plot Euler points if not already shown */}
                {!options.showAltitudes && <circle cx={pH.x} cy={pH.y} r="3.5" className="fill-blue-500 stroke-white" strokeWidth="1" />}
                {!options.showMedians && <circle cx={pG.x} cy={pG.y} r="3.5" className="fill-blue-500 stroke-white" strokeWidth="1" />}
                {!options.showCircumcircle && <circle cx={pO.x} cy={pO.y} r="3.5" className="fill-blue-500 stroke-white" strokeWidth="1" />}

                <text x={Math.min(pH.x, pO.x) - 15} y={Math.max(pH.y, pO.y) + 26} className="fill-blue-700 font-sans text-xs font-bold bg-white px-1">
                  Đường thẳng Euler (H - G - O)
                </text>
              </g>
            )}

            {/* 8. Vertex Corner Arcs (Standard Interior Angles Overlay) */}
            {options.showValues && (
              <g id="interior-angle-arcs">
                {/* Angle arcs at vertices */}
                {drawAngleArc(pA, pB, pC, 24, 'stroke-emerald-500/70')}
                {drawAngleArc(pB, pA, pC, 24, 'stroke-emerald-500/70')}
                {drawAngleArc(pC, pA, pB, 24, 'stroke-emerald-500/70')}

                {/* Angle Value Texts placed slightly inside along bisector */}
                {(() => {
                  const getInwardTextPos = (V: Point, P1: Point, P2: Point, d: number = 42): Point => {
                    const u1 = normalize({ x: P1.x - V.x, y: P1.y - V.y });
                    const u2 = normalize({ x: P2.x - V.x, y: P2.y - V.y });
                    const bis = normalize({ x: u1.x + u2.x, y: u1.y + u2.y });
                    return { x: V.x + bis.x * d, y: V.y + bis.y * d };
                  };
                  const posA = getInwardTextPos(pA, pB, pC, 35);
                  const posB = getInwardTextPos(pB, pA, pC, 35);
                  const posC = getInwardTextPos(pC, pA, pB, 35);
                  return (
                    <g className="fill-emerald-800 font-mono text-[10px] font-bold text-center">
                      <text x={posA.x} y={posA.y} textAnchor="middle">{triangle.angleA.toFixed(1)}°</text>
                      <text x={posB.x} y={posB.y} textAnchor="middle">{triangle.angleB.toFixed(1)}°</text>
                      <text x={posC.x} y={posC.y} textAnchor="middle">{triangle.angleC.toFixed(1)}°</text>
                    </g>
                  );
                })()}
              </g>
            )}

            {/* 9. Core Triangle Exterior Border */}
            <polygon
              points={`${pA.x},${pA.y} ${pB.x},${pB.y} ${pC.x},${pC.y}`}
              className="fill-slate-500/5 stroke-slate-800"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {/* 10. Vertex Dots & Labels A, B, C */}
            {options.showLabels && (
              <g id="vertex-dots-labels" className="font-sans font-bold text-sm">
                {/* Vertex A */}
                <circle cx={pA.x} cy={pA.y} r="5" className="fill-slate-800 hover:scale-125 transition duration-150" />
                <text x={lblA.x} y={lblA.y + 4} textAnchor="middle" className="fill-slate-800 font-sans text-[15px] font-bold">A</text>

                {/* Vertex B */}
                <circle cx={pB.x} cy={pB.y} r="5" className="fill-slate-800 hover:scale-125 transition duration-150" />
                <text x={lblB.x} y={lblB.y + 4} textAnchor="middle" className="fill-slate-800 font-sans text-[15px] font-bold">B</text>

                {/* Vertex C */}
                <circle cx={pC.x} cy={pC.y} r="5" className="fill-slate-800 hover:scale-125 transition duration-150" />
                <text x={lblC.x} y={lblC.y + 4} textAnchor="middle" className="fill-slate-800 font-sans text-[15px] font-bold">C</text>
              </g>
            )}

            {/* 11. Side Length Label Texts */}
            {options.showValues && (
              <g id="side-lengths-texts" className="fill-slate-650 font-mono text-xs font-semibold">
                {/* Side a (BC) */}
                <text x={lblSideA.x} y={lblSideA.y + 4} textAnchor="middle" className="bg-white/80 px-1 py-0.5 rounded">
                  a = {triangle.a.toFixed(2)}
                </text>
                {/* Side b (AC) */}
                <text x={lblSideB.x} y={lblSideB.y + 4} textAnchor="middle" className="bg-white/80 px-1 py-0.5 rounded">
                  b = {triangle.b.toFixed(2)}
                </text>
                {/* Side c (AB) */}
                <text x={lblSideC.x} y={lblSideC.y + 4} textAnchor="middle" className="bg-white/80 px-1 py-0.5 rounded">
                  c = {triangle.c.toFixed(2)}
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Visual Toggles Layout */}
      <div className="p-5 border border-slate-200/80 rounded-2xl bg-white shadow-sm flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
          <ToggleLeft className="w-4 h-4 text-slate-500" />
          <span>Tùy Chọn Hiển Thị Đường Hình Học & Điểm Đặc Biệt</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* Altitude */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showAltitudes: !prev.showAltitudes }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showAltitudes
                ? 'bg-rose-50 border-rose-200/80 text-rose-800'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showAltitudes ? 'bg-rose-500 border-rose-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showAltitudes && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường cao (Altitudes)</span>
              <span className="text-[10px] text-slate-400 opacity-90">Hội tụ tại trực tâm H</span>
            </div>
          </button>

          {/* Median */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showMedians: !prev.showMedians }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showMedians
                ? 'bg-amber-50 border-amber-200/80 text-amber-800'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showMedians ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showMedians && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường trung tuyến</span>
              <span className="text-[10px] text-slate-400 opacity-90">Hội tụ tại trọng tâm G</span>
            </div>
          </button>

          {/* Bisector */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showBisectors: !prev.showBisectors }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showBisectors
                ? 'bg-violet-50 border-violet-200/80 text-violet-800'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showBisectors ? 'bg-violet-500 border-violet-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showBisectors && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường phân giác</span>
              <span className="text-[10px] text-slate-400 opacity-90">Tâm tròn nội tiếp I</span>
            </div>
          </button>

          {/* Perpendicular Bisector */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showPerpBisectors: !prev.showPerpBisectors }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showPerpBisectors
                ? 'bg-teal-50 border-teal-200/80 text-teal-800'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showPerpBisectors ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showPerpBisectors && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường trung trực</span>
              <span className="text-[10px] text-slate-400 opacity-90">Giao nhau tại Tâm O</span>
            </div>
          </button>

          {/* Incircle */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showIncircle: !prev.showIncircle }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showIncircle
                ? 'bg-emerald-50 border-emerald-200/80 text-emerald-850'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showIncircle ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showIncircle && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường tròn nội tiếp</span>
              <span className="text-[10px] text-slate-400 opacity-90">Tiếp xúc trong 3 cạnh</span>
            </div>
          </button>

          {/* Circumcircle */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showCircumcircle: !prev.showCircumcircle }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showCircumcircle
                ? 'bg-cyan-50 border-cyan-200/80 text-cyan-850'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showCircumcircle ? 'bg-cyan-500 border-cyan-500 text-white' : 'bg-white border-slate-300'}`}>
              {options.showCircumcircle && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Đường tròn ngoại tiếp</span>
              <span className="text-[10px] text-slate-400 opacity-90">Đi qua 3 đỉnh A, B, C</span>
            </div>
          </button>

          {/* Euler Line */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showEulerLine: !prev.showEulerLine }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none col-span-2 sm:col-span-1 ${
              options.showEulerLine
                ? 'bg-blue-50 border-blue-200/80 text-blue-800'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showEulerLine ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300'}`}>
              {options.showEulerLine && <Check className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-blue-700">Đường thẳng Euler</span>
              <span className="text-[10px] text-slate-400 opacity-90">Đi qua H, G, và O!</span>
            </div>
          </button>

          {/* Labels */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showLabels: !prev.showLabels }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showLabels
                ? 'bg-slate-800 border-slate-900 text-white'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showLabels ? 'bg-white border-white text-slate-800' : 'bg-white border-slate-300'}`}>
              {options.showLabels && <Check className="w-3 h-3 text-slate-800" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Nhãn Đỉnh (A, B, C)</span>
              <span className="text-[10px] text-slate-400 opacity-90">Hiển thị ký hiệu đỉnh</span>
            </div>
          </button>

          {/* Values */}
          <button
            onClick={() => setOptions((prev) => ({ ...prev, showValues: !prev.showValues }))}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium transition text-left outline-none ${
              options.showValues
                ? 'bg-slate-850 border-slate-900 text-white'
                : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200/60 text-slate-600'
            }`}
          >
            <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${options.showValues ? 'bg-white border-white text-slate-800' : 'bg-white border-slate-300'}`}>
              {options.showValues && <Check className="w-3 h-3 text-slate-800" />}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold">Độ dài & Số đo góc</span>
              <span className="text-[10px] text-slate-400 opacity-90">Hiển thị trị số trực tiếp</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
