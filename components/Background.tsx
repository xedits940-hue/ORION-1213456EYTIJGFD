import React, { useEffect, useRef } from 'react';

interface BackgroundProps {
    onClickRipple?: () => void;
    enabled?: boolean;
}

const Background: React.FC<BackgroundProps> = ({ onClickRipple, enabled = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const ripplesRef = useRef<{x: number, y: number, age: number}[]>([]);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
        mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const handleClick = (e: MouseEvent) => {
        if (!enabled) return;
        ripplesRef.current.push({ x: e.clientX, y: e.clientY, age: 0 });
        onClickRipple?.();
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('click', handleClick);
    return () => {
        window.removeEventListener('mousemove', handleMove);
        window.removeEventListener('click', handleClick);
    };
  }, [onClickRipple, enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    // Configuration
    const STAR_COUNT = 300; // More stars, but smaller
    
    interface Star {
      baseX: number;
      baseY: number;
      x: number;
      y: number;
      z: number; // Depth
      size: number;
      brightness: number;
    }

    const stars: Star[] = [];

    const initStars = () => {
      stars.length = 0;
      for (let i = 0; i < STAR_COUNT; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        stars.push({
          baseX: x,
          baseY: y,
          x: x,
          y: y,
          z: Math.random() * 0.8 + 0.2,
          size: Math.random() * 0.8, // Micro stars (0 to 0.8px)
          brightness: Math.random() * 0.8 + 0.2,
        });
      }
    };

      const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      initStars();
    };

    window.addEventListener('resize', resize);
    resize();

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      // Process Ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const ripple = ripplesRef.current[i];
        ripple.age += 1;
        if (ripple.age > 100) {
            ripplesRef.current.splice(i, 1);
            continue;
        }
      }

      stars.forEach(star => {
        let tx = star.baseX;
        let ty = star.baseY;

        // Mouse Repulsion - Smoother
        const dx = mx - star.x;
        const dy = my - star.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
            const force = (150 - dist) / 150;
            const angle = Math.atan2(dy, dx);
            const push = force * 20 * star.z;
            tx -= Math.cos(angle) * push;
            ty -= Math.sin(angle) * push;
        }

        // Ripple Displacement
        ripplesRef.current.forEach(ripple => {
            const rdx = ripple.x - star.x;
            const rdy = ripple.y - star.y;
            const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
            const radius = ripple.age * 8;
            const ringWidth = 40; 
            
            if (Math.abs(rDist - radius) < ringWidth) {
                 const force = (1 - Math.abs(rDist - radius) / ringWidth) * (1 - ripple.age/100);
                 const angle = Math.atan2(rdy, rdx);
                 tx -= Math.cos(angle) * force * 40; 
                 ty -= Math.sin(angle) * force * 40;
            }
        });

        // Smooth drift back to base
        star.x += (tx - star.x) * 0.05; // Slower return
        star.y += (ty - star.y) * 0.05;

        // Draw
        // Twinkle effect
        const twinkle = Math.sin(Date.now() * 0.003 + star.x) * 0.3 + 0.7;
        const alpha = star.brightness * twinkle * 0.8; 
        
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        const s = star.size * star.z;
        ctx.arc(star.x, star.y, s, 0, Math.PI * 2);
        ctx.fill();
      });

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas 
      ref={canvasRef} 
      className="fixed inset-0 z-0 pointer-events-auto cursor-default opacity-60" 
    />
  );
};

export default Background;