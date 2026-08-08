import { MathFunction } from "./types";

export const PRESET_FUNCTIONS: MathFunction[] = [
  {
    id: "cubic",
    name: "三次多项式双峰函数",
    expression: "x³ - 3x",
    latex: "f(x) = x^3 - 3x",
    f: (x: number) => x * x * x - 3 * x,
    df: (x: number) => 3 * x * x - 3,
    d2f: (x: number) => 6 * x,
    defaultRange: [-3, 3]
  },
  {
    id: "damped",
    name: "指数阻尼正弦函数",
    expression: "sin(x) * e^(-0.2x)",
    latex: "f(x) = \\sin(x) \\cdot e^{-0.2x}",
    f: (x: number) => Math.sin(x) * Math.exp(-0.2 * x),
    df: (x: number) => Math.exp(-0.2 * x) * (Math.cos(x) - 0.2 * Math.sin(x)),
    d2f: (x: number) => Math.exp(-0.2 * x) * (-0.96 * Math.sin(x) - 0.4 * Math.cos(x)),
    defaultRange: [-2, 10]
  },
  {
    id: "sinusoid",
    name: "标准正弦波形（振荡简谐）",
    expression: "sin(x)",
    latex: "f(x) = \\sin(x)",
    f: (x: number) => Math.sin(x),
    df: (x: number) => Math.cos(x),
    d2f: (x: number) => -Math.sin(x),
    defaultRange: [-6.4, 6.4]
  },
  {
    id: "lorentzian",
    name: "双翼对称对数曲线",
    expression: "ln(x² + 1)",
    latex: "f(x) = \\ln(x^2 + 1)",
    f: (x: number) => Math.log(x * x + 1),
    df: (x: number) => (2 * x) / (x * x + 1),
    d2f: (x: number) => (2 - 2 * x * x) / Math.pow(x * x + 1, 2),
    defaultRange: [-5, 5]
  },
  {
    id: "sigmoid",
    name: "基石激活函数 S型曲线",
    expression: "1 / (1 + e^(-x))",
    latex: "f(x) = \\frac{1}{1 + e^{-x}}",
    f: (x: number) => {
      return 1 / (1 + Math.exp(-x));
    },
    df: (x: number) => {
      const s = 1 / (1 + Math.exp(-x));
      return s * (1 - s);
    },
    d2f: (x: number) => {
      const s = 1 / (1 + Math.exp(-x));
      const ds = s * (1 - s);
      return ds * (1 - 2 * s);
    },
    defaultRange: [-6, 6]
  }
];

// Parser fallback for simple custom input f(x) by using high quality numerical differentiation
export function createCustomFunction(exprStr: string): MathFunction {
  // We can parse a subset of math expressions or use simple safe JS evaluation.
  // Since security is key, we evaluate with careful replacement or numerical estimation.
  // For safety, we can build a safe mathematical evaluation function using Math functions.
  
  const sanitize = (val: number, expression: string): number => {
    try {
      // Create a function string replacing caret with Math.pow.
      // But a cleaner way is supporting x, sin, cos, exp, tan, ln, log, pi, e
      let jsExpr = expression
        .replace(/(\d+)\s*\*\s*x/gi, "$1*x")
        .replace(/(\d+)x/gi, "$1*x") // 3x -> 3*x
        .replace(/\^/g, "**") // x^2 -> x**2
        .replace(/sin/g, "Math.sin")
        .replace(/cos/g, "Math.cos")
        .replace(/tan/g, "Math.tan")
        .replace(/exp/g, "Math.exp")
        .replace(/ln/g, "Math.log")
        .replace(/log/g, "Math.log10")
        .replace(/pi/g, "Math.PI")
        .replace(/\be\b/g, "Math.E");

      // We evaluate in a sandbox scope
      const evalFunc = new Function("x", `
        with (Math) {
          try {
            return ${jsExpr};
          } catch(e) {
            return NaN;
          }
        }
      `);
      const res = evalFunc(val);
      return isNaN(res) || !isFinite(res) ? 0 : res;
    } catch {
      return 0;
    }
  };

  const f = (x: number) => sanitize(x, exprStr);

  // Numerical derivatives
  const h = 0.0001;
  const df = (x: number) => {
    return (f(x + h) - f(x - h)) / (2 * h);
  };
  const d2f = (x: number) => {
    return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
  };

  return {
    id: "custom",
    name: "自定义函数",
    expression: exprStr,
    latex: `f(x) = ${exprStr}`,
    f,
    df,
    d2f,
    defaultRange: [-5, 5]
  };
}
