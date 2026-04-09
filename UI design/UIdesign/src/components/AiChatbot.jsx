import { useState, useRef, useEffect } from "react";
import { Bot, X, Send, Paperclip } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";

import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, ResponsiveContainer,
  ScatterChart, Scatter, PieChart, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, RadialBarChart, RadialBar,
  ComposedChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend
} from "recharts";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/* ─────────────────────────────────────────
   Embedded Chart Component (Chatbot Version)
   ───────────────────────────────────────── */
const EmbeddedChart = ({ suggestionText, data: passedData }) => {
  // Use passed data from chatbot state (Option C - no sessionStorage)
  const rawData = passedData || [];
  if (!rawData?.length) return null;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{label}</p>
          <div className="tooltip-items">
            {payload.map((entry, index) => (
              <div key={index} className="tooltip-item">
                <div className="tooltip-dot" style={{ backgroundColor: entry.color || entry.fill }}></div>
                <span className="tooltip-name">{entry.name}:</span>
                <span className="tooltip-value">
                  {typeof entry.value === 'number'
                    ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                    : entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  const typeMatch = suggestionText.match(/type="([^"]+)"/);
  const xMatch = suggestionText.match(/x="([^"]+)"/);
  const yMatch = suggestionText.match(/y="([^"]+)"/);
  const titleMatch = suggestionText.match(/title="([^"]+)"/);
  const limitMatch = suggestionText.match(/limit="([^"]+)"/);

  const type = typeMatch ? typeMatch[1].toLowerCase() : "bar";
  const xAxis = xMatch ? xMatch[1] : Object.keys(rawData[0])[0];
  const yAxisRaw = yMatch ? yMatch[1] : Object.keys(rawData[0])[1];
  const title = titleMatch ? titleMatch[1] : "Chart";
  const limit = limitMatch ? parseInt(limitMatch[1]) : null;

  const yAxes = yAxisRaw.split(",").map(s => s.trim());
  const colors = ["#78176B", "#7c3aed", "#22c55e", "#f97316", "#0ea5e9"];
  let data = rawData.map(r => {
    let obj = { ...r };
    yAxes.forEach(y => {
      obj[y] = !isNaN(r[y]) ? Number(r[y]) : r[y];
    });
    return obj;
  });

  if (limit && limit > 0) {
    data.sort((a, b) => (b[yAxes[0]] || 0) - (a[yAxes[0]] || 0));
    data = data.slice(0, limit);
  }

  const renderChart = () => {
    const common = { data, margin: { top: 10, right: 10, left: -15, bottom: 0 } };
    const cartesian = <><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey={xAxis} fontSize={10} /><YAxis fontSize={10} /><Tooltip content={<CustomTooltip />} /><Legend iconSize={10} wrapperStyle={{ fontSize: 10 }} /></>;

    switch (type) {
      case "line":
        return (
          <LineChart {...common}>
            {cartesian}
            {yAxes.map((y, i) => (
              <Line key={y} type="monotone" dataKey={y} stroke={colors[i % colors.length]} strokeWidth={2} dot={{ r: 3 }} />
            ))}
          </LineChart>
        );
      case "pie":
        const pieKey = yAxes[0];
        const pieData = rawData.slice(0, 5).map(r => ({ name: r[xAxis], value: Number(r[pieKey]) }));
        return <PieChart><Pie data={pieData} cx="50%" cy="50%" outerRadius={60} fill="#8884d8" dataKey="value">{pieData.map((e, i) => <Cell key={i} fill={colors[i % colors.length]} />)}</Pie><Tooltip content={<CustomTooltip />} /></PieChart>;
      default:
        return (
          <BarChart {...common}>
            {cartesian}
            {yAxes.map((y, i) => (
              <Bar key={y} dataKey={y} fill={colors[i % colors.length]} radius={[2, 2, 0, 0]} />
            ))}
          </BarChart>
        );
    }
  };

  return (
    <div style={{ width: '100%', height: 200, background: '#fff', borderRadius: 12, marginTop: 10, padding: 10, border: '1px solid #eee' }}>
      <h5 style={{ margin: '0 0 5px 0', fontSize: '0.75rem', textAlign: 'center' }}>{title}</h5>
      <ResponsiveContainer width="100%" height="90%">{renderChart()}</ResponsiveContainer>
    </div>
  );
};

// Helper Component for hoverable suggestion buttons
const SuggestionButton = ({ onClick, children }) => {
  const [hover, setHover] = useState(false);

  const baseStyle = {
    padding: "8px 14px",
    borderRadius: 10,
    cursor: "pointer",
    fontSize: "0.82em",
    fontWeight: "bold",
    display: "flex",
    alignItems: "center",
    gap: 6,
    transition: "all 0.2s ease",
    border: "1px solid #78176B",
    background: hover ? "#78176B" : "#f1f5f9",
    color: hover ? "#fff" : "#78176B",
    boxShadow: hover ? "0 4px 12px rgba(120, 23, 107, 0.2)" : "none",
    transform: hover ? "translateY(-1px)" : "none"
  };

  return (
    <button
      onClick={onClick}
      style={baseStyle}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}
    </button>
  );
};

