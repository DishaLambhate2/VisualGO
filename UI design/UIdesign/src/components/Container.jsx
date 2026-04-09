
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import UploadOption from "./UploadOption";
import { motion, AnimatePresence } from "framer-motion";
import AiChatbot from "./AiChatbot";
import ParticleBackground from "./ParticleBackground";
import { useData } from "../context/DataContext";
import {
  LayoutGrid,
  BarChart3,
  LineChart,
  Box,
  Sparkles,
  LogOut,
  Menu,
  X,
  User,
  Sun,
  Moon
} from "lucide-react";
import "../css/container.css";


export default function Container() {
  const uploadRef = useRef(null);
  // ✅ Global data context — set once on upload, read everywhere
  const { chartData, dataSummary, fileName: selectedFileName, setData } = useData();

  const [fileType, setFileType] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showMenu, setShowMenu] = useState(false);

  // Theme state
  const [theme, setTheme] = useState(
    localStorage.getItem("theme") || "light"
  );

  // Login state — clear stale session on fresh browser open
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    const sessionActive = sessionStorage.getItem("sessionActive");
    if (!sessionActive) {
      // New browser session: clear old login state
      localStorage.removeItem("isLoggedIn");
      sessionStorage.setItem("sessionActive", "true");
      return false;
    }
    return localStorage.getItem("isLoggedIn") === "true";
  });

  const [username, setUsername] = useState(() => {
    return localStorage.getItem("username") || "";
  });

  const navigate = useNavigate();

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Sync login state across tabs / after login
  useEffect(() => {
    const syncAuth = () => {
      setIsLoggedIn(localStorage.getItem("isLoggedIn") === "true");
      setUsername(localStorage.getItem("username") || "");
    };

    window.addEventListener("storage", syncAuth);
    return () => window.removeEventListener("storage", syncAuth);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  };

  const openFilePicker = () => {
    const input = document.getElementById("hiddenFileInput");
    if (input) input.click();
  };

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("username");
    setIsLoggedIn(false);
  };

  return (
    <div className="layout">
      <ParticleBackground />

      {/* Sidebar (ONLY WHEN LOGGED IN) */}
      {isLoggedIn && (
        <>
          {/* Overlay for mobile */}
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
              <button className="menu-item active" onClick={() => navigate("/")}>
                <LayoutGrid size={20} />
                <span>Home</span>
              </button>
              <button className="menu-item" onClick={() => navigate("/dashboard")}>
                <BarChart3 size={20} />
                <span>Dashboard</span>
              </button>
              <button className="menu-item" onClick={() => navigate("/charts")}>
                <LineChart size={20} />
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

      {/* Main Area */}
      <div className="content">

        {/* Header */}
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


          {/* Auth Buttons */}


          <div className="auth-buttons">
            {isLoggedIn ? (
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
            ) : (
              <>
                <Link to="/login">
                  <button className="login">Log in</button>
                </Link>
                <Link to="/signup">
                  <button className="signup">Sign up</button>
                </Link>
              </>
            )}


            {/* Theme Toggle Button */}
            <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>



        </header>

        {/* Main Content */}
        <main className="main main-hero">
          <motion.div
            className="chat-container"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.8,
              delay: 0.5,
              ease: [0, 0.71, 0.2, 1.01],
            }}
          >
            <h1 className="title">
              What do you want to <span className="gradient-text">Visualize</span>?
            </h1>

            <div className="input-wrapper">

              {/* File Types */}
              <div className="file-types">
                {["Excel", "CSV", "JSON", "SQL"].map((t, idx) => (
                  <motion.span
                    key={t}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.2 + idx * 0.1, duration: 0.5 }}
                    whileHover={{ scale: 1.1 }}
                    onClick={() => { setFileType(t.toUpperCase()); uploadRef.current.openPicker(); }}
                  >
                    {t}
                  </motion.span>
                ))}
              </div>

              {/* Input Box */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.8 }}
                className="input-box modern"
              >

                {/* Upload */}
                <UploadOption
                  ref={uploadRef}
                  type={fileType}
                  onUploadSuccess={(name, data, summary) => {
                    // ✅ Write to global context once — all pages get the data immediately
                    setData(data, summary, name);
                  }}
                />

                {/* Input */}
                <input
                  type="text"
                  placeholder="Describe what you want to visualize"
                  value={selectedFileName}
                  readOnly
                  className={`file-input ${selectedFileName ? "has-file" : ""}`}
                />

                {/* Visualize Button — always clickable */}
                <button
                  className="visualize-btn"
                  onClick={() => {
                    if (!chartData || chartData.length === 0) {
                      // No file uploaded yet — open the file picker
                      uploadRef.current?.openPicker();
                      return;
                    }
                    // ✅ Navigate to charts — data already in global context, no state passing needed
                    navigate("/charts");
                  }}
                >
                  Visualize
                </button>

              </motion.div>
            </div>
          </motion.div>

          <AiChatbot />
        </main>
      </div>
    </div>
  );
}

