"use client";
import { useState, useEffect } from "react";
import MetricCard from "@/components/MetricCard";
import MetricsLineChart from "@/components/LineChart";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const CHART_COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4", "#a855f7"];

interface Experiment {
  id: number;
  name: string;
  description: string;
  created_at: string;
}

interface Run {
  id: number;
  params: Record<string, unknown>;
  tags: string[];
  metrics: Record<string, number>;
  created_at: string;
}

export default function ExperimentsPage() {
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [selectedExp, setSelectedExp] = useState<Experiment | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [showNewExpModal, setShowNewExpModal] = useState(false);
  const [showLogRunModal, setShowLogRunModal] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedRuns, setSelectedRuns] = useState<number[]>([]);
  const [newExpName, setNewExpName] = useState("");
  const [newExpDesc, setNewExpDesc] = useState("");
  const [runMetrics, setRunMetrics] = useState<{ key: string; value: string }[]>([{ key: "", value: "" }]);
  const [runParams, setRunParams] = useState<{ key: string; value: string }[]>([{ key: "", value: "" }]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchExperiments();
  }, []);

  useEffect(() => {
    if (selectedExp) fetchRuns(selectedExp.id);
  }, [selectedExp]);

  const fetchExperiments = async () => {
    try {
      const res = await fetch(`${API}/experiments`);
      const data = await res.json();
      setExperiments(data);
      if (data.length > 0 && !selectedExp) setSelectedExp(data[0]);
    } catch {}
  };

  const fetchRuns = async (expId: number) => {
    try {
      const res = await fetch(`${API}/experiments/${expId}/runs`);
      setRuns(await res.json());
    } catch {}
  };

  const createExperiment = async () => {
    if (!newExpName.trim()) return;
    await fetch(`${API}/experiments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newExpName, description: newExpDesc }),
    });
    setShowNewExpModal(false);
    setNewExpName("");
    setNewExpDesc("");
    fetchExperiments();
  };

  const logRun = async () => {
    if (!selectedExp) return;
    const metrics: Record<string, number> = {};
    runMetrics.forEach((m) => {
      if (m.key) metrics[m.key] = parseFloat(m.value) || 0;
    });
    const params: Record<string, string> = {};
    runParams.forEach((p) => {
      if (p.key) params[p.key] = p.value;
    });
    setLoading(true);
    await fetch(`${API}/experiments/${selectedExp.id}/runs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metrics, params }),
    });
    setLoading(false);
    setShowLogRunModal(false);
    setRunMetrics([{ key: "", value: "" }]);
    setRunParams([{ key: "", value: "" }]);
    fetchRuns(selectedExp.id);
  };

  const allMetricKeys = Array.from(new Set(runs.flatMap((r) => Object.keys(r.metrics))));
  const chartData = runs.map((r, i) => ({ index: `Run ${i + 1}`, ...r.metrics }));
  const compareRuns = runs.filter((r) => selectedRuns.includes(r.id));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">ML Experiment Tracker</h1>
        <p className="text-gray-400 text-sm mt-1">Track runs, log metrics, compare experiments</p>
      </div>

      <div className="flex gap-6">
        {/* Experiments list */}
        <div className="w-60 shrink-0">
          <button
            onClick={() => setShowNewExpModal(true)}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-4 py-2.5 text-sm font-medium mb-4 transition-colors"
          >
            + New Experiment
          </button>
          <div className="space-y-2">
            {experiments.map((exp) => (
              <button
                key={exp.id}
                onClick={() => {
                  setSelectedExp(exp);
                  setCompareMode(false);
                  setSelectedRuns([]);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                  selectedExp?.id === exp.id
                    ? "bg-indigo-900/40 border-indigo-700 text-white"
                    : "bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-700"
                }`}
              >
                <div className="font-medium text-sm truncate">{exp.name}</div>
                <div className="text-xs text-gray-500 truncate mt-0.5">
                  {exp.description || "No description"}
                </div>
              </button>
            ))}
            {experiments.length === 0 && (
              <p className="text-gray-600 text-sm text-center py-4">No experiments yet</p>
            )}
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {selectedExp ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">{selectedExp.name}</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowLogRunModal(true)}
                    className="bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg px-3 py-2 text-sm transition-colors"
                  >
                    + Log Run
                  </button>
                  <button
                    onClick={() => setCompareMode(!compareMode)}
                    className={`rounded-lg px-3 py-2 text-sm transition-colors ${
                      compareMode
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-800 hover:bg-gray-700 text-gray-200"
                    }`}
                  >
                    Compare
                  </button>
                </div>
              </div>

              {runs.length > 0 ? (
                <>
                  <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden mb-6">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-gray-800">
                            {compareMode && <th className="px-4 py-3 w-10" />}
                            <th className="px-4 py-3 text-left text-gray-400 font-medium">Run</th>
                            <th className="px-4 py-3 text-left text-gray-400 font-medium">Timestamp</th>
                            <th className="px-4 py-3 text-left text-gray-400 font-medium">Params</th>
                            {allMetricKeys.map((k) => (
                              <th key={k} className="px-4 py-3 text-left text-gray-400 font-medium capitalize">
                                {k}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {runs.map((run, i) => (
                            <tr
                              key={run.id}
                              className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors"
                            >
                              {compareMode && (
                                <td className="px-4 py-3">
                                  <input
                                    type="checkbox"
                                    checked={selectedRuns.includes(run.id)}
                                    onChange={(e) => {
                                      if (e.target.checked)
                                        setSelectedRuns((prev) => [...prev, run.id].slice(-2));
                                      else
                                        setSelectedRuns((prev) => prev.filter((id) => id !== run.id));
                                    }}
                                    className="accent-indigo-500"
                                  />
                                </td>
                              )}
                              <td className="px-4 py-3 text-gray-300">#{i + 1}</td>
                              <td className="px-4 py-3 text-gray-400 whitespace-nowrap">
                                {new Date(run.created_at).toLocaleString()}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-1">
                                  {Object.entries(run.params || {}).map(([k, v]) => (
                                    <span
                                      key={k}
                                      className="bg-gray-800 text-gray-300 rounded px-1.5 py-0.5 text-xs"
                                    >
                                      {k}={String(v)}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              {allMetricKeys.map((k) => (
                                <td key={k} className="px-4 py-3 text-indigo-400 font-mono">
                                  {run.metrics[k] !== undefined ? run.metrics[k].toFixed(4) : "—"}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Compare panel */}
                  {compareMode && selectedRuns.length === 2 && (
                    <div className="bg-gray-900 rounded-xl border border-indigo-800/50 p-5 mb-6">
                      <h3 className="text-white font-medium mb-4">Side-by-side Comparison</h3>
                      <div className="grid grid-cols-3 gap-4 mb-3">
                        <div className="text-gray-500 text-sm font-medium">Metric</div>
                        {compareRuns.map((r, i) => (
                          <div key={r.id} className="text-gray-300 text-sm font-medium">
                            Run #{runs.indexOf(r) + 1}
                          </div>
                        ))}
                      </div>
                      {allMetricKeys.map((k) => {
                        const vals = compareRuns.map((r) => r.metrics[k]);
                        const better = vals[0] !== undefined && vals[1] !== undefined && vals[0] > vals[1] ? 0 : 1;
                        return (
                          <div key={k} className="grid grid-cols-3 gap-4 py-2 border-t border-gray-800">
                            <div className="text-gray-400 text-sm capitalize">{k}</div>
                            {compareRuns.map((r, i) => (
                              <div
                                key={r.id}
                                className={`text-sm font-mono ${i === better ? "text-green-400" : "text-indigo-400"}`}
                              >
                                {r.metrics[k] !== undefined ? r.metrics[k].toFixed(4) : "—"}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Chart */}
                  {chartData.length > 1 && allMetricKeys.length > 0 && (
                    <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
                      <h3 className="text-white font-medium mb-4">Metrics Over Runs</h3>
                      <MetricsLineChart
                        data={chartData}
                        xKey="index"
                        lines={allMetricKeys.slice(0, 6).map((k, i) => ({
                          key: k,
                          color: CHART_COLORS[i % CHART_COLORS.length],
                        }))}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-gray-900 rounded-xl border border-gray-800 p-12 text-center">
                  <p className="text-4xl mb-3">📊</p>
                  <p className="text-gray-400">No runs yet.</p>
                  <p className="text-gray-600 text-sm mt-1">Click &quot;Log Run&quot; to record your first run.</p>
                </div>
              )}
            </>
          ) : (
            <div className="bg-gray-900 rounded-xl border border-gray-800 p-12 text-center">
              <p className="text-gray-500">Select or create an experiment to get started.</p>
            </div>
          )}
        </div>
      </div>

      {/* New Experiment Modal */}
      {showNewExpModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-white font-semibold text-lg mb-4">New Experiment</h2>
            <input
              type="text"
              placeholder="Experiment name"
              value={newExpName}
              onChange={(e) => setNewExpName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createExperiment()}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm mb-3 focus:outline-none focus:border-indigo-500"
            />
            <textarea
              placeholder="Description (optional)"
              value={newExpDesc}
              onChange={(e) => setNewExpDesc(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm mb-4 focus:outline-none focus:border-indigo-500 resize-none h-20"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowNewExpModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={createExperiment}
                disabled={!newExpName.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Run Modal */}
      {showLogRunModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-lg">
            <h2 className="text-white font-semibold text-lg mb-4">Log Run</h2>

            <div className="mb-4">
              <label className="text-gray-400 text-sm mb-2 block">Params</label>
              {runParams.map((p, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="key"
                    value={p.key}
                    onChange={(e) =>
                      setRunParams((prev) => prev.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))
                    }
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="value"
                    value={p.value}
                    onChange={(e) =>
                      setRunParams((prev) => prev.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
                    }
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
              <button
                onClick={() => setRunParams((prev) => [...prev, { key: "", value: "" }])}
                className="text-indigo-400 text-xs hover:text-indigo-300"
              >
                + Add param
              </button>
            </div>

            <div className="mb-4">
              <label className="text-gray-400 text-sm mb-2 block">Metrics</label>
              {runMetrics.map((m, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="metric name (e.g. accuracy)"
                    value={m.key}
                    onChange={(e) =>
                      setRunMetrics((prev) => prev.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))
                    }
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    placeholder="value"
                    value={m.value}
                    onChange={(e) =>
                      setRunMetrics((prev) => prev.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
                    }
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
              <button
                onClick={() => setRunMetrics((prev) => [...prev, { key: "", value: "" }])}
                className="text-indigo-400 text-xs hover:text-indigo-300"
              >
                + Add metric
              </button>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowLogRunModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={logRun}
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
              >
                {loading ? "Logging..." : "Log Run"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
