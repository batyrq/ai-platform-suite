"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Recommendation {
  item_id: number;
  predicted_rating: number;
}

interface SimilarItem {
  item_id: number;
  similarity: number;
}

interface Stats {
  trained: boolean;
  users?: number;
  items?: number;
  ratings?: number;
  sparsity?: number;
}

export default function RecommendationsPage() {
  const [uploadLoading, setUploadLoading] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [userId, setUserId] = useState("");
  const [topN, setTopN] = useState(10);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [itemId, setItemId] = useState("");
  const [similar, setSimilar] = useState<SimilarItem[]>([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [error, setError] = useState("");

  const uploadFile = async (file: File) => {
    setUploadLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API}/recommendations/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Upload failed");
      setStats({ trained: true, ...data.stats });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setUploadLoading(false);
  };

  const getRecommendations = async () => {
    if (!userId) return;
    setRecsLoading(true);
    try {
      const res = await fetch(`${API}/recommendations/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: parseInt(userId), top_n: topN }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setRecs(data.recommendations);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setRecsLoading(false);
  };

  const getSimilar = async () => {
    if (!itemId) return;
    setSimilarLoading(true);
    try {
      const res = await fetch(`${API}/recommendations/similar/${itemId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setSimilar(data.similar_items);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setSimilarLoading(false);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Recommendation System</h1>
        <p className="text-gray-400 text-sm mt-1">
          SVD collaborative filtering on user-item ratings matrix
        </p>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Step 1: Upload */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
            1
          </div>
          <h2 className="text-white font-medium">Upload Ratings CSV</h2>
        </div>

        <div className="bg-gray-800 rounded-lg p-3 mb-4 text-xs font-mono text-gray-400">
          <p className="text-gray-500 mb-1">Expected format:</p>
          <p>user_id,item_id,rating</p>
          <p>1,101,4.5</p>
          <p>1,102,3.0</p>
          <p>2,101,5.0</p>
        </div>

        <FileUpload
          accept=".csv"
          onFile={uploadFile}
          label="Upload ratings.csv"
          description="Columns: user_id, item_id, rating"
        />

        {uploadLoading && (
          <p className="text-indigo-400 text-sm mt-3 flex items-center gap-2">
            <span className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
            Training SVD model...
          </p>
        )}

        {stats?.trained && (
          <div className="grid grid-cols-4 gap-3 mt-4">
            <div className="bg-gray-800 rounded-lg p-3 text-center">
              <p className="text-indigo-400 font-bold text-lg">{stats.users}</p>
              <p className="text-gray-500 text-xs">Users</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3 text-center">
              <p className="text-indigo-400 font-bold text-lg">{stats.items}</p>
              <p className="text-gray-500 text-xs">Items</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3 text-center">
              <p className="text-indigo-400 font-bold text-lg">{stats.ratings}</p>
              <p className="text-gray-500 text-xs">Ratings</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3 text-center">
              <p className="text-indigo-400 font-bold text-lg">{stats.sparsity}%</p>
              <p className="text-gray-500 text-xs">Sparsity</p>
            </div>
          </div>
        )}
      </div>

      {/* Step 2: Get Recommendations */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
            2
          </div>
          <h2 className="text-white font-medium">Get Recommendations</h2>
        </div>

        <div className="flex gap-3 mb-4">
          <input
            type="number"
            placeholder="User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
          />
          <div className="flex items-center gap-2">
            <label className="text-gray-400 text-sm whitespace-nowrap">Top N:</label>
            <input
              type="number"
              min="1"
              max="50"
              value={topN}
              onChange={(e) => setTopN(parseInt(e.target.value) || 10)}
              className="w-20 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            onClick={getRecommendations}
            disabled={!userId || recsLoading || !stats?.trained}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            {recsLoading ? "Loading..." : "Get Recs"}
          </button>
        </div>

        {recs.length > 0 && (
          <div className="bg-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">#</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Item ID</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Predicted Rating</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Score Bar</th>
                </tr>
              </thead>
              <tbody>
                {recs.map((r, i) => (
                  <tr key={r.item_id} className="border-b border-gray-700/50">
                    <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                    <td className="px-4 py-3 text-white font-mono">{r.item_id}</td>
                    <td className="px-4 py-3 text-indigo-400 font-mono">{r.predicted_rating.toFixed(4)}</td>
                    <td className="px-4 py-3">
                      <div className="w-32 bg-gray-700 rounded-full h-1.5">
                        <div
                          className="bg-indigo-500 h-1.5 rounded-full"
                          style={{
                            width: `${Math.min(Math.max((r.predicted_rating / 5) * 100, 0), 100)}%`,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Step 3: Similar Items */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">
            3
          </div>
          <h2 className="text-white font-medium">Similar Items</h2>
        </div>

        <div className="flex gap-3 mb-4">
          <input
            type="number"
            placeholder="Item ID"
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={getSimilar}
            disabled={!itemId || similarLoading || !stats?.trained}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm transition-colors"
          >
            {similarLoading ? "Loading..." : "Find Similar"}
          </button>
        </div>

        {similar.length > 0 && (
          <div className="bg-gray-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Item ID</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Similarity</th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">Match</th>
                </tr>
              </thead>
              <tbody>
                {similar.map((s) => (
                  <tr key={s.item_id} className="border-b border-gray-700/50">
                    <td className="px-4 py-3 text-white font-mono">{s.item_id}</td>
                    <td className="px-4 py-3 text-teal-400 font-mono">{s.similarity.toFixed(4)}</td>
                    <td className="px-4 py-3">
                      <div className="w-32 bg-gray-700 rounded-full h-1.5">
                        <div
                          className="bg-teal-500 h-1.5 rounded-full"
                          style={{ width: `${Math.max(s.similarity * 100, 0)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
