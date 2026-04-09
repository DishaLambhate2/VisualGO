import React, { useEffect, useRef } from 'react';

const ParticleBackground = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: true });
        let animationFrameId;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };

        window.addEventListener('resize', resize);
        resize();

        const symbols = [
            'Σ', 'Δ', 'μ', 'π', 'σ', 'λ', 'Ω', '∞',
            '01', '10', '78%', '1.4k', '99.9', '√x', '{y}', '∫', '≈'
        ];

        const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';

        // Premium High-End Palette: Deep Purples to Neon Lights
        const palette = isDarkMode
            ? ['#f5f3ff', '#e9d5ff', '#a855f7', '#78176B', '#3b82f6', '#06b6d4']
            : ['#78176B', '#6366f1', '#ec4899', '#8b5cf6', '#ede9fe', '#f5f3ff'];

        const particles = [];
        const count = 55; // Perfect balance for performance vs visuals

        class HighEndParticle {
            constructor() {
                this.reset();
            }

            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;

                // Depth/Parallax
                this.z = Math.random() * 0.7 + 0.3; // 0.3 to 1.0 (more foreground bias)
                this.speedX = (0.2 + Math.random() * 0.3) * this.z; // Consistent diagonal flow
                this.speedY = (0.2 + Math.random() * 0.3) * this.z;

                this.type = Math.random() > 0.4 ? 'text' : 'chart';
                this.val = symbols[Math.floor(Math.random() * symbols.length)];

                // Rotation
                this.rotation = Math.random() * Math.PI * 2;
                this.rotSpeed = (Math.random() - 0.5) * 0.008;

                this.color = palette[Math.floor(Math.random() * palette.length)];
                this.size = (Math.random() * 8 + 12) * this.z;

                // Visually impressive visibility: higher base opacity
                this.baseOpacity = Math.random() * 0.4 + 0.2;
                this.opacity = this.baseOpacity;
                this.pulse = Math.random() * 0.02;
                this.pulseDir = 1;

                if (this.type === 'chart') {
                    this.chartVariant = Math.floor(Math.random() * 3);
                }
            }

            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                this.rotation += this.rotSpeed;

                // Pulsing glow effect
                this.opacity += this.pulse * this.pulseDir;
                if (this.opacity > 0.6 || this.opacity < 0.1) this.pulseDir *= -1;

                // Infinite wrap-around
                if (this.x > canvas.width + 50) this.x = -50;
                if (this.y > canvas.height + 50) this.y = -50;
            }

            draw() {
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate(this.rotation);
                ctx.globalAlpha = this.opacity;

                // Premium Shadow Glow
                ctx.shadowBlur = 15 * this.z;
                ctx.shadowColor = this.color;

                ctx.fillStyle = this.color;
                ctx.strokeStyle = this.color;

                if (this.type === 'text') {
                    ctx.font = `700 ${this.size}px 'JetBrains Mono', 'Inter', monospace`;
                    ctx.fillText(this.val, -this.size / 2, this.size / 2);
                } else {
                    const s = this.size;
                    ctx.lineWidth = 2; // Thicker lines for better visibility
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';

                    if (this.chartVariant === 0) { // Modern Rounded Bar
                        const barW = s / 4;
                        // Bar 1
                        ctx.roundRect(-s / 2, s / 4, barW, -s * 0.5, 2); ctx.fill();
                        // Bar 2
                        ctx.roundRect(-s / 8, s / 4, barW, -s * 0.9, 2); ctx.fill();
                        // Bar 3
                        ctx.roundRect(s / 4, s / 4, barW, -s * 0.7, 2); ctx.fill();
                    } else if (this.chartVariant === 1) { // Smooth Vector Line
                        ctx.beginPath();
                        ctx.moveTo(-s / 2, s / 2);
                        ctx.bezierCurveTo(-s / 4, -s / 4, s / 4, s / 2, s / 2, -s / 2);
                        ctx.stroke();
                        // Connector Nodes
                        ctx.beginPath();
                        ctx.arc(-s / 2, s / 2, 2, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath();
                        ctx.arc(s / 2, -s / 2, 2, 0, Math.PI * 2); ctx.fill();
                    } else { // High-end Donut Fragment
                        ctx.beginPath();
                        ctx.arc(0, 0, s / 2, -Math.PI / 4, Math.PI);
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.arc(0, 0, s / 3.5, 0, Math.PI * 2);
                        ctx.globalAlpha = this.opacity * 0.3;
                        ctx.stroke();
                    }
                }
                ctx.restore();
            }
        }

        const drawGrid = () => {
            const step = 100;
            ctx.shadowBlur = 0; // Performance: no shadows for grid
            ctx.strokeStyle = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.04)';
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            for (let x = 0; x < canvas.width; x += step) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.height);
            }
            for (let y = 0; y < canvas.height; y += step) {
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
            }
            ctx.stroke();
        };

        for (let i = 0; i < count; i++) {
            particles.push(new HighEndParticle());
        }

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawGrid();
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    if (CanvasRenderingContext2D.prototype.roundRect === undefined) {
        CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
            if (w < 2 * r) r = w / 2;
            if (h < 2 * r) r = h / 2;
            this.beginPath();
            this.moveTo(x + r, y);
            this.arcTo(x + w, y, x + w, y + h, r);
            this.arcTo(x + w, y + h, x, y + h, r);
            this.arcTo(x, y + h, x, y, r);
            this.arcTo(x, y, x + w, y, r);
            this.closePath();
            return this;
        };
    }

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                pointerEvents: 'none',
                zIndex: 0,
            }}
        />
    );
};

export default ParticleBackground;
