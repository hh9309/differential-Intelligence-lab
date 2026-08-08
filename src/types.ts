export interface MathFunction {
  id: string;
  name: string;
  expression: string;
  latex: string;
  f: (x: number) => number;
  df: (x: number) => number; // First derivative
  d2f: (x: number) => number; // Second derivative
  defaultRange: [number, number];
}

export interface AnalysisProperty {
  name: string;
  value: string;
}

export interface CriticalPoint {
  x: string;
  y: string;
  type: string;
  description: string;
}

export interface MonotonicityInterval {
  start: string;
  end: string;
  behavior: 'increasing' | 'decreasing' | 'constant' | string;
  description: string;
}

export interface AIAnalysisResult {
  summary: string;
  properties: AnalysisProperty[];
  criticalPoints: CriticalPoint[];
  intervals: MonotonicityInterval[];
  behaviorAnalysis: string;
  exploreTips: string[];
  isFallback?: boolean;
  message?: string;
}

export interface PhysicalSimConfig {
  gravity: number;       // g (m/s^2)
  dragCoeff: number;     // c (air resistance coef)
  mass: number;          // kg
  initialVelocity: number; // m/s
  angle: number;         // degrees (for projectile motion)
  elasticity: number;    // bouncing elasticity
}

export interface SimState {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  trace: Array<{ x: number; y: number; t: number; vx: number; vy: number }>;
}

export interface GradientPoint {
  step: number;
  x: number;
  y: number;
  gradient: number;
}
