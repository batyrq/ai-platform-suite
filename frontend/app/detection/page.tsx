"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import MetricCard from "@/components/MetricCard";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Detection {
  label: string;
  confidence: number;
  bbox: { x1: number; y1: number; x2: number; y2: number };
}

interface DetectionResult {
  detections: Detection[];
  annotated_image_base64: string;
  object_counts: Record<string, number>;
  total_detections: number;
}

export default function DetectionPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(0.25);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState("");

  const handleFile = (f: File) => {
    setFile(f);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
    setResult(null);
  };

  const detect = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("confidence_threshold", confidence.toString());
      const res = await fetch(`${API}/detection/detect`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Detection failed");
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setLoading(false);
  };

  const avgConfidence =
    result && result.detections.length > 0
      ? result.detections.reduce((a, d) => a + d.confidence, 0) / result.detections.length
      : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Object Detection</h1>
        <p className="text-gray-400 text-sm mt-1">YOLOv8n — detect objects, draw bounding boxes</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2">
          <FileUpload
            accept=".jpg,.jpeg,.png,.webp"
            onFile={handleFile}
            label="Upload Image"
            description="JPG, PNG, or WebP"
          />
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col">
          <label className="text-gray-400 text-sm block mb-2">Confidence Threshold</label>
          <div className="flex items-center gap-3 mb-1">
            <input
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={confidence}
              onChange={(e) => setConfidence(parseFloat(e.target.value))}
              className="flex-1 accent-green-500"
            />
            <span className="text-green-400 font-mono text-sm w-10 text-right">{confidence}</span>
          </div>
          <p className="text-gray-600 text-xs mb-4">Min confidence to show detection</p>
          <button
            onClick={detect}
            disabled={!file || loading}
            className="mt-auto w-full bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-medium transition-colors"
          >
            {loading ? "Detecting..." : "Run Detection"}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {(preview || result) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {preview && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-sm mb-3">Original</p>
              <img
                src={preview}
                alt="Original"
                className="w-full rounded-lg object-contain max-h-80"
              />
            </div>
          )}
          {result && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-sm mb-3">
                Annotated ({result.total_detections} objects)
              </p>
              <img
                src={`data:image/jpeg;base64,${result.annotated_image_base64}`}
                alt="Annotated"
                className="w-full rounded-lg object-contain max-h-80"
              />
            </div>
          )}
        </div>
      )}

      {result && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <MetricCard title="Total Detections" value={result.total_detections} />
            <MetricCard
              title="Unique Objects"
              value={Object.keys(result.object_counts).length}
              color="blue"
            />
            <MetricCard
              title="Avg Confidence"
              value={`${(avgConfidence * 100).toFixed(0)}%`}
              color="green"
            />
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-800">
              <h3 className="text-white font-medium">Detection Results</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Object</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Confidence</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Count</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Bounding Box</th>
                </tr>
              </thead>
              <tbody>
                {result.detections.map((d, i) => (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3 text-white font-medium capitalize">{d.label}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-gray-800 rounded-full h-1.5">
                          <div
                            className="bg-green-500 h-1.5 rounded-full"
                            style={{ width: `${d.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-green-400 text-xs">
                          {(d.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{result.object_counts[d.label] ?? 1}</td>
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                      ({d.bbox.x1},{d.bbox.y1}) → ({d.bbox.x2},{d.bbox.y2})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
