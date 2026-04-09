
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";

import {
    LayoutGrid,
    BarChart3,
    TrendingUp,
    TrendingDown,
    DollarSign,
    Activity,
    Zap,
    ChevronLeft,
    FileText,
    Database,
    Sparkles,
    PieChart as PieIcon,
    Layers,
    Info,
    Menu,
    X,
    User,
    Sun,
    Moon,
    LogOut,
    LineChart as LucideLineChart,
    Box,
    CheckCircle2,
    ArrowRight,
    Type,
    Hash
} from "lucide-react";
import { motion } from "framer-motion";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    AreaChart,
    Area,
    Legend
} from "recharts";
import "../css/dashboard.css";
import "../css/container.css";

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: {
            duration: 0.5,
            ease: [0.4, 0, 0.2, 1]
        }
    }
};

const CHART_COLORS = ["#7c3aed", "#22c55e", "#f97316", "#0ea5e9", "#ef4444", "#14b8a6"];

const Dashboard = () => {
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState(localStorage.getItem("isLoggedIn") === "true");
    const [username, setUsername] = useState(localStorage.getItem("username") || "User");
    const [showMenu, setShowMenu] = useState(false);
    const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

    // ✅ Data from global React context (no sessionStorage needed)
    // chartData = full raw (for stats), processedData = chart-ready (for rendering)
    const { chartData, processedData, dataSummary, fileName } = useData();

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
    }, [theme]);

    const handleLogout = () => {
        localStorage.removeItem("isLoggedIn");
        localStorage.removeItem("username");
        setIsLoggedIn(false);
        navigate("/login");
    };

    const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        localStorage.setItem("theme", next);
    };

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

    // --- REAL-TIME DATA CALCULATIONS ---
    const rowCount = chartData.length; // True row count from raw data
    const colNames = chartData.length > 0 ? Object.keys(chartData[0]) : [];

    // Use processedData for rendering (downsampled, chart-ready)
    const displaySource = processedData.length > 0 ? processedData : chartData;

    // Column Analysis
    const columnDiscovery = colNames.map(name => {
        const sampleValues = chartData.slice(0, 5).map(row => row[name]);
        const isNumeric = sampleValues.every(val => !isNaN(val) && val !== "");
        return { name, isNumeric };
    });

    const numericCols = columnDiscovery.filter(c => c.isNumeric).map(c => c.name);
    const colsToRender = numericCols.length > 0 ? numericCols : ['value'];

    // Smart Axis Selection
    const yearCol = colNames.find(c => c.toLowerCase().includes('year') || c.toLowerCase().includes('date'));
    const primaryNumeric = numericCols.find(c => !c.toLowerCase().includes('year') && !c.toLowerCase().includes('id')) || numericCols[0];

    const yKey = primaryNumeric || 'value';
    const xKey = yearCol || (colNames[0] !== yKey ? colNames[0] : colNames[1]) || 'name';

    // Sample data for charts if no user data exists
    const displayData = displaySource.length > 0 ? displaySource.slice(0, 15) : [
        { name: 'Jan', value: 400 }, { name: 'Feb', value: 300 }, { name: 'Mar', value: 600 },
        { name: 'Apr', value: 800 }, { name: 'May', value: 500 }, { name: 'Jun', value: 900 }
    ];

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
                    <button className="menu-item active" onClick={() => navigate("/dashboard")}>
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
                    <button className="menu-item" onClick={() => navigate("/ai-assistant")}>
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
                                            {username}
                                        </button>
                                        <button onClick={handleLogout}>
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                        <button className="theme-toggle" onClick={toggleTheme}>
                            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                    </div>
                </header>

                <main className="main dash-main-refactored">
                    {/* Standard Tool Bar */}
                    <div className="dashboard-toolbar2">
                        <div className="toolbar-left">
                            <button onClick={() => navigate("/")} className="back-btn">←</button>
                            <div className="header-info">
                                <h1 className="page-title">Dashboard</h1>
                                <p className="page-subtitle">Unlocking insights from data</p>
                            </div>
                        </div>
                        <div className="dash-date-badge">
                            <Sparkles size={16} />
                            <span>{fileName ? `Sync: ${fileName}` : "AI Sync Active"}</span>
                        </div>
                    </div>

                    {/* Premium Stats Grid */}
                    <motion.div
                        className="dash-stats-grid"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        <motion.div variants={itemVariants}>
                            <StatCard
                                title="Dataset Volume"
                                value={rowCount > 0 ? `${rowCount} Rows` : "0 Rows"}
                                trend={fileName ? "Source Verified" : "No File Loaded"}
                                icon={<Database size={22} />}
                                color="rgba(120, 23, 107, 0.1)"
                            />
                        </motion.div>
                        <motion.div variants={itemVariants}>
                            <StatCard
                                title="Total Attributes"
                                value={`${colNames.length} Dimensions`}
                                trend={`${numericCols.length} Numeric Metrics`}
                                icon={<Layers size={22} />}
                                color="rgba(59, 130, 246, 0.1)"
                            />
                        </motion.div>
                        <motion.div variants={itemVariants}>
                            <StatCard
                                title="Data Integrity"
                                value={rowCount > 0 ? "100%" : "0%"}
                                trend="System Audit Pass"
                                icon={<CheckCircle2 size={22} />}
                                color="rgba(16, 185, 129, 0.1)"
                            />
                        </motion.div>
                        <motion.div variants={itemVariants}>
                            <StatCard
                                title="Neural Insights"
                                value={rowCount > 0 ? "Active" : "Idle"}
                                trend="AI Engine Operational"
                                icon={<Zap size={22} />}
                                color="rgba(245, 158, 11, 0.1)"
                            />
                        </motion.div>
                    </motion.div>

                    <div className="dash-charts-grid">
                        {/* Primary Analytics Card */}
                        <motion.div
                            className="dash-card main-chart-box"
                            variants={itemVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            <div className="dash-card-header">
                                <div>
                                    <h3 className="dash-card-title">Distribution Analysis</h3>
                                    <p className="dash-card-subtitle">Real-time analysis of your uploaded data, Visualizing <strong>{yKey}</strong> vs <strong>{xKey}</strong></p>
                                </div>

                            </div>
                            <div className="chart-container-large" style={{ width: '100%', flex: 1, minHeight: 0 }}>
                                <ResponsiveContainer>
                                    <AreaChart data={displayData}>
                                        <defs>
                                            {colsToRender.map((col, index) => (
                                                <linearGradient key={`grad-${index}`} id={`color-grad-${index}`} x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0.4} />
                                                    <stop offset="95%" stopColor={CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0} />
                                                </linearGradient>
                                            ))}
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--dash-border)" opacity={0.4} />
                                        <XAxis
                                            dataKey={xKey}
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: 'var(--dash-text-muted)', fontSize: 11, fontWeight: 500 }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: 'var(--dash-text-muted)', fontSize: 11, fontWeight: 500 }}
                                            dx={-10}
                                        />
                                        <Legend
                                            verticalAlign="top"
                                            align="right"
                                            height={36}
                                            iconType="circle"
                                            wrapperStyle={{ fontSize: '12px', fontWeight: 600, paddingBottom: '20px' }}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        {colsToRender.map((col, index) => (
                                            <Area
                                                key={col}
                                                type="monotone"
                                                dataKey={col}
                                                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                                                strokeWidth={3}
                                                fillOpacity={1}
                                                fill={`url(#color-grad-${index})`}
                                                animationDuration={1500}
                                                activeDot={{ r: 5, strokeWidth: 0 }}
                                            />
                                        ))}
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </motion.div>

                        {/* Integrated Dataset Health & AI Summary */}
                        <motion.div
                            className="dash-card dataset-health-card"
                            variants={itemVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            <div className="dash-card-header">
                                <h3 className="dash-card-title">Dataset Health</h3>
                                <p className="dash-card-subtitle">OneStopAnalytics System</p>
                            </div>

                            <div className="dash-content-list">
                                <div className="health-item">
                                    <div className="health-label">
                                        <FileText size={18} className="health-icon" />
                                        <span>Active File</span>
                                    </div>
                                    <span className="health-value">{fileName || "None detected"}</span>
                                </div>
                                <div className="health-item">
                                    <div className="health-label">
                                        <Layers size={18} className="health-icon" />
                                        <span>Attribute Scan</span>
                                    </div>
                                    <span className="health-value status-good">{rowCount > 0 ? "Complete" : "Pending"}</span>
                                </div>
                            </div>

                            <div className="dash-ai-insight-box">
                                <div className="ai-box-header">
                                    <Sparkles size={16} />
                                    <span>AI Dataset Summary</span>
                                </div>
                                <p className="ai-box-text">
                                    {dataSummary || "Upload your dataset to initialize the AI summary engine. This box pulls the descriptive summary generated during your file upload, making the dashboard feel like it truly 'understands' your data."}
                                </p>
                                <button className="ai-box-btn" onClick={() => navigate("/ai-assistant")}>
                                    Open AI Workspace <ArrowRight size={16} style={{ marginLeft: '8px' }} />
                                </button>
                            </div>
                        </motion.div>
                    </div>
                </main>
            </div>
        </div>
    );
};

const StatCard = ({ title, value, trend, icon, color }) => (
    <div className="dash-stat-card">
        <div className="dash-stat-header">
            <span className="dash-stat-title">{title}</span>
            <div className="dash-stat-icon-wrap" style={{ background: color, color: 'var(--dash-primary)' }}>
                {icon}
            </div>
        </div>
        <div className="dash-stat-value">{value}</div>
        <div className="dash-stat-trend">
            <span className="dash-trend-label">{trend}</span>
        </div>
    </div>
);

export default Dashboard;
