"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface ConfidenceInterval {
  lower: number;
  upper: number;
}

interface ABTestResult {
  is_significant: boolean;
  p_value: number;
  significance_level: number;
  test_name: string;
  test_statistic: number;
  mean_a: number;
  mean_b: number;
  std_a: number;
  std_b: number;
  n_a: number;
  n_b: number;
  effect_size: number;
  confidence_interval: ConfidenceInterval;
  relative_change: number;
  recommendation: string;
  distribution_data: { a: number[]; b: number[] };
  mann_whitney_p?: number;
}

type MetricType = "continuous" | "proportion";
type SigLevel = "0.05" | "0.01" | "0.10";

export default function ABTestPage() {
  const [metricType, setMetricType] = useState<MetricType>("continuous");
  const [sigLevel, setSigLevel] = useState<SigLevel>("0.05");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ABTestResult | null>(null);
  const [error, setError] = useState("");

  const analyze = async (file: File) => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("metric_type", metricType);
      formData.append("significance_level", sigLevel);
      const res = await fetch(`${API}/abtest/analyze`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Analysis failed");
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setLoading(false);
  };

  const buildDistributionData = (distData: { a: number[]; b: number[] }) => {
    const allValues = [...distData.a, ...distData.b];
    const min = Math.min(...allValues);
    const max = Math.max(...allValues);
    const bins = 30;
    const binWidth = (max - min) / bins;
    if (binWidth === 0) return [];

    const data = Array.from({ length: bins }, (_, i) => {
      const binStart = min + i * binWidth;
      const binEnd = binStart + binWidth;
      const countA = distData.a.filter((v) => v >= binStart && v < binEnd).length;
      const countB = distData.b.filter((v) => v >= binStart && v < binEnd).length;
      return {
        bin: parseFloat(binStart.toFixed(2)),
        A: countA,
        B: countB,
      };
    });
    return data;
  };

  const statsRows = result
    ? [
        { label: "Test", value: result.test_name },
        { label: "Test Statistic", value: result.test_statistic.toFixed(4) },
        { label: "P-Value", value: result.p_value.toFixed(6) },
        { label: "Mean A", value: result.mean_a.toFixed(4) },
        { label: "Mean B", value: result.mean_b.toFixed(4) },
        { label: "Std A", value: result.std_a.toFixed(4) },
        { label: "Std B", value: result.std_b.toFixed(4) },
        { label: "N (A)", value: result.n_a.toLocaleString() },
        { label: "N (B)", value: result.n_b.toLocaleString() },
        { label: "Effect Size (Cohen's d)", value: result.effect_size.toFixed(4) },
        {
          label: "95% CI (difference)",
          value: `[${result.confidence_interval.lower.toFixed(4)}, ${result.confidence_interval.upper.toFixed(4)}]`,
        },
        { label: "Relative Change", value: `${result.relative_change > 0 ? "+" : ""}${result.relative_change.toFixed(2)}%` },
        ...(result.mann_whitney_p !== undefined
          ? [{ label: "Mann-Whitney P", value: result.mann_whitney_p.toFixed(6) }]
          : []),
      ]
    : [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">A/B Testing Framework</h1>
        <p className="text-gray-400 text-sm mt-1">
          Welch&apos;s t-test, Mann-Whitney U, Cohen&apos;s d effect size
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2">
          <div className="bg-gray-800 rounded-lg p-3 mb-4 text-xs font-mono text-gray-400">
            <p className="text-gray-500 mb-1">Expected CSV format:</p>
            <p>group,metric</p>
            <p>A,4.2</p>
            <p>A,3.8</p>
            <p>B,4.9</p>
            <p>B,5.1</p>
          </div>
          <FileUpload
            accept=".csv"
            onFile={analyze}
            label="Upload A/B Test CSV"
            description="Columns: group (A/B), metric (numeric)"
          />
          {loading && (
            <p className="text-indigo-400 text-sm mt-3 flex items-center gap-2">
              <span className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              Running statistical tests...
            </p>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
          <div>
            <label className="text-gray-400 text-sm block mb-2">Metric Type</label>
            <div className="flex gap-2">
              {(["continuous", "proportion"] as MetricType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setMetricType(t)}
                  className={`flex-1 py-2 rounded-lg text-sm transition-colors ${
                    metricType === t
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-gray-400 text-sm block mb-2">Significance Level</label>
            <div className="flex gap-2">
              {(["0.01", "0.05", "0.10"] as SigLevel[]).map((level) => (
                <button
                  key={level}
                  onClick={() => setSigLevel(level)}
                  className={`flex-1 py-2 rounded-lg text-sm transition-colors ${
                    sigLevel === level
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  α={level}
                </button>
              ))}
            </div>
          </div>
          <p className="text-gray-600 text-xs">Upload a CSV to run the test automatically</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {result && (
        <>
          {/* Verdict */}
          <div
            className={`rounded-2xl p-6 mb-6 border ${
              result.is_significant
                ? "bg-green-900/30 border-green-700"
                : "bg-gray-900 border-gray-700"
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{result.is_significant ? "✅" : "❌"}</span>
              <h2 className={`text-2xl font-bold ${result.is_significant ? "text-green-400" : "text-gray-300"}`}>
                {result.is_significant ? "Significant Result!" : "Not Significant"}
              </h2>
            </div>
            <p className="text-gray-300 text-sm">{result.recommendation}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            {/* Stats table */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-800">
                <h3 className="text-white font-medium">Statistical Results</h3>
              </div>
              <div className="divide-y divide-gray-800">
                {statsRows.map((row) => (
                  <div key={row.label} className="flex justify-between px-5 py-2.5">
                    <span className="text-gray-400 text-sm">{row.label}</span>
                    <span
                      className={`text-sm font-mono ${
                        row.label === "P-Value"
                          ? result.is_significant
                            ? "text-green-400"
                            : "text-red-400"
                          : "text-gray-200"
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Distribution chart */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Distribution (A vs B)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart
                  data={buildDistributionData(result.distribution_data)}
                  margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="bin" stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 10 }} />
                  <YAxis stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "1px solid #374151",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend wrapperStyle={{ color: "#9CA3AF", fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="A"
                    stroke="#6366f1"
                    fill="#6366f1"
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="B"
                    stroke="#22c55e"
                    fill="#22c55e"
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
