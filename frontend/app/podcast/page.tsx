"use client";
import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import MetricsLineChart from "@/components/LineChart";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Chapter {
  title: string;
  start_time: string;
  summary: string;
}

interface SentimentPoint {
  minute: number;
  sentiment_score: number;
}

interface PodcastResult {
  transcript: string;
  duration: number;
  chapters: Chapter[];
  key_insights: string[];
  top_quotes: string[];
  topics: string[];
  sentiment_arc: SentimentPoint[];
}

type Tab = "overview" | "chapters" | "insights" | "quotes";

export default function PodcastPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<PodcastResult | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setStatus("Transcribing audio...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      setStatus("Transcribing audio with Whisper...");
      const res = await fetch(`${API}/podcast/analyze`, { method: "POST", body: formData });
      setStatus("Analyzing content with LLaMA...");
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Analysis failed");
      setResult(data);
      setActiveTab("overview");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    }
    setLoading(false);
    setStatus("");
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "chapters", label: "Chapters", icon: "📖" },
    { id: "insights", label: "Insights", icon: "💡" },
    { id: "quotes", label: "Quotes", icon: "💬" },
  ];

  const sentimentData = result?.sentiment_arc.map((p) => ({
    minute: `${p.minute}m`,
    sentiment: parseFloat(p.sentiment_score.toFixed(3)),
  })) ?? [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Podcast Analyzer</h1>
        <p className="text-gray-400 text-sm mt-1">
          Groq Whisper transcription + LLaMA analysis — chapters, insights, sentiment
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2">
          <FileUpload
            accept=".mp3,.wav,.m4a,.ogg,.flac"
            onFile={setFile}
            label="Upload Audio File"
            description="MP3, WAV, M4A — max 25MB"
          />
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col">
          <p className="text-gray-400 text-sm mb-2">What you&apos;ll get:</p>
          <ul className="text-gray-500 text-xs space-y-1.5 flex-1">
            <li>✓ Full transcript</li>
            <li>✓ Chapter breakdown</li>
            <li>✓ Key insights</li>
            <li>✓ Top quotes</li>
            <li>✓ Topic extraction</li>
            <li>✓ Sentiment arc chart</li>
          </ul>
          <button
            onClick={analyze}
            disabled={!file || loading}
            className="mt-4 w-full bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl py-2.5 text-sm font-medium transition-colors"
          >
            {loading ? status || "Analyzing..." : "Analyze Podcast"}
          </button>
        </div>
      </div>

      {loading && (
        <div className="bg-blue-900/30 border border-blue-800 rounded-xl p-4 mb-6 flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin shrink-0" />
          <p className="text-blue-300 text-sm">{status || "Processing..."}</p>
        </div>
      )}

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 mb-6 text-red-400 text-sm">
          {error}
        </div>
      )}

      {result && (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Duration</p>
              <p className="text-white font-bold">{Math.round(result.duration / 60)}m</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Chapters</p>
              <p className="text-white font-bold">{result.chapters.length}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Insights</p>
              <p className="text-white font-bold">{result.key_insights.length}</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-1">Topics</p>
              <p className="text-white font-bold">{result.topics.length}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-5 bg-gray-900 border border-gray-800 rounded-xl p-1 w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-gray-400 hover:text-gray-200"
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {activeTab === "overview" && (
            <div className="space-y-5">
              {/* Topics */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <h3 className="text-white font-medium mb-3">Topics</h3>
                <div className="flex flex-wrap gap-2">
                  {result.topics.map((topic, i) => (
                    <span
                      key={i}
                      className="bg-indigo-900/40 border border-indigo-800 text-indigo-300 text-sm px-3 py-1 rounded-full"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sentiment Arc */}
              {sentimentData.length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <h3 className="text-white font-medium mb-4">Sentiment Arc</h3>
                  <MetricsLineChart
                    data={sentimentData}
                    xKey="minute"
                    lines={[{ key: "sentiment", color: "#6366f1" }]}
                    height={240}
                  />
                  <p className="text-gray-600 text-xs mt-2 text-center">
                    Range: -1 (negative) to +1 (positive)
                  </p>
                </div>
              )}

              {/* Transcript */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <h3 className="text-white font-medium mb-3">Full Transcript</h3>
                <div className="bg-gray-800 rounded-lg p-4 max-h-48 overflow-y-auto">
                  <p className="text-gray-300 text-sm leading-relaxed">{result.transcript}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "chapters" && (
            <div className="space-y-3">
              {result.chapters.map((ch, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-900/50 border border-blue-800 rounded-lg flex items-center justify-center text-blue-300 text-sm font-bold shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-white font-medium">{ch.title}</h3>
                        {ch.start_time && (
                          <span className="text-gray-500 text-xs bg-gray-800 px-2 py-0.5 rounded">
                            {ch.start_time}
                          </span>
                        )}
                      </div>
                      <p className="text-gray-400 text-sm">{ch.summary}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "insights" && (
            <div className="space-y-3">
              {result.key_insights.map((insight, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex gap-3">
                  <span className="text-yellow-400 text-lg shrink-0">💡</span>
                  <p className="text-gray-300 text-sm">{insight}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "quotes" && (
            <div className="space-y-3">
              {result.top_quotes.map((quote, i) => (
                <div
                  key={i}
                  className="bg-gray-900 border-l-4 border-indigo-500 rounded-r-xl px-5 py-4"
                >
                  <p className="text-gray-200 text-sm italic">&ldquo;{quote}&rdquo;</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
