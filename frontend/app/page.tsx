import Link from "next/link";

const modules = [
  {
    href: "/experiments",
    icon: "🧪",
    name: "ML Experiment Tracker",
    description: "Track runs, compare metrics, visualize training progress across experiments",
    color: "from-purple-900/40 to-purple-800/20",
    border: "border-purple-800/50",
    accent: "text-purple-400",
  },
  {
    href: "/realtime",
    icon: "⚡",
    name: "Real-time AI Dashboard",
    description: "Stream LLM responses token-by-token via WebSocket with speed metrics",
    color: "from-yellow-900/40 to-yellow-800/20",
    border: "border-yellow-800/50",
    accent: "text-yellow-400",
  },
  {
    href: "/anomaly",
    icon: "🔍",
    name: "Anomaly Detection",
    description: "Detect outliers in CSV data using Isolation Forest with Plotly visualization",
    color: "from-red-900/40 to-red-800/20",
    border: "border-red-800/50",
    accent: "text-red-400",
  },
  {
    href: "/detection",
    icon: "👁️",
    name: "Object Detection",
    description: "YOLOv8 real-time object detection on uploaded images with bounding boxes",
    color: "from-green-900/40 to-green-800/20",
    border: "border-green-800/50",
    accent: "text-green-400",
  },
  {
    href: "/podcast",
    icon: "🎙️",
    name: "Podcast Analyzer",
    description: "Transcribe and analyze podcast episodes — chapters, insights, sentiment arc",
    color: "from-blue-900/40 to-blue-800/20",
    border: "border-blue-800/50",
    accent: "text-blue-400",
  },
  {
    href: "/recommendations",
    icon: "🎯",
    name: "Recommendation System",
    description: "SVD collaborative filtering — upload ratings, get personalized recommendations",
    color: "from-indigo-900/40 to-indigo-800/20",
    border: "border-indigo-800/50",
    accent: "text-indigo-400",
  },
  {
    href: "/prediction",
    icon: "📈",
    name: "Price Prediction",
    description: "XGBoost regression with SHAP explainability and feature importance charts",
    color: "from-teal-900/40 to-teal-800/20",
    border: "border-teal-800/50",
    accent: "text-teal-400",
  },
  {
    href: "/abtest",
    icon: "⚖️",
    name: "A/B Testing Framework",
    description: "Statistical significance testing — t-test, Mann-Whitney, Cohen's d effect size",
    color: "from-orange-900/40 to-orange-800/20",
    border: "border-orange-800/50",
    accent: "text-orange-400",
  },
];

export default function Dashboard() {
  return (
    <div>
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-white mb-3">AI Platform Suite</h1>
        <p className="text-gray-400 text-lg">8 production-ready AI tools in one unified platform</p>
        <div className="flex gap-3 mt-4">
          <span className="bg-indigo-900/40 border border-indigo-800 text-indigo-300 text-xs px-3 py-1 rounded-full">
            FastAPI + Next.js 14
          </span>
          <span className="bg-green-900/40 border border-green-800 text-green-300 text-xs px-3 py-1 rounded-full">
            PostgreSQL + XGBoost
          </span>
          <span className="bg-yellow-900/40 border border-yellow-800 text-yellow-300 text-xs px-3 py-1 rounded-full">
            WebSocket Streaming
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {modules.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className={`relative group bg-gradient-to-br ${mod.color} border ${mod.border} rounded-2xl p-6 hover:scale-[1.02] transition-all duration-200 cursor-pointer`}
          >
            <div className="text-3xl mb-3">{mod.icon}</div>
            <h2 className="text-lg font-semibold text-white mb-2">{mod.name}</h2>
            <p className="text-gray-400 text-sm leading-relaxed">{mod.description}</p>
            <div className="mt-4">
              <span className={`inline-flex items-center text-sm font-medium ${mod.accent} group-hover:opacity-80 transition-opacity`}>
                Open →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
