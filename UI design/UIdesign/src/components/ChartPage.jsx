
import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { useData } from "../context/DataContext";

import {
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  PieChart, Pie, Cell,
  ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  RadialBarChart, RadialBar,
  ComposedChart,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from "recharts";
import { ChartContainer } from "./ChartContainer";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  BarChart3,
  LineChart as LucideLineChart,
  Box,
  Sparkles,
  LogOut,
  Menu,
  X,
  User,
  Sun,
  Moon,
  ChevronDown
} from "lucide-react";
import "../css/container.css";

// 🌟 Motion Variants
const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] }
  }
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: (i) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      delay: i * 0.1,
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1]
    }
  })
};

export default function ChartPage() {
  const navigate = useNavigate();
  // ✅ Use processedData — already downsampled, chart-ready
  const { chartData, processedData, isProcessing, processingMeta, hasData } = useData();
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(
    localStorage.getItem("isLoggedIn") === "true"
  );
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("username") || "";
  });
  const [showMenu, setShowMenu] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("username");
    setIsLoggedIn(false);
    navigate("/login");
  };

  // ✅ Use processed data for charts; fall back to raw if processing not done yet
  const rawData = (processedData.length > 0 ? processedData : chartData);

  if (!Array.isArray(rawData) || rawData.length === 0)
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: 'calc(100vh - 80px)',
        background: 'var(--bg-body)'
      }}>
        <div style={{
          textAlign: 'center',
          padding: '60px 80px',
          borderRadius: 24,
          background: 'var(--bg-sidebar)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.06)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: 12, color: 'var(--text-primary)' }}>No data uploaded yet</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 28, fontSize: '1rem' }}>Please upload a file to start configuring your charts.</p>
          <button
            onClick={() => navigate("/")}
            style={{
              padding: '12px 32px',
              borderRadius: 14,
              border: 'none',
              background: 'var(--button-bg)',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: '700',
              fontSize: '1rem',
              boxShadow: '0 4px 16px rgba(120,23,107,0.3)',
              transition: 'all 0.2s'
            }}
          >Go to Upload</button>
        </div>
      </div>
    );

  // ✅ Performance Fix: Use a lighter slice for the "Preview All" page
  // Rendering 9 charts with 2500 points each = 22,500 SVG nodes (too heavy).
  // 500 points is plenty for a small dashboard preview.
  const previewLimit = 500;
  const data = rawData.slice(0, previewLimit);

  const keys = Object.keys(data[0] || {});
  const xKey = keys[0];
  const allNumericY = keys.filter(k => k !== xKey && typeof data[0][k] === "number");
  const yKeys = allNumericY.length > 0 ? allNumericY.slice(0, 1) : keys.filter(k => k !== xKey).slice(0, 1);

  const colors = ["#7c3aed", "#78176B", "#22c55e", "#f97316", "#0ea5e9", "#ef4444", "#14b8a6"];

  const chartTypes = ["bar", "line", "area", "pie", "scatter", "radar", "radial", "composed", "horizontal"];
  const charts = chartTypes.filter(c => c.toLowerCase().includes(search.toLowerCase()));

  const openConfig = (type) => {
    // ✅ Data is in global context — just pass chart type and key hints
    navigate("/chart-config", {
      state: { chartType: type }
    });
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

  const Card = ({ title, children, index }) => (
    <motion.div
      custom={index}
      initial="hidden"
      animate="visible"
      variants={cardVariants}
      whileHover={{ y: -8, transition: { duration: 0.3 } }}
      style={{
        background: "var(--bg-sidebar)",
        padding: 25,
        borderRadius: 18,
        boxShadow: "0 8px 30px rgba(0,0,0,0.04)",
        display: "flex",
        flexDirection: "column",
        gap: 15,
        cursor: "pointer",
        border: "1px solid var(--border-color)",
        overflow: 'hidden'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontSize: "1rem", color: "var(--text-primary)", fontWeight: 600 }}>{title}</h3>
      </div>
      <div style={{ width: "100%", height: 300 }}>
        {children}
      </div>
    </motion.div>
  );

  const renderChart = (type) => {
    switch (type) {
      case "bar":
        return (
          <ChartContainer>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
              <XAxis dataKey={xKey} stroke="var(--text-secondary)" fontSize={12} />
              <YAxis stroke="var(--text-secondary)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[4, 4, 0, 0]} />
              ))}
            </BarChart>
          </ChartContainer>
        );
      case "line":
        return (
          <ChartContainer>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
              <XAxis dataKey={xKey} stroke="var(--text-secondary)" fontSize={12} />
              <YAxis stroke="var(--text-secondary)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                <Line key={key} dataKey={key} stroke={colors[i % colors.length]} strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              ))}
            </LineChart>
          </ChartContainer>
        );
      case "horizontal":
        return (
          <ChartContainer>
            <BarChart data={data.slice(0, 10)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-color)" />
              <XAxis type="number" stroke="var(--text-secondary)" fontSize={12} />
              <YAxis dataKey={xKey} type="category" stroke="var(--text-secondary)" fontSize={12} width={80} />
              <Tooltip content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[0, 4, 4, 0]} />
              ))}
            </BarChart>
          </ChartContainer>
        );
      case "area":
        return (
          <ChartContainer>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
              <XAxis dataKey={xKey} stroke="var(--text-secondary)" fontSize={12} />
              <YAxis stroke="var(--text-secondary)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                <Area key={key} dataKey={key} stroke={colors[i % colors.length]} fill={colors[i % colors.length]} fillOpacity={0.2} />
              ))}
            </AreaChart>
          </ChartContainer>
        );
      case "pie":
        return (
          <ChartContainer>
            <PieChart>
              <Pie
                data={yKeys.map((key, i) => ({ name: key, value: data.reduce((s, r) => s + Number(r[key] || 0), 0) }))}
                cx="50%" cy="50%" outerRadius={100} dataKey="value"
              >
                {yKeys.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ChartContainer>
        );
      case "scatter":
        const isXNumeric = data.length > 0 && typeof data[0][xKey] === 'number';
        return (
          <ChartContainer>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis
                type={isXNumeric ? "number" : "category"}
                dataKey={xKey}
                name={xKey}
                stroke="var(--text-secondary)"
                fontSize={12}
                allowDuplicatedCategory={false}
              />
              <YAxis type="number" stroke="var(--text-secondary)" fontSize={12} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                <Scatter
                  key={key}
                  name={key}
                  data={data}
                  dataKey={key}
                  fill={colors[i % colors.length]}
                  shape="circle"
                />
              ))}
            </ScatterChart>
          </ChartContainer>
        );
      case "radar":
        return (
          <ChartContainer>
            <RadarChart data={data.slice(0, 15)} cx="50%" cy="50%" outerRadius="80%">
              <PolarGrid stroke="var(--border-color)" />
              <PolarAngleAxis dataKey={xKey} stroke="var(--text-secondary)" fontSize={10} />
              <PolarRadiusAxis stroke="var(--text-secondary)" fontSize={10} />
              {yKeys.map((key, i) => (
                <Radar key={key} name={key} dataKey={key} stroke={colors[i % colors.length]} fill={colors[i % colors.length]} fillOpacity={0.6} />
              ))}
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ChartContainer>
        );
      case "radial":
        const radialData = yKeys.map((key, i) => ({
          name: key,
          value: data.reduce((s, r) => s + Number(r[key] || 0), 0),
          fill: colors[i % colors.length]
        }));
        return (
          <ChartContainer>
            <RadialBarChart innerRadius="10%" outerRadius="80%" barSize={10} data={radialData}>
              <RadialBar minAngle={15} background clockWise dataKey="value" />
              <Tooltip content={<CustomTooltip />} />
            </RadialBarChart>
          </ChartContainer>
        );
      case "composed":
        return (
          <ChartContainer>
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey={xKey} stroke="var(--text-secondary)" fontSize={12} />
              <YAxis stroke="var(--text-secondary)" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              {yKeys.map((key, i) => (
                i % 2 === 0
                  ? <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[4, 4, 0, 0]} />
                  : <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={3} dot={{ r: 4 }} />
              ))}
            </ComposedChart>
          </ChartContainer>
        );
      default:
        return <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Preview not available for {type}.</p>;
    }
  };

  return (
    <div className="layout">
      {isLoggedIn && (
        <>
          {sidebarOpen && (
            <div
              className="sidebar-overlay"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
            <div className="sidebar-header">
              <span className="logo-text" style={{ fontSize: '1.5rem', cursor: 'pointer' }} onClick={() => navigate("/")}>VisualGO</span>
              <button className="close-sidebar" onClick={() => setSidebarOpen(false)}>
                <X size={20} />
              </button>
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
              <button className="menu-item active" onClick={() => navigate("/charts")}>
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
        </>
      )}

      <div className="content">
        <header className="header">
          <div className="header-left">
            <button
              className="menu-toggle"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={24} />
            </button>
            <span className="logo-text" style={{ fontSize: '1.3rem', cursor: 'pointer' }} onClick={() => navigate("/")}>VisualGO</span>
          </div>
          <div className="auth-buttons">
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
              const next = (localStorage.getItem("theme") || "light") === "dark" ? "light" : "dark";
              localStorage.setItem("theme", next);
              document.documentElement.setAttribute("data-theme", next);
              window.location.reload();
            }} title="Toggle Theme">
              {localStorage.getItem("theme") === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        <main className="main">
          <div className="dashboard-toolbar">
            <div className="toolbar-left">
              <button onClick={() => navigate(-1)} className="back-btn">←</button>
              <div className="header-info">
                <h1 className="page-title">Data Visualization</h1>
                <p className="page-subtitle">Explore your patterns and insights</p>
              </div>
            </div>
            <div className="toolbar-right">
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search chart type..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>


          <div className="chart-grid">
            {isLoading ? (
              // Show skeleton cards during loading
              Array(6).fill(0).map((_, i) => (
                <div key={i} className="skeleton-card skeleton-shimmer">
                  <div className="skeleton-header" />
                  <div className="skeleton-body" />
                </div>
              ))
            ) : (
              charts.map((c, i) => (
                <Card key={c} index={i} title={`${c.toUpperCase()} CHART`}>
                  <div className="chart-card-content" onClick={() => openConfig(c)}>
                    {renderChart(c)}
                  </div>
                </Card>
              ))
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
