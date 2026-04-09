import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useData } from "../context/DataContext";
import {
    LayoutGrid, BarChart3, LineChart as LucideLineChart,
    Box, Sparkles, LogOut, Menu, X, User, Sun, Moon,
    Bot, Send, Paperclip, Trash2, ChevronRight,
    UploadCloud, MessageSquare, Database, Plus
} from "lucide-react";
import {
    LineChart, Line, BarChart, Bar, AreaChart, Area, ResponsiveContainer,
    ScatterChart, Scatter, PieChart, Pie, Cell, RadarChart, Radar,
    PolarGrid, PolarAngleAxis, PolarRadiusAxis, RadialBarChart, RadialBar,
    ComposedChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import "../css/container.css";

/* ─────────────────────────────────────────
   Embedded Chart Component (Directly in Chat)
   ───────────────────────────────────────── */
const EmbeddedChart = ({ suggestionText, rawData }) => {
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

    // Parse suggestion block
    const typeMatch = suggestionText.match(/type="([^"]+)"/);
    const xMatch = suggestionText.match(/x="([^"]+)"/);
    const yMatch = suggestionText.match(/y="([^"]+)"/);
    const titleMatch = suggestionText.match(/title="([^"]+)"/);
    const limitMatch = suggestionText.match(/limit="([^"]+)"/);

    const type = typeMatch ? typeMatch[1].toLowerCase() : "bar";
    const keys = Object.keys(rawData[0]);

    // Auto-detect numeric columns (allowing numeric strings)
    const numericKeys = keys.filter(k => !isNaN(rawData[0][k]) && rawData[0][k] !== "" && rawData[0][k] !== null);

    const xAxis = xMatch ? xMatch[1] : keys[0];

    // Use AI's y selection, but fallback to all numeric keys if none specified or if fulfillng "all attributes"
    let yAxisRaw = yMatch ? yMatch[1] : numericKeys.filter(k => k !== xAxis).join(",");
    if (!yAxisRaw) yAxisRaw = keys[1] || keys[0];

    const title = titleMatch ? titleMatch[1] : "Generated Chart";
    const limit = limitMatch ? parseInt(limitMatch[1]) : null;

    // Support multiple Y axes (comma separated)
    const yAxes = yAxisRaw.split(",").map(s => s.trim()).filter(k => keys.includes(k));
    const colors = ["#78176B", "#7c3aed", "#22c55e", "#f97316", "#0ea5e9", "#ef4444", "#14b8a6"];

    // Prep data (ensure numbers for all Y axes)
    let data = rawData.map(r => {
        let obj = { ...r };
        yAxes.forEach(y => {
            obj[y] = !isNaN(r[y]) ? Number(r[y]) : r[y];
        });
        return obj;
    });

    // Apply sorting & limit for "Top N" requests
    if (limit && limit > 0) {
        // Sort by the first Y metric descending
        data.sort((a, b) => (b[yAxes[0]] || 0) - (a[yAxes[0]] || 0));
        data = data.slice(0, limit);
    }

    const renderChart = () => {
        const commonProps = { data, margin: { top: 20, right: 30, left: 20, bottom: 20 } };
        const cartesian = (
            <>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.4} />
                <XAxis
                    dataKey={xAxis}
                    axisLine={false}
                    tickLine={false}
                    stroke="var(--text-secondary)"
                    fontSize={11}
                    dy={10}
                />
                <YAxis
                    axisLine={false}
                    tickLine={false}
                    stroke="var(--text-secondary)"
                    fontSize={11}
                    dx={-10}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: 20, fontSize: '11px', fontWeight: 600 }} />
            </>
        );

        switch (type) {
            case "line":
                return (
                    <LineChart {...commonProps}>
                        {cartesian}
                        {yAxes.map((y, i) => (
                            <Line
                                key={y}
                                type="monotone"
                                dataKey={y}
                                stroke={colors[i % colors.length]}
                                strokeWidth={3}
                                dot={false}
                                activeDot={{ r: 6, strokeWidth: 0 }}
                            />
                        ))}
                    </LineChart>
                );
            case "area":
                return (
                    <AreaChart {...commonProps}>
                        <defs>
                            {yAxes.map((y, i) => (
                                <linearGradient key={`grad-${y}`} id={`ai-grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={colors[i % colors.length]} stopOpacity={0.3} />
                                    <stop offset="95%" stopColor={colors[i % colors.length]} stopOpacity={0} />
                                </linearGradient>
                            ))}
                        </defs>
                        {cartesian}
                        {yAxes.map((y, i) => (
                            <Area
                                key={y}
                                type="monotone"
                                dataKey={y}
                                stroke={colors[i % colors.length]}
                                strokeWidth={3}
                                fill={`url(#ai-grad-${i})`}
                                fillOpacity={1}
                            />
                        ))}
                    </AreaChart>
                );
            case "pie":
                const pieKey = yAxes[0];
                const pieData = data.map((r, i) => ({ name: r[xAxis], value: Number(r[pieKey]) }));
                return <PieChart><Pie data={pieData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" label>{pieData.map((entry, index) => <Cell key={index} fill={colors[index % colors.length]} />)}</Pie><Tooltip /><Legend /></PieChart>;
            case "radar":
                return (
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                        <PolarGrid stroke="var(--border-color)" />
                        <PolarAngleAxis dataKey={xAxis} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                        <PolarRadiusAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                        {yAxes.map((y, i) => (
                            <Radar key={y} name={y} dataKey={y} stroke={colors[i % colors.length]} fill={colors[i % colors.length]} fillOpacity={0.5} />
                        ))}
                        <Tooltip content={<CustomTooltip />} />
                        <Legend iconType="circle" />
                    </RadarChart>
                );
            case "scatter":
                return (
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.4} />
                        <XAxis type="category" dataKey={xAxis} name={xAxis} axisLine={false} tickLine={false} fontSize={11} />
                        <YAxis type="number" dataKey={yAxes[0]} name={yAxes[0]} axisLine={false} tickLine={false} fontSize={11} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                        <Scatter name={title} data={data} fill={colors[0]} />
                        <Legend iconType="circle" />
                    </ScatterChart>
                );
            default: // bar
                return (
                    <BarChart {...commonProps}>
                        {cartesian}
                        {yAxes.map((y, i) => (
                            <Bar key={y} dataKey={y} fill={colors[i % colors.length]} radius={[6, 6, 0, 0]} />
                        ))}
                    </BarChart>
                );
        }
    };

    return (
        <div style={{
            width: '100%',
            height: 380,
            background: 'var(--bg-sidebar)',
            borderRadius: 16,
            marginTop: 15,
            padding: '20px 15px 10px 15px',
            border: '1px solid var(--border-color)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
            overflow: 'hidden'
        }}>
            <h4 style={{ margin: '0 0 10px 0', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', textAlign: 'center' }}>{title}</h4>
            <ResponsiveContainer width="100%" height="88%">
                {renderChart()}
            </ResponsiveContainer>
        </div>
    );
};

/* ─────────────────────────────────────────
   Suggestion pill button (shared)
   ───────────────────────────────────────── */
const SuggestionButton = ({ onClick, children, large = false }) => {
    const [hover, setHover] = useState(false);
    return (
        <button
            onClick={onClick}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            style={{
                padding: large ? "10px 20px" : "8px 16px",
                borderRadius: 12,
                cursor: "pointer",
                fontSize: large ? "0.88em" : "0.82em",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 7,
                border: "1.5px solid #78176B",
                background: hover ? "#78176B" : "transparent",
                color: hover ? "#fff" : "#78176B",
                boxShadow: hover ? "0 6px 18px rgba(120,23,107,0.25)" : "none",
                transform: hover ? "translateY(-2px)" : "none",
                transition: "all 0.22s cubic-bezier(.4,0,.2,1)",
                whiteSpace: "nowrap",
            }}
        >
            {children}
        </button>
    );
};

/* ─────────────────────────────────────────
   Typing indicator dots
   ───────────────────────────────────────── */
const TypingDots = () => (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "4px 0" }}>
        {[0, 1, 2].map(i => (
            <span key={i} style={{
                width: 8, height: 8, borderRadius: "50%",
                background: "#78176B", opacity: 0.7,
                animation: `aiDot 1.2s ${i * 0.2}s infinite ease-in-out`,
            }} />
        ))}
        <style>{`
      @keyframes aiDot {
        0%,80%,100%{transform:scale(.8);opacity:.4}
        40%{transform:scale(1.2);opacity:1}
      }
    `}</style>
    </div>
);

