import React, { useState, useRef, useEffect } from "react";
import { MathFunction } from "../types";
import { Play, Pause, RotateCcw, Tangent, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import MathFormula from "./MathFormula";

interface Props {
  selectedFunc: MathFunction;
}

export default function DerivativeVisualizer({ selectedFunc }: Props) {
  const [xVal, setXVal] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showTangent, setShowTangent] = useState<boolean>(true);
  const [showTriangle, setShowTriangle] = useState<boolean>(true);
  const [tracePoints, setTracePoints] = useState<Array<{ x: number; y: number }>>([]);
  const animRef = useRef<number | null>(null);

  const [isTangentHovered, setIsTangentHovered] = useState<boolean>(false);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);

  const range = selectedFunc.defaultRange;
  const rangeX = range[1] - range[0];

  // Auto-interpolate f(x) and f'(x) values
  const pointsCount = 120;
  const xCoords = Array.from({ length: pointsCount }, (_, i) => {
    return range[0] + (rangeX * i) / (pointsCount - 1);
  });

  // Calculate function curves
  const fPoints = xCoords.map(x => ({ x, y: selectedFunc.f(x) }));
  const dfPoints = xCoords.map(x => ({ x, y: selectedFunc.df(x) }));

  // Find min and max for scaling
  const fYVals = fPoints.map(p => p.y).filter(v => !isNaN(v) && isFinite(v));
  const dfYVals = dfPoints.map(p => p.y).filter(v => !isNaN(v) && isFinite(v));
  
  const fMaxY = Math.max(...fYVals, 1);
  const fMinY = Math.min(...fYVals, -1);
  const dfMaxY = Math.max(...dfYVals, 1);
  const dfMinY = Math.min(...dfYVals, -1);

  // Pad margins for nice graphing
  const fYRange = fMaxY - fMinY || 2;
  const dfYRange = dfMaxY - dfMinY || 2;
  
  const fScaleY = { min: fMinY - fYRange * 0.1, max: fMaxY + fYRange * 0.1 };
  const dfScaleY = { min: dfMinY - dfYRange * 0.1, max: dfMaxY + dfYRange * 0.1 };

  // Sync cursor when selection shifts
  useEffect(() => {
    setXVal((range[0] + range[1]) / 2);
    setTracePoints([]);
  }, [selectedFunc]);

  // Keep trail update as user hovers/slides
  useEffect(() => {
    const yVal = selectedFunc.df(xVal);
    if (!isNaN(yVal) && isFinite(yVal)) {
      setTracePoints(prev => {
        // Avoid duplicate x
        if (prev.some(p => Math.abs(p.x - xVal) < 0.05)) return prev;
        const next = [...prev, { x: xVal, y: yVal }];
        return next.sort((a, b) => a.x - b.x);
      });
    }
  }, [xVal, selectedFunc]);

  // Animation sweep
  useEffect(() => {
    if (isPlaying) {
      let lastTime = performance.now();
      const tick = (time: number) => {
        setXVal(curr => {
          let next = curr + rangeX * 0.003;
          if (next > range[1]) {
            next = range[0];
          }
          return next;
        });
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
    } else {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    }
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPlaying, rangeX, range]);

  const resetTrace = () => {
    setTracePoints([]);
    setXVal((range[0] + range[1]) / 2);
  };

  // Convert real mathematical coordinates to SVG viewport coordinates (width = 500, height = 300)
  const mapToSvg = (x: number, y: number, isDf: boolean) => {
    const svgW = 500;
    const svgH = 260;
    
    const scaleYDef = isDf ? dfScaleY : fScaleY;
    
    const xPct = (x - range[0]) / rangeX;
    const yPct = (y - scaleYDef.min) / (scaleYDef.max - scaleYDef.min);
    
    const svgX = xPct * svgW;
    const svgY = svgH - yPct * svgH; // SVG has y=0 at top
    
    return { x: svgX, y: svgY };
  };

  const getSvgPath = (pts: Array<{ x: number; y: number }>, isDf: boolean) => {
    if (pts.length === 0) return "";
    return pts
      .map((p, i) => {
        const svgPt = mapToSvg(p.x, p.y, isDf);
        return `${i === 0 ? "M" : "L"} ${svgPt.x.toFixed(1)} ${svgPt.y.toFixed(1)}`;
      })
      .join(" ");
  };

  // Zero axis placement in SVG
  const fZero = mapToSvg(0, 0, false);
  const dfZero = mapToSvg(0, 0, true);

  // Tangent line formulation
  const tX0 = xVal;
  const tY0 = selectedFunc.f(xVal);
  const slope = selectedFunc.df(xVal);

  const getTangentPath = () => {
    const tangentSpan = rangeX * 0.25; // Length of tangent line segment
    const x1 = tX0 - tangentSpan;
    const y1 = tY0 - slope * tangentSpan;
    const x2 = tX0 + tangentSpan;
    const y2 = tY0 + slope * tangentSpan;

    const pt1 = mapToSvg(x1, y1, false);
    const pt2 = mapToSvg(x2, y2, false);

    return `M ${pt1.x.toFixed(1)} ${pt1.y.toFixed(1)} L ${pt2.x.toFixed(1)} ${pt2.y.toFixed(1)}`;
  };

  const currentFPt = mapToSvg(xVal, selectedFunc.f(xVal), false);
  const currentDfPt = mapToSvg(xVal, selectedFunc.df(xVal), true);

  // Math for tangent triangle components
  const deltaXSign = xVal + rangeX * 0.12 > range[1] ? -1 : 1;
  const deltaXVal = rangeX * 0.12 * deltaXSign;
  const pt0 = currentFPt;
  const pt1 = mapToSvg(xVal + deltaXVal, selectedFunc.f(xVal), false);
  const pt2 = mapToSvg(xVal + deltaXVal, selectedFunc.f(xVal) + slope * deltaXVal, false);

  const dxHorizontal = pt1.x - pt0.x;
  const dyVertical = pt2.y - pt1.y;

  // Handle direct click on Canvas to position explorer
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>, isDf: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pctX = clickX / rect.width;
    const newVal = range[0] + pctX * rangeX;
    setXVal(Math.max(range[0], Math.min(range[1], newVal)));
  };

  return (
    <div id="derivative-visualizer-card" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Simulation Controls Panel */}
      <div className="lg:col-span-4 flex flex-col justify-between bg-white/60 p-6 rounded-2xl border border-gray-100 shadow-sm glass-panel space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-3 border border-indigo-100">
            <Tangent className="w-3 h-3" /> 数学联动观察
          </span>
          <h3 className="text-xl font-bold text-gray-800 font-display">导数与切线变化</h3>
          <p className="text-gray-500 text-xs mt-1.5 leading-relaxed">
            极小邻域内的割线逼近极限，即为瞬时斜率——导数。拖动下方滑块或在坐标轴内点击，观察原本抽象的变化速度是如何化为有形的正负高度的。
          </p>

          {/* Preset details */}
          <div className="bg-gray-50 rounded-xl p-4 mt-5 border border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400 shrink-0">研讨函数</span>
              <div className="text-right select-all max-w-[70%] overflow-x-auto scrollbar-none py-0.5">
                <MathFormula math={selectedFunc.latex} className="text-sm font-bold text-slate-800" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">当前自变量 x</span>
              <span className="font-mono text-sm font-bold text-indigo-600">
                {xVal.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">函数高度 f(x)</span>
              <span className="font-mono text-sm font-bold text-teal-600">
                {selectedFunc.f(xVal).toFixed(3)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">切线斜率 f'(x)</span>
              <span className="font-mono text-sm font-bold text-orange-600">
                {slope.toFixed(3)}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Controls */}
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-500 px-1">
              <span>x轴位置扫掠</span>
              <span>区间: [{range[0]}, {range[1]}]</span>
            </div>
            <input
              id="f-x-slider"
              type="range"
              min={range[0]}
              max={range[1]}
              step={rangeX / 300}
              value={xVal}
              onChange={(e) => setXVal(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              id="f-play-pause-btn"
              onClick={() => setIsPlaying(!isPlaying)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm font-semibold transition-all shadow-sm ${
                isPlaying
                  ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? "暂停扫掠" : "自动扫描"}
            </button>
            <button
              id="f-reset-btn"
              onClick={resetTrace}
              className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl transition-all border border-gray-200 shadow-sm"
              title="清除重置探索轨"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="border-t border-gray-100 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 cursor-pointer">
                <input
                  id="f-toggle-tangent"
                  type="checkbox"
                  checked={showTangent}
                  onChange={(e) => setShowTangent(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                显示几何切线线段
              </label>
              <span className="text-[10px] text-gray-400">已描点：{tracePoints.length}</span>
            </div>
            
            <div className="flex items-center">
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 cursor-pointer">
                <input
                  id="f-toggle-triangle"
                  type="checkbox"
                  checked={showTriangle}
                  onChange={(e) => setShowTriangle(e.target.checked)}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                显示 Δy / Δx 完整切线三角
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Coordinate Canvas plotting area */}
      <div className="lg:col-span-8 space-y-6">
        {/* Top plot f(x) */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 relative math-grid-bg">
          <div className="absolute top-3 left-4 flex items-center justify-between w-[92%] z-10 pointer-events-none">
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100 font-display">
              原函数曲线 f(x)
            </span>
            <span className="text-[10px] font-mono text-gray-400">点击画布快速放置自变量轴</span>
          </div>

          <svg
            id="f-canvas-top"
            className="w-full h-[180px] sm:h-[220px] cursor-crosshair overflow-visible mt-2"
            viewBox="0 0 500 260"
            onClick={(e) => handleSvgClick(e, false)}
          >
            {/* Grid references */}
            <g opacity="0.3">
              {Array.from({ length: 11 }).map((_, i) => {
                const tickX = range[0] + (rangeX * i) / 10;
                const pt = mapToSvg(tickX, 0, false);
                return (
                  <line
                    key={`v-${i}`}
                    x1={pt.x}
                    y1={0}
                    x2={pt.x}
                    y2={260}
                    stroke="#ccc"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                );
              })}
            </g>

            {/* Zero axes */}
            {fZero.y >= 0 && fZero.y <= 260 && (
              <line x1="0" y1={fZero.y} x2="500" y2={fZero.y} stroke="#a0aec0" strokeWidth="1.5" />
            )}
            {fZero.x >= 0 && fZero.x <= 500 && (
              <line x1={fZero.x} y1="0" x2={fZero.x} y2={260} stroke="#a0aec0" strokeWidth="1.5" />
            )}

            {/* Main curve f(x) */}
            <path
              d={getSvgPath(fPoints, false)}
              fill="none"
              stroke="#0f766e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Tangent line segment */}
            {showTangent && (
              <g
                onMouseEnter={() => setIsTangentHovered(true)}
                onMouseLeave={() => {
                  setIsTangentHovered(false);
                  setHoverPos(null);
                }}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                  if (rect) {
                    setHoverPos({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top
                    });
                  }
                }}
              >
                {/* Invisible wide mouse interactive hit area to make hovering easier */}
                <path
                  d={getTangentPath()}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                  className="cursor-pointer"
                  style={{ pointerEvents: "all" }}
                />
                {/* Decorative & interactive motion tangent segment */}
                <motion.path
                  d={getTangentPath()}
                  fill="none"
                  stroke="#ea580c"
                  strokeDasharray={isTangentHovered ? "none" : "4 2"}
                  className="pointer-events-none"
                  animate={{ 
                    d: getTangentPath(),
                    strokeWidth: isTangentHovered ? 4.5 : 2,
                    stroke: isTangentHovered ? "#dd6b20" : "#ea580c"
                  }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
              </g>
            )}

            {/* Tangent Triangle (Δy / Δx) */}
            {showTriangle && (
              <g className="transition-opacity duration-300">
                {/* Horizontal legacy leg (Δx) */}
                <motion.line
                  x1={pt0.x}
                  y1={pt0.y}
                  x2={pt1.x}
                  y2={pt1.y}
                  stroke="#3b82f6"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                  animate={{ x1: pt0.x, y1: pt0.y, x2: pt1.x, y2: pt1.y }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
                {/* Vertical legacy leg (Δy) */}
                <motion.line
                  x1={pt1.x}
                  y1={pt1.y}
                  x2={pt2.x}
                  y2={pt2.y}
                  stroke="#10b981"
                  strokeWidth="2"
                  strokeDasharray="3 3"
                  animate={{ x1: pt1.x, y1: pt1.y, x2: pt2.x, y2: pt2.y }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />
                
                {/* Right angle corner symbol */}
                {Math.abs(dxHorizontal) > 1 && Math.abs(dyVertical) > 1 && (
                  <motion.path
                    d={`M ${pt1.x - Math.sign(dxHorizontal) * 8} ${pt1.y} 
                        L ${pt1.x - Math.sign(dxHorizontal) * 8} ${pt1.y + Math.sign(dyVertical) * 8} 
                        L ${pt1.x} ${pt1.y + Math.sign(dyVertical) * 8}`}
                    fill="none"
                    stroke="#94a3b8"
                    strokeWidth="1.2"
                    animate={{
                      d: `M ${pt1.x - Math.sign(dxHorizontal) * 8} ${pt1.y} 
                          L ${pt1.x - Math.sign(dxHorizontal) * 8} ${pt1.y + Math.sign(dyVertical) * 8} 
                          L ${pt1.x} ${pt1.y + Math.sign(dyVertical) * 8}`
                    }}
                    transition={{ type: "spring", stiffness: 350, damping: 28 }}
                  />
                )}

                {/* Hypotenuse (portion of the tangent line showing slope) */}
                <motion.line
                  x1={pt0.x}
                  y1={pt0.y}
                  x2={pt2.x}
                  y2={pt2.y}
                  stroke="#ef4444"
                  strokeWidth="2"
                  animate={{ x1: pt0.x, y1: pt0.y, x2: pt2.x, y2: pt2.y }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                />

                {/* Text Label Δx */}
                <motion.text
                  x={(pt0.x + pt1.x) / 2}
                  y={pt0.y + (dyVertical >= 0 ? -6 : 14)}
                  fill="#1d4ed8"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                  className="font-mono"
                  animate={{ x: (pt0.x + pt1.x) / 2, y: pt0.y + (dyVertical >= 0 ? -6 : 14) }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                >
                  Δx = {Math.abs(deltaXVal).toFixed(2)}
                </motion.text>

                {/* Text Label Δy */}
                <motion.text
                  x={pt1.x + (dxHorizontal >= 0 ? 8 : -8)}
                  y={(pt1.y + pt2.y) / 2 + 4}
                  fill="#047857"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor={dxHorizontal >= 0 ? "start" : "end"}
                  className="font-mono"
                  animate={{ x: pt1.x + (dxHorizontal >= 0 ? 8 : -8), y: (pt1.y + pt2.y) / 2 + 4 }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                >
                  Δy = {Math.abs(slope * deltaXVal).toFixed(2)}
                </motion.text>

                {/* Text Label Slope (f'(x) = Δy/Δx) */}
                <motion.g
                  transform={`translate(${(pt0.x + pt2.x) / 2}, ${(pt0.y + pt2.y) / 2 - 12})`}
                  animate={{ transform: `translate(${(pt0.x + pt2.x) / 2}, ${(pt0.y + pt2.y) / 2 - 12})` }}
                  transition={{ type: "spring", stiffness: 350, damping: 28 }}
                >
                  <rect
                    x="-42"
                    y="-9"
                    width="84"
                    height="18"
                    rx="4"
                    fill="white"
                    stroke="#ef4444"
                    strokeWidth="1"
                    opacity="0.9"
                  />
                  <text
                    x="0"
                    y="3"
                    fill="#ef4444"
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="font-mono"
                  >
                    斜率 k = {slope.toFixed(2)}
                  </text>
                </motion.g>
              </g>
            )}

            {/* Highlighted exploration point on f(x) */}
            {currentFPt.y >= 0 && currentFPt.y <= 260 && (
              <g>
                <motion.circle
                  cx={currentFPt.x}
                  cy={currentFPt.y}
                  r="6"
                  fill="#0f766e"
                  className="animate-pulse"
                  animate={{ cx: currentFPt.x, cy: currentFPt.y }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
                <motion.circle
                  cx={currentFPt.x}
                  cy={currentFPt.y}
                  r="3"
                  fill="#ffffff"
                  animate={{ cx: currentFPt.x, cy: currentFPt.y }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
                {/* Vertical projection line to x axis */}
                <motion.line
                  x1={currentFPt.x}
                  y1={currentFPt.y}
                  x2={currentFPt.x}
                  y2={fZero.y >= 0 && fZero.y <= 260 ? fZero.y : 260}
                  stroke="#a0aec0"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  animate={{
                    x1: currentFPt.x,
                    y1: currentFPt.y,
                    x2: currentFPt.x,
                    y2: fZero.y >= 0 && fZero.y <= 260 ? fZero.y : 260
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
              </g>
            )}
          </svg>

          {/* Elegant float tooltip upon hovering the tangent segment */}
          {showTangent && isTangentHovered && hoverPos && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="absolute pointer-events-none bg-slate-900/95 text-white text-xs px-3 py-2 rounded-xl shadow-lg border border-slate-700/50 backdrop-blur-sm z-50 flex flex-col gap-1 font-sans"
              style={{
                left: hoverPos.x,
                top: hoverPos.y - 15,
                transform: "translate(-50%, -100%)",
              }}
              transition={{ duration: 0.12, ease: "easeOut" }}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                <span>切线斜率 (导数极值)</span>
              </div>
              <div className="font-mono text-[10.5px] text-orange-400 bg-black/40 px-2 py-0.5 rounded border border-orange-500/10 flex justify-between gap-3">
                <span>f'({xVal.toFixed(2)})</span>
                <span className="font-bold">{slope.toFixed(4)}</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Bottom plot f'(x) */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 relative math-grid-bg">
          <div className="absolute top-3 left-4 flex items-center justify-between w-[92%] z-10 pointer-events-none">
            <span className="text-xs font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-100 font-display">
              导函数曲线 f'(x)
            </span>
            <span className="text-[10px] text-gray-500 font-sans">
              橙色虚点为随时间扫过并记录的“瞬时斜率迹”
            </span>
          </div>

          <svg
            id="f-canvas-bottom"
            className="w-full h-[180px] sm:h-[220px] cursor-crosshair overflow-visible mt-2"
            viewBox="0 0 500 260"
            onClick={(e) => handleSvgClick(e, true)}
          >
            {/* Grid references */}
            <g opacity="0.3">
              {Array.from({ length: 11 }).map((_, i) => {
                const tickX = range[0] + (rangeX * i) / 10;
                const pt = mapToSvg(tickX, 0, true);
                return (
                  <line
                    key={`v-df-${i}`}
                    x1={pt.x}
                    y1={0}
                    x2={pt.x}
                    y2={260}
                    stroke="#ccc"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                );
              })}
            </g>

            {/* Zero axes */}
            {dfZero.y >= 0 && dfZero.y <= 260 && (
              <line x1="0" y1={dfZero.y} x2="500" y2={dfZero.y} stroke="#a0aec0" strokeWidth="1.5" />
            )}
            {dfZero.x >= 0 && dfZero.x <= 500 && (
              <line x1={dfZero.x} y1="0" x2={dfZero.x} y2={260} stroke="#a0aec0" strokeWidth="1.5" />
            )}

            {/* Background reference exact dF curve */}
            <path
              d={getSvgPath(dfPoints, true)}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="2"
              strokeDasharray="2 2"
            />

            {/* Traced slope stamping dots */}
            {tracePoints.map((p, i) => {
              const pt = mapToSvg(p.x, p.y, true);
              if (pt.y < 0 || pt.y > 260) return null;
              return <circle key={i} cx={pt.x} cy={pt.y} r="2" fill="#ea580c" opacity="0.6" />;
            })}

            {/* Active analytical derivative path tracing */}
            <motion.path
              d={getSvgPath(dfPoints.filter(p => p.x <= xVal), true)}
              fill="none"
              stroke="#ea580c"
              strokeWidth="2.5"
              strokeLinecap="round"
              animate={{ d: getSvgPath(dfPoints.filter(p => p.x <= xVal), true) }}
              transition={{ type: "tween", ease: "easeInOut", duration: 0.15 }}
            />

            {/* Active exploration point on f'(x) */}
            {currentDfPt.y >= 0 && currentDfPt.y <= 260 && (
              <g>
                <motion.circle
                  cx={currentDfPt.x}
                  cy={currentDfPt.y}
                  r="6"
                  fill="#ea580c"
                  className="animate-pulse"
                  animate={{ cx: currentDfPt.x, cy: currentDfPt.y }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
                <motion.circle
                  cx={currentDfPt.x}
                  cy={currentDfPt.y}
                  r="3"
                  fill="#ffffff"
                  animate={{ cx: currentDfPt.x, cy: currentDfPt.y }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
                {/* Vertical projection line to x axis */}
                <motion.line
                  x1={currentDfPt.x}
                  y1={currentDfPt.y}
                  x2={currentDfPt.x}
                  y2={dfZero.y >= 0 && dfZero.y <= 260 ? dfZero.y : 260}
                  stroke="#a0aec0"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                  animate={{
                    x1: currentDfPt.x,
                    y1: currentDfPt.y,
                    x2: currentDfPt.x,
                    y2: dfZero.y >= 0 && dfZero.y <= 260 ? dfZero.y : 260
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 28 }}
                />
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
