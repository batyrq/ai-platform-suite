"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import MetricCard from "@/components/MetricCard";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface FeatureImportance {
  feature: string;
  importance: number;
}

interface ShapValue {
  feature: string;
  value: number;
  impact: number;
}

interface TrainResult {
  rmse: number;
  r2: number;
  feature_importance: FeatureImportance[];
  feature_columns: string[];
  n_train: number;
  n_test: number;
}

interface PredictResult {
  prediction: number;
  shap_values: ShapValue[];
}

export default function PredictionPage() {
  const [file, setFile] = useState<File | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [targetCol, setTargetCol] = useState("");
  const [trainResult, setTrainResult] = useState<TrainResult | null>(null);
  const [trainLoading, setTrainLoading] = useState(false);
  const [featureInputs, setFeatureInputs] = useState<Record<string, string>>({});
  const [predictResult, setPredictResult] = useState<PredictResult | null>(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (f: File) => {
    setFile(f);
    setTrainResult(null);
    setPredictResult(null);
    const text = await f.text();
    const firstLine = text.split("\n")[0];
    const cols = firstLine.split(",").map((c) => c.trim().replace(/"/g, ""));
    setColumns(cols);
    if (cols.length > 0) setTargetCol(cols[cols.length - 1]);
  };

  const train = async () => {
    if (!file || !targetCol) return;
    setTrainLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target_column", targetCol);
      const res = await fetch(`${API}/prediction/train`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Training failed");
      setTrainResult(data);
      const inputs: Record<string, string> = {};
      data.feature_columns.forEach((col: string) => (inputs[col] = ""));
      setFeatureInputs(inputs);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setTrainLoading(false);
  };

  const predict = async () => {
    if (!trainResult) return;
    setPredictLoading(true);
    try {
      const features: Record<string, number> = {};
      Object.entries(featureInputs).forEach(([k, v]) => {
        features[k] = parseFloat(v) || 0;
      });
      const res = await fetch(`${API}/prediction/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setPredictResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setPredictLoading(false);
  };

  const maxImportance = Math.max(...(trainResult?.feature_importance.map((f) => f.importance) ?? [1]));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Price Prediction</h1>
        <p className="text-gray-400 text-sm mt-1">XGBoost regression with SHAP explainability</p>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Step 1: Upload & Train */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-teal-700 rounded-lg flex items-center justify-center text-white text-xs font-bold">
            1
          </div>
          <h2 className="text-white font-medium">Upload Training CSV & Train</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <FileUpload
              accept=".csv"
              onFile={handleFile}
              label="Upload training CSV"
              description="All numeric columns, any target variable"
            />
          </div>
          <div className="flex flex-col gap-3">
            {columns.length > 0 && (
              <>
                <div>
                  <label className="text-gray-400 text-sm block mb-1">Target Column</label>
                  <select
                    value={targetCol}
                    onChange={(e) => setTargetCol(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-teal-500"
                  >
                    {columns.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={train}
                  disabled={!file || trainLoading}
                  className="w-full bg-teal-700 hover:bg-teal-600 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-medium transition-colors"
                >
                  {trainLoading ? "Training..." : "Train XGBoost"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: Results */}
      {trainResult && (
        <>
          <div className="grid grid-cols-4 gap-4 mb-5">
            <MetricCard title="RMSE" value={trainResult.rmse.toFixed(4)} color="yellow" />
            <MetricCard title="R² Score" value={trainResult.r2.toFixed(4)} color="green" />
            <MetricCard title="Train Samples" value={trainResult.n_train.toLocaleString()} />
            <MetricCard title="Test Samples" value={trainResult.n_test.toLocaleString()} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
            {/* Feature Importance Chart */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Feature Importance</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={trainResult.feature_importance.slice(0, 10)}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis type="number" stroke="#9CA3AF" tick={{ fill: "#9CA3AF", fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    stroke="#9CA3AF"
                    tick={{ fill: "#9CA3AF", fontSize: 11 }}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1F2937",
                      border: "1px solid #374151",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#F9FAFB" }}
                  />
                  <Bar dataKey="importance" fill="#14b8a6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Feature importance bars */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">Top Features</h3>
              <div className="space-y-3">
                {trainResult.feature_importance.slice(0, 8).map((f) => (
                  <div key={f.feature}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-300 truncate">{f.feature}</span>
                      <span className="text-gray-500 ml-2 shrink-0">
                        {(f.importance * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-800 rounded-full h-1.5">
                      <div
                        className="bg-teal-500 h-1.5 rounded-full"
                        style={{ width: `${maxImportance > 0 ? (f.importance / maxImportance) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Step 3: Predict */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-7 h-7 bg-teal-700 rounded-lg flex items-center justify-center text-white text-xs font-bold">
                3
              </div>
              <h2 className="text-white font-medium">Make a Prediction</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
              {trainResult.feature_columns.map((col) => (
                <div key={col}>
                  <label className="text-gray-400 text-xs block mb-1">{col}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={featureInputs[col] ?? ""}
                    onChange={(e) =>
                      setFeatureInputs((prev) => ({ ...prev, [col]: e.target.value }))
                    }
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-teal-500"
                  />
                </div>
              ))}
            </div>

            <button
              onClick={predict}
              disabled={predictLoading}
              className="bg-teal-700 hover:bg-teal-600 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              {predictLoading ? "Predicting..." : "Predict"}
            </button>

            {predictResult && (
              <div className="mt-5">
                <div className="bg-teal-900/30 border border-teal-700 rounded-xl p-4 mb-4">
                  <p className="text-gray-400 text-sm mb-1">Predicted Value</p>
                  <p className="text-teal-300 text-3xl font-bold">
                    {predictResult.prediction.toFixed(4)}
                  </p>
                </div>

                <h3 className="text-white font-medium mb-3">SHAP Explanation</h3>
                <div className="space-y-2">
                  {predictResult.shap_values.slice(0, 10).map((sv) => (
                    <div key={sv.feature} className="flex items-center gap-3">
                      <div className="w-24 text-gray-400 text-xs truncate shrink-0">{sv.feature}</div>
                      <div className="w-16 text-gray-500 text-xs font-mono shrink-0">
                        ={sv.value.toFixed(2)}
                      </div>
                      <div className="flex-1 flex items-center gap-2">
                        <div className="w-full bg-gray-800 rounded-full h-2 relative">
                          <div
                            className={`h-2 rounded-full absolute ${sv.impact >= 0 ? "bg-green-500 left-1/2" : "bg-red-500 right-1/2"}`}
                            style={{
                              width: `${Math.min(Math.abs(sv.impact) * 5, 50)}%`,
                            }}
                          />
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gray-600" />
                        </div>
                        <span
                          className={`text-xs font-mono w-14 text-right shrink-0 ${sv.impact >= 0 ? "text-green-400" : "text-red-400"}`}
                        >
                          {sv.impact >= 0 ? "+" : ""}
                          {sv.impact.toFixed(3)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
