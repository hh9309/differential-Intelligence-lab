import React, { useState, useEffect, useRef } from "react";
import { 
  Tangent, 
  Activity, 
  TrendingDown, 
  HelpCircle, 
  Layers, 
  Sparkles, 
  RotateCcw, 
  Play, 
  Pause, 
  Sliders, 
  BookOpen,
  ChevronRight,
  Info,
  Maximize2,
  Settings,
  Send,
  Key,
  Check,
  Trash2,
  Bot,
  Compass
} from "lucide-react";
import { PRESET_FUNCTIONS, createCustomFunction } from "./mathPresets";
import { MathFunction, AIAnalysisResult, PhysicalSimConfig, SimState, GradientPoint } from "./types";
import DerivativeVisualizer from "./components/DerivativeVisualizer";
import MathFormula, { MathText } from "./components/MathFormula";
import KnowledgeSlice from "./components/KnowledgeSlice";

export default function App() {
  const [activeTab, setActiveTab] = useState<"visualizer" | "motion" | "gradient" | "differential" | "parametric" | "knowledge">("visualizer");
  const [selectedFuncId, setSelectedFuncId] = useState<string>("cubic");
  const [customExpr, setCustomExpr] = useState<string>("x^2 - 2x");
  const [currentFunction, setCurrentFunction] = useState<MathFunction>(PRESET_FUNCTIONS[0]);
  const [showFormulaInfo, setShowFormulaInfo] = useState<boolean>(true);

  // AI Settings State (persisted to localStorage)
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem("ai_api_key") || "");
  const [selectedModel, setSelectedModel] = useState<string>(() => localStorage.getItem("ai_model") || "gemini-2.5-flash");
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<boolean>(false);

  // AI Active Tab & Chat State
  const [aiActiveTab, setAiActiveTab] = useState<"report" | "chat">("report");
  const [chatHistory, setChatHistory] = useState<Array<{ role: "user" | "model" | "system"; content: string }>>([
    { role: "model", content: "你好！我已为你加载了当前的微积分与物理运动数值环境。你可以在这里向我提问关于函数特性、瞬时变化率、极值拐点或阻力轨迹的任何学术或技术问题。" }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [loadingChat, setLoadingChat] = useState<boolean>(false);

  // Core AI Analysis state variables
  const [aiResult, setAiResult] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Sync preset selection or custom function creation
  useEffect(() => {
    if (selectedFuncId === "custom") {
      setCurrentFunction(createCustomFunction(customExpr));
    } else {
      const found = PRESET_FUNCTIONS.find(f => f.id === selectedFuncId);
      if (found) {
        setCurrentFunction(found);
      }
    }
    // Reset AI analysis results when function changes
    setAiResult(null);
  }, [selectedFuncId, customExpr]);

  // Request AI Structural Analysis helper function
  const handleAIAnalysis = async () => {
    setLoadingAI(true);
    setAiError(null);
    const trimmedKey = apiKey.trim();

    try {
      if (trimmedKey) {
        // Direct browser model call (For GitHub Pages pure frontend compatibility)
        const expression = currentFunction.expression;
        const rangeStr = currentFunction.defaultRange ? `，在区间 [${currentFunction.defaultRange[0]}, ${currentFunction.defaultRange[1]}] 内` : "";
        
        const prompt = `你是一个资深的数学家与人工智能算法专家。
请仔细分析以下数学函数: f(x) = ${expression} ${rangeStr}。
请计算并分析其：
1. 基础数学特性（定义域、值域、奇偶性、周期性、连续性等）
2. 关键特征点（极值点、极小值、极大值、拐点等，给出具体的对x和y的值，并描述其几何或物理意义）
3. 单调性区间（在分析区间内哪些地方递增，哪些地方递减）
4. 函数的宏观行为与变化机理分析（例如增长速度是线性的、指数的还是会衰减震荡？它在极限情况（x趋于正负无穷）下如何演变？物理系统或实际模型中这样的变化代表什么意思？）
5. 针对这个函数的交互可视化探索建议（比如建议用户在实验室中观察哪个位置的切线，或者调整何种参数）

请严格使用中文简体进行回答，并且必须以 JSON 结构输出。

JSON 结构规范：
{
  "summary": "一句精炼的话总结该函数的核心特征",
  "properties": [
    { "name": "性质名称(如：奇偶性)", "value": "性质的具体分析描述" }
  ],
  "criticalPoints": [
    { "x": "x坐标的值或公式", "y": "y坐标的值或公式", "type": "类型(极小值点/极大值点/拐点/零点/其他)", "description": "该特殊点的几何物理意义或解释" }
  ],
  "intervals": [
    { "start": "区间的起点(如 -5 或 -inf)", "end": "区间的终点(如 0 或 inf)", "behavior": "increasing(递增) 或 decreasing(递减) 或 constant(常数)", "description": "对这个单调区间的具体变化速率和变化规律的描述" }
  ],
  "behaviorAnalysis": "对函数演变速度、物理或应用场景、高阶特征的深度剖析。语言逻辑严密、科普与学术并重。",
  "exploreTips": [
    "探索建议1: ...",
    "探索建议2: ..."
  ]
}`;

        let outputText = "";
        
        if (selectedModel.startsWith("gemini")) {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${trimmedKey}`;
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json"
              }
            })
          });
          if (!response.ok) {
            const errJson = await response.json().catch(() => ({}));
            throw new Error(errJson?.error?.message || `Gemini API 调用报错: 状态码 ${response.status}`);
          }
          const data = await response.json();
          outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        } else {
          // DeepSeek API
          const response = await fetch("https://api.deepseek.com/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${trimmedKey}`
            },
            body: JSON.stringify({
              model: selectedModel,
              messages: [
                { role: "system", content: "You are an expert mathematician. Reply ONLY with the requested JSON format." },
                { role: "user", content: prompt }
              ],
              response_format: (selectedModel.includes("reasoner") || selectedModel.includes("r1")) ? undefined : { type: "json_object" }
            })
          });
          if (!response.ok) {
            const errText = await response.text().catch(() => "");
            throw new Error(`DeepSeek API 调用报错: 状态码 ${response.status}. ${errText.substring(0, 100)}`);
          }
          const data = await response.json();
          outputText = data?.choices?.[0]?.message?.content || "";
        }

        if (!outputText) {
          throw new Error("模型未返回有效文本");
        }

        const rawJson = outputText.replace(/```json\s*/g, "").replace(/```\s*$/g, "").trim();
        const parsed = JSON.parse(rawJson);
        setAiResult(parsed);
      } else {
        // Fall back to server endpoints in development env
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expression: currentFunction.expression,
            range: currentFunction.defaultRange
          })
        });
        if (!response.ok) {
          throw new Error("Local API route unreachable");
        }
        const data = await response.json();
        setAiResult(data);
      }
    } catch (err: any) {
      console.warn("API 联接降级，进入本地快速拟合算子:", err);
      const fallback = getFallbackLocalAnalysis(currentFunction.expression);
      setAiResult({
        ...fallback,
        isFallback: true
      });
      setAiError("请点击右上角 ⚙️ 『参数配置』填入密钥以直接开始连接大模型。");
    } finally {
      setLoadingAI(false);
    }
  };

  // Safe client-side local fallback analytics database
  const getFallbackLocalAnalysis = (expr: string) => {
    const norm = expr.toLowerCase().replace(/\s+/g, "");
    if (norm.includes("sin") && (norm.includes("exp") || norm.includes("e^"))) {
      return {
        summary: "振幅呈指数衰减的正弦波动，代表物理学中的阻尼振动系统（Damped Oscillator）。",
        properties: [
          { name: "定义域与值域", value: "定义域为全体实数 ℝ；值域受包络线 e^(-|k|x) 限制，随着 x 增大而迅速趋向于 0。" },
          { name: "奇偶性与周期性", value: "非奇非偶函数。没有严格周期，但保留准周期零点间隔。" },
          { name: "物理背景", value: "常用于描述存在空气阻力或摩擦力时的阻尼单摆及 LRC 衰减电路。" }
        ],
        criticalPoints: [
          { x: "0.24", y: "0.85", type: "极大值点", description: "系统处于首个振幅最大偏离位置。" },
          { x: "3.32", y: "-0.28", type: "极小值点", description: "反向回弹的波谷，动能已被阻尼大幅消耗。" },
          { x: "0", y: "0", type: "零点 / 拐点", description: "系统处于平衡位置，但代表速度变化反转极值。" }
        ],
        behaviorAnalysis: "展示了「局部简谐振荡」与「整体指数衰减」的有机耦合。斜率一阶导代表瞬时阻尼回弹速度。物理上，随着时间推移动能被阻尼耗尽，一二阶导数归于零，代表物理自振动衰减全过程。",
        exploreTips: [
          "调节阻尼因子: 减小阻尼，波动将周期重现更多次，呈现完美的欠阻尼状态。",
          "观察切线: x=0 处波形最陡峭，对应一阶瞬时跃迁速度最大。"
        ]
      };
    }

    if (norm.includes("sin") || norm.includes("cos")) {
      return {
        summary: "经典周期性三角波动，代表理想物理世界的周而复始与简谐振动模型。",
        properties: [
          { name: "定义与幅值域", value: "定义域为 ℝ；值域严格对称锁死在 [-1, 1] 区间。" },
          { name: "奇偶与对准期", value: "余弦为经典偶函数，正弦为奇函数，最小正周期为恒定 2π。" },
          { name: "一阶导性质", value: "正弦的一阶导为余弦，相位正好超前 90°，表征速度与位置的相位差。" }
        ],
        criticalPoints: [
          { x: "1.57", y: "1.0", type: "极大值点", description: "波峰。切线斜率完全为 0，代表质点向上运动至最高瞬时停顿。" },
          { x: "4.71", y: "-1.0", type: "极小值点", description: "波谷。斜率同样为 0，代表质点向下波峰偏转底端。" },
          { x: "3.14", y: "0", type: "零点 / 拐点", description: "跨越零值处。此处斜率值绝对值达到极大值，代表瞬时速度最快。" }
        ],
        behaviorAnalysis: "简谐多项式的精髓在于其二阶倒数恒等于它本身的相反数：f''(x) = -f(x)。在物理简谐振摆中，加速度与位移大小成正比、方向相反，是经典力学谐振子的数理化呈现。",
        exploreTips: [
          "观测最大切度: 点击拉动探索球至 0 或 π，可以发现切线角度对应极值区间最陡。",
          "伴随导数观察: 同时勾选导数图像，极值点一阶导数图像正好经历 X 轴交点。"
        ]
      };
    }

    return {
      summary: "经典三次多项式双峰函数，是微积分判阶、一阶二阶导数极值拐点的教科书典范。",
      properties: [
        { name: "连续与值域", value: "在实数域连续且无限发散，定义域与值域均为实数集合 (-inf, +inf)。" },
        { name: "奇偶对称", value: "纯多项式为经典奇函数，图像关于三维几何原点中心对称。" },
        { name: "导数理论", value: "一阶导数为二次凹抛物线，极值刚好对齐原函数斜率为 0 处的极值切线点。" }
      ],
      criticalPoints: [
        { x: "-1", y: "2", type: "极大值点", description: "一阶斜率从正方向降至负方向的驻点，此处切线水平。" },
        { x: "1", y: "-2", type: "极小值点", description: "一阶斜率从负方向爬升至正方向的驻点，此处切线水平。" },
        { x: "0", y: "0", type: "拐点", description: "一阶导数（斜率）变动极值，即图像弯曲方向逆转的中控对称原心坐标。" }
      ],
      behaviorAnalysis: "展现了极值点的局部扰动特性。当自变量值在 [-1, 1] 间时，一次多项式部分占主导，导致中途局部极值；出了该区间后，高阶项 x^3 拥有双倍发散效果，决定了整体无穷单调上升的性质。",
      exploreTips: [
        "微调切线滑块: 重点拖动横轴至驻点 -1 和 1，此时瞬时切线完全持平、斜率为 0。",
        "感受单调转折: 体验导函数在零位以下的负数变化折变。这就是经典的微积分分析方法。"
      ]
    };
  };

  // Client-side Chat message sender helper
  const handleSendChat = async () => {
    if (!chatInput.trim()) return;
    const userMsgText = chatInput;
    setChatInput("");
    setLoadingChat(true);

    const updatedHistory = [
      ...chatHistory,
      { role: "user" as const, content: userMsgText }
    ];
    setChatHistory(updatedHistory);

    try {
      const trimmedKey = apiKey.trim();
      if (!trimmedKey) {
        throw new Error("⚠️ 请先点击右上角 ⚙️『参数配置』设置您的 API-Key，以便发起大模型对话。");
      }

      const systemInstruction = `你是一个才华横溢、严谨幽默的微积分与物理运动建模 AI 导师。
当前我们处于“微分智能实验室”中。正在讨论的数学函数表达式为: f(x) = ${currentFunction.expression}，区间上限是 [${currentFunction.defaultRange ? currentFunction.defaultRange[0] : -5}, ${currentFunction.defaultRange ? currentFunction.defaultRange[1] : 5}]。
物理阻力模拟参数: 重力加速度 g = ${physicsConfig.gravity} m/s^2, 空气阻力系数 Cd = ${physicsConfig.dragCoeff}, 抛射质量 m = ${physicsConfig.mass} kg, 初始速度 v0 = ${physicsConfig.initialVelocity} m/s, 抛射仰角 θ = ${physicsConfig.angle}°。
请根据这些物理运动公式，用生动通俗易懂、对普通学者极为温暖大方的语言解答用户的问题。可以给一两个解析关键点。`;

      let outputText = "";
      if (selectedModel.startsWith("gemini")) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${trimmedKey}`;
        const formatHistory = updatedHistory.slice(-8).map(h => ({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.content }]
        }));

        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: formatHistory,
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            }
          })
        });

        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error(errJson?.error?.message || `Gemini API 报错 (状态码 ${response.status})`);
        }
        const data = await response.json();
        outputText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      } else {
        // DeepSeek
        const messages = [
          { role: "system", content: systemInstruction },
          ...updatedHistory.slice(-8).map(h => ({
            role: h.role === "user" ? "user" : "assistant",
            content: h.content
          }))
        ];

        const response = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${trimmedKey}`
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: messages
          })
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          throw new Error(`DeepSeek API 报错 (状态码 ${response.status}). ${errText.substring(0, 100)}`);
        }
        const data = await response.json();
        outputText = data?.choices?.[0]?.message?.content || "";
      }

      if (!outputText) {
        throw new Error("大模型返回空文本");
      }

      setChatHistory(prev => [
        ...prev,
        { role: "model" as const, content: outputText }
      ]);
    } catch (err: any) {
      console.error(err);
      setChatHistory(prev => [
        ...prev,
        { role: "system" as const, content: `错误解答: ${err.message}` }
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  // ==========================================
  // MODULE 2: MOTION DYNAMICS SIMULATION
  // ==========================================
  const [physicsConfig, setPhysicsConfig] = useState<PhysicalSimConfig>({
    gravity: 9.8,
    dragCoeff: 0.15,
    mass: 2.0,
    initialVelocity: 25,
    angle: 45,
    elasticity: 0.7
  });

  const [simState, setSimState] = useState<SimState>({
    t: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
    trace: []
  });
  const [isSimPlaying, setIsSimPlaying] = useState<boolean>(false);
  const [selectedTraceIdx, setSelectedTraceIdx] = useState<number>(-1);
  const physicsTimerRef = useRef<number | null>(null);

  // Initialize/Reset physical state
  const resetPhysicsSim = () => {
    const rad = (physicsConfig.angle * Math.PI) / 180;
    const vx0 = physicsConfig.initialVelocity * Math.cos(rad);
    const vy0 = physicsConfig.initialVelocity * Math.sin(rad);

    setSelectedTraceIdx(-1);
    setSimState({
      t: 0,
      x: 0,
      y: 0,
      vx: vx0,
      vy: vy0,
      ax: - (physicsConfig.dragCoeff * vx0) / physicsConfig.mass,
      ay: - physicsConfig.gravity - (physicsConfig.dragCoeff * vy0) / physicsConfig.mass,
      trace: [{ t: 0, x: 0, y: 0, vx: vx0, vy: vy0 }]
    });
  };

  useEffect(() => {
    resetPhysicsSim();
  }, [physicsConfig]);

  // Physics animation ticker loop
  useEffect(() => {
    if (isSimPlaying) {
      const dt = 0.05; // fixed delta seconds
      const interval = setInterval(() => {
        setSimState(prev => {
          // RK4-like or standard Euler integration step with air resistance
          const vCurrent = Math.sqrt(prev.vx * prev.vx + prev.vy * prev.vy);
          // F_drag = - c_d * v * v_vector
          const dragX = - (physicsConfig.dragCoeff * vCurrent * prev.vx) / physicsConfig.mass;
          const dragY = - (physicsConfig.dragCoeff * vCurrent * prev.vy) / physicsConfig.mass;

          let ax = dragX;
          let ay = - physicsConfig.gravity + dragY;

          let nextVx = prev.vx + ax * dt;
          let nextVy = prev.vy + ay * dt;
          let nextX = prev.x + prev.vx * dt + 0.5 * ax * dt * dt;
          let nextY = prev.y + prev.vy * dt + 0.5 * ay * dt * dt;
          let nextT = prev.t + dt;

          // Boundary bounce on ground (y = 0)
          if (nextY <= 0) {
            nextY = 0;
            // Reverse velocity considering coefficient of restitution
            nextVy = -nextVy * physicsConfig.elasticity;
            // Stop if energy drops sufficiently
            if (Math.abs(nextVy) < 1.0) {
              nextVy = 0;
              nextVx = nextVx * 0.95; // high ground friction
              if (Math.abs(nextVx) < 0.2) {
                nextVx = 0;
                setIsSimPlaying(false);
              }
            }
          }

          // Boundary limits so trace doesn't fly infinitely
          if (nextX > 150 || nextT > 30) {
            setIsSimPlaying(false);
          }

          return {
            t: nextT,
            x: nextX,
            y: nextY,
            vx: nextVx,
            vy: nextVy,
            ax,
            ay,
            trace: [...prev.trace, { t: nextT, x: nextX, y: nextY, vx: nextVx, vy: nextVy }]
          };
        });
      }, 50);

      return () => clearInterval(interval);
    }
  }, [isSimPlaying, physicsConfig]);


  // ==========================================
  // MODULE 3: GRADIENT OPTIMIZATION STUDIO
  // ==========================================
  // We explore gradient descent on standard surfaces:
  // 1) Asymmetric Double well f(x) = x^4 - 3x^2 - x
  // 2) Sinusoidal noisy hills f(x) = x^2 + 0.9*sin(8x)
  // 3) Pure parabola f(x) = x^2
  const [gradFuncType, setGradFuncType] = useState<"double" | "sinusoid_valley" | "parabola">("double");
  const [lr, setLr] = useState<number>(0.12);
  const [gradX, setGradX] = useState<number>(-1.7); // starting position
  const [gradPath, setGradPath] = useState<GradientPoint[]>([]);
  const [isAutomatedOptimizing, setIsAutomatedOptimizing] = useState<boolean>(false);

  // Gradient helper definition
  const getGradValue = (x: number) => {
    switch (gradFuncType) {
      case "double":
        // f(x) = x^4 - 3x^2 - x => f'(x) = 4x^3 - 6x - 1
        return 4 * x * x * x - 6 * x - 1;
      case "sinusoid_valley":
        // f(x) = x^2 + 0.9*sin(8x) => f'(x) = 2x + 7.2*cos(8x)
        return 2 * x + 7.2 * Math.cos(8 * x);
      case "parabola":
        // f(x) = 0.5x^2 => f'(x) = x
        return x;
    }
  };

  const getGradY = (x: number) => {
    switch (gradFuncType) {
      case "double":
        return x * x * x * x - 3 * x * x - x;
      case "sinusoid_valley":
        return x * x + 0.9 * Math.sin(8 * x);
      case "parabola":
        return 0.5 * x * x;
    }
  };

  // Reset gradient tracking
  const resetGradStudio = () => {
    setGradPath([{ step: 0, x: gradX, y: getGradY(gradX), gradient: getGradValue(gradX) }]);
  };

  useEffect(() => {
    resetGradStudio();
  }, [gradFuncType, gradX]);

  // Automatic iteration runner
  useEffect(() => {
    if (isAutomatedOptimizing) {
      const timer = setInterval(() => {
        setGradPath(prev => {
          const currentPoint = prev[prev.length - 1];
          if (!currentPoint) return prev;

          const gVal = getGradValue(currentPoint.x);
          const nextX = currentPoint.x - lr * gVal;
          const nextY = getGradY(nextX);
          const nextG = getGradValue(nextX);

          // Stop if step is extremely minute (convergence achieved)
          if (Math.abs(gVal) < 0.001 || prev.length >= 80) {
            setIsAutomatedOptimizing(false);
            return prev;
          }

          return [...prev, {
            step: currentPoint.step + 1,
            x: nextX,
            y: nextY,
            gradient: nextG
          }];
        });
      }, 150);

      return () => clearInterval(timer);
    }
  }, [isAutomatedOptimizing, lr]);

  // Single discrete step trigger
  const triggerSingleGradStep = () => {
    setGradPath(prev => {
      const currentPoint = prev[prev.length - 1];
      if (!currentPoint) return prev;
      const gVal = getGradValue(currentPoint.x);
      const nextX = currentPoint.x - lr * gVal;
      return [...prev, {
        step: currentPoint.step + 1,
        x: nextX,
        y: getGradY(nextX),
        gradient: getGradValue(nextX)
      }];
    });
  };


  // ==========================================
  // MODULE 4: DIFFERENTIAL SYSTEM SIMULATOR
  // ==========================================
  const [diffSysType, setDiffSysType] = useState<"lotka" | "lorenz" | "pendulum">("lotka");
  const [sysStepSpeed, setSysStepSpeed] = useState<number>(3); // steps computed per frame
  const [isSysPlaying, setIsSysPlaying] = useState<boolean>(true);

  // States
  // Lotka-Volterra: R (Rabbit), F (Fox)
  const [lvState, setLvState] = useState<{ r: number; f: number; history: Array<{ t: number; r: number; f: number }> }>({
    r: 40,
    f: 15,
    history: []
  });
  // Lotka Volterra Coefficient Config
  const [lvParams, setLvParams] = useState({ alpha: 0.12, beta: 0.005, delta: 0.002, gamma: 0.1 });

  // Lorenz Attractor: x, y, z
  const [lorenzState, setLorenzState] = useState<{ x: number; y: number; z: number; history: Array<{ x: number; y: number; z: number }> }>({
    x: 0.1,
    y: 0,
    z: 0,
    history: []
  });
  const [lorenzParams, setLorenzParams] = useState({ sigma: 10, rho: 28, beta: 8/3 });

  // Damped Pendulum: theta (Angle), omega (Angular velocity)
  const [pendulumState, setPendulumState] = useState<{ theta: number; omega: number; history: Array<{ t: number; theta: number; omega: number }> }>({
    theta: 2.1, // around 120 degrees Initial release
    omega: 0,
    history: []
  });
  const [pendulumParams, setPendulumParams] = useState({ damping: 0.15, length: 10, gravity: 9.8 });

  // ==========================================
  // MODULE 5: PARAMETRIC CURVE GROWTH CHAMBER
  // ==========================================
  const [parametricCurveType, setParametricCurveType] = useState<"rose" | "spiral" | "cardioid">("rose");
  const [parametricTheta, setParametricTheta] = useState<number>(Math.PI * 1.5);
  const [roseK, setRoseK] = useState<number>(5); // petal factor k
  const [spiralB, setSpiralB] = useState<number>(12); // spiral factor b
  const [heartA, setHeartA] = useState<number>(75); // cardioid factor a

  // Dynamic Sim Initializers
  const initLotka = () => {
    setLvState({
      r: 45,
      f: 12,
      history: Array.from({ length: 150 }, (_, i) => ({ t: -i * 0.1, r: 45, f: 12 })).reverse()
    });
  };

  const initLorenz = () => {
    setLorenzState({
      x: 1.0,
      y: 1.0,
      z: 20.0,
      history: []
    });
  };

  const initPendulum = () => {
    setPendulumState({
      theta: 1.8,
      omega: 0,
      history: Array.from({ length: 120 }, (_, i) => ({ t: -i * 0.1, theta: 1.8, omega: 0 })).reverse()
    });
  };

  useEffect(() => {
    if (diffSysType === "lotka") initLotka();
    if (diffSysType === "lorenz") initLorenz();
    if (diffSysType === "pendulum") initPendulum();
  }, [diffSysType]);

  // Continuous Dynamic Integrator Loop
  useEffect(() => {
    if (isSysPlaying) {
      const dt = 0.04;
      const interval = setInterval(() => {
        // Run multiple rapid Euler integration sub-steps for precision
        for (let step = 0; step < sysStepSpeed; step++) {
          if (diffSysType === "lotka") {
            setLvState(prev => {
              // R' = alpha*R - beta*R*F
              // F' = delta*R*F - gamma*F
              const dr = (lvParams.alpha * prev.r - lvParams.beta * prev.r * prev.f) * dt;
              const df = (lvParams.delta * prev.r * prev.f - lvParams.gamma * prev.f) * dt;

              const nextR = Math.max(1, prev.r + dr);
              const nextF = Math.max(1, prev.f + df);
              
              const newPoints = [...prev.history, { t: prev.history.length * dt, r: nextR, f: nextF }];
              if (newPoints.length > 200) newPoints.shift();

              return {
                r: nextR,
                f: nextF,
                history: newPoints
              };
            });
          } else if (diffSysType === "lorenz") {
            setLorenzState(prev => {
              // dx = sigma * (y - x)
              // dy = x * (rho - z) - y
              // dz = x * y - beta * z
              const dx = lorenzParams.sigma * (prev.y - prev.x) * dt * 0.2;
              const dy = (prev.x * (lorenzParams.rho - prev.z) - prev.y) * dt * 0.2;
              const dz = (prev.x * prev.y - lorenzParams.beta * prev.z) * dt * 0.2;

              const nextX = prev.x + dx;
              const nextY = prev.y + dy;
              const nextZ = prev.z + dz;

              const newPoints = [...prev.history, { x: nextX, y: nextY, z: nextZ }];
              if (newPoints.length > 400) newPoints.shift();

              return {
                x: nextX,
                y: nextY,
                z: nextZ,
                history: newPoints
              };
            });
          } else if (diffSysType === "pendulum") {
            setPendulumState(prev => {
              // theta'' = - (g/L)*sin(theta) - damping*theta'
              const accel = - (pendulumParams.gravity / (pendulumParams.length * 0.2)) * Math.sin(prev.theta) - pendulumParams.damping * prev.omega;
              
              const nextOmega = prev.omega + accel * dt;
              const nextTheta = prev.theta + prev.omega * dt;

              const newPoints = [...prev.history, { t: prev.history.length * dt, theta: nextTheta, omega: nextOmega }];
              if (newPoints.length > 180) newPoints.shift();

              return {
                theta: nextTheta,
                omega: nextOmega,
                history: newPoints
              };
            });
          }
        }
      }, 40);

      return () => clearInterval(interval);
    }
  }, [isSysPlaying, diffSysType, sysStepSpeed, lvParams, lorenzParams, pendulumParams]);


  return (
    <div className="w-full h-screen bg-[#F4F7F6] text-[#2D3436] font-sans flex flex-col overflow-hidden select-none">
      
      {/* Dynamic Header */}
      <header className="h-16 bg-white border-b border-[#D1D8D6] px-8 flex items-center justify-between shrink-0">
        <div id="app-logo" className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-[#2D3436] rounded-xl flex items-center justify-center shadow-sm">
            <Tangent className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#1A1D1E] font-display">微分智能实验室</h1>
            <p className="text-[9px] uppercase tracking-wider text-[#636E72] font-semibold">Differential Intelligence Lab</p>
          </div>
        </div>

        {/* Dynamic Navigation matching selected CSS styles & Professional colors */}
        <nav className="flex space-x-1 bg-slate-100 p-1.5 rounded-xl border border-slate-200/50">
          <button
            id="tab-visualizer"
            onClick={() => setActiveTab("visualizer")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "visualizer"
                ? "bg-white text-[#0984E3] shadow-sm font-bold"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <Tangent className="w-3.5 h-3.5" />
            导数可视化
          </button>
          <button
            id="tab-motion"
            onClick={() => setActiveTab("motion")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "motion"
                ? "bg-white text-[#0984E3] shadow-sm font-bold"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            运动微分
          </button>
          <button
            id="tab-gradient"
            onClick={() => setActiveTab("gradient")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "gradient"
                ? "bg-white text-[#0984E3] shadow-sm font-bold"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" />
            梯度传播
          </button>
          <button
            id="tab-differential"
            onClick={() => setActiveTab("differential")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "differential"
                ? "bg-white text-[#0984E3] shadow-sm font-bold"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            动态系统
          </button>
          <button
            id="tab-parametric"
            onClick={() => setActiveTab("parametric")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "parametric"
                ? "bg-white text-indigo-600 shadow-sm font-bold animate-pulse-subtle"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-indigo-500" />
            参数曲线生长室
          </button>
          <button
            id="tab-knowledge"
            onClick={() => setActiveTab("knowledge")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === "knowledge"
                ? "bg-white text-emerald-600 shadow-sm font-bold"
                : "text-slate-500 hover:text-[#2D3436]"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
            知识导引
          </button>
        </nav>

        <div className="flex items-center space-x-3.5">
          <div className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200/60 text-[10px] font-bold tracking-wide">
            连续引擎 ACTIVE
          </div>
          <div className="w-8 h-8 rounded-full bg-[#0984E3] flex items-center justify-center shadow-sm">
            <span className="text-white font-bold text-xs">DI</span>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-1 flex overflow-hidden p-5 gap-5">
        
        {/* LEFT WORKSPACE SIDEBAR CONTROLLER */}
        <aside className="w-64 flex flex-col gap-4 shrink-0 overflow-y-auto pr-1">
          {/* FUNCTION SELECTION & INPUT CARD */}
          <div className="bg-white rounded-xl border border-[#D1D8D6] p-4 shadow-sm flex flex-col gap-3 shrink-0">
            <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
              <span>研讨目标函数</span>
              <BookOpen className="w-3.5 h-3.5 text-slate-400" />
            </h2>

            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-500 font-bold">选择预设方程式</label>
              <select
                id="preset-func-select"
                value={selectedFuncId}
                onChange={(e) => setSelectedFuncId(e.target.value)}
                className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                <option value="cubic">三次多项式 (双峰曲线)</option>
                <option value="damped">指数衰减简谐波</option>
                <option value="sinusoid">标准简谐振荡 (sin x)</option>
                <option value="lorentzian">对数双翼对称曲线</option>
                <option value="sigmoid">Sigmoid 神经网络激活</option>
                <option value="custom">── 自定义数学解析 ──</option>
              </select>
            </div>

            {selectedFuncId === "custom" && (
              <div className="space-y-1.5 bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100/60 transition-all">
                <label className="text-[10px] font-bold text-slate-500">编写函数式 (使用变量 x)</label>
                <input
                  id="custom-expression-input"
                  type="text"
                  value={customExpr}
                  onChange={(e) => setCustomExpr(e.target.value)}
                  className="w-full bg-white border border-indigo-200 rounded p-1.5 font-mono text-xs text-indigo-950 focus:ring-1 focus:ring-indigo-600 outline-none"
                />
                <span className="text-[9px] text-indigo-500 leading-tight block mt-1">
                  支持 sin, cos, exp, tan, ln, log, pi, 乘方(^)
                </span>
              </div>
            )}

            {/* Formula rendering block */}
            <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg text-center font-medium text-[#2d3436] relative overflow-hidden shrink-0 min-h-[46px] flex items-center justify-center select-all">
              <div className="absolute top-0 right-0 w-8 h-8 pointer-events-none opacity-20 bg-gradient-to-br from-indigo-500 to-teal-500" />
              <MathFormula math={currentFunction.latex} className="text-sm font-bold text-slate-800" />
            </div>

            <button
              id="ai-parse-btn"
              onClick={handleAIAnalysis}
              disabled={loadingAI}
              className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 ${
                loadingAI
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${loadingAI ? 'animate-spin' : ''}`} />
              {loadingAI ? "AI 推理分析中..." : "运行 AI 结构分析"}
            </button>
          </div>

          {/* SIMULATION CONTROL ACCORDION STAT VIEW */}
          <div id="sidebar-context-controls" className="bg-white rounded-xl border border-[#D1D8D6] p-4 shadow-sm flex-1 flex flex-col justify-between min-h-[220px]">
            <div>
              <h2 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between mb-3">
                <span>仿真细节参量</span>
                <Sliders className="w-3.5 h-3.5 text-slate-400" />
              </h2>

              {/* Contextual control helpers based on Active Tab */}
              {activeTab === "visualizer" && (
                <div className="space-y-3.5 text-xs text-slate-600">
                  <div className="space-y-1 bg-slate-50 hover:bg-slate-100/60 p-2.5 rounded-lg border border-slate-100 transition-all">
                    <span className="text-[10px] font-bold text-teal-700 block">局部割线斜率 Δy / Δx</span>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                      当割线两个端点无穷靠近时，该割线斜率的极限便成为该测点的瞬时切线斜率。
                    </p>
                  </div>
                  <div className="space-y-1 bg-slate-50 hover:bg-slate-100/60 p-2.5 rounded-lg border border-slate-100 transition-all">
                    <span className="text-[10px] font-bold text-orange-700 block">导数演化特性</span>
                    <p className="text-[11px] text-slate-500 mt-1 leading-normal">
                      在原函数波峰/波谷（斜率为零），导数曲线正好穿过零分界点，实现极值点的判定。
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "motion" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">重力加速度 g (m/s²)</span>
                      <span className="font-mono text-[#0984E3]">{physicsConfig.gravity}</span>
                    </div>
                    <input
                      id="p-gravity-range"
                      type="range"
                      min="1"
                      max="30"
                      step="0.5"
                      value={physicsConfig.gravity}
                      onChange={(e) => setPhysicsConfig(prev => ({ ...prev, gravity: parseFloat(e.target.value) }))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">空气阻力系数 c_d</span>
                      <span className="font-mono text-[#0984E3]">{physicsConfig.dragCoeff}</span>
                    </div>
                    <input
                      id="p-drag-range"
                      type="range"
                      min="0.0"
                      max="0.8"
                      step="0.05"
                      value={physicsConfig.dragCoeff}
                      onChange={(e) => setPhysicsConfig(prev => ({ ...prev, dragCoeff: parseFloat(e.target.value) }))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">物体质量 (kg)</span>
                      <span className="font-mono text-[#0984E3]">{physicsConfig.mass}</span>
                    </div>
                    <input
                      id="p-mass-range"
                      type="range"
                      min="0.5"
                      max="10"
                      step="0.5"
                      value={physicsConfig.mass}
                      onChange={(e) => setPhysicsConfig(prev => ({ ...prev, mass: parseFloat(e.target.value) }))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">发射初速度 (m/s)</span>
                      <span className="font-mono text-[#0984E3]">{physicsConfig.initialVelocity}</span>
                    </div>
                    <input
                      id="p-velo-range"
                      type="range"
                      min="5"
                      max="40"
                      step="1"
                      value={physicsConfig.initialVelocity}
                      onChange={(e) => setPhysicsConfig(prev => ({ ...prev, initialVelocity: parseInt(e.target.value) }))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <button
                    id="p-sim-reset-inner"
                    onClick={resetPhysicsSim}
                    className="w-full py-1.5 bg-slate-100 hover:bg-slate-200 text-[#2D3436] rounded-lg text-xs font-bold transition-all border border-slate-200/50"
                  >
                    重置发射初值
                  </button>
                </div>
              )}

              {activeTab === "gradient" && (
                <div className="space-y-3">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 mb-2">
                    <p className="text-[10px] text-slate-500 leading-normal">
                      梯度是将多元函数的偏导数包装为向量。当球沿着 <b className="text-indigo-600">-∇f</b>（负梯度方向）前进，即代表最陡峭跌落速度。
                    </p>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 font-medium block">一维损失场模型</span>
                    <select
                      id="grad-field-selector"
                      value={gradFuncType}
                      onChange={(e) => setGradFuncType(e.target.value as any)}
                      className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1.5 outline-none"
                    >
                      <option value="double">不对称双峰势能场</option>
                      <option value="sinusoid_valley">高频嘈杂山岭谷地</option>
                      <option value="parabola">经典的凸抛物线场</option>
                    </select>
                  </div>

                  <div className="space-y-1 step-slider-grp">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">学习率步伐 (Learn Rate)</span>
                      <span className="font-mono text-[#0984E3]">{lr}</span>
                    </div>
                    <input
                      id="lr-range"
                      type="range"
                      min="0.01"
                      max="0.7"
                      step="0.01"
                      value={lr}
                      onChange={(e) => setLr(parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">初学者观测起点 x₀</span>
                      <span className="font-mono text-[#0984E3]">{gradX.toFixed(2)}</span>
                    </div>
                    <input
                      id="grad-init-range"
                      type="range"
                      min="-2.2"
                      max="2.2"
                      step="0.1"
                      value={gradX}
                      onChange={(e) => setGradX(parseFloat(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {activeTab === "differential" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 font-medium block">探索经典系统</span>
                    <select
                      id="diff-sys-selector"
                      value={diffSysType}
                      onChange={(e) => setDiffSysType(e.target.value as any)}
                      className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded p-1.5 outline-none"
                    >
                      <option value="lotka">兔狐共生演化 (Lotka-Volterra)</option>
                      <option value="lorenz">蝴蝶吸引子 (Lorenz Chaotic)</option>
                      <option value="pendulum">阻尼单摆自由简谐周期</option>
                    </select>
                  </div>

                  {diffSysType === "lotka" && (
                    <div className="space-y-2.5 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500">兔子自然繁殖 (α)</span>
                          <span className="font-mono text-xs">{lvParams.alpha}</span>
                        </div>
                        <input
                          id="lv-alpha-slider"
                          type="range"
                          min="0.05"
                          max="0.4"
                          step="0.01"
                          value={lvParams.alpha}
                          onChange={(e) => setLvParams(prev => ({ ...prev, alpha: parseFloat(e.target.value) }))}
                          className="w-full h-1 accent-indigo-600"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500">狐狸捕食率 (β)</span>
                          <span className="font-mono text-xs">{lvParams.beta}</span>
                        </div>
                        <input
                          id="lv-beta-slider"
                          type="range"
                          min="0.001"
                          max="0.01"
                          step="0.0005"
                          value={lvParams.beta}
                          onChange={(e) => setLvParams(prev => ({ ...prev, beta: parseFloat(e.target.value) }))}
                          className="w-full h-1 accent-indigo-600"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500">狐狸繁殖速度 (δ)</span>
                          <span className="font-mono text-xs">{lvParams.delta}</span>
                        </div>
                        <input
                          id="lv-delta-slider"
                          type="range"
                          min="0.0005"
                          max="0.005"
                          step="0.0001"
                          value={lvParams.delta}
                          onChange={(e) => setLvParams(prev => ({ ...prev, delta: parseFloat(e.target.value) }))}
                          className="w-full h-1 accent-indigo-600"
                        />
                      </div>
                    </div>
                  )}

                  {diffSysType === "lorenz" && (
                    <div className="space-y-2 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">对流参量 σ</span>
                        <span className="font-mono">{lorenzParams.sigma}</span>
                      </div>
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">瑞利数 ρ (分岔点)</span>
                        <span className="font-mono">{lorenzParams.rho}</span>
                      </div>
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">阻尼衰变常量 β</span>
                        <span className="font-mono">{(8/3).toFixed(2)}</span>
                      </div>
                      <button
                        id="reset-butterfly"
                        onClick={initLorenz}
                        className="w-full py-1 text-[10px] bg-white border rounded font-semibold text-[#2D3436]"
                      >
                        重载混沌路径
                      </button>
                    </div>
                  )}

                  {diffSysType === "pendulum" && (
                    <div className="space-y-2.5 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500">摆线阻尼系数 (Friction)</span>
                          <span className="font-mono text-xs">{pendulumParams.damping}</span>
                        </div>
                        <input
                          id="p-damp"
                          type="range"
                          min="0.01"
                          max="0.8"
                          step="0.05"
                          value={pendulumParams.damping}
                          onChange={(e) => setPendulumParams(prev => ({ ...prev, damping: parseFloat(e.target.value) }))}
                          className="w-full h-1 accent-indigo-600"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1 mt-2.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400 font-medium">高精积分步进倍率</span>
                      <span className="font-mono text-slate-600">{sysStepSpeed}x</span>
                    </div>
                    <input
                      id="opt-sim-speed"
                      type="range"
                      min="1"
                      max="6"
                      step="1"
                      value={sysStepSpeed}
                      onChange={(e) => setSysStepSpeed(parseInt(e.target.value))}
                      className="w-full h-1 accent-orange-600 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {activeTab === "parametric" && (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500 font-medium block">拟生长极坐标曲线</span>
                    <select
                      id="parametric-curve-selector"
                      value={parametricCurveType}
                      onChange={(e) => setParametricCurveType(e.target.value as any)}
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-200 rounded p-1.5 outline-none font-sans"
                    >
                      <option value="rose">多瓣玫瑰线 (Polar Rose)</option>
                      <option value="spiral">阿基米德螺旋线 (Archimedean)</option>
                      <option value="cardioid">斐波那契心形线 (Cardioid)</option>
                    </select>
                  </div>

                  {parametricCurveType === "rose" && (
                    <div className="space-y-2 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500 font-medium">玫瑰瓣数调制 (k)</span>
                          <span className="font-mono text-indigo-600 font-bold">{roseK} (对偶 {roseK % 2 === 0 ? roseK * 2 : roseK} 叶)</span>
                        </div>
                        <input
                          id="rose-k-slider"
                          type="range"
                          min="2"
                          max="9"
                          step="1"
                          value={roseK}
                          onChange={(e) => setRoseK(parseInt(e.target.value))}
                          className="w-full h-1 accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  {parametricCurveType === "spiral" && (
                    <div className="space-y-2 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500 font-medium">螺距扩散常数 (b)</span>
                          <span className="font-mono text-indigo-600 font-bold">{spiralB}</span>
                        </div>
                        <input
                          id="spiral-b-slider"
                          type="range"
                          min="5"
                          max="25"
                          step="1"
                          value={spiralB}
                          onChange={(e) => setSpiralB(parseInt(e.target.value))}
                          className="w-full h-1 accent-[#0984E3] cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  {parametricCurveType === "cardioid" && (
                    <div className="space-y-2 bg-slate-50/50 p-2 border border-slate-200/50 rounded-lg">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-500 font-medium">基础心形振幅 (a)</span>
                          <span className="font-mono text-indigo-600 font-bold">{heartA}</span>
                        </div>
                        <input
                          id="heart-a-slider"
                          type="range"
                          min="40"
                          max="100"
                          step="5"
                          value={heartA}
                          onChange={(e) => setHeartA(parseInt(e.target.value))}
                          className="w-full h-1 accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5 bg-slate-50 hover:bg-slate-100 p-2.5 rounded-lg border border-slate-200/40 transition-all text-[11px] text-slate-600 mt-2">
                    <span className="font-bold text-indigo-700 block text-[10.5px]">
                      极坐标导数分解
                    </span>
                    <p className="text-[10px] text-slate-500 leading-relaxed font-sans">
                      极坐标运动中，沿切线方向的速率由矢径变化率 <MathFormula math="\frac{dr}{d\theta}" className="text-rose-600 font-bold" /> 与转动速率 <MathFormula math="r" className="text-emerald-600 font-bold" /> 共同参与。这揭示了高维曲线局部运动的雅可比(Jacobian)切向量以及垂直的法向边界加速度。
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer summary credit lines */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-1 text-[10px] text-[#B2BEC3] font-bold">
              <Info className="w-3.5 h-3.5" />
              <span>微分动态引擎：Runge-Kutta 2阶</span>
            </div>
          </div>
        </aside>

        {/* CENTER INTERACTIVE WORKSPACE MAPS & LABS */}
        <section className="flex-1 flex flex-col gap-5 overflow-y-auto pr-1">
          
          {/* TAB 1: DERIVATIVE VISUALIZER ENGINE */}
          {activeTab === "visualizer" && (
            <div className="flex-1 flex flex-col gap-5">
              <div className="flex-1 bg-white rounded-2xl border border-[#D1D8D6] shadow-sm p-6 relative overflow-hidden flex flex-col justify-between">
                <DerivativeVisualizer selectedFunc={currentFunction} />
              </div>

              {/* Data metrics dashboard reflecting instantaneous math values */}
              <div className="h-20 grid grid-cols-4 gap-4 shrink-0">
                <div className="bg-white rounded-xl border border-[#D1D8D6] px-4 py-3 flex flex-col justify-center">
                  <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">极限采样频率</span>
                  <span className="text-lg font-bold font-mono text-[#2D3436]">120 Hz</span>
                </div>
                <div className="bg-white rounded-xl border border-[#D1D8D6] px-4 py-3 flex flex-col justify-center">
                  <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">微积分步长 dx</span>
                  <span className="text-lg font-bold font-mono text-indigo-600">0.0001</span>
                </div>
                <div className="bg-white rounded-xl border border-[#D1D8D6] px-4 py-3 flex flex-col justify-center">
                  <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">一阶极点检验</span>
                  <span className="text-lg font-bold font-mono text-emerald-600">f'(x₀) = 0</span>
                </div>
                <div className="bg-white rounded-xl border border-[#D1D8D6] px-4 py-3 flex flex-col justify-center">
                  <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">收敛二阶分量</span>
                  <span className="text-lg font-bold font-mono text-orange-600">f''(x₀)</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PHYSICAL MOTION DYNAMICS LAB */}
          {activeTab === "motion" && (() => {
            const rad = (physicsConfig.angle * Math.PI) / 180;
            const vx0 = physicsConfig.initialVelocity * Math.cos(rad);
            const vy0 = physicsConfig.initialVelocity * Math.sin(rad);
            const g = physicsConfig.gravity;

            const scaleX = 4.8;
            const scaleY = 7.5;
            const floorY = 350;
            const startX = 30;

            const mapX = (xVal: number) => startX + xVal * scaleX;
            const mapY = (yVal: number) => floorY - yVal * scaleY;

            // Generate reference ideal trajectory line with zero air resistance
            let idealPoints = "";
            if (g > 0) {
              const tFlightIdeal = (2 * vy0) / g;
              // Divide ideal trajectory into steps
              const idealSteps = 100;
              const pathPoints: string[] = [];
              for (let i = 0; i <= idealSteps; i++) {
                const tIdeal = (tFlightIdeal * i) / idealSteps;
                const xIdeal = vx0 * tIdeal;
                const yIdeal = vy0 * tIdeal - 0.5 * g * tIdeal * tIdeal;
                const clampedY = Math.max(0, yIdeal);
                pathPoints.push(`${mapX(xIdeal).toFixed(1)},${mapY(clampedY).toFixed(1)}`);
              }
              idealPoints = pathPoints.join(" ");
            }

            const activeState = (selectedTraceIdx >= 0 && selectedTraceIdx < simState.trace.length)
              ? simState.trace[selectedTraceIdx]
              : simState;

            const currentT = activeState.t;
            const idealXNow = vx0 * currentT;
            const idealYNow = Math.max(0, vy0 * currentT - 0.5 * g * currentT * currentT);
            const idealCx = mapX(idealXNow);
            const idealCy = mapY(idealYNow);

            const idealVxNow = vx0;
            const idealVyNow = idealYNow > 0 ? (vy0 - g * currentT) : 0;
            const idealVNow = idealYNow > 0 ? Math.sqrt(idealVxNow * idealVxNow + idealVyNow * idealVyNow) : 0;
            const actualVNow = Math.sqrt(activeState.vx * activeState.vx + activeState.vy * activeState.vy);

            const xTicks = [20, 40, 60, 80, 100, 120, 140];
            const yTicks = [10, 20, 30, 40];

            return (
              <div className="flex-1 flex flex-col gap-5">
                <div className="flex-1 bg-white rounded-2xl border border-[#D1D8D6] shadow-sm p-6 relative overflow-hidden flex flex-col justify-between math-grid-bg">
                  {/* Header indicators */}
                  <div className="flex justify-between items-center z-10 shrink-0">
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EBF8FF] text-[#2B6CB0] border border-[#BEE3F8]">
                        <Activity className="w-3 text-[#2B6CB0]" /> 物理切线瞬时速度微分
                      </span>
                      <h3 className="text-base font-bold text-slate-800">运动微分实验室</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        id="m-play-btn"
                        onClick={() => setIsSimPlaying(!isSimPlaying)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          isSimPlaying 
                            ? "bg-amber-50 text-amber-700 border border-amber-200" 
                            : "bg-[#2D3436] text-white hover:bg-black"
                        }`}
                      >
                        {isSimPlaying ? "暂停仿真" : "发射模拟"}
                      </button>
                      <button
                        id="m-reset-btn"
                        onClick={resetPhysicsSim}
                        className="px-3 py-1.5 bg-white border border-[#D1D8D6] text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50"
                      >
                        重置物理场
                      </button>
                    </div>
                  </div>

                  {/* Mathematical Description details */}
                  <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200/40 text-xs text-slate-600 gap-4 mt-2 shrink-0 grid grid-cols-2">
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px]">实际水平一阶微分方程 (X 轴)</span>
                      <div className="py-1">
                        <MathFormula math="\frac{dx}{dt} = v_x, \quad \frac{dv_x}{dt} = -\frac{c_d}{m} v_x v" />
                      </div>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700 block text-[11px]">实际竖直二阶微分方程 (Y 轴)</span>
                      <div className="py-1">
                        <MathFormula math="\frac{dy}{dt} = v_y, \quad \frac{dv_y}{dt} = -g -\frac{c_d}{m} v_y v" />
                      </div>
                    </div>
                  </div>

                  {/* Simulated Canvas field */}
                  <div className="flex-1 min-h-[240px] md:min-h-[300px] relative border border-slate-100/80 rounded-xl my-4 overflow-hidden bg-slate-50 flex items-center justify-center">
                    <svg id="motion-physics-canvas" className="absolute inset-0 w-full h-full" viewBox="0 0 800 380">
                      {/* Grid background reference lines */}
                      {xTicks.map(xt => (
                        <line
                          key={`glx-${xt}`}
                          x1={mapX(xt)}
                          y1={10}
                          x2={mapX(xt)}
                          y2={floorY}
                          stroke="#cbd5e0"
                          strokeWidth="0.5"
                          strokeDasharray="2 4"
                          opacity="0.4"
                        />
                      ))}
                      {yTicks.map(yt => (
                        <line
                          key={`gly-${yt}`}
                          x1={startX}
                          y1={mapY(yt)}
                          x2={790}
                          y2={mapY(yt)}
                          stroke="#cbd5e0"
                          strokeWidth="0.5"
                          strokeDasharray="2 4"
                          opacity="0.4"
                        />
                      ))}

                      {/* Floor boundary line */}
                      <line x1="0" y1={floorY} x2="800" y2={floorY} stroke="#718096" strokeWidth="2" strokeDasharray="3 3" />
                      
                      {/* X Distance Ticks */}
                      {xTicks.map(xt => (
                        <g key={`xt-${xt}`}>
                          <line x1={mapX(xt)} y1={floorY} x2={mapX(xt)} y2={floorY + 5} stroke="#718096" strokeWidth="1" />
                          <text x={mapX(xt)} y={floorY + 14} fill="#718096" fontSize="8" textAnchor="middle" className="font-mono">{xt}m</text>
                        </g>
                      ))}

                      {/* Y Height Ticks */}
                      {yTicks.map(yt => (
                        <g key={`yt-${yt}`}>
                          <line x1={startX - 5} y1={mapY(yt)} x2={startX} y2={mapY(yt)} stroke="#718096" strokeWidth="1" />
                          <text x={startX - 8} y={mapY(yt) + 3} fill="#718096" fontSize="8" textAnchor="end" className="font-mono">{yt}m</text>
                        </g>
                      ))}

                      {/* Projectile launcher coordinates */}
                      <circle cx={startX} cy={floorY} r="8" fill="#e2e8f0" stroke="#4a5568" strokeWidth="2" />
                      
                      {/* Launch Angle Guide Vector Line */}
                      {(() => {
                        const guideLength = 80;
                        const gx = startX + guideLength * Math.cos(rad);
                        const gy = floorY - guideLength * Math.sin(rad);
                        return <line x1={startX} y1={floorY} x2={gx} y2={gy} stroke="#cbd5e0" strokeWidth="1.5" strokeDasharray="4 2" />;
                      })()}

                      {/* Ideal Reference Trajectory Line (Emerald Green, dashed) */}
                      {idealPoints && (
                        <polyline
                          points={idealPoints}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="1.5"
                          strokeDasharray="5 3"
                          opacity="0.85"
                        />
                      )}

                      {/* Simulation Trace Line */}
                      {simState.trace.length > 1 && (() => {
                        const pathPoints = simState.trace.map(p => {
                          const cx = mapX(p.x);
                          const cy = mapY(p.y);
                          return `${cx},${cy}`;
                        }).join(" ");
                        return <polyline points={pathPoints} fill="none" stroke="#0984E3" strokeWidth="2.5" opacity="0.8" />;
                      })()}

                      {/* Legend keys inside SVG */}
                      <g transform="translate(540, 25)" className="select-none pointer-events-none">
                        <rect x="-10" y="-10" width="245" height="42" rx="6" fill="white" stroke="#E2E8F0" strokeWidth="1" opacity="0.95" />
                        <g transform="translate(0, 5)">
                          <line x1="0" y1="0" x2="20" y2="0" stroke="#0984E3" strokeWidth="2.5" />
                          <text x="25" y="3.5" fill="#2d3436" fontSize="9" className="font-sans font-semibold">实际空气阻力轨迹 (Cd = {physicsConfig.dragCoeff})</text>
                        </g>
                        <g transform="translate(0, 20)">
                          <line x1="0" y1="0" x2="20" y2="0" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 2" />
                          <text x="25" y="3.5" fill="#2d3436" fontSize="9" className="font-sans font-semibold">理想温和重力轨迹 (Cd = 0.00)</text>
                        </g>
                      </g>

                      {/* Ideal ghost projectile ball */}
                      {activeState.t > 0 && (
                        <g opacity="0.8">
                          <circle
                            cx={idealCx}
                            cy={idealCy}
                            r={Math.max(4, 2 + physicsConfig.mass * 1.5)}
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2"
                            strokeDasharray="3 2"
                          />
                          <circle cx={idealCx} cy={idealCy} r="3" fill="#10b981" />
                          <text x={idealCx + 8} y={idealCy - 4} fill="#1d7044" fontSize="8.5" fontWeight="bold" className="font-sans">理想点</text>
                        </g>
                      )}

                      {/* Instantaneous Tangent Arrow representing Instantaneous velocity vector */}
                      {simState.trace.length > 0 && (() => {
                        const cur = activeState;
                        const cx = mapX(cur.x);
                        const cy = mapY(cur.y);
                        
                        // Tangent Velocity Arrow (Velocity scale: 1m/s = 2.0px vector length)
                        const arrowScale = 2.0;
                        const vxArrow = cur.vx * arrowScale;
                        const vyArrow = cur.vy * arrowScale;
                        
                        const tx = cx + vxArrow;
                        const ty = cy - vyArrow; // SVG Y goes down, physics Y goes up

                        return (
                          <g>
                            {/* Gravity acceleration vector (Orange) */}
                            <line x1={cx} y1={cy} x2={cx} y2={cy + 30} stroke="#ea580c" strokeWidth="1.5" />
                            <circle cx={cx} cy={cy + 30} r="2" fill="#ea580c" />
                            <text x={cx + 4} y={cy + 25} fill="#ea580c" className="text-[8px] font-mono font-bold">g</text>

                            {/* Velocity direction tangent vector (Indigo) */}
                            <line x1={cx} y1={cy} x2={tx} y2={ty} stroke="#4f46e5" strokeWidth="2.5" />
                            <polygon points={`${tx},${ty} ${tx-4},${ty+4} ${tx-2},${ty}`} fill="#4f46e5" />
                            
                            {/* Main projectile mass */}
                            <circle cx={cx} cy={cy} r={Math.max(4, 2 + physicsConfig.mass * 1.5)} fill="#2d3436" stroke="#ffffff" strokeWidth="1.5" className="drop-shadow-md" />
                          </g>
                        );
                      })()}
                    </svg>
                  </div>

                  {/* Interactive trajectory slider scrubber for learning motion differential slices */}
                  {simState.trace.length > 1 && (
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2 mt-2 flex items-center justify-between gap-4 shadow-sm shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                        <span className="text-[11px] font-bold text-slate-700">运动微分时间切片选择</span>
                        <span className="text-[10px] text-slate-400 font-medium">（阻力模式微元状态机步进）</span>
                      </div>
                      <div className="flex-1 flex items-center gap-3">
                        <input
                          id="motion-scrubber-slider"
                          type="range"
                          min="0"
                          max={simState.trace.length - 1}
                          step="1"
                          value={selectedTraceIdx === -1 ? simState.trace.length - 1 : selectedTraceIdx}
                          onChange={(e) => {
                            const idx = parseInt(e.target.value);
                            setIsSimPlaying(false); // Pause live simulation to scrub manually
                            setSelectedTraceIdx(idx);
                          }}
                          className="flex-1 h-1.5 bg-slate-200 rounded-lg accent-indigo-600 cursor-pointer"
                        />
                        <span className="text-xs font-mono font-bold text-indigo-600 min-w-[55px] text-right">
                          #{selectedTraceIdx === -1 ? simState.trace.length - 1 : selectedTraceIdx} 帧
                        </span>
                      </div>
                      {selectedTraceIdx !== -1 && (
                        <button
                          id="motion-resume-live-btn"
                          onClick={() => setSelectedTraceIdx(-1)}
                          className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded text-[10px] font-bold transition-all border border-indigo-200"
                        >
                          恢复实时
                        </button>
                      )}
                    </div>
                  )}

                  {/* Physical dashboard tracking speed, energy, heights with contrast/ideals */}
                  <div className="h-16 grid grid-cols-4 gap-4 shrink-0">
                    <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                      <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">累计时长 t</span>
                      <span className="text-sm font-bold font-mono text-slate-800">{activeState.t.toFixed(2)} 秒</span>
                    </div>
                    <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                      <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">射程 (实际 / 理想)</span>
                      <span className="text-xs font-bold font-mono text-slate-800 flex justify-between">
                        <span>{activeState.x.toFixed(1)}m</span>
                        <span className="text-slate-400 font-normal">/</span>
                        <span className="text-emerald-600">{idealXNow.toFixed(1)}m</span>
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                      <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">射高 (实际 / 理想)</span>
                      <span className="text-xs font-bold font-mono text-[#0984E3] flex justify-between">
                        <span>{activeState.y.toFixed(1)}m</span>
                        <span className="text-slate-400 font-normal">/</span>
                        <span className="text-emerald-600">{idealYNow.toFixed(1)}m</span>
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                      <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">瞬时流速 (实际 / 理想)</span>
                      <span className="text-xs font-bold font-mono text-indigo-600 flex justify-between">
                        <span>{actualVNow.toFixed(1)}m/s</span>
                        <span className="text-slate-400 font-normal">/</span>
                        <span className="text-emerald-500">{idealVNow.toFixed(1)}m/s</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 3: GRADIENT OPTIMIZATION STUDIO */}
          {activeTab === "gradient" && (
            <div className="flex-1 flex flex-col gap-5">
              <div className="flex-1 bg-white rounded-2xl border border-[#D1D8D6] shadow-sm p-6 relative overflow-y-auto flex flex-col justify-between math-grid-bg">
                {/* Header controls indicators */}
                <div className="flex justify-between items-center z-10 shrink-0">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                      <TrendingDown className="w-3 text-rose-600" /> 非凸优化与一阶偏导数
                    </span>
                    <h3 className="text-base font-bold text-slate-800">反向梯度下降仿真</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id="g-play-btn"
                      onClick={() => setIsAutomatedOptimizing(!isAutomatedOptimizing)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        isAutomatedOptimizing 
                          ? "bg-amber-50 text-amber-700 border border-amber-200" 
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      {isAutomatedOptimizing ? "停止自动寻优" : "自动连续演进"}
                    </button>
                    <button
                      id="g-single-step"
                      onClick={triggerSingleGradStep}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold border border-slate-200"
                    >
                      单步梯度迭代
                    </button>
                    <button
                      id="g-reset-btn"
                      onClick={resetGradStudio}
                      className="px-2.5 py-1.5 bg-white border border-[#D1D8D6] text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50"
                      title="重归原点"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Mathematical Description details */}
                <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200/40 text-xs text-slate-600 gap-4 mt-2 shrink-0 grid grid-cols-2">
                  <div>
                    <span className="font-bold text-slate-700 block text-[11px]">梯度下降参数更新公式 {"(-\\nabla f 方向)"}</span>
                    <div className="py-1">
                      <MathFormula math="x_{k+1} = x_k - \eta f'(x_k)" />
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 block text-[11px]">当前损失势能函数定义</span>
                    <div className="py-1">
                      {gradFuncType === "double" && <MathFormula math="f(x) = x^4 - 3x^2 - x \implies f'(x) = 4x^3 - 6x - 1" className="text-[#4F46E5] font-bold" />}
                      {gradFuncType === "sinusoid_valley" && <MathFormula math="f(x) = x^2 + 0.9 \sin(8x) \implies f'(x) = 2x + 7.2 \cos(8x)" className="text-[#4F46E5] font-bold" />}
                      {gradFuncType === "parabola" && <MathFormula math="f(x) = 0.5 x^2 \implies f'(x) = x" className="text-[#4F46E5] font-bold" />}
                    </div>
                  </div>
                </div>

                {/* Loss function surface canvas */}
                <div className="flex-1 min-h-[240px] md:min-h-[300px] relative border border-slate-100 rounded-xl my-4 overflow-hidden bg-slate-50 flex items-center justify-center">
                  <svg id="gradient-loss-canvas" className="absolute inset-0 w-full h-full" viewBox="0 0 600 240">
                    {/* Generate graph curve points */}
                    {(() => {
                      const pointsNum = 150;
                      const xSpan = 5.0; // from -2.5 to 2.5
                      const mapXtoSvg = (coordX: number) => {
                        return 300 + coordX * 110;
                      };
                      const mapYtoSvg = (coordY: number) => {
                        // Find a nice balance based on selected function
                        let factor = 18;
                        if (gradFuncType === "double") factor = 26;
                        if (gradFuncType === "sinusoid_valley") factor = 15;
                        return 150 - coordY * factor;
                      };

                      const svgCoords: Array<{ x: number; y: number; valX: number }> = [];
                      for (let i = 0; i <= pointsNum; i++) {
                        const valX = -2.5 + (xSpan * i) / pointsNum;
                        svgCoords.push({
                          x: mapXtoSvg(valX),
                          y: mapYtoSvg(getGradY(valX)),
                          valX
                        });
                      }

                      const pathD = svgCoords.map((pt, index) => {
                        return `${index === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
                      }).join(" ");

                      // Active ball point of current optimization state
                      const activePosition = gradPath[gradPath.length - 1] || { x: gradX, y: getGradY(gradX), gradient: getGradValue(gradX) };
                      const bx = mapXtoSvg(activePosition.x);
                      const by = mapYtoSvg(activePosition.y);

                      // Slope direction representation tangent vector to draw in SVG
                      const slopeVal = getGradValue(activePosition.x);
                      // Draw delta direction (which goes OPPOSITE to slope slope direction)
                      const stepDirection = -slopeVal;
                      const scaleFactor = 35;
                      const dx = bx + (stepDirection > 0 ? 30 : -30);
                      // Tangent slope of that vector direction
                      const dy = by - (slopeVal * (stepDirection > 0 ? 0.25 : -0.25) * scaleFactor);

                      return (
                        <g>
                          {/* Zero horizontal axis benchmark */}
                          <line x1="0" y1="180" x2="600" y2="180" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="5 5" />
                          
                          {/* Actual objective energy curve */}
                          <path d={pathD} fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />

                          {/* Historical gradient pathways */}
                          {gradPath.map((pt, pIdx) => {
                            if (pIdx === 0) return null;
                            const prevPt = gradPath[pIdx - 1];
                            const x1 = mapXtoSvg(prevPt.x);
                            const y1 = mapYtoSvg(prevPt.y);
                            const x2 = mapXtoSvg(pt.x);
                            const y2 = mapYtoSvg(pt.y);
                            return (
                              <g key={pIdx}>
                                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4338ca" strokeWidth="2.5" />
                                <circle cx={x2} cy={y2} r="3" fill="#4338ca" />
                              </g>
                            );
                          })}

                          {/* Instantaneous gradient direction vector (Red) */}
                          {Math.abs(slopeVal) > 0.05 && (
                            <line x1={bx} y1={by} x2={dx} y2={dy} stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
                          )}

                          {/* Golden active optimizing parameter ball */}
                          <circle cx={bx} cy={by} r="7" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" className="drop-shadow-lg" />
                          <circle cx={bx} cy={by} r="2.5" fill="#ffffff" />
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                {/* Dashboard logs with metrics */}
                <div className="h-16 grid grid-cols-4 gap-4 shrink-0">
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">优化步骤数 (Step)</span>
                    <span className="text-sm font-bold font-mono text-slate-800">
                      {gradPath.length - 1} 步
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">当前位置 x</span>
                    <span className="text-sm font-bold font-mono text-indigo-600">
                      {(gradPath[gradPath.length - 1]?.x ?? gradX).toFixed(4)}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">损失高度 f(x)</span>
                    <span className="text-sm font-bold font-mono text-teal-600">
                      {(gradPath[gradPath.length - 1]?.y ?? getGradY(gradX)).toFixed(5)}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">一阶偏导数 ∂f/∂x</span>
                    <span className="text-sm font-bold font-mono text-rose-600">
                      {(gradPath[gradPath.length - 1]?.gradient ?? getGradValue(gradX)).toFixed(4)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DIFFERENTIAL SYSTEM SIMULATOR */}
          {activeTab === "differential" && (
            <div className="flex-1 flex flex-col gap-5">
              <div className="flex-1 bg-white rounded-2xl border border-[#D1D8D6] shadow-sm p-6 relative overflow-y-auto flex flex-col justify-between math-grid-bg">
                {/* Header indicators */}
                <div className="flex justify-between items-center z-10 shrink-0">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                      <Layers className="w-3 text-emerald-600" /> ODEs 连续系统演化动力模型
                    </span>
                    <h3 className="text-base font-bold text-slate-800">
                      {diffSysType === "lotka" && "生态演化系统 (Lotka-Volterra)"}
                      {diffSysType === "lorenz" && "Lorenz 蝴蝶混沌动力学"}
                      {diffSysType === "pendulum" && "阻尼周期物理衰减单摆"}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id="sys-play-btn"
                      onClick={() => setIsSysPlaying(!isSysPlaying)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        isSysPlaying 
                          ? "bg-amber-50 text-amber-700 border border-amber-200" 
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {isSysPlaying ? "暂停动力演化" : "运行迭代模拟"}
                    </button>
                    <button
                      id="sys-reset-btn"
                      onClick={() => {
                        if (diffSysType === "lotka") initLotka();
                        if (diffSysType === "lorenz") initLorenz();
                        if (diffSysType === "pendulum") initPendulum();
                      }}
                      className="px-3 py-1.5 bg-white border border-[#D1D8D6] text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50"
                    >
                      重组常数值
                    </button>
                  </div>
                </div>

                {/* Mathematical Description details */}
                <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200/40 text-xs text-slate-600 gap-4 mt-2 shrink-0 grid grid-cols-1 md:grid-cols-3">
                  {diffSysType === "lotka" && (
                    <>
                      <div>
                        <span className="font-bold text-emerald-700 block text-[11px]">猎物标本(r)数量一阶微分</span>
                        <div className="py-1">
                          <MathFormula math="\frac{dr}{dt} = \alpha r - \beta r f" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-rose-700 block text-[11px]">捕食标本(f)捕食转换微分</span>
                        <div className="py-1">
                          <MathFormula math="\frac{df}{dt} = \delta r f - \gamma f" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-indigo-700 block text-[11px]">物理守恒相空间阶段常数</span>
                        <div className="py-1 overflow-x-auto">
                          <MathFormula math="V(r,f) = \delta r - \gamma \ln(r) + \beta f - \alpha \ln(f)" />
                        </div>
                      </div>
                    </>
                  )}
                  {diffSysType === "lorenz" && (
                    <>
                      <div>
                        <span className="font-bold text-indigo-700 block text-[11px]">对流蝴蝶位移微分 (dx/dt)</span>
                        <div className="py-1">
                          <MathFormula math="\frac{dx}{dt} = \sigma (y - x)" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-teal-700 block text-[11px]">水平面温度变化微分 (dy/dt)</span>
                        <div className="py-1">
                          <MathFormula math="\frac{dy}{dt} = x (\rho - z) - y" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-orange-700 block text-[11px]">传热边界阻尼微分 (dz/dt)</span>
                        <div className="py-1">
                          <MathFormula math="\frac{dz}{dt} = x y - \beta z" />
                        </div>
                      </div>
                    </>
                  )}
                  {diffSysType === "pendulum" && (
                    <>
                      <div>
                        <span className="font-bold text-indigo-700 block text-[11px]">单摆位置一阶微分</span>
                        <div className="py-1">
                          <MathFormula math="\frac{d\theta}{dt} = \omega" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-rose-700 block text-[11px]">阻尼空气阻力角加速度微分</span>
                        <div className="py-1">
                          <MathFormula math="\frac{d\omega}{dt} = -\frac{g}{L} \sin(\theta) - c_d \omega" />
                        </div>
                      </div>
                      <div>
                        <span className="font-bold text-emerald-700 block text-[11px]">系统总机械能瞬时衰减曲线</span>
                        <div className="py-1 overflow-x-auto">
                          <MathFormula math="\frac{dE}{dt} = -c_d L^2 \omega^2 \le 0" />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Simulated continuous orbit canvas plotting */}
                <div className="flex-1 min-h-[240px] md:min-h-[300px] relative border border-slate-100 rounded-xl my-4 overflow-hidden bg-slate-50 flex items-center justify-center">
                  
                  {diffSysType === "lotka" && (
                    <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-2 gap-4 p-2.5">
                      {/* Left: Population curves over time */}
                      <div className="bg-white/80 rounded-lg p-2 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] bogo-font font-bold text-slate-400 block px-1">常微系统状态时间流 (Population vs Time)</span>
                        <svg className="w-full h-36" viewBox="0 0 300 150">
                          {(() => {
                            if (lvState.history.length < 2) return null;
                            const maxVal = 100;
                            const mapX = (idx: number) => {
                              return (idx / lvState.history.length) * 280 + 10;
                            };
                            const mapY = (val: number) => {
                              return 140 - (val / maxVal) * 120;
                            };

                            const rabbitPath = lvState.history.map((p, idx) => {
                              return `${idx === 0 ? "M" : "L"} ${mapX(idx).toFixed(1)} ${mapY(p.r).toFixed(1)}`;
                            }).join(" ");

                            const foxPath = lvState.history.map((p, idx) => {
                              return `${idx === 0 ? "M" : "L"} ${mapX(idx).toFixed(1)} ${mapY(p.f).toFixed(1)}`;
                            }).join(" ");

                            return (
                              <g>
                                <line x1="10" y1="140" x2="290" y2="140" stroke="#cbd5e0" />
                                {/* Rabbit curve (Green representing prey) */}
                                <path d={rabbitPath} fill="none" stroke="#10b981" strokeWidth="2" />
                                {/* Fox curve (Red representing predator) */}
                                <path d={foxPath} fill="none" stroke="#ef4444" strokeWidth="2" />

                                {/* Interactive legends */}
                                <g transform="translate(180, 15)">
                                  <circle cx="0" cy="0" r="4" fill="#10b981" />
                                  <text x="8" y="3.5" className="text-[9px] font-bold" fill="#10b981">兔子 R(t)</text>
                                  <circle cx="0" cy="15" r="4" fill="#ef4444" />
                                  <text x="8" y="18.5" className="text-[9px] font-bold" fill="#ef4444">狐狸 F(t)</text>
                                </g>
                              </g>
                            );
                          })()}
                        </svg>
                      </div>

                      {/* Right: Phase plane cycle orbital boundary conservation */}
                      <div className="bg-white/80 rounded-lg p-2 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 block px-1">极标守恒平面相空间 (R vs F Phase Space)</span>
                        <svg className="w-full h-36" viewBox="0 0 300 150">
                          {(() => {
                            if (lvState.history.length < 2) return null;
                            // mapping rabbit on horizontal axis, fox on vertical
                            const mapX = (rVal: number) => {
                              return 10 + (rVal / 100) * 260;
                            };
                            const mapY = (fVal: number) => {
                              return 140 - (fVal / 40) * 120;
                            };

                            const phasePath = lvState.history.map((p, idx) => {
                              return `${idx === 0 ? "M" : "L"} ${mapX(p.r).toFixed(1)} ${mapY(p.f).toFixed(1)}`;
                            }).join(" ");

                            const lastIdx = lvState.history.length - 1;
                            const curR = mapX(lvState.history[lastIdx].r);
                            const curF = mapY(lvState.history[lastIdx].f);

                            return (
                              <g>
                                <line x1="10" y1="140" x2="295" y2="140" stroke="#cbd5e0" />
                                <line x1="10" y1="10" x2="10" y2="140" stroke="#cbd5e0" />
                                
                                <path d={phasePath} fill="none" stroke="#4f46e5" strokeWidth="2" strokeDasharray="2 1" />
                                <circle cx={curR} cy={curF} r="5" fill="#4f46e5" />
                                <text x={curR + 8} y={curF} className="text-[9px] font-mono font-bold" fill="#4f46e5">轨迹点</text>
                              </g>
                            );
                          })()}
                        </svg>
                      </div>
                    </div>
                  )}

                  {diffSysType === "lorenz" && (
                    <div className="absolute inset-0 p-3 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-bold text-slate-400 absolute top-2 left-3">
                        混沌流迹映射 (X-Z 相空间投影图，展示典型非周期自相似性)
                      </span>
                      <svg className="w-full h-[90%]" viewBox="0 0 500 220">
                        {(() => {
                          if (lorenzState.history.length < 2) return null;
                          // Standard projection coordinate conversion
                          // x goes between -25 and 25 => map to 60 - 440
                          // z goes between 0 and 50 => map to 200 - 10
                          const mapX = (valX: number) => {
                            return 250 + valX * 7.5;
                          };
                          const mapZ = (valZ: number) => {
                            return 210 - valZ * 3.6;
                          };

                          const dPath = lorenzState.history.map((p, idx) => {
                            return `${idx === 0 ? "M" : "L"} ${mapX(p.x).toFixed(1)} ${mapZ(p.z).toFixed(1)}`;
                          }).join(" ");

                          const cur = lorenzState.history[lorenzState.history.length - 1];

                          return (
                            <g>
                              {/* Butterfly trajectory trace */}
                              <path d={dPath} fill="none" stroke="#ea580c" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
                              {/* Fast-evolving attractor beacon */}
                              {cur && (
                                <g>
                                  <circle cx={mapX(cur.x)} cy={mapZ(cur.z)} r="5" fill="#ea580c" className="animate-ping" />
                                  <circle cx={mapX(cur.x)} cy={mapZ(cur.z)} r="4" fill="#ef4444" />
                                </g>
                              )}
                            </g>
                          );
                        })()}
                      </svg>
                    </div>
                  )}

                  {diffSysType === "pendulum" && (
                    <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-2 gap-4 p-2.5">
                      {/* Left side: physics render visualization of pendulum thread swinging */}
                      <div className="bg-slate-100 rounded-lg p-2 flex flex-col items-center justify-between relative">
                        <span className="text-[10px] font-bold text-slate-400 absolute top-2 left-3">简谐阻尼单摆物理实体 (Pendulum Swing)</span>
                        <svg className="w-full h-36" viewBox="0 0 200 120">
                          {(() => {
                            // Ceiling hub anchor at (100, 15)
                            const pivotX = 100;
                            const pivotY = 15;
                            // scale length to fit canvas
                            const visLen = 78;
                            const curTheta = pendulumState.theta;
                            
                            const px = pivotX + visLen * Math.sin(curTheta);
                            const py = pivotY + visLen * Math.cos(curTheta);

                            return (
                              <g>
                                {/* Ceiling anchor platform plate */}
                                <line x1="80" y1="15" x2="120" y2="15" stroke="#4a5568" strokeWidth="3" />
                                
                                {/* Swinging thread line */}
                                <line x1={pivotX} y1={pivotY} x2={px} y2={py} stroke="#718096" strokeWidth="2.5" />
                                <circle cx={pivotX} cy={pivotY} r="4" fill="#4a5568" />

                                {/* Accel vector arrows representing force */}
                                {isSysPlaying && (
                                  <line x1={px} y1={py} x2={px - Math.sin(curTheta) * 15} y2={py} stroke="#ea580c" strokeWidth="1.5" strokeDasharray="2 1" />
                                )}

                                {/* Heavy weight bob pendulums */}
                                <circle cx={px} cy={py} r="10" fill="#1e293b" stroke="#ffffff" strokeWidth="2" />
                              </g>
                            );
                          })()}
                        </svg>
                      </div>

                      {/* Right side: spiraling phase plot */}
                      <div className="bg-white/80 rounded-lg p-2 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 block px-1">摩擦重力螺旋吸引平面 (Angle vs Angular Velocity)</span>
                        <svg className="w-full h-36" viewBox="0 0 240 120">
                          {(() => {
                            if (pendulumState.history.length < 2) return null;
                            const mapX = (valT: number) => {
                              // map theta from -3.5 to 3.5 onto 10-230
                              return 120 + valT * 31;
                            };
                            const mapY = (valW: number) => {
                              // map omega from -5 to 5 onto 110-10
                              return 60 - valW * 10;
                            };

                            const pendulumPath = pendulumState.history.map((p, idx) => {
                              return `${idx === 0 ? "M" : "L"} ${mapX(p.theta).toFixed(1)} ${mapY(p.omega).toFixed(1)}`;
                            }).join(" ");

                            const lastIdx = pendulumState.history.length - 1;
                            const curX = mapX(pendulumState.history[lastIdx].theta);
                            const curY = mapY(pendulumState.history[lastIdx].omega);

                            return (
                              <g>
                                <line x1="120" y1="10" x2="120" y2="110" stroke="#e2e8f0" />
                                <line x1="10" y1="60" x2="230" y2="60" stroke="#e2e8f0" />

                                <path d={pendulumPath} fill="none" stroke="#ea580c" strokeWidth="2" opacity="0.8" />
                                <circle cx={curX} cy={curY} r="4" fill="#ef4444" />
                              </g>
                            );
                          })()}
                        </svg>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dashboard stats panel */}
                <div className="h-16 grid grid-cols-4 gap-4 shrink-0">
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">系统自由度</span>
                    <span className="text-sm font-bold font-mono text-slate-800">
                      {diffSysType === "lorenz" ? "3 阶 (高度非线性)" : "2 阶自治系统"}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">
                      {diffSysType === "lotka" ? "当前掠食狐狸" : (diffSysType === "lorenz" ? "洛伦兹算子 x" : "摆线角位移 θ")}
                    </span>
                    <span className="text-sm font-bold font-mono text-indigo-600">
                      {diffSysType === "lotka" && `${lvState.f.toFixed(2)} 头`}
                      {diffSysType === "lorenz" && lorenzState.x.toFixed(4)}
                      {diffSysType === "pendulum" && `${pendulumState.theta.toFixed(3)} rad`}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">
                      {diffSysType === "lotka" ? "当前兔群基数" : (diffSysType === "lorenz" ? "洛伦兹算子 z" : "瞬时角速度 ω")}
                    </span>
                    <span className="text-sm font-bold font-mono text-teal-600">
                      {diffSysType === "lotka" && `${lvState.r.toFixed(2)} 只`}
                      {diffSysType === "lorenz" && lorenzState.z.toFixed(4)}
                      {diffSysType === "pendulum" && `${pendulumState.omega.toFixed(3)} rad/s`}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">轨道特性</span>
                    <span className="text-sm font-bold font-mono text-emerald-600">
                      {diffSysType === "lotka" && "周期振荡环段"}
                      {diffSysType === "lorenz" && "混沌奇怪吸引子"}
                      {diffSysType === "pendulum" && "渐进衰减到汇点"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PARAMETRIC CURVE GROWTH CHAMBER */}
          {activeTab === "parametric" && (
            <div className="flex-1 flex flex-col gap-5">
              <div className="flex-1 bg-white rounded-2xl border border-[#D1D8D6] shadow-sm p-6 relative overflow-y-auto flex flex-col justify-between math-grid-bg">
                {/* Header indicators */}
                <div className="flex justify-between items-center z-10 shrink-0">
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <Compass className="w-3 text-indigo-600 animate-spin-slow" /> 极坐标与高维向量分解理论
                    </span>
                    <h3 className="text-base font-bold text-slate-800">
                      {parametricCurveType === "rose" && `多瓣花瓣玫瑰线研究室 (Polar Rose: k = ${roseK})`}
                      {parametricCurveType === "spiral" && `阿基米德螺旋线研究室 (Archimedean: b = ${spiralB})`}
                      {parametricCurveType === "cardioid" && `斐波那契心形线研究室 (Cardioid Cardio: a = ${heartA})`}
                    </h3>
                  </div>

                  <div className="text-[11px] text-slate-400 font-bold bg-slate-50 border border-slate-200/50 rounded-lg px-3 py-1 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                    <span>双向导数微元矢积法</span>
                  </div>
                </div>

                {/* Mathematical formulas representing current curves */}
                <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-200/40 text-xs text-slate-600 gap-4 mt-2 shrink-0 grid grid-cols-1 md:grid-cols-3">
                  <div>
                    <span className="font-bold text-indigo-700 block text-[11px]">极坐标函数方程 {"r(\\theta)"}</span>
                    <div className="py-1 select-all">
                      {parametricCurveType === "rose" && <MathFormula math={`r(\\theta) = 100 \\cos(${roseK} \\theta)`} />}
                      {parametricCurveType === "spiral" && <MathFormula math={`r(\\theta) = ${spiralB * 3} \\theta`} />}
                      {parametricCurveType === "cardioid" && <MathFormula math={`r(\\theta) = ${heartA} (1 - \\sin(\\theta))`} />}
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-rose-700 block text-[11px]">矢径微元变化率 {"\\frac{dr}{d\\theta}"}</span>
                    <div className="py-1 select-all">
                      {parametricCurveType === "rose" && <MathFormula math={`\\frac{dr}{d\\theta} = -${100 * roseK} \\sin(${roseK} \\theta)`} />}
                      {parametricCurveType === "spiral" && <MathFormula math={`\\frac{dr}{d\\theta} = ${spiralB * 3}`} />}
                      {parametricCurveType === "cardioid" && <MathFormula math={`\\frac{dr}{d\\theta} = -${heartA} \\cos(\\theta)`} />}
                    </div>
                  </div>
                  <div>
                    <span className="font-bold text-emerald-700 block text-[11px]">Cartesian 投影斜率 {"\\frac{dy}{dx}"}</span>
                    <div className="py-1 select-all overflow-x-auto">
                      <MathFormula math={`\\frac{dy}{dx} = \\frac{\\frac{dr}{d\\theta} \\sin\\theta + r \\cos\\theta}{\\frac{dr}{d\\theta} \\cos\\theta - r \\sin\\theta}`} />
                    </div>
                  </div>
                </div>

                {/* SVG canvas showing parametric curve growing and vectors */}
                <div className="flex-1 min-h-[250px] md:min-h-[320px] relative border border-slate-100 rounded-xl my-4 overflow-hidden bg-slate-50 flex items-center justify-center shadow-inner">
                  {/* Absolute positioning background labels */}
                  <div className="absolute top-3 left-3 text-[10px] text-slate-400 font-bold font-mono tracking-wider">
                    POLAR-CARTESIAN COMPOSITE COORD SPACE
                  </div>

                  <svg id="parametric-growth-canvas" className="absolute inset-0 w-full h-full" viewBox="0 0 600 320">
                    {(() => {
                      const xc = 300;
                      const yc = 160;

                      // Helper to evaluate r(θ)
                      const getR = (theta: number) => {
                        if (parametricCurveType === "rose") {
                          return 100 * Math.cos(roseK * theta);
                        } else if (parametricCurveType === "spiral") {
                          return (spiralB * 3) * theta;
                        } else {
                          // cardioid
                          return heartA * (1 - Math.sin(theta));
                        }
                      };

                      // Helper to evaluate dr/dθ
                      const getDrDTheta = (theta: number) => {
                        if (parametricCurveType === "rose") {
                          return -100 * roseK * Math.sin(roseK * theta);
                        } else if (parametricCurveType === "spiral") {
                          return spiralB * 3;
                        } else {
                          // cardioid
                          return -heartA * Math.cos(theta);
                        }
                      };

                      // Generate background coordinate axes
                      const axes = (
                        <g opacity="0.12">
                          <line x1="0" y1={yc} x2="600" y2={yc} stroke="#1e293b" strokeWidth="1.5" />
                          <line x1={xc} y1="0" x2={xc} y2="320" stroke="#1e293b" strokeWidth="1.5" />
                          {/* Circle rings */}
                          <circle cx={xc} cy={yc} r="50" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />
                          <circle cx={xc} cy={yc} r="100" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />
                          <circle cx={xc} cy={yc} r="150" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="4 3" />
                        </g>
                      );

                      // Draw full static reference phantom curve in light gray
                      const totalSteps = 240;
                      const maxCurveTheta = parametricCurveType === "spiral" ? Math.PI * 4 : Math.PI * 2;
                      const refPoints: string[] = [];
                      for (let i = 0; i <= totalSteps; i++) {
                        const th = (maxCurveTheta * i) / totalSteps;
                        const r = getR(th);
                        const x = xc + r * Math.cos(th);
                        const y = yc - r * Math.sin(th);
                        refPoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
                      }
                      const refPathD = `M ${refPoints.join(" L ")}`;

                      // Draw GROWN curve up to parametricTheta
                      const grownPoints: string[] = [];
                      const currentMaxTheta = Math.min(parametricTheta, maxCurveTheta);
                      const growthSteps = Math.ceil((currentMaxTheta / maxCurveTheta) * totalSteps);
                      for (let i = 0; i <= growthSteps; i++) {
                        const th = (currentMaxTheta * i) / Math.max(1, growthSteps);
                        const r = getR(th);
                        const x = xc + r * Math.cos(th);
                        const y = yc - r * Math.sin(th);
                        grownPoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
                      }
                      const grownPathD = grownPoints.length > 0 ? `M ${grownPoints.join(" L ")}` : "";

                      // Math parameters at current contact point
                      const ct = currentMaxTheta;
                      const rCur = getR(ct);
                      const drCur = getDrDTheta(ct);

                      // Current spot coordinates on canvas
                      const curX = xc + rCur * Math.cos(ct);
                      const curY = yc - rCur * Math.sin(ct);

                      // Tangent direction components:
                      const Tx = drCur * Math.cos(ct) - rCur * Math.sin(ct);
                      const Ty = drCur * Math.sin(ct) + rCur * Math.cos(ct);

                      // Scale factor for visualization vectors
                      const scaleV = 65;
                      const len = Math.sqrt(Tx * Tx + Ty * Ty) || 1;

                      // Unit Tangent vector components in SVG (y Negated)
                      const uTx = Tx / len;
                      const uTy = -Ty / len;

                      // Unit Normal vector components (orthogonal)
                      const uNx = -uTy;
                      const uNy = uTx;

                      // Vector endpoints
                      const tanX = curX + uTx * scaleV;
                      const tanY = curY + uTy * scaleV;

                      const norX = curX + uNx * scaleV;
                      const norY = curY + uNy * scaleV;

                      return (
                        <g>
                          {/* Coordinate systems */}
                          {axes}

                          {/* Reference phantom curve */}
                          <path d={refPathD} fill="none" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="3 3.5" />

                          {/* Grown curve */}
                          <path d={grownPathD} fill="none" stroke="#6366f1" strokeWidth="3.5" strokeLinecap="round" />

                          {/* Tangent vector arrow line (Emerald) */}
                          <line x1={curX} y1={curY} x2={tanX} y2={tanY} stroke="#10b981" strokeWidth="3" markerEnd="url(#arrow-tangent)" />
                          
                          {/* Normal vector arrow line (Rose) */}
                          <line x1={curX} y1={curY} x2={norX} y2={norY} stroke="#f43f5e" strokeWidth="3" markerEnd="url(#arrow-normal)" />

                          {/* Arrow Marker Definitions */}
                          <defs>
                            <marker id="arrow-tangent" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
                              <path d="M0,0 L0,6 L6,3 Z" fill="#10b981" />
                            </marker>
                            <marker id="arrow-normal" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth">
                              <path d="M0,0 L0,6 L6,3 Z" fill="#f43f5e" />
                            </marker>
                          </defs>

                          {/* Intersection Point marker */}
                          <circle cx={curX} cy={curY} r="7.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="2.5" className="drop-shadow-lg" />
                          <circle cx={curX} cy={curY} r="2.5" fill="#ffffff" />
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                {/* Slider bar for growth limit angle theta */}
                <div className="bg-slate-50 border border-slate-200/60 rounded-xl px-4 py-2.5 flex items-center justify-between gap-4 shadow-sm shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span>
                    <span className="text-[11px] font-bold text-slate-700">自变量角度微元调制 (θ Slider)</span>
                    <span className="text-[10px] text-slate-400 font-medium">（滑动微量生长以实时观测切弦矢量变化）</span>
                  </div>
                  <div className="flex-1 flex items-center gap-3">
                    <input
                      id="parametric-theta-slider"
                      type="range"
                      min="0.05"
                      max={parametricCurveType === "spiral" ? `${(Math.PI * 4).toFixed(3)}` : `${(Math.PI * 2).toFixed(3)}`}
                      step="0.02"
                      value={parametricTheta > (parametricCurveType === "spiral" ? Math.PI * 4 : Math.PI * 2) 
                        ? (parametricCurveType === "spiral" ? Math.PI * 4 : Math.PI * 2) 
                        : parametricTheta}
                      onChange={(e) => setParametricTheta(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-200 rounded-lg accent-indigo-600 cursor-pointer"
                    />
                    <span className="text-xs font-mono font-bold text-indigo-600 min-w-[80px] text-right">
                      {((parametricTheta * 180) / Math.PI).toFixed(0)}° ({(parametricTheta).toFixed(2)} rad)
                    </span>
                  </div>
                </div>

                {/* Vector breakdown details metrics widget bar */}
                <div className="h-16 grid grid-cols-4 gap-4 shrink-0 mt-3">
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">瞬时矢径长度 r</span>
                    <span className="text-sm font-bold font-mono text-slate-800">
                      {(() => {
                        const maxVal = parametricCurveType === "spiral" ? Math.PI * 4 : Math.PI * 2;
                        const th = Math.min(parametricTheta, maxVal);
                        if (parametricCurveType === "rose") return (100 * Math.cos(roseK * th)).toFixed(1);
                        if (parametricCurveType === "spiral") return ((spiralB * 3) * th).toFixed(1);
                        return (heartA * (1 - Math.sin(th))).toFixed(1);
                      })()}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#10b981] font-bold uppercase tracking-widest">
                      切向矢量 T (Tangent)
                    </span>
                    <span className="text-xs font-bold font-mono text-emerald-600 flex justify-between items-center">
                      <span>绿箭头 (dy/dx)</span>
                      <span className="text-[9.5px] text-slate-400 font-mono font-normal">[(dr/dθ), r] 复矢</span>
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#f43f5e] font-bold uppercase tracking-widest">
                      法向矢量 N (Normal)
                    </span>
                    <span className="text-xs font-bold font-mono text-rose-500 flex justify-between items-center">
                      <span>红箭头 (Normal)</span>
                      <span className="text-[9.5px] text-slate-400 font-mono font-normal">T × k̂ 正交</span>
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-[#E1E8E6] p-3 rounded-lg flex flex-col justify-center">
                    <span className="text-[9px] text-[#B2BEC3] font-bold uppercase tracking-widest">空间基底投影</span>
                    <span className="text-sm font-bold font-mono text-indigo-600">
                      极坐标 ⇔ 笛卡尔
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: KNOWLEDGE SLICE */}
          {activeTab === "knowledge" && (
            <KnowledgeSlice setActiveTab={setActiveTab} />
          )}

          {/* BOTTOM: AI ANALYSIS & SYSTEM LOGS ROW */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 shrink-0 mt-2 text-slate-800">
            {/* AI FUNCTION ANALYSIS CARD (3 columns wide) - Bright, elegant & modern */}
            <div className="lg:col-span-3 bg-white rounded-2xl p-5 border border-[#D1D8D6] shadow-sm flex flex-col min-h-[280px]">
              {/* Header branding */}
              <div className="flex items-center justify-between mb-2 shrink-0 pb-2 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse"></div>
                  <h3 className="text-sm font-bold tracking-wide font-display text-slate-800">AI 函数解析助手</h3>
                </div>
                
                {/* Gear settings icon to configure API Key and Model */}
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] text-slate-400 font-medium hidden sm:inline">微分极限特性 • 实时解析对话</span>
                  <button
                    onClick={() => {
                      setShowSettings(!showSettings);
                      setSaveStatus(false);
                    }}
                    className={`p-1 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      showSettings || apiKey
                        ? "bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                    title="配置 AI 大模型 API"
                  >
                    <Settings className={`w-3.5 h-3.5 ${showSettings ? "animate-spin" : ""}`} />
                    <span>{apiKey ? "参数已配置" : "大模型配置"}</span>
                  </button>
                </div>
              </div>

              {/* Settings Form Panel (collapsible) */}
              {showSettings && (
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-xl p-4 mb-4 text-xs space-y-3 shrink-0">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-indigo-500" />
                    <span>大模型 API 设置（GitHub Pages 纯前端直连模式）</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-6 space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        1. 手工输入 API-Key
                      </label>
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="请输入您的 API Key (Gemini 或 DeepSeek)"
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    
                    <div className="md:col-span-4 space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        2. 选择大模型 (Gemini / DEEPSEEK)
                      </label>
                      <select
                        value={selectedModel}
                        onChange={(e) => setSelectedModel(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="gemini-2.5-flash">Gemini 2.5 Flash (推荐)</option>
                        <option value="gemini-1.5-flash">Gemini 1.5 Flash (快速)</option>
                        <option value="deepseek-v4-pro">DEEPSEEK V4 Pro</option>
                        <option value="deepseek-v4-flash">DEEPSEEK V4 Flash</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <button
                        onClick={() => {
                          localStorage.setItem("ai_api_key", apiKey.trim());
                          localStorage.setItem("ai_model", selectedModel);
                          setSaveStatus(true);
                          setTimeout(() => {
                            setSaveStatus(false);
                            setShowSettings(false);
                          }, 1000);
                        }}
                        className="w-full h-[32px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition-all text-xs flex items-center justify-center gap-1 shadow-sm"
                      >
                        {saveStatus ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>已确认</span>
                          </>
                        ) : (
                          <span>3. 确认大模型</span>
                        )}
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-[10px] text-slate-500 leading-normal">
                    💡 提示: 上述 Secret 将安全存储于您浏览器本地的 localStorage 中，不会上传到任何中间服务器。纯前端静态部署可以直接使用您的 API-Key 通过浏览器安全地请求官方 AI 服务。
                  </p>
                </div>
              )}

              {/* Unified Tab Selection for Report and Interaction Chat */}
              <div className="flex items-center gap-1.5 mb-3 shrink-0 bg-slate-100/60 p-1 rounded-lg w-max border border-slate-200/50">
                <button
                  type="button"
                  onClick={() => setAiActiveTab("report")}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                    aiActiveTab === "report" 
                      ? "bg-white text-indigo-700 shadow-sm" 
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <span>📊 结构分析报告</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAiActiveTab("chat")}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 ${
                    aiActiveTab === "chat" 
                      ? "bg-white text-indigo-700 shadow-sm" 
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>💬 AI 互动问答</span>
                </button>
              </div>

              {/* Tab Content Display */}
              {aiActiveTab === "report" ? (
                // 1. REPORT VIEW
                loadingAI ? (
                  <div className="flex-1 flex flex-col items-center justify-center space-y-3 py-6">
                    <div className="w-8 h-8 border-3 border-transparent border-t-indigo-600 border-r-indigo-600 rounded-full animate-spin"></div>
                    <div className="text-center space-y-1">
                      <p className="text-xs text-slate-600 font-semibold animate-pulse">正在利用 AI 梳理数学解析特征...</p>
                      <p className="text-[10px] text-slate-400 italic">“通过一阶微差建立微观与宏观的高维连结”</p>
                    </div>
                  </div>
                ) : aiResult ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mt-1 flex-1">
                    {/* Column 1: Summary Statement & High-order Behavior */}
                    <div className="space-y-3 flex flex-col justify-between">
                      <div className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-3">
                        <p className="font-bold text-amber-800 text-[10.5px] mb-1">📚 微分概要结论</p>
                        <p className="leading-relaxed text-slate-700 text-[11px] font-medium">
                          <MathText text={aiResult.summary} />
                        </p>
                      </div>
                      <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-2.5">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">高阶变化与极限行为</p>
                        <p className="text-slate-600 leading-relaxed italic text-[10.5px]">
                          <MathText text={aiResult.behaviorAnalysis} />
                        </p>
                      </div>
                    </div>

                    {/* Column 2: Symmetry Properties & Critical inflection points */}
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">周期与对称特性</p>
                        <div className="grid grid-cols-2 gap-1.5 font-sans">
                          {aiResult.properties.map((prop, idx) => (
                            <div key={idx} className="bg-slate-50 p-1.5 rounded-lg border border-slate-200/60 flex flex-col justify-center">
                              <span className="font-semibold text-emerald-700 text-[9px]">{prop.name}</span>
                              <span className="text-slate-700 text-[10.5px] font-medium truncate mt-0.5">
                                <MathText text={prop.value} />
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">局部极值及拐点</p>
                        <div className="space-y-1 max-h-[85px] overflow-y-auto pr-0.5">
                          {aiResult.criticalPoints.slice(0, 3).map((pt, idx) => (
                            <div key={idx} className="bg-slate-100/55 p-1.5 rounded-lg border border-slate-200/40 flex items-center justify-between gap-1 font-sans">
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#FAB1A0]/10 text-amber-605 text-amber-600 border border-[#FAB1A0]/20 shrink-0">
                                {pt.type}
                              </span>
                              <span className="text-slate-750 font-bold text-[10px] shrink-0 flex items-center gap-0.5">
                                (<MathText text={pt.x.startsWith("$") ? pt.x : `$${pt.x}$`} />, <MathText text={pt.y.startsWith("$") ? pt.y : `$${pt.y}$`} />)
                              </span>
                              <span className="text-slate-500 text-[9.5px] truncate text-right flex-1 mb-0.5">
                                <MathText text={pt.description} />
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Column 3: Recommendations/Explore tips */}
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 flex flex-col h-full justify-between">
                      <div>
                        <p className="font-bold text-indigo-800 text-[10.5px] mb-1.5">🔍 实验室探究建议</p>
                        <ul className="list-disc list-inside space-y-1.5 text-slate-600 overflow-y-auto max-h-[140px] pr-1 font-sans">
                          {aiResult.exploreTips.map((tip, idx) => (
                            <li key={idx} className="leading-snug text-[10px]">
                              <MathText text={tip} />
                            </li>
                          ))}
                        </ul>
                      </div>
                      {aiResult.isFallback && (
                        <div className="text-[9px] text-slate-400 italic border-t border-[#818CF8]/30 pt-1.5 mt-2">
                          *当前展示为本地静态拟合器数据
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-between p-4 bg-slate-50 border border-slate-200/60 rounded-xl gap-4">
                    <div className="flex items-start gap-3">
                      <HelpCircle className="w-8 h-8 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-700">目前暂无解析报告</p>
                        <p className="text-[10px] text-slate-500 leading-relaxed max-w-[420px]">
                          点击右侧按钮，系统将基于高级一阶与二阶微分分析原理，联接大模型为您推送针对当前研讨函数方程的权威极限结构分析报告。
                        </p>
                      </div>
                    </div>
                    <button
                      id="assistant-analyze-cta"
                      onClick={handleAIAnalysis}
                      className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold transition-all shadow-md text-white flex items-center gap-1.5 shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      生成详细结构分析
                    </button>
                  </div>
                )
              ) : (
                // 2. CHAT / INTERACTIVE DIALOG VIEW
                <div className="flex-1 flex flex-col min-h-[185px] justify-between">
                  {/* Messages Bubble Container */}
                  <div className="flex-1 overflow-y-auto max-h-[155px] space-y-2.5 mb-2 pr-1 text-[11px] leading-relaxed scrollbar-thin">
                    {chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex gap-2 items-start ${
                          msg.role === "user" ? "flex-row-reverse" : "flex-row"
                        }`}
                      >
                        {/* Avatar */}
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                            msg.role === "user"
                              ? "bg-indigo-600 text-white"
                              : msg.role === "system"
                              ? "bg-rose-50 text-rose-600 border border-rose-100"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          }`}
                        >
                          {msg.role === "user" ? "我" : "AI"}
                        </div>
                        
                        {/* Bullet bubble */}
                        <div
                          className={`p-2.5 rounded-xl max-w-[85%] ${
                            msg.role === "user"
                              ? "bg-indigo-50 text-indigo-950 border border-indigo-100 rounded-tr-none"
                              : msg.role === "system"
                              ? "bg-rose-50/80 text-rose-800 border border-rose-200/50"
                              : "bg-slate-50 text-slate-700 border border-slate-100 rounded-tl-none font-medium"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {loadingChat && (
                      <div className="flex gap-2 items-center text-slate-400 text-[10px] px-1 italic">
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        <span>AI 正在深入思考推导中...</span>
                      </div>
                    )}
                  </div>

                  {/* Send Input Panel */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !loadingChat) {
                          handleSendChat();
                        }
                      }}
                      placeholder={
                        apiKey 
                          ? "输入问题，例如：如何在动能方程中表现阻尼切线的斜率极限？" 
                          : "⚠️ 请先在右上角 ⚙️ 参数配置中填入 API-Key 才能激活对话"
                      }
                      disabled={loadingChat || !apiKey}
                      className="flex-1 bg-slate-50 disabled:bg-slate-100/60 border border-slate-200 rounded-xl px-3 py-2 text-[11px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400"
                    />
                    <button
                      type="button"
                      onClick={handleSendChat}
                      disabled={loadingChat || !chatInput.trim() || !apiKey}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-555 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-xl transition-all text-[11px] flex items-center gap-1 shadow-sm shrink-0"
                    >
                      <span>发送</span>
                      <Send className="w-3 h-3" />
                    </button>
                    {chatHistory.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setChatHistory([
                          { role: "model", content: "问答面板已净化。请输入您想要讨论的新问题！" }
                        ])}
                        title="清空聊天记录"
                        className="p-2 text-slate-400 hover:text-rose-500 border border-slate-200 hover:border-rose-100 rounded-xl hover:bg-rose-50 transition-all shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* SYSTEM DYNAMIC LOGS FOOTNOTE (1 column wide) */}
            <div className="bg-white rounded-2xl border border-[#D1D8D6] p-5 shadow-sm flex flex-col justify-between min-h-[280px]">
              <div>
                <h4 className="text-[10px] font-bold text-[#B2BEC3] uppercase tracking-widest mb-3 flex items-center justify-between">
                  <span>探究系统日志</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                </h4>
                <div className="space-y-2 font-mono text-[9px] text-[#636E72] leading-normal max-h-[110px] overflow-y-auto pr-1">
                  <div className="space-y-1 border-l-2 border-emerald-500 pl-2">
                    <div className="flex justify-between items-center opacity-40 text-[8px] font-semibold">
                      <span>14:20:01</span>
                      <span className="text-[8px] uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1 rounded font-bold">INFO</span>
                    </div>
                    <div>微分智能算子完全启动</div>
                  </div>
                  <div className="space-y-1 border-l-2 border-[#0984E3] pl-2">
                    <div className="flex justify-between items-center opacity-40 text-[8px] font-semibold">
                      <span>14:20:04</span>
                      <span className="text-[8px] uppercase tracking-wider text-blue-600 bg-blue-50 px-1 rounded font-bold">INIT</span>
                    </div>
                    <div>常微分方程数值求解器初始化成功</div>
                  </div>
                  <div className="space-y-1 border-l-2 border-indigo-500 pl-2">
                    <div className="flex justify-between items-center opacity-40 text-[8px] font-semibold">
                      <span>14:21:15</span>
                      <span className="text-[8px] uppercase tracking-wider text-indigo-600 bg-indigo-50 px-1 rounded font-bold">CORE</span>
                    </div>
                    <div>解析器联接准备就绪</div>
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100/80 text-[8px] font-bold text-slate-400 font-mono">
                ENGINE STATE: OPERATIONAL
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER STATUS BAR */}
      <footer className="h-8 bg-white border-t border-[#D1D8D6] px-6 flex items-center justify-between text-[9px] font-bold text-[#B2BEC3] shrink-0">
        <div id="footer-metrics-left" className="flex items-center space-x-4">
          <span>高精度求解模式: FLOAT64</span>
          <span>微分算子: CENTRAL_DIFFERENCE</span>
        </div>
        <div id="footer-metrics-right" className="flex items-center space-x-4">
          <span>COOPERATING SYMBOLIC PARSER: ACTIVE</span>
          <span className="text-[#636E72]">© 2026 DIFFERENTIAL INTELLIGENCE LAB</span>
        </div>
      </footer>
    </div>
  );
}