const QUICK_PROMPTS = [
  "📊 Top 5 attributes",
  "📈 Trend analysis",
  "🔍 Outlier detection",
  "💡 Business insights",
];

export default function AiChatbot({ initialOpen = false }) {
  const [open, setOpen] = useState(false);

  // ✅ Global data context — read summary & data, write on upload
  const { chartData, dataSummary, fileName, setData, hasData } = useData();

  const [messages, setMessages] = useState(() => {
    const savedMsg = sessionStorage.getItem("chatMessages");
    return savedMsg ? JSON.parse(savedMsg) : [
      { role: "ai", text: "Hi 👋 I'm your AI Data Assistant. Ask me anything!" }
    ];
  });
  const [input, setInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // ✅ activeSummary comes straight from context — always in sync
  const activeSummary = dataSummary;

  // When the global dataset changes (uploaded from home page), notify the chatbot
  const prevFileRef = useRef(fileName);
  useEffect(() => {
    if (hasData && fileName && fileName !== prevFileRef.current) {
      prevFileRef.current = fileName;
      setMessages(prev => [
        ...prev,
        {
          role: "ai",
          text: `📎 **File loaded:** ${fileName}\n\nGreat! Your data is ready. What would you like to do?`,
          uploadPrompt: true
        }
      ]);
    }
  }, [hasData, fileName]);

  // 💾 Handle "Welcome back" prompt and Cleanup
  useEffect(() => {
    const returning = sessionStorage.getItem("isReturningFromChart") === "true";

    if (returning) {
      sessionStorage.removeItem("isReturningFromChart");

      const timer = setTimeout(() => {
        setMessages(prev => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg?.text === "Welcome back! What's on your mind? 😊") return prev;
          return [...prev, { role: "ai", text: "Welcome back! What's on your mind? 😊" }];
        });
      }, 500);

      return () => clearTimeout(timer);
    }
  }, []);

  // 💾 Save chat to sessionStorage whenever it changes
  useEffect(() => {
    sessionStorage.setItem("chatMessages", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    sessionStorage.setItem("chatOpen", open.toString());
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("option", "ChatbotUpload");
    formData.append("problem_detail", "Uploaded via AI Chatbot");

    try {
      const res = await fetch("http://127.0.0.1:8000/api/upload-option", {
        method: "POST",
        body: formData
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: "Unknown server error" }));
        throw new Error(errorData.detail || `Server responded with ${res.status}`);
      }

      const resData = await res.json();
      const { data_summary, data } = resData;

      // ✅ Write to global context — all pages instantly see the data
      setData(data, data_summary, file.name);

      setMessages(prev => [
        ...prev,
        {
          role: "ai",
          text: `📎 **File uploaded:** ${file.name}\n\nGreat! Your data is ready. What would you like to do?`,
          uploadPrompt: true
        }
      ]);

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: "ai",
        text: `❌ File upload failed: ${err.message || "Please check if the backend server is running."}`
      }]);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const sendMessage = async (overrideInput, summaryOverride) => {
    const textToSend = overrideInput || input;
    if (!textToSend.trim()) return;

    const userMsg = { role: "user", text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    if (!overrideInput) setInput("");

    try {
      const res = await fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: textToSend,
          data_summary: summaryOverride || activeSummary
        })
      });

      const data = await res.json();

      setMessages(prev => [
        ...prev,
        { role: "ai", text: data.answer }
      ]);

    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: "ai", text: "⚠️ Server error. Please try again." }
      ]);
    }
  };

  const handleChartNavigation = (fullText, typeOverride = null) => {
    try {
      const suggestion = fullText || "";
      const typeMatch = suggestion.match(/type="([^"]+)"/);
      const xMatch = suggestion.match(/x="([^"]+)"/);
      const yMatch = suggestion.match(/y="([^"]+)"/);

      let type = typeMatch ? typeMatch[1] : "bar";
      if (typeOverride) type = typeOverride.toLowerCase();

      // ✅ Use data directly from global context
      if (!chartData.length) return navigate("/charts");

      const keys = Object.keys(chartData[0]);
      const finalX = xMatch?.[1] || keys[0] || "";
      const finalY = yMatch?.[1] || keys[1] || "";
      navigate("/chart-config", {
        state: { chartType: type, xAxis: finalX, yAxis: finalY }
      });
    } catch {
      navigate("/charts");
    }
  };

  const handleChartConfigClick = (originalText) => {
    setMessages(prev => [
      ...prev,
      {
        role: "ai",
        text: "Please select the chart type you would like to configure:",
        chartSelector: true,
        originalSuggestion: originalText
      }
    ]);
  };

  return (
    <>
      {/* Floating Icon */}
      <button
        onClick={() => setOpen(true)}
        style={botBtn}
      >
        <Bot size={28} />
      </button>

      {/* Chat Window */}
      {open && (
        <div style={chatWindow}>

          {/* Header */}
          <div style={header}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Bot size={20} />
              <span>AI Data Assistant</span>
            </div>
            <X style={{ cursor: "pointer" }} onClick={() => setOpen(false)} />
          </div>

          {/* Messages */}
          <div style={messagesBox}>
            {messages.length === 1 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                {QUICK_PROMPTS.map(p => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    style={{
                      background: "rgba(120, 23, 107, 0.05)",
                      border: "1px solid rgba(120, 23, 107, 0.1)",
                      borderRadius: 15,
                      padding: "6px 12px",
                      fontSize: "0.75rem",
                      color: "#78176B",
                      cursor: "pointer",
                      fontWeight: 600
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  ...bubble,
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  background: m.role === "user" ? "#78176B" : "#f1f5f9",
                  color: m.role === "user" ? "#fff" : "#000"
                }}
              >
                {/* Use ReactMarkdown for AI messages to show bold, lists, etc. */}
                {m.role === "ai" ? (
                  <div className="markdown-content">
                    {!m.chartSelector && (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.text.split("[CHART_SUGGESTION:")[0]}
                      </ReactMarkdown>
                    )}

                    {m.chartSelector && <span>{m.text}</span>}

                    {m.text.includes("[CHART_SUGGESTION:") && !m.chartSelector && (
                      <EmbeddedChart suggestionText={m.text} data={activeData} />
                    )}

                    {/* 2) Detailed Chart Selector */}
                    {m.chartSelector && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                        {["Line", "Bar", "Area", "Scatter", "Pie", "Radar", "Radial", "Composed"].map(type => (
                          <SuggestionButton
                            key={type}
                            onClick={() => handleChartNavigation(m.originalSuggestion, type)}
                          >
                            {type}
                          </SuggestionButton>
                        ))}
                      </div>
                    )}

                    {/* 3) Upload Prompt Buttons */}
                    {m.uploadPrompt && (
                      <div className="ai-action-buttons">
                        <SuggestionButton large onClick={() => {
                          // ✅ Data in context, just navigate
                          navigate("/charts");
                        }}>📈 All Charts</SuggestionButton>
                        <SuggestionButton large onClick={() => handleChartConfigClick("")}>📊 Chart Configuration</SuggestionButton>
                      </div>
                    )}
                  </div>
                ) : (
                  m.text
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={inputBar}>
            <button
              onClick={() => fileInputRef.current.click()}
              style={iconBtn}
              disabled={isUploading}
            >
              <Paperclip size={20} />
            </button>

            <input
              type="file"
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileUpload}
              accept=".csv,.xlsx,.xls,.json"
            />

            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendMessage()}
              placeholder={isUploading ? "Uploading..." : "Ask or upload data..."}
              style={inputBox}
              disabled={isUploading}
            />

            <button onClick={() => sendMessage()} style={sendBtn} disabled={isUploading}>
              <Send size={18} />
            </button>
          </div>

        </div>
      )}
    </>
  );
}

