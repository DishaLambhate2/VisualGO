
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo, useDeferredValue } from "react";
import { useData } from "../context/DataContext";

import {
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  ResponsiveContainer,
  ScatterChart, Scatter,
  PieChart, Pie, Cell,
  RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  RadialBarChart, RadialBar,
  ComposedChart,
  CartesianGrid, XAxis, YAxis, Tooltip, Legend
} from "recharts";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";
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
  ChevronDown,
  Download
} from "lucide-react";
import "../css/container.css";

export default function ChartConfig() {
  const { state } = useLocation();
  const navigate = useNavigate();

  // ✅ Read data from global context — available regardless of navigation path
  const { chartData, processedData, isProcessing, processingMeta, keys: contextKeys, fileName, hasData } = useData();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(
    localStorage.getItem("isLoggedIn") === "true"
  );
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("username") || "";
  });
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("username");
    setIsLoggedIn(false);
    navigate("/login");
  };

  // ✅ If no data in context, show the "upload first" screen
  if (!hasData) return (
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

  // ✅ Data and keys are from global context (processedData = downsampled, chart-ready)
  const data = processedData.length > 0 ? processedData : chartData;
  const keys = data.length > 0 ? Object.keys(data[0]) : contextKeys;
  // chartType may come from router state (ChartPage click or AiAssistant), defaulting to "bar"
  const chartType = state?.chartType || "bar";

  // xAxis/yAxis may optionally be pre-selected from AiAssistant navigation
  const suggestedX = state?.xAxis || "";
  const suggestedY = state?.yAxis || "";

  // previewData = already bounded by the global 2500-row cap (no manual slice needed)
  const previewData = data;

  const [type, setType] = useState(chartType);
  const [xAxis, setXAxis] = useState(suggestedX || keys[0] || "");
  const [yAxis, setYAxis] = useState(() => {
    // Get all numeric keys (excluding xAxis)
    const startX = suggestedX || keys[0] || "";
    const numericKeys = keys.filter(k => k !== startX && data.length > 0 && !isNaN(data[0][k]) && data[0][k] !== "" && typeof data[0][k] !== "string");
    // If AI suggested a specific Y, use it
    if (suggestedY) {
      const yList = suggestedY.split(",").map(s => s.trim()).filter(k => keys.includes(k));
      if (yList.length > 0) return yList;
    }
    // Fallback to non-xAxis keys if no numeric ones found
    const allPossibleY = numericKeys.length > 0 ? numericKeys : keys.filter(k => k !== startX);
    // Default to first column for a clean start
    return allPossibleY.slice(0, 1);
  });
  const [tempYAxis, setTempYAxis] = useState(yAxis); // Tracks selections during dropdown open
  const [openY, setOpenY] = useState(false);
  const [openX, setOpenX] = useState(false);
  const [openType, setOpenType] = useState(false);

  // 🚀 Enterprise Optimization: Deferred Values
  // This prevents the expensive chart re-render from blocking the UI thread.
  // The dropdown/checkboxes stay snappy, while the chart updates slightly later.
  const deferredData = useDeferredValue(data);
  const deferredType = useDeferredValue(type);
  const deferredXAxis = useDeferredValue(xAxis);
  const deferredYAxis = useDeferredValue(yAxis);

  const chartOptions = [
    { value: 'line', label: 'Line Chart' },
    { value: 'bar', label: 'Bar Chart' },
    { value: 'area', label: 'Area Chart' },
    { value: 'pie', label: 'Pie Chart' },
    { value: 'scatter', label: 'Scatter Chart' },
    { value: 'radar', label: 'Radar Chart' },
    { value: 'radial', label: 'Radial Chart' },
    { value: 'composed', label: 'Composed Chart' },
    { value: 'horizontal', label: 'Horizontal Chart' }
  ];

  const colors = ["#7c3aed", "#22c55e", "#f97316", "#0ea5e9", "#ef4444", "#14b8a6"];

  const handleYToggle = (key) => {
    setTempYAxis(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const applyYChanges = () => {
    setYAxis(tempYAxis);
    setOpenY(false);
  };

  const downloadImage = async (format) => {
    if (!format) return;
    const chart = document.getElementById("chart-preview");
    const canvas = await html2canvas(chart);

    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 15, 40, 180, 120);
      pdf.save("chart.pdf");
    } else {
      const link = document.createElement("a");
      link.download = `chart.${format}`;
      link.href = canvas.toDataURL(`image/${format}`);
      link.click();
    }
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

  const renderSelectedChart = () => {
    // Use deferred values for the expensive rendering logic
    const currentData = deferredData;
    const currentX = deferredXAxis;
    const currentY = deferredYAxis;

    switch (deferredType) {
      case "line":
        return (
          <LineChart data={currentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.5} />
            <XAxis dataKey={currentX} minTickGap={30} stroke="var(--text-secondary)" fontSize={11} />
            <YAxis stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
            {currentY.map((k, i) => (
              <Line
                key={k}
                dataKey={k}
                stroke={colors[i % colors.length]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        );
      case "bar":
        return (
          <BarChart data={currentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.5} />
            <XAxis dataKey={currentX} minTickGap={30} stroke="var(--text-secondary)" fontSize={11} />
            <YAxis stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
            {currentY.map((k, i) => (
              <Bar key={k} dataKey={k} fill={colors[i % colors.length]} isAnimationActive={false} />
            ))}
          </BarChart>
        );
      case "area":
        return (
          <AreaChart data={currentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.5} />
            <XAxis dataKey={currentX} minTickGap={30} stroke="var(--text-secondary)" fontSize={11} />
            <YAxis stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
            {currentY.map((k, i) => (
              <Area
                key={k}
                dataKey={k}
                stroke={colors[i % colors.length]}
                fill={colors[i % colors.length]}
                fillOpacity={0.3}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        );
      case "pie":
        return (
          <PieChart>
            <Pie
              data={currentY.map((key, i) => ({ name: key, value: currentData.reduce((s, r) => s + Number(r[key] || 0), 0) }))}
              cx="50%" cy="50%" outerRadius={150} dataKey="value"
              isAnimationActive={false}
            >
              {currentY.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
            </Pie>
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend verticalAlign="bottom" height={36} />
          </PieChart>
        );
      case "scatter":
        const isXNumeric = currentData.length > 0 && typeof currentData[0][currentX] === 'number';
        return (
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" opacity={0.5} />
            <XAxis
              type={isXNumeric ? "number" : "category"}
              dataKey={currentX}
              name={currentX}
              stroke="var(--text-secondary)"
              fontSize={11}
              minTickGap={30}
              allowDuplicatedCategory={false}
            />
            <YAxis type="number" stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
            {currentY.map((key, i) => (
              <Scatter
                key={key}
                name={key}
                data={currentData}
                dataKey={key}
                fill={colors[i % colors.length]}
                shape="circle"
                isAnimationActive={false}
              />
            ))}
          </ScatterChart>
        );
      case "radar":
        return (
          <RadarChart data={currentData.slice(0, 15)} cx="50%" cy="50%" outerRadius="80%">
            <PolarGrid stroke="var(--border-color)" />
            <PolarAngleAxis dataKey={currentX} stroke="var(--text-secondary)" fontSize={10} />
            <PolarRadiusAxis stroke="var(--text-secondary)" fontSize={10} />
            {currentY.map((key, i) => (
              <Radar
                key={key}
                name={key}
                dataKey={key}
                stroke={colors[i % colors.length]}
                fill={colors[i % colors.length]}
                fillOpacity={0.6}
                isAnimationActive={false}
              />
            ))}
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
          </RadarChart>
        );
      case "radial":
        const radialData = currentY.map((key, i) => ({
          name: key,
          value: currentData.reduce((s, r) => s + Number(r[key] || 0), 0),
          fill: colors[i % colors.length]
        }));
        return (
          <RadialBarChart innerRadius="10%" outerRadius="80%" barSize={10} data={radialData}>
            <RadialBar minAngle={15} background clockWise dataKey="value" isAnimationActive={false} />
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend verticalAlign="bottom" height={36} />
          </RadialBarChart>
        );
      case "composed":
        return (
          <ComposedChart data={currentData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" opacity={0.5} />
            <XAxis dataKey={currentX} stroke="var(--text-secondary)" fontSize={11} minTickGap={30} />
            <YAxis stroke="var(--text-secondary)" fontSize={11} />
            <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
            <Legend />
            {currentY.map((key, i) => (
              i % 2 === 0
                ? <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                : <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={2} dot={false} isAnimationActive={false} />
            ))}
          </ComposedChart>
        );
      case "horizontal":
        return (
          <BarChart data={currentData.slice(0, 15)} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--border-color)" />
            <XAxis type="number" stroke="var(--text-secondary)" fontSize={12} />
            <YAxis dataKey={currentX} type="category" stroke="var(--text-secondary)" fontSize={12} width={100} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {currentY.map((key, i) => (
              <Bar key={key} dataKey={key} fill={colors[i % colors.length]} radius={[0, 4, 4, 0]} />
            ))}
          </BarChart>
        );
      default:
        return <p style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>Preview not available for {deferredType}.</p>;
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
              <button className="menu-item" onClick={() => navigate("/charts")}>
                <LucideLineChart size={20} />
                <span>Visualization</span>
              </button>
              <button className="menu-item active" onClick={() => navigate("/chart-config")}>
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
                <h1 className="page-title">Chart Configuration</h1>
                <p className="page-subtitle">Customize your visualization details</p>
              </div>
            </div>
            <div className="toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {/* Chart Type Dropdown */}
              <div style={{ position: 'relative' }}>
                <button
                  className="select-modern"
                  onClick={() => { setOpenType(!openType); setOpenX(false); setOpenY(false); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 160, justifyContent: 'space-between', padding: '6px 16px' }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: -2 }}>Chart Type</span>
                    <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>{chartOptions.find(o => o.value === type)?.label || type}</span>
                  </div>
                  <ChevronDown size={14} />
                </button>
                <AnimatePresence>
                  {openType && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.98 }}
                      className="account-menu"
                      style={{ position: 'absolute', top: '110%', left: 0, width: 220, zIndex: 100, padding: '10px 0', border: '1px solid var(--border-color)', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                    >
                      {chartOptions.map(opt => (
                        <button
                          key={opt.value}
                          className="menu-item"
                          style={{ width: '100%', padding: '10px 20px', textAlign: 'left', background: type === opt.value ? 'var(--hover-bg)' : 'transparent', fontWeight: type === opt.value ? '600' : '400' }}
                          onClick={() => { setType(opt.value); setOpenType(false); }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* X-Axis Dropdown */}
              <div style={{ position: 'relative' }}>
                <button
                  className="select-modern"
                  onClick={() => { setOpenX(!openX); setOpenY(false); setOpenType(false); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 140, justifyContent: 'space-between', padding: '6px 16px' }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: -2 }}>X-Axis</span>
                    <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>{xAxis || "Select"}</span>
                  </div>
                  <ChevronDown size={14} />
                </button>
                <AnimatePresence>
                  {openX && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.98 }}
                      className="account-menu"
                      style={{ position: 'absolute', top: '110%', left: 0, width: 220, zIndex: 100, padding: '10px 0', border: '1px solid var(--border-color)', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                    >
                      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                        {keys.map(k => (
                          <button
                            key={k}
                            className="menu-item"
                            style={{ width: '100%', padding: '10px 20px', textAlign: 'left', background: xAxis === k ? 'var(--hover-bg)' : 'transparent', fontWeight: xAxis === k ? '600' : '400' }}
                            onClick={() => { setXAxis(k); setOpenX(false); }}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Y-Axis Dropdown */}
              <div style={{ position: 'relative' }}>
                <button
                  className="select-modern"
                  onClick={() => {
                    if (!openY) setTempYAxis(yAxis); // Sync temp state when opening
                    setOpenY(!openY);
                    setOpenX(false);
                    setOpenType(false);
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 180, justifyContent: 'space-between', padding: '6px 16px' }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: -2 }}>Y-Axis</span>
                    <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>{yAxis.length} Columns</span>
                  </div>
                  <ChevronDown size={14} />
                </button>
                <AnimatePresence>
                  {openY && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 5, scale: 0.98 }}
                      className="account-menu"
                      style={{ position: 'absolute', top: '110%', right: 0, width: 260, zIndex: 100, padding: '12px 0', border: '1px solid var(--border-color)', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                    >
                      <div style={{ padding: '0 15px 10px', borderBottom: '1px solid var(--border-color)', marginBottom: 5 }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase' }}>Selected ({tempYAxis.length})</span>
                      </div>
                      <div style={{ maxHeight: 250, overflowY: 'auto' }}>
                        {keys.map(k => (
                          <div key={k} className="menu-item" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px', cursor: 'pointer' }} onClick={() => handleYToggle(k)}>
                            <input type="checkbox" checked={tempYAxis.includes(k)} onChange={() => { }} style={{ cursor: 'pointer', accentColor: 'var(--button-bg)' }} />
                            <span style={{ fontSize: '0.9rem', color: tempYAxis.includes(k) ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: tempYAxis.includes(k) ? '600' : '400' }}>{k}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ padding: '12px 15px 5px', borderTop: '1px solid var(--border-color)', marginTop: 5 }}>
                        <button
                          onClick={applyYChanges}
                          style={{
                            width: '100%',
                            padding: '8px',
                            background: 'var(--button-bg)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 8,
                            fontSize: '0.85rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.2)'
                          }}
                        >
                          Apply Changes
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button className="select-modern" style={{ background: 'var(--button-bg)', color: 'white', border: 'none', padding: '12px 24px', borderRadius: 12, fontWeight: '700' }} onClick={() => downloadImage("pdf")}>
                Download ↓
              </button>
            </div>
          </div>

          <div className="config-container">
            {fileName && (
              <div style={{ marginBottom: 16, marginLeft: 52, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: '500' }}>
                <LayoutGrid size={16} />
                <span>Source: <strong>{fileName}</strong></span>
              </div>
            )}
            <div className="preview-card" id="chart-preview">
              <ResponsiveContainer width="100%" height={500}>
                {renderSelectedChart()}
              </ResponsiveContainer>
            </div>
          </div>

        </main>
      </div>
    </div>
  );
}
