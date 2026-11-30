import type { Bi } from "../../i18n";

export interface PaperAuthor {
  name: string;
  aff: number[];
  equal?: boolean;
  corresponding?: boolean;
  /** Link the author to this site's home page. */
  self?: boolean;
}

export interface TableColumn {
  label: string;
  group?: string;
}

export interface TableRow {
  method: string;
  values: number[];
  ours?: boolean;
}

export interface ResultTable {
  id: string;
  tab: Bi;
  caption: Bi;
  columns: TableColumn[];
  rows: TableRow[];
}

export const paper = {
  short: "MERGEvolve",
  title: "Model Merging to Evolution: Parameter Space Exploration for Expert Models",
  bibKey: "wang2026mergevolve",
  venue: {
    short: "PPSN 2026",
    full: "Parallel Problem Solving from Nature – PPSN XIX",
    series: "Lecture Notes in Computer Science, Springer",
  },
  published: "2026-08",
  pages: "433–448",

  authors: [
    { name: "Chao Wang", aff: [1], equal: true, corresponding: true },
    { name: "Yuchen Guo", aff: [1], equal: true, self: true },
    { name: "Zheng Tan", aff: [2, 3] },
    { name: "Guanchun Wang", aff: [1] },
    { name: "Yanbiao Ma", aff: [4] },
    { name: "Qiqi Duan", aff: [5] },
    { name: "Peng Wu", aff: [6] },
  ] satisfies PaperAuthor[],

  affiliations: [
    "Xidian University",
    "University of Birmingham",
    "Southern University of Science and Technology",
    "Renmin University of China",
    "Jiangxi University of Finance and Economics",
    "Northwestern Polytechnical University",
  ],

  links: {
    paper: "https://doi.org/10.1007/978-3-032-36217-9_27",
    arxiv: "https://arxiv.org/abs/2606.28373",
    pdf: "https://arxiv.org/pdf/2606.28373",
    code: "https://github.com/xiaofangxd/MERGEvolve",
  },

  figure: "/projects/mergevolve/overview.png",

  tldr: {
    en: "Model merging shouldn’t be where the search ends.\nIt’s where it begins.",
    zh: "模型融合不该是搜索的终点，\n而应是它的起点。",
  } satisfies Bi,

  summary: {
    en: "MERGEvolve unifies model merging and model evolution in a single evolution strategy. Expert models build a strong starting point; Gaussian perturbations then carry the search beyond the convex hull of the experts — using nothing but forward passes on the target task.",
    zh: "MERGEvolve 把模型融合与模型进化统一在同一个进化策略之中：先由专家模型构建高质量的初始点，再用高斯扰动把搜索带出专家模型的凸包——全程只需要在目标任务上做前向推理。",
  } satisfies Bi,

  abstract: {
    en: "Model merging integrates the capabilities of multiple expert models to create strong models for multiple tasks without additional training, thereby reducing computational resource requirements. However, existing methods operate within the convex combination space of expert models, failing to explore high-performance regions outside this space. This paper proposes the MERGEvolve framework, which unifies model merging and evolution within an evolution strategy by treating the merged model as the initialization for evolutionary exploration of the parameter space. During the merging phase, expert models act as deterministic sources to build a strong initial point. The evolution phase then explores the parameter space using random noise. Theoretical analysis shows that MERGEvolve explores regions outside the convex combination space. Extensive experiments on single-task and multi-task benchmarks demonstrate that MERGEvolve consistently achieves performance competitive with advanced model merging baselines. Ablation studies confirm that a high-quality initial point is critical for efficient exploration of the parameter space.",
    zh: "模型融合无需额外训练即可整合多个专家模型的能力，构建面向多任务的强大模型，从而降低计算资源开销。然而，现有方法局限于专家模型的凸组合空间，无法探索该空间之外的高性能区域。本文提出 MERGEvolve 框架，将融合后的模型作为参数空间进化探索的初始化，从而在进化策略中统一了模型融合与模型进化。在融合阶段，专家模型作为确定性的扰动来源，构建高质量的初始点；在进化阶段，框架利用随机噪声探索参数空间。理论分析表明，MERGEvolve 能够探索凸组合空间之外的区域。在单任务与多任务基准上的大量实验表明，MERGEvolve 始终取得与先进模型融合基线相当或更优的性能。消融实验证实，高质量的初始点对于高效探索参数空间至关重要。",
  } satisfies Bi,

  highlights: [
    {
      value: "9 / 12",
      label: { en: "single-task benchmarks with the best result among 9 methods", zh: "个单任务基准上取得 9 种方法中的最优结果" },
    },
    {
      value: "+37.5%",
      label: { en: "over the best single expert on multilingual translation (Flores-101)", zh: "多语言翻译（Flores-101）上相对最佳单一专家的提升" },
    },
    {
      value: "13.95%",
      label: { en: "of the ARC-C questions that every initial expert failed are now solved", zh: "ARC-C 中所有初始专家都答错的题目，被进化后的模型答对" },
    },
    {
      value: "0",
      label: { en: "gradients — the search uses only downstream-task feedback", zh: "次梯度计算——搜索只依赖下游任务的反馈" },
    },
  ],

  setup: [
    { k: { en: "Base model", zh: "基座模型" }, v: "Gemma-2-2B-it" },
    { k: { en: "Experts", zh: "专家模型" }, v: { en: "10 LoRA experts · Tülu-v2 domains", zh: "10 个 LoRA 专家 · Tülu-v2 领域" } },
    { k: { en: "Benchmarks", zh: "评测基准" }, v: { en: "13 datasets · 7 capabilities", zh: "13 个数据集 · 7 类能力" } },
    { k: { en: "Baselines", zh: "对比方法" }, v: { en: "8 merging & evolution methods", zh: "8 种融合与进化方法" } },
    { k: { en: "ES budget", zh: "进化预算" }, v: { en: "N = 10 · T = 10 iterations", zh: "N = 10 · T = 10 轮迭代" } },
    { k: { en: "Protocol", zh: "实验设置" }, v: { en: "Mean of 5 independent runs", zh: "5 次独立运行取平均" } },
  ],

  ablation: {
    tasks: ["DROP", "Flores-101", "MBPP", "MATH"],
    settings: [
      { label: "MERGEvolve", values: [37.0, 14.09, 42.72, 15.45], ours: true },
      { label: "w/o Utils", values: [36.37, 13.72, 42.38, 15.25] },
      { label: "w/o Initialization", values: [29.8, 4.3, 39.41, 12.9] },
      { label: "w/o All", values: [29.5, 8.95, 37.86, 12.5] },
    ],
  },

  emergent: [
    { task: "ARC-C", value: 13.95 },
    { task: "MMLU", value: 9.46 },
    { task: "MMLU-Pro", value: 7.81 },
    { task: "DROP", value: 6.32 },
    { task: "MATH", value: 2.26 },
  ],

  diversity: {
    configs: ["1×10", "2×5", "5×2", "10×1"],
    tasks: [
      { task: "MATH", values: [12.9, 13.1, 14.5, 15.45] },
      { task: "DROP", values: [29.8, 31.1, 31.5, 37.0] },
      { task: "MBPP", values: [39.41, 39.79, 42.64, 42.72] },
      { task: "MMLU", values: [49.5, 50.9, 52.8, 53.53] },
      { task: "ARC-C", values: [64.85, 67.32, 67.66, 69.65] },
    ],
  },

  acknowledgments: {
    en: "Supported in part by the National Natural Science Foundation of China (No. 62576264) and the Natural Science Basic Research Program of Shaanxi (No. 2025JC-YBQN-795). The implementation builds on vLLM, PEFT and the evaluation pipeline of GENOME.",
    zh: "本工作部分受国家自然科学基金（No. 62576264）与陕西省自然科学基础研究计划（No. 2025JC-YBQN-795）资助。代码实现基于 vLLM、PEFT 以及 GENOME 的评测流程。",
  } satisfies Bi,
};