/* ---------------- Styles ---------------- */

const botBtn = {
  position: "fixed",
  bottom: 24,
  right: 24,
  width: 55,
  height: 55,
  borderRadius: "50%",
  border: "none",
  background: "#78176B",
  color: "#fff",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "0 10px 25px rgba(0,0,0,.25)",
  zIndex: 9999
};

const chatWindow = {
  position: "fixed",
  bottom: 90,
  right: 24,
  width: 380,
  height: 550,
  background: "#fff",
  borderRadius: 18,
  boxShadow: "0 15px 35px rgba(0,0,0,.25)",
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  zIndex: 9999
};

const header = {
  background: "#78176B",
  color: "#fff",
  padding: "15px",
  fontWeight: 600,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center"
};

const messagesBox = {
  flex: 1,
  padding: 12,
  display: "flex",
  flexDirection: "column",
  gap: 12,
  overflowY: "auto",
  background: "#f8fafc"
};

const bubble = {
  maxWidth: "85%",
  padding: "10px 14px",
  borderRadius: 14,
  fontSize: 14,
  lineHeight: 1.5,
  wordWrap: "break-word",
  boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
};

const inputBar = {
  display: "flex",
  padding: "12px",
  borderTop: "1px solid #eee",
  gap: 8,
  alignItems: "center",
  background: "#fff"
};

const iconBtn = {
  background: "none",
  border: "none",
  color: "#64748b",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 4
};

const inputBox = {
  flex: 1,
  padding: "10px 15px",
  borderRadius: 20,
  border: "1px solid #e2e8f0",
  outline: "none",
  fontSize: 14,
  background: "#f1f5f9"
};

const sendBtn = {
  width: 40,
  height: 40,
  borderRadius: "50%",
  border: "none",
  background: "#78176B",
  color: "#fff",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0
};