const QUICK_PROMPTS = [
    "📊 Summarize top 5 attributes",
    "📈 Perform trend analysis",
    "🔍 Detect unusual outliers",
    "🧮 Correlation between variables",
    "💡 Business insights & summary",
];

/* ═══════════════════════════════════════════
   MAIN PAGE COMPONENT
   ═══════════════════════════════════════════ */
export default function AiAssistantPage() {
    const navigate = useNavigate();

    /* ── Layout / Auth ── */
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(localStorage.getItem("isLoggedIn") === "true");
    const [username, setUsername] = useState(() => {
        return localStorage.getItem("username") || "";
    });
    const [showMenu, setShowMenu] = useState(false);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

    /* ── Chat State ── */
    const [sessions, setSessions] = useState(() => {
        const saved = localStorage.getItem("aiSessions");
        return saved ? JSON.parse(saved) : [];
    });

    const [currentSessionId, setCurrentSessionId] = useState(() => {
        return sessionStorage.getItem("currentSessionId") || null;
    });

    const [messages, setMessages] = useState(() => {
        const saved = sessionStorage.getItem("chatMessages");
        if (saved) return JSON.parse(saved);
        return [{
            role: "ai",
            text: "Hi 👋 I'm your **AI Data Assistant**. Upload a file or ask me anything about your data!",
            timestamp: new Date().toISOString()
        }];
    });

    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    /* ── Data context ── */
    // ✅ Global context — read data & summary, write on upload
    const { chartData, dataSummary, fileName: contextFileName, setData } = useData();
    const [localSummary, setLocalSummary] = useState("");
    const activeSummary = localSummary || dataSummary;

    /* ── Refs ── */
    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const textareaRef = useRef(null);

    /* ── Effects ── */
    useEffect(() => { sessionStorage.setItem("chatMessages", JSON.stringify(messages)); }, [messages]);
    // ... (session save unchanged)
    useEffect(() => {
        if (currentSessionId) {
            setSessions(prev => {
                const updated = prev.map(s => {
                    if (s.id === currentSessionId) {
                        return { ...s, messages, lastActive: new Date().toISOString() };
                    }
                    return s;
                });
                localStorage.setItem("aiSessions", JSON.stringify(updated));
                return updated;
            });
        }
    }, [messages, currentSessionId]);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);
    useEffect(() => {
        const saved = localStorage.getItem("theme") || "light";
        document.documentElement.setAttribute("data-theme", saved);
    }, []);

    /* ── Handlers ── */
    const formatTime = (isoString) => {
        if (!isoString) return "";
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append("file", file);
        formData.append("option", "AssistantPageUpload");

        try {
            // Using 127.0.0.1 instead of localhost to avoid IPv4/IPv6 resolution issues
            const res = await fetch("http://127.0.0.1:8000/api/upload-option", { method: "POST", body: formData });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({ detail: "Unknown server error" }));
                throw new Error(errorData.detail || `Server responded with ${res.status}`);
            }

            const data = await res.json();
            setLocalSummary(data.data_summary);
            // ✅ Write to global context so all pages instantly see the data
            setData(data.data, data.data_summary, file.name);

            setMessages(prev => [
                ...prev,
                {
                    role: "ai",
                    text: `📎 **File uploaded:** ${file.name}\n\nGreat! Your data is ready. What would you like to do?`,
                    timestamp: new Date().toISOString(),
                    uploadPrompt: true
                }
            ]);
        } catch (err) {
            console.error("Upload Error:", err);
            setMessages(prev => [...prev, {
                role: "ai",
                text: `❌ Upload failed: ${err.message || "Please check if the backend server is running."}`,
                timestamp: new Date().toISOString()
            }]);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const sendMessage = async (overrideText = "") => {
        const text = (overrideText || input).trim();
        if (!text || isTyping) return;

        let sessionId = currentSessionId;
        if (!sessionId) {
            sessionId = Date.now().toString();
            setCurrentSessionId(sessionId);
            sessionStorage.setItem("currentSessionId", sessionId);
            const newSession = {
                id: sessionId,
                name: text.length > 25 ? text.substring(0, 25) + "..." : text,
                messages: [{
                    role: "ai",
                    text: "Hi 👋 I'm your **AI Data Assistant**. Upload a file or ask me anything about your data!",
                    timestamp: new Date().toISOString()
                }],
                lastActive: new Date().toISOString()
            };
            setSessions(prev => {
                const newList = [newSession, ...prev];
                localStorage.setItem("aiSessions", JSON.stringify(newList));
                return newList;
            });
        }

        const userTs = new Date().toISOString();
        const userMsg = { role: "user", text, timestamp: userTs };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setIsTyping(true);

        try {
            const res = await fetch("http://127.0.0.1:8000/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ question: text, data_summary: activeSummary })
            });
            const data = await res.json();
            const aiTs = new Date().toISOString();
            const aiAnswer = data.answer;

            // Handle Navigation Trigger (More robust regex)
            const navMatch = aiAnswer.match(/\[NAVIGATE:\s*"?([^"\]\s]+)"?\]/i);

            setMessages(prev => [...prev, { role: "ai", text: aiAnswer, timestamp: aiTs }]);

            if (navMatch) {
                const targetPath = navMatch[1].replace(/['"]/g, '').trim();
                setTimeout(() => {
                    navigate(targetPath);
                }, 100);
            }
        } catch {
            const errTs = new Date().toISOString();
            setMessages(prev => [...prev, { role: "ai", text: "⚠️ Server error.", timestamp: errTs }]);
        } finally {
            setIsTyping(false);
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

            // ✅ Use data from global context
            if (!chartData.length) return navigate("/charts");

            const keys = Object.keys(chartData[0]);
            const finalX = xMatch?.[1] || keys[0] || "";
            const finalY = yMatch?.[1] || keys[1] || "";
            navigate("/chart-config", {
                state: { chartType: type, xAxis: finalX, yAxis: finalY }
            });
        } catch (err) {
            console.error("Navigation error:", err);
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
                originalSuggestion: originalText,
                timestamp: new Date().toISOString()
            }
        ]);
    };

    const switchSession = (id) => {
        const session = sessions.find(s => s.id === id);
        if (session) {
            setMessages(session.messages);
            setCurrentSessionId(id);
            sessionStorage.setItem("currentSessionId", id);
            sessionStorage.setItem("chatMessages", JSON.stringify(session.messages));
        }
    };

    const createNewChat = () => {
        const welcome = {
            role: "ai",
            text: "Hi 👋 I'm your **AI Data Assistant**. Upload a file or ask me anything about your data!",
            timestamp: new Date().toISOString()
        };
        setMessages([welcome]);
        setCurrentSessionId(null);
        sessionStorage.removeItem("currentSessionId");
        sessionStorage.removeItem("chatMessages");
    };

    const clearChat = () => {
        if (!currentSessionId) return;
        setSessions(prev => {
            const newList = prev.filter(s => s.id !== currentSessionId);
            localStorage.setItem("aiSessions", JSON.stringify(newList));
            return newList;
        });
        createNewChat();
    };

    const handleInputChange = (e) => {
        setInput(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
    const handleLogout = () => {
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("username");
        setIsLoggedIn(false);
        navigate("/login");
    };

    return (
        <div className="layout">
            {sidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar} />}
            <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
                <div className="sidebar-header">
                    <span className="logo-text" style={{ fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => navigate("/")}>VisualGO</span>
                    <button className="close-sidebar" onClick={toggleSidebar}><X size={20} /></button>
                </div>
                <nav className="menu">
                    <button className="menu-item" onClick={() => navigate("/")}>
                        <LayoutGrid size={20} />
                        <span>Home</span>
                    </button>
                    <button className="menu-item" onClick={() => navigate("/dashboard")}>
                        <BarChart3 size={20} />
                        <span>Dashboard</span>
                    </button>
                    <button className="menu-item" onClick={() => navigate("/charts")}>
                        <LucideLineChart size={20} />
                        <span>Visualization</span>
                    </button>
                    <button className="menu-item" onClick={() => navigate("/chart-config")}>
                        <Box size={20} />
                        <span>Chart Configuration</span>
                    </button>
                    <button className="menu-item active" onClick={() => navigate("/ai-assistant")}>
                        <Sparkles size={20} />
                        <span>AI Assistant</span>
                    </button>
                    <button className="menu-item logout-btn" onClick={handleLogout}>
                        <LogOut size={20} />
                        <span>Logout</span>
                    </button>
                </nav>
            </aside>

            <div className="content">
                <header className="header">
                    <div className="header-left">
                        <button className="menu-toggle" onClick={toggleSidebar}><Menu size={24} /></button>
                        <span className="logo-text" style={{ fontSize: '1.3rem', cursor: 'pointer' }} onClick={() => navigate("/")}>VisualGO</span>
                    </div>
                    <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        {isLoggedIn && (
                            <div className="account-wrapper">
                                <button
                                    className="account-btn"
                                    onClick={() => setShowMenu(!showMenu)}
                                    title="Account"
                                >
                                    <User size={20} />
                                </button>
                                {showMenu && (
                                    <div className="account-menu">
                                        <button onClick={() => navigate("/profile")}>
                                            {username || "Profile"}
                                        </button>
                                        <button onClick={handleLogout}>
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                        <button className="theme-toggle" onClick={() => {
                            const newTheme = localStorage.getItem("theme") === "dark" ? "light" : "dark";
                            localStorage.setItem("theme", newTheme);
                            document.documentElement.setAttribute("data-theme", newTheme);
                            navigate(0);
                        }}>
                            {localStorage.getItem("theme") === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                    </div>
                </header>

                {/* Panel toggle button for collapsed state */}
                {isPanelCollapsed && (
                    <motion.button
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="ai-panel-expand-btn"
                        onClick={() => setIsPanelCollapsed(false)}
                        title="Open Sidebar"
                    >
                        <Bot size={22} color="#fff" />
                    </motion.button>
                )}

                <main className={`ai-main ${isPanelCollapsed ? "collapsed" : ""}`}>
                    <div className="ai-left-panel">
                        <div className="ai-brand-badge" onClick={() => setIsPanelCollapsed(true)} style={{ cursor: 'pointer' }}>
                            <div className="ai-bot-icon-wrap" title="Collapse Sidebar"><Bot size={22} color="#fff" /></div>
                            <div>
                                <div className="ai-brand-title">AI Assistant</div>
                            </div>
                        </div>
                        <p className="ai-brand-desc">
                            An AI-powered analytics platform for instant insights, dynamic visualizations, and intelligent decision-making.</p>
                        <div className="ai-history-section">
                            <h3 className="ai-history-title">Chat History</h3>
                            <div className="ai-history-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <button
                                    className={`ai-history-item ${!currentSessionId ? "active" : ""}`}
                                    onClick={createNewChat}
                                >
                                    <MessageSquare size={16} />
                                    <span>Current Session</span>
                                </button>
                                {sessions.map((s, idx) => (
                                    <motion.button
                                        key={s.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        className={`ai-history-item ${currentSessionId === s.id ? "active" : ""}`}
                                        onClick={() => switchSession(s.id)}
                                        title={s.name}
                                    >
                                        <MessageSquare size={16} />
                                        <span style={{
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap'
                                        }}>{s.name}</span>
                                    </motion.button>
                                ))}
                            </div>
                        </div>
                        <div className="ai-panel-bottom">
                            <button className="ai-new-chat-btn" onClick={createNewChat}><Plus size={18} /><span>New conversation</span></button>
                            <button className="ai-clear-chat-btn" onClick={clearChat}><Trash2 size={18} /><span>Delete session</span></button>
                        </div>
                    </div>

                    <div className="ai-chat-panel">
                        <div className="ai-chat-header">
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div className="ai-status-dot" />
                                <span className="ai-chat-title">AI Assistant</span>
                            </div>
                        </div>

                        <div className="ai-messages-area">
                            <AnimatePresence>
                                {messages.length === 1 && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        className="ai-quick-prompts-wrap"
                                    >
                                        <p className="ai-quick-prompts-label">Try asking:</p>
                                        <div className="ai-quick-prompts">
                                            {QUICK_PROMPTS.map((p, idx) => (
                                                <motion.button
                                                    key={p}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: 0.2 + idx * 0.1 }}
                                                    className="ai-quick-chip"
                                                    onClick={() => sendMessage(p)}
                                                >
                                                    {p} <ChevronRight size={13} />
                                                </motion.button>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <AnimatePresence initial={false}>
                                {messages.map((m, i) => (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, y: 15, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        transition={{ duration: 0.4, ease: "easeOut" }}
                                        className={`ai-bubble-row ${m.role === "user" ? "user" : "ai"}`}
                                    >
                                        {m.role === "ai" && <div className="ai-avatar-bot"><Bot size={14} color="#78176B" /></div>}
                                        <div className={`ai-bubble ${m.role}`}>
                                            {m.role === "ai" ? (
                                                <div className="markdown-content">
                                                    {!m.chartSelector && (
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                            {m.text
                                                                .replace(/\[CHART_SUGGESTION:.*?\]/gi, '')
                                                                .replace(/\[NAVIGATE:.*?\]/gi, '')
                                                                .trim()
                                                            }
                                                        </ReactMarkdown>
                                                    )}
                                                    {m.chartSelector && <span>{m.text}</span>}
                                                    {m.chartSelector && (
                                                        <div className="ai-suggestion-grid">
                                                            {["Line", "Bar", "Area", "Scatter", "Pie", "Radar", "Radial", "Composed"].map(type => (
                                                                <SuggestionButton key={type} onClick={() => handleChartNavigation(m.originalSuggestion, type)}>{type}</SuggestionButton>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {m.text.includes("[CHART_SUGGESTION:") && !m.chartSelector && (
                                                        <EmbeddedChart suggestionText={m.text} rawData={chartData} />
                                                    )}

                                                    {m.uploadPrompt && (
                                                        <div className="ai-action-buttons">
                                                            <SuggestionButton large onClick={() => {
                                                                // ✅ Data is in context, just navigate
                                                                navigate("/charts");
                                                            }}>📈 All Charts</SuggestionButton>
                                                            <SuggestionButton large onClick={() => handleChartConfigClick("")}>📊 Chart Configuration</SuggestionButton>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : <span>{m.text}</span>}
                                            <div className="ai-timestamp-footer">{formatTime(m.timestamp)}</div>
                                        </div>
                                        {m.role === "user" && <div className="ai-avatar-user"><User size={14} color="#fff" /></div>}
                                    </motion.div>
                                ))}
                            </AnimatePresence>

                            {isTyping && (
                                <div className="ai-bubble-row ai">
                                    <div className="ai-avatar-bot"><Bot size={14} color="#78176B" /></div>
                                    <div className="ai-bubble ai typing"><TypingDots /></div>
                                </div>
                            )}
                            {isUploading && (
                                <div className="ai-bubble-row ai">
                                    <div className="ai-avatar-bot"><Bot size={14} color="#78176B" /></div>
                                    <div className="ai-bubble ai">⏳ Uploading and analysing your file…</div>
                                </div>
                            )}
                            <div ref={bottomRef} />
                        </div>

                        <div className="ai-input-area">
                            <button className="ai-attach-btn" onClick={() => fileInputRef.current?.click()} disabled={isUploading}><Paperclip size={20} /></button>
                            <input type="file" ref={fileInputRef} style={{ display: "none" }} onChange={handleFileUpload} accept=".csv,.xlsx,.xls,.json" />
                            <div className="ai-textarea-wrapper">
                                <textarea ref={textareaRef} rows={1} value={input} onChange={handleInputChange} onKeyDown={handleKeyDown} disabled={isTyping || isUploading} placeholder={isUploading ? "Uploading…" : "Ask anything about your data…"} className="ai-chat-textarea" />
                                <span className="ai-char-counter">{input.length}/2000</span>
                            </div>
                            <button className="ai-send-btn" onClick={() => sendMessage()} disabled={!input.trim() || isTyping || isUploading}><Send size={18} /></button>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
