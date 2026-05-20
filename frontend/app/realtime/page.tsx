"use client";
import { useState, useEffect, useRef } from "react";

const WS_URL = "ws://localhost:8000/ws/stream";
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface HistoryItem {
  id: number;
  prompt: string;
  response: string;
  tokens_count: number;
  created_at: string;
}

export default function RealtimePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [connected, setConnected] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [tokensPerSec, setTokensPerSec] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem("groq_api_key");
    if (savedKey) setApiKey(savedKey);
    fetchHistory();
    connectWebSocket();
    return () => {
      wsRef.current?.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const connectWebSocket = () => {
    const ws = new WebSocket(WS_URL);
    ws.onopen = () => setConnected(true);
    ws.onclose = () => {
      setConnected(false);
      reconnectRef.current = setTimeout(connectWebSocket, 3000);
    };
    ws.onerror = () => ws.close();
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) {
        setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${data.error}` }]);
        setIsStreaming(false);
      } else if (data.done) {
        setIsStreaming(false);
        fetchHistory();
      } else if (data.token) {
        setTokensPerSec(data.tokens_per_sec ?? 0);
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return [...prev.slice(0, -1), { ...last, content: last.content + data.token }];
          }
          return [...prev, { role: "assistant", content: data.token }];
        });
      }
    };
    wsRef.current = ws;
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API}/ws/history`);
      setHistory(await res.json());
    } catch {}
  };

  const sendMessage = () => {
    if (!input.trim() || !connected || isStreaming) return;
    const key = apiKey || localStorage.getItem("groq_api_key") || "";
    setMessages((prev) => [...prev, { role: "user", content: input }]);
    setIsStreaming(true);
    setTokensPerSec(0);
    wsRef.current?.send(JSON.stringify({ prompt: input, api_key: key }));
    setInput("");
  };

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem("groq_api_key", key);
  };

  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 64px)" }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Real-time AI Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Groq LLaMA 3.3 70B — token-by-token streaming</p>
        </div>
        <div className="flex items-center gap-3">
          {isStreaming && (
            <span className="text-yellow-400 text-sm font-mono">
              {tokensPerSec.toFixed(1)} tok/s
            </span>
          )}
          <span
            className={`flex items-center gap-1.5 text-sm px-3 py-1 rounded-full ${
              connected
                ? "bg-green-900/40 text-green-400 border border-green-800"
                : "bg-red-900/40 text-red-400 border border-red-800"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-400 animate-pulse" : "bg-red-400"}`} />
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>
      </div>

      {/* API key */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 mb-4 flex items-center gap-3">
        <input
          type="password"
          placeholder="Groq API Key (gsk_...)"
          value={apiKey}
          onChange={(e) => saveApiKey(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
        />
        <span className="text-gray-600 text-xs shrink-0">Saved in localStorage</span>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* Chat */}
        <div className="flex-1 flex flex-col bg-gray-900 rounded-xl border border-gray-800 min-h-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-16">
                <p className="text-5xl mb-3">⚡</p>
                <p className="text-gray-500">Send a message to start streaming</p>
                <p className="text-gray-600 text-sm mt-1">Tokens appear one by one in real-time</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === "user" ? "bg-indigo-600 text-white" : "bg-gray-800 text-gray-100"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === "assistant" && isStreaming && i === messages.length - 1 && (
                    <span className="inline-block w-1.5 h-4 bg-indigo-400 ml-0.5 animate-pulse align-middle" />
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="p-4 border-t border-gray-800 flex gap-2">
            <input
              type="text"
              placeholder="Ask anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={sendMessage}
              disabled={!connected || isStreaming || !input.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
            >
              Send
            </button>
          </div>
        </div>

        {/* History */}
        <div className="w-72 bg-gray-900 rounded-xl border border-gray-800 flex flex-col min-h-0">
          <div className="p-4 border-b border-gray-800 flex items-center justify-between">
            <h3 className="text-white font-medium text-sm">Session History</h3>
            <span className="text-gray-500 text-xs">{history.length} sessions</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {history.map((h) => (
              <button
                key={h.id}
                className="w-full text-left bg-gray-800 hover:bg-gray-750 rounded-lg p-3 transition-colors"
                onClick={() =>
                  setMessages([
                    { role: "user", content: h.prompt },
                    { role: "assistant", content: h.response },
                  ])
                }
              >
                <p className="text-gray-300 text-xs truncate">{h.prompt}</p>
                <p className="text-gray-500 text-xs mt-1">
                  {h.tokens_count} tokens · {new Date(h.created_at).toLocaleDateString()}
                </p>
              </button>
            ))}
            {history.length === 0 && (
              <p className="text-gray-600 text-xs text-center py-6">No history yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
