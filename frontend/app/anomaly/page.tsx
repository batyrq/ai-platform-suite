"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import MetricCard from "@/components/MetricCard";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Anomaly {
  row_index: number;
  values: Record<string, number>;
  anomaly_score: number;
}

interface FeatureImportance {
  feature: string;
  importance: number;
}

interface AnomalyResult {
  total_rows: number;
  anomalies_found: number;
  contamination_rate: number;
  anomalies: Anomaly[];
  feature_importance: FeatureImportance[];
  plotly_chart_json: Record<string, unknown>;
}

export default function AnomalyPage() {
  const [file, setFile] = useState<File | null>(null);
  const [contamination, setContamination] = useState(0.1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnomalyResult | null>(null);
  const [error, setError] = useState("");

  const detect = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("contamination", contamination.toString());
      const res = await fetch(`${API}/anomaly/detect`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Detection failed");
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setLoading(false);
  };

  const getPlotlyHtml = (chartJson: Record<string, unknown>) => {
    const dataStr = JSON.stringify(chartJson.data);
    const layoutStr = JSON.stringify(chartJson.layout);
    return `<!DOCTYPE html>
<html><head>
<script src="https://cdn.plot.ly/plotly-2.27.0.min.js"></script>
<style>body{margin:0;background:#111827;}</style>
</head><body>
<div id="c"></div>
<script>Plotly.newPlot('c',${dataStr},${layoutStr},{responsive:true,displayModeBar:false});</script>
</body></html>`;
  };

  const maxImportance = Math.max(...(result?.feature_importance.map((f) => f.importance) ?? [1]));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Anomaly Detection</h1>
        <p className="text-gray-400 text-sm mt-1">
          Isolation Forest on CSV data — highlights outliers in red
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2">
          <FileUpload
            accept=".csv"
            onFile={setFile}
            label="Upload CSV File"
            description="Any CSV with numeric columns"
          />
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col">
          <label className="text-gray-400 text-sm block mb-2">Contamination Rate</label>
          <div className="flex items-center gap-3 mb-1">
            <input
              type="range"
              min="0.01"
              max="0.5"
              step="0.01"
              value={contamination}
              onChange={(e) => setContamination(parseFloat(e.target.value))}
              className="flex-1 accent-indigo-500"
            />
            <span className="text-indigo-400 font-mono text-sm w-10 text-right">{contamination}</span>
          </div>
          <p className="text-gray-600 text-xs mb-4">Expected fraction of anomalies (0.01–0.5)</p>
          <button
            onClick={detect}
            disabled={!file || loading}
            className="mt-auto w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-medium transition-colors"
          >
            {loading ? "Detecting..." : "Detect Anomalies"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {result && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <MetricCard title="Total Rows" value={result.total_rows.toLocaleString()} />
            <MetricCard title="Anomalies Found" value={result.anomalies_found.toLocaleString()} color="red" />
            <MetricCard
              title="Anomaly Rate"
              value={`${(result.contamination_rate * 100).toFixed(1)}%`}
              color="yellow"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <h3 className="text-white font-medium mb-3 text-sm">Detection Visualization</h3>
              <iframe
                srcDoc={getPlotlyHtml(result.plotly_chart_json)}
                className="w-full rounded-lg border-0"
                style={{ height: 320 }}
                title="Anomaly Chart"
              />
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4 text-sm">Feature Importance</h3>
              <div className="space-y-3">
                {result.feature_importance.map((f) => (
                  <div key={f.feature}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-300 truncate">{f.feature}</span>
                      <span className="text-gray-500 ml-2 shrink-0">
                        {(f.importance * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full transition-all"
                        style={{ width: `${maxImportance > 0 ? (f.importance / maxImportance) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {result.anomalies.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-800">
                <h3 className="text-white font-medium">
                  Detected Anomalies{" "}
                  <span className="text-gray-500 font-normal text-sm">
                    ({result.anomalies.length} rows)
                  </span>
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Row</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Score</th>
                      <th className="px-4 py-3 text-left text-gray-400 font-medium">Values</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.anomalies.slice(0, 50).map((a) => (
                      <tr
                        key={a.row_index}
                        className="border-b border-gray-800/50 bg-red-900/10 hover:bg-red-900/20"
                      >
                        <td className="px-4 py-3 text-red-400 font-mono">#{a.row_index}</td>
                        <td className="px-4 py-3 text-gray-300 font-mono">{a.anomaly_score.toFixed(4)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {Object.entries(a.values).map(([k, v]) => (
                              <span key={k} className="bg-gray-800 text-gray-300 rounded px-1.5 py-0.5 text-xs">
                                {k}: {typeof v === "number" ? v.toFixed(2) : v}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {result.anomalies.length > 50 && (
                  <p className="text-gray-600 text-xs text-center py-3">
                    Showing 50 of {result.anomalies.length} anomalies
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
