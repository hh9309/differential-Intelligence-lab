import React, { useState } from "react";
import { 
  BookOpen, 
  ArrowRight, 
  Tangent, 
  Activity, 
  TrendingDown, 
  Layers, 
  Compass, 
  Zap, 
  Lightbulb, 
  Cpu
} from "lucide-react";
import MathFormula, { MathText } from "./MathFormula";

interface Props {
  setActiveTab: (tab: "visualizer" | "motion" | "gradient" | "differential" | "parametric" | "knowledge") => void;
}

export default function KnowledgeSlice({ setActiveTab }: Props) {
  const [activeSubTab, setActiveSubTab] = useState<"limit" | "ballistics" | "gradient" | "dynamical" | "polar">("limit");

  const subTabs = [
    {
      id: "limit" as const,
      title: "1. 导数与极限微元",
      subtitle: "瞬时变化率与切切微元导向",
      icon: Tangent,
      color: "border-blue-500 text-blue-600 bg-blue-50",
      targetTab: "visualizer" as const
    },
    {
      id: "ballistics" as const,
      title: "2. 抛体物理动力学",
      subtitle: "速度矢阻尼、二次空气阻力衰减",
      icon: Activity,
      color: "border-emerald-500 text-emerald-600 bg-emerald-50",
      targetTab: "motion" as const
    },
    {
      id: "gradient" as const,
      title: "3. 梯度下降与最优化",
      subtitle: "多维势能面上极限梯度流溢出",
      icon: TrendingDown,
      color: "border-[#0984E3] text-[#0984E3] bg-sky-50",
      targetTab: "gradient" as const
    },
    {
      id: "dynamical" as const,
      title: "4. 常微分自治动力系统",
      subtitle: "洛卡-沃尔特拉、奇异吸引子、单摆衰落",
      icon: Layers,
      color: "border-purple-500 text-purple-600 bg-purple-50",
      targetTab: "differential" as const
    },
    {
      id: "polar" as const,
      title: "5. 极坐标生长与矢量重构",
      subtitle: "高维雅可比切向与法向流变速度分解",
      icon: Compass,
      color: "border-indigo-500 text-indigo-600 bg-indigo-50",
      targetTab: "parametric" as const
    }
  ];

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-5 h-full">
      {/* Sidebar chapters navigator */}
      <aside className="w-full md:w-72 shrink-0 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col gap-3">
        <div className="pb-3 border-b border-slate-100">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
            <BookOpen className="w-3 h-3 text-emerald-600" /> KNOWLEDGE DECK
          </span>
          <h4 className="text-sm font-bold text-slate-800 mt-1.5">核心学术知识导航</h4>
          <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
            深入剖析实验室核心模型，重构微积分在自然工程、物理规律以及人工智能算法中的高维视界。
          </p>
        </div>

        <div className="flex flex-col gap-2 flex-1 overflow-y-auto max-h-[300px] md:max-h-none">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col gap-1 ${
                  isSelected 
                    ? `border-emerald-600 bg-emerald-50/50 shadow-sm ring-1 ring-emerald-500/20`
                    : "border-slate-100 hover:border-slate-300 bg-slate-50/30 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className={`text-xs font-bold ${isSelected ? "text-emerald-800" : "text-slate-700 font-semibold"}`}>
                    {tab.title}
                  </span>
                </div>
                <span className="text-[9.5px] text-slate-400 pl-8 leading-snug">
                  {tab.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Informative bottom card */}
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-[10.5px] text-slate-500 leading-relaxed font-sans shrink-0">
          <strong className="text-slate-700 font-bold block mb-0.5">💡 极限定理提示</strong>
          物理模型中的多阶导数反映物体的速度与加速度变化，而机器优化则是通过梯度流在能量面实现最优参数的精确追踪。
        </div>
      </aside>

      {/* Main knowledge reader content panel */}
      <main className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative overflow-y-auto flex flex-col justify-between math-grid-bg">
        {activeSubTab === "limit" && (
          <div className="space-y-5 animate-fade-in">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block">Lecture Note Part I</span>
              <h2 className="text-lg font-bold text-slate-800 mt-1">瞬时变化率的诞生：导数与微元逼近</h2>
            </div>

            <div className="text-xs text-slate-600 font-sans leading-relaxed">
              <MathText text="微积分的起点在于解答“瞬时”二字。对于一段连续运动，我们可以测定其在平均时间间隔 $\\Delta x$ 内的平均速率。但若要测得绝对时刻 $x$ 的瞬时变化，则必须令时间跨度 $\\Delta x$ 无穷趋近于零。" />
            </div>

            {/* Render center math formula */}
            <div className="bg-blue-50/40 p-4 rounded-xl border border-blue-100/50 my-4 text-center">
              <span className="text-[10.5px] text-blue-800 font-bold block mb-2 uppercase tracking-wide font-mono">
                一维柯西导数极限定义
              </span>
              <MathFormula math="f'(x) = \lim_{\Delta x \to 0} \frac{f(x + \Delta x) - f(x)}{\Delta x}" block />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">📐 割线与切线的几何转换</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="在普通曲线上，两点 $(x, f(x))$ 与 $(x+\\Delta x, f(x+\\Delta x))$ 确定一条割线 (Secant Line)。当割线右端点沿曲线不断滑近，割线的倾斜角极限位置正是切线 (Tangent Line)，其斜率即该处的导数。" />
                </div>
                <div className="mt-2 text-indigo-500 font-mono text-[10px] bg-slate-100/60 p-1 rounded border border-slate-200/20 inline-block">
                  <MathText text="切线方程: $y - f(x_0) = f'(x_0)(x - x_0)$" />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🎓 工业级前沿映射</span>
                <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  在汽车自动驾驶传感器、航空测速仪中，加速度传感器收集的数据需要通过导数还原方向。瞬时位移率不仅用于计算速度，也决定了对前车碰撞预警系统的决策响应延迟。
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("visualizer")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <Tangent className="w-4 h-4" />
              跳转至 [导数可视化验证室] 操作极限逼近
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeSubTab === "ballistics" && (
          <div className="space-y-5 animate-fade-in">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block">Lecture Note Part II</span>
              <h2 className="text-lg font-bold text-slate-800 mt-1">多维阻尼抛体运动：物理世界中的二阶阻尼衰减</h2>
            </div>

            <div className="text-xs text-slate-600 font-sans leading-relaxed">
              <MathText text="真实物理世界中，抛射体并非处于理想无阻力真空。随着瞬时速度 $\\vec{v}$ 的增大，空气介质会对抛射体产生反作用力。在流体动力学中，高速抛射物体的阻力与速度的平方成正比。" />
            </div>

            <div className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-100/50 my-4 text-center">
              <span className="text-[10.5px] text-emerald-800 font-bold block mb-2 uppercase tracking-wide font-mono">
                带二次阻尼空气阻力之运动常微分方程 (ODE)
              </span>
              <MathFormula math="\frac{d\vec{v}}{dt} = \vec{g} - \frac{c_d}{m} \|\vec{v}\|\vec{v}" block />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">⚡ 阻尼力非线性耦合</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="在此常微分方程组中，水平轴速度 $v_x$ 也会通过空气阻力系数 $\|\\vec{v}\| = \\sqrt{v_x^2 + v_y^2}$ 直接耦合在竖直轴。这意味着弹道曲线不再具有真空中的抛物线自对称性，下落轨迹明显偏陡峭。" />
                </div>
                <div className="mt-2 text-rose-500 font-mono text-[10px] bg-slate-100/60 p-1 rounded border border-slate-200/20 inline-block">
                  <MathText text="流体阻力公式: $F_D = c_d v^2$" />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🚀 真实导弹遥测弹道学</span>
                <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  人类首次计算此弹道方程是为高炮防御与迫击炮定位。二战中诞生的世界上第一台数字计算机 ENIAC，其最核心的算力任务正是用于迭代计算带有此类积分空气流体阻力项的近地弹道射表。
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("motion")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <Activity className="w-4 h-4" />
              跳转至 [运动微分弹道实验] 调整质量探索非共轭弹道
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeSubTab === "gradient" && (
          <div className="space-y-5 animate-fade-in">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-sky-600 uppercase tracking-widest block">Lecture Note Part III</span>
              <h2 className="text-lg font-bold text-slate-800 mt-1">梯度下降：最优化算法中的“重力流”</h2>
            </div>

            <div className="text-xs text-slate-600 font-sans leading-relaxed">
              <MathText text="当我们无法直接求得解析解时，微积分通过 梯度流 (Gradient Descent) 提供了一条连续迭代逼近全局极值的最优路径。自变量以步长 $\\eta$ （学习率）向梯度的负方向移动，因为该方向代表了函数势能面局部能量下降最快的向量。" />
            </div>

            <div className="bg-sky-50/40 p-4 rounded-xl border border-sky-100/50 my-4 text-center">
              <span className="text-[10.5px] text-sky-800 font-bold block mb-2 uppercase tracking-wide font-mono">
                梯度最优化参数更新经典公式
              </span>
              <MathFormula math="x_{k+1} = x_k - \eta \cdot \nabla f(x_k)" block />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🌀 凹陷低谷、鞍点与局部最优</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="在多峰双势阱函数中，存在着局部极小点。学习率 $\\eta$ 如果过小，参数会永远陷入浅局部谷底无法逃逸；如果步长设置过大，更新量会由于过冲导致发散。" />
                </div>
                <div className="mt-2 text-[#0984E3] font-mono text-[10px] bg-slate-100/60 p-1 rounded border border-slate-200/20 inline-block">
                  <MathText text="收敛驻标点判定: $\\nabla f(x^*) = 0$" />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🧠 深度学习神经网络之核心</span>
                <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  现代大语言模型和计算机视觉神经网络（GPT, Gemini 等）的十万亿级参数训练全部基于这个底层逻辑。通过误差反向传播算法（Backpropagation）计算超高维损耗梯度，逐步调整网络的每一层权重。
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("gradient")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#0984E3] hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <TrendingDown className="w-4 h-4" />
              跳转至 [梯度传播研究室] 观察粒子在双势阱中的阻尼振荡
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeSubTab === "dynamical" && (
          <div className="space-y-5 animate-fade-in">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-purple-600 uppercase tracking-widest block">Lecture Note Part IV</span>
              <h2 className="text-lg font-bold text-slate-800 mt-1">自持常微分系统：从生态平衡之环到蝴蝶混沌奇吸引子</h2>
            </div>

            <p className="text-xs text-slate-600 font-sans leading-relaxed">
              动态动力系统反映了多维关联参量在时间尺度上的自反馈更新。系统中各个变量并非独立，而是彼此互为对方方程的系数，产生了极其精彩的自激荡振与混沌效应。
            </p>

            <div className="bg-purple-50/40 p-4 rounded-xl border border-purple-100/50 my-4 text-center">
              <span className="text-[10.5px] text-purple-800 font-bold block mb-2 uppercase tracking-wide font-mono">
                洛伦兹气象混沌三维自治非线性方程组 (Lorenz Attractor)
              </span>
              <MathFormula math="\begin{aligned} \frac{dx}{dt} &= \sigma (y - x) \\ \frac{dy}{dt} &= x(\rho - z) - y \\ \frac{dz}{dt} &= x y - \beta z \end{aligned}" block />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🦋 蝴蝶效应与奇怪吸引子</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="在洛伦兹系统中，当参数如 $\\rho$ （对流温差）增大至某一超临界点时，轨迹呈现无穷不自重叠的蝴蝶双翼形路径。非线性常微分方程对初始值极度敏感。" />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🦊 捕食者Lotka-Volterra守恒性</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="由捕食者和被捕食者方程描述的系统在相空间中能天然闭合，表现为一条周期震荡环轨。密度在恒等势能函数 $V(r,f)$ 约束下，始终保持完美的动态演回轨道。" />
                </div>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("differential")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <Layers className="w-4 h-4" />
              跳转至 [动态微分系统室] 操控非自主摆动单摆
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeSubTab === "polar" && (
          <div className="space-y-5 animate-fade-in">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest block">Lecture Note Part V</span>
              <h2 className="text-lg font-bold text-slate-800 mt-1">极坐标下的曲线生长：矢径变化与切向法向加速度分解</h2>
            </div>

            <div className="text-xs text-slate-600 font-sans leading-relaxed">
              <MathText text="传统的曲线微分往往基于直角坐标系（Cartesian Coordinate）。然而，自然界中的许多运动（如星体运动、贝壳螺旋生长、花瓣绽放）由于其基于特定的中心节点，极坐标系 $r(\\theta)$ 才是其最本质的数学表征。" />
            </div>

            <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100/50 my-4 text-center">
              <span className="text-[10.5px] text-indigo-800 font-bold block mb-2 uppercase tracking-wide font-mono">
                极坐标速度矢径在曲率坐标轴中的完美重构
              </span>
              <MathFormula math="\vec{v} = \dot{r} \hat{u}_r + r \dot{\theta} \hat{u}_\theta \implies \vec{T}(\theta) = \frac{dr}{d\theta} \hat{u}_r + r \hat{u}_\theta" block />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🧭 空间导数微元多维分解</span>
                <div className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  <MathText text="在极坐标切线运动中，决定切向量 $\\vec{T}$ 大小和偏转角度的并不是单一的沿径拉伸率 $\\frac{dr}{d\\theta}$ （径向），同时也与切距 $r$ 自身的切向拉升速率呈强正交关系。正交正规化后的 Normal 矢量 $N$ 则深刻地揭示了该向心加速度的突跃偏转方向。" />
                </div>
                <div className="mt-2 text-indigo-600 font-mono text-[10px] bg-slate-100/60 p-1 rounded border border-slate-200/20 inline-block">
                  <MathText text="笛卡尔斜率: $\\frac{dy}{dx} = \\frac{(dr/d\\theta)\\sin\\theta + r\\cos\\theta}{(dr/d\\theta)\\cos\\theta - r\\sin\\theta}$" />
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/50 rounded-xl">
                <span className="font-bold text-slate-700 text-xs block mb-1">🌸 大自然的自对称几何</span>
                <p className="text-[11px] text-slate-500 font-sans leading-relaxed">
                  玫瑰线描述了某些具有自转和公转轨道共振的尘埃羽流；阿基米德螺旋线在老式电唱机黑胶唱盘读数器阻尼行进有着极佳的模型表现；心形线更是流体边界、光学透镜散焦焦散面（Caustic Curve）的核心相干几何轮廓。
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("parametric")}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-750 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              <Compass className="w-4 h-4" />
              跳转至 [参数曲线生长室] 亲自滑动角度生长极曲线
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="border-t border-slate-100 pt-3 mt-4 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-sans">
            <Cpu className="w-3.5 h-3.5 text-slate-400" />
            <span>微分理论由 KaTeX 级渲染编译引擎驱动</span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">
            微分智能实验室教学卡片 • 版权所有 2026
          </span>
        </div>
      </main>
    </div>
  );
}
