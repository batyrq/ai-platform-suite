"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Dashboard", icon: "🏠", description: "Overview" },
  { href: "/experiments", label: "Experiments", icon: "🧪", description: "ML tracking" },
  { href: "/realtime", label: "Real-time AI", icon: "⚡", description: "LLM streaming" },
  { href: "/anomaly", label: "Anomaly", icon: "🔍", description: "Outlier detection" },
  { href: "/detection", label: "Detection", icon: "👁️", description: "Object detection" },
  { href: "/podcast", label: "Podcast", icon: "🎙️", description: "Audio analysis" },
  { href: "/recommendations", label: "Recommendations", icon: "🎯", description: "CF system" },
  { href: "/prediction", label: "Prediction", icon: "📈", description: "Price forecasting" },
  { href: "/abtest", label: "A/B Testing", icon: "⚖️", description: "Stats testing" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-gray-900 border-r border-gray-800 flex flex-col z-50">
      <div className="p-5 border-b border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0">
            AI
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight">AI Platform</div>
            <div className="text-gray-500 text-xs">Suite v1.0</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
              }`}
            >
              <span className="text-base w-5 text-center shrink-0">{item.icon}</span>
              <div className="min-w-0">
                <div className="text-sm font-medium leading-tight truncate">{item.label}</div>
                <div className={`text-xs truncate ${isActive ? "text-indigo-200" : "text-gray-500"}`}>
                  {item.description}
                </div>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <p className="text-gray-600 text-xs">Backend: localhost:8000</p>
      </div>
    </aside>
  );
}