const SINGLE_TASKS = ["MMLU", "MMLU-Pro", "GSM8K", "MATH", "MGSM", "Flores-101", "ARC-C", "CSQA", "BBH", "DROP", "EmoryNLP", "MBPP"];

export const tables: ResultTable[] = [
  {
    id: "single",
    tab: { en: "Single-task", zh: "单任务" },
    caption: {
      en: "Single-task performance (mean of five runs). Best in bold, second best underlined.",
      zh: "单任务性能（5 次运行平均）。加粗为最优，下划线为次优。",
    },
    columns: SINGLE_TASKS.map((label) => ({ label })),
    rows: [
      { method: "Best Single Expert", values: [52.9, 26.57, 40.8, 14.3, 30.22, 10.25, 57.34, 64.3, 30.22, 30.4, 32.53, 31.78] },
      { method: "Data Merge", values: [13.6, 25.57, 33.0, 12.2, 25.98, 12.31, 46.08, 37.4, 25.98, 27.4, 32.37, 15.37] },
      { method: "TIES", values: [19.5, 26.8, 28.0, 12.5, 33.0, 12.1, 31.0, 28.0, 36.2, 18.8, 34.0, 42.0] },
      { method: "Expert Fusion", values: [52.73, 27.67, 39.5, 13.1, 31.82, 11.64, 69.03, 65.0, 31.82, 22.6, 32.66, 28.55] },
      { method: "LoraHub", values: [53.0, 27.17, 46.47, 14.9, 34.7, 13.73, 69.97, 66.1, 39.3, 35.32, 31.53, 42.63] },
      { method: "Pack of LLMs", values: [53.3, 26.5, 37.6, 11.96, 30.51, 12.43, 70.14, 63.3, 39.2, 21.56, 31.9, 42.5] },
      { method: "EMM", values: [53.5, 27.84, 38.31, 14.16, 30.12, 12.56, 69.45, 65.9, 39.35, 25.9, 31.18, 42.64] },
      { method: "Model Swarms", values: [52.74, 26.8, 48.9, 14.7, 33.9, 11.96, 68.6, 63.2, 38.58, 31.7, 32.7, 42.45] },
      { method: "MERGEvolve", ours: true, values: [53.53, 28.47, 44.0, 15.45, 35.61, 14.09, 69.65, 64.3, 39.53, 37.0, 34.5, 42.72] },
    ],
  },
  {
    id: "multi",
    tab: { en: "Multi-task", zh: "多任务" },
    caption: {
      en: "Multi-task performance across five domains (mean of five runs). Best in bold, second best underlined.",
      zh: "五个领域上的多任务性能（5 次运行平均）。加粗为最优，下划线为次优。",
    },
    columns: [
      { label: "MELD", group: "Affective" },
      { label: "EmoryNLP", group: "Affective" },
      { label: "GSM8K", group: "Math" },
      { label: "MATH", group: "Math" },
      { label: "MMLU", group: "Knowledge" },
      { label: "MMLU-Pro", group: "Knowledge" },
      { label: "ARC-C", group: "QA" },
      { label: "CSQA", group: "QA" },
      { label: "DROP", group: "Reasoning" },
      { label: "BBH", group: "Reasoning" },
    ],
    rows: [
      { method: "Expert Fusion", values: [50.3, 29.81, 40.52, 12.74, 52.97, 25.3, 68.08, 63.22, 21.95, 38.4] },
      { method: "LoraHub", values: [52.57, 30.67, 41.8, 10.35, 53.12, 26.15, 68.87, 63.66, 35.22, 38.23] },
      { method: "Pack of LLMs", values: [51.7, 29.81, 37.9, 11.9, 53.4, 27.07, 69.03, 63.1, 23.2, 36.6] },
      { method: "EMM", values: [51.91, 31.07, 41.25, 12.96, 52.73, 28.1, 69.03, 66.3, 27.16, 38.26] },
      { method: "Model Swarms", values: [51.43, 31.24, 46.85, 12.2, 49.6, 26.47, 69.09, 63.66, 36.47, 38.2] },
      { method: "MERGEvolve", ours: true, values: [52.68, 31.6, 42.5, 13.1, 52.23, 26.63, 70.14, 63.7, 37.25, 38.4] },
    ],
  },
  {
    id: "transfer",
    tab: { en: "Zero-shot transfer", zh: "零样本迁移" },
    caption: {
      en: "Cross-domain generalization: a model optimized on the source task is evaluated, unchanged, on an unseen target task.",
      zh: "跨领域泛化：在源任务上优化得到的模型，不做任何改动直接在未见过的目标任务上评测。",
    },
    columns: [
      { label: "GSM8K", group: "GSM8K → MATH" },
      { label: "MATH", group: "GSM8K → MATH" },
      { label: "DROP", group: "DROP → BBH" },
      { label: "BBH", group: "DROP → BBH" },
      { label: "MMLU", group: "MMLU → MMLU-Pro" },
      { label: "MMLU-Pro", group: "MMLU → MMLU-Pro" },
    ],
    rows: [
      { method: "Pack of LLMs", values: [37.57, 11.75, 23.63, 37.57, 53.26, 26.97] },
      { method: "LoraHub", values: [50.6, 12.6, 37.06, 38.36, 53.4, 27.03] },
      { method: "EMM", values: [39.88, 12.3, 25.1, 37.8, 53.4, 26.54] },
      { method: "Model Swarms", values: [48.9, 10.25, 31.7, 37.8, 52.74, 26.92] },
      { method: "MERGEvolve", ours: true, values: [44.0, 13.3, 37.5, 38.7, 53.53, 27.17] },
    ],
  },
];
