import React, { useEffect, useRef, useState } from 'react';

interface OrbVisualizerProps {
  analyser: AnalyserNode | null;
  inputAnalyser: AnalyserNode | null;
  isActive: boolean;
  isSpeaking: boolean;
  isMicOn: boolean;
  userHue: number;
  aiHue: number;
  onHoverStart: () => void;
  vishalMode?: boolean;
}

export default function OrbVisualizer({
  analyser, inputAnalyser, isActive, isSpeaking, isMicOn, userHue, aiHue, onHoverStart, vishalMode
}: OrbVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssWidth = 400;
    const cssHeight = 400;
    
    let width = canvas.width = cssWidth * dpr;
    let height = canvas.height = cssHeight * dpr;
    ctx.scale(dpr, dpr);
    
    const centerX = cssWidth / 2;
    const centerY = cssHeight / 2;

    let time = 0;
    let currentScale = 1;
    let targetScale = 1;

    const particles: { x: number, y: number, radius: number, angle: number, speed: number, dist: number, baseDist: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const dist = Math.random() * 60 + 40;
      particles.push({
        x: 0, y: 0,
        radius: Math.random() * 2 + 0.5,
        angle: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.005,
        dist: dist,
        baseDist: dist
      });
    }

    let scatterForce = 0;

    const handleCanvasClick = () => {
        scatterForce = 100; // Instant scatter on click
    };
    canvas.addEventListener('click', handleCanvasClick);

    const animate = () => {
      time += 0.01;
      
      let audioLevel = 0;
      if (isSpeaking && analyser) {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
        audioLevel = avg / 255;
        targetScale = 1 + audioLevel * (vishalMode ? 0.6 : 0.3);
      } else if (isMicOn && inputAnalyser && isActive) {
        const dataArray = new Uint8Array(inputAnalyser.frequencyBinCount);
        inputAnalyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
        audioLevel = avg / 255;
        targetScale = 1 + audioLevel * (vishalMode ? 0.3 : 0.15);
      } else {
        targetScale = 1;
      }

      currentScale += (targetScale - currentScale) * 0.1;
      setScale(currentScale);
      
      scatterForce *= 0.9; // Decay scatter force

      ctx.clearRect(0, 0, width, height);

      const hue = isSpeaking ? aiHue : userHue;
      const baseRadius = 40 * currentScale;

      // Draw outer glow
      const gradient = ctx.createRadialGradient(centerX, centerY, baseRadius * 0.5, centerX, centerY, baseRadius * 3);
      gradient.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.4)`);
      gradient.addColorStop(0.5, `hsla(${hue}, 80%, 60%, 0.1)`);
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius * 3, 0, Math.PI * 2);
      ctx.fill();

      // Draw core
      ctx.shadowBlur = 20;
      ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
      ctx.fillStyle = `hsl(${hue}, 90%, 80%)`;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw orbital rings
      ctx.strokeStyle = `hsla(${hue}, 80%, 70%, 0.3)`;
      ctx.lineWidth = 1.5;
      
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(time * (i % 2 === 0 ? 1 : -1) + i * Math.PI / 3);
        ctx.scale(1, 0.3);
        ctx.beginPath();
        ctx.arc(0, 0, baseRadius * 2.5 + audioLevel * 20 + scatterForce * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw particles
      ctx.fillStyle = `hsl(${hue}, 100%, 80%)`;
      particles.forEach(p => {
        p.angle += p.speed;
        p.dist = p.baseDist + scatterForce * (Math.random() * 0.5 + 0.5);
        const currentDist = p.dist * currentScale + audioLevel * 30;
        p.x = centerX + Math.cos(p.angle) * currentDist;
        p.y = centerY + Math.sin(p.angle) * currentDist;
        
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
        cancelAnimationFrame(requestRef.current!);
        canvas.removeEventListener('click', handleCanvasClick);
    };
  }, [analyser, inputAnalyser, isSpeaking, isMicOn, isActive, userHue, aiHue, vishalMode]);

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div 
        className="relative flex items-center justify-center pointer-events-auto cursor-pointer animate-float"
        onMouseEnter={onHoverStart}
      >
        <canvas 
          ref={canvasRef} 
          className="w-[300px] h-[300px] sm:w-[400px] sm:h-[400px]"
        />
      </div>
    </div>
  );
}
