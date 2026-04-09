import React from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import '../css/container.css';
import { useState, useEffect } from "react";


// const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const API_URL = "http://localhost:8000";



export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    // ✅ APPLY SAVED THEME
    useEffect(() => {
        const savedTheme = localStorage.getItem("theme") || "light";
        document.documentElement.setAttribute("data-theme", savedTheme);
    }, []);



    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const response = await fetch(`${API_URL}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem("isLoggedIn", "true");
                localStorage.setItem("username", data.user.username);
                window.dispatchEvent(new Event("storage"));
                alert('Login Successful!');
                navigate('/');
            } else {
                setError(data.error || 'Login failed');
            }
        } catch (err) {
            setError('Failed to connect to server');
        }
    };

    return (
        <div className="auth-layout">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="auth-card"
            >
                <h2 className="gradient-text" style={{ fontSize: '2.5rem', marginBottom: '-2px' }}>Welcome Back</h2>
                <p style={{ fontSize: '15px', color: 'var(--text-muted)', marginBottom: '30px' }}>Enter your credentials to access your account</p>

                {error && <p style={{ color: '#ff4d4d', marginBottom: '15px', fontWeight: '500' }}>{error}</p>}

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="auth-input-box">
                        <input
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="auth-input-box">
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="auth-btn"
                    >
                        Log In
                    </button>
                </form>

                <p style={{ marginTop: '25px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                    Don't have an account? <Link to="/signup" style={{ color: 'var(--button-bg)', fontWeight: '600', textDecoration: 'none' }}>Sign up</Link>
                </p>
            </motion.div>
        </div>
    );
}
