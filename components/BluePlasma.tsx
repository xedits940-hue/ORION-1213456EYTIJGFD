import React, { useEffect, useRef } from 'react';

export default function BluePlasma() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    const draw = () => {
      time += 0.005;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Deep blue background
      ctx.fillStyle = '#020617'; // slate-950
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;

      // Draw flowing waves
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, height);

        for (let x = 0; x <= width; x += 20) {
          const noise1 = Math.sin(x * 0.002 + time * (1 + i * 0.5));
          const noise2 = Math.cos(x * 0.005 - time * (0.8 + i * 0.3));
          const y = height * 0.5 + (noise1 + noise2) * height * 0.2 * (i + 1) * 0.5;
          ctx.lineTo(x, y);
        }

        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();

        const gradient = ctx.createLinearGradient(0, 0, width, height);
        if (i === 0) {
          gradient.addColorStop(0, 'rgba(30, 58, 138, 0.4)'); // blue-900
          gradient.addColorStop(1, 'rgba(15, 23, 42, 0.1)');
        } else if (i === 1) {
          gradient.addColorStop(0, 'rgba(56, 189, 248, 0.2)'); // sky-400
          gradient.addColorStop(1, 'rgba(37, 99, 235, 0.1)'); // blue-600
        } else {
          gradient.addColorStop(0, 'rgba(125, 211, 252, 0.15)'); // sky-300
          gradient.addColorStop(1, 'rgba(59, 130, 246, 0.05)'); // blue-500
        }

        ctx.fillStyle = gradient;
        ctx.fill();
      }

      // Add floating particles
      ctx.fillStyle = 'rgba(125, 211, 252, 0.8)'; // sky-300
      for (let j = 0; j < 50; j++) {
        const px = (Math.sin(time * 0.5 + j * 0.1) * 0.5 + 0.5) * width;
        const py = (Math.cos(time * 0.3 + j * 0.2) * 0.5 + 0.5) * height;
        const size = Math.sin(time * 2 + j) * 1.5 + 2;
        
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Add a subtle radial glow
      const glow = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, width * 0.8);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef}
      className="absolute inset-0 z-0 pointer-events-none opacity-80 mix-blend-screen"
    />
  );
}
