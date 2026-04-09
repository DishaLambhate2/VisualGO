import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Container from './components/Container';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ChartPage from "./components/ChartPage";
import ChartConfig from "./components/ChartConfig";
import AiAssistantPage from "./components/AiAssistantPage";
import Dashboard from "./components/Dashboard";
import { DataProvider } from "./context/DataContext";
import "./global.css";

// ✅ PrivateRoute: Redirects to /login if not authenticated
const PrivateRoute = ({ element }) => {
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
  return isLoggedIn ? element : <Navigate to="/login" replace />;
};

const App = () => {
  return (
    // ✅ DataProvider wraps the ENTIRE app so data uploaded once is
    //    accessible on every page without re-uploading.
    <DataProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Container />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes */}
          <Route path="/charts" element={<PrivateRoute element={<ChartPage />} />} />
          <Route path="/chart-config" element={<PrivateRoute element={<ChartConfig />} />} />
          <Route path="/ai-assistant" element={<PrivateRoute element={<AiAssistantPage />} />} />
          <Route path="/dashboard" element={<PrivateRoute element={<Dashboard />} />} />
        </Routes>
      </Router>
    </DataProvider>
  );
};

export default App;
