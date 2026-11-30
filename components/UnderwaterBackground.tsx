import React, { useEffect, useRef } from 'react';

interface UnderwaterBackgroundProps {
  enabled?: boolean;
}

export default function UnderwaterBackground({ enabled = true }: UnderwaterBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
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

    // Fish objects
    const fishes = Array.from({ length: 15 }).map(() => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * (window.innerHeight * 0.7) + window.innerHeight * 0.1,
      speed: Math.random() * 0.5 + 0.2,
      size: Math.random() * 3 + 2,
      offset: Math.random() * Math.PI * 2,
      color: `hsla(${Math.random() * 40 + 180}, 80%, 60%, 0.6)`, // Cyan/blue fishes
      direction: Math.random() > 0.5 ? 1 : -1
    }));

    // Bubbles
    const bubbles = Array.from({ length: 30 }).map(() => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      speed: Math.random() * 1 + 0.5,
      size: Math.random() * 4 + 1,
      wobble: Math.random() * Math.PI * 2
    }));

    // Plants
    const plants = Array.from({ length: 8 }).map((_, i) => ({
      x: (window.innerWidth / 8) * i + Math.random() * 50,
      height: Math.random() * 200 + 100,
      segments: Math.floor(Math.random() * 5) + 5,
      swayOffset: Math.random() * Math.PI * 2
    }));

    const draw = () => {
      time += 0.01;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;

      // Deep water background
      const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, '#001a33'); // Dark blue at top
      bgGradient.addColorStop(1, '#000a14'); // Very dark at bottom
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, width, height);

      // Light rays
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i++) {
        const rayX = width * 0.2 * i + Math.sin(time * 0.5 + i) * 100;
        const rayGradient = ctx.createLinearGradient(rayX, 0, rayX + 200, height);
        rayGradient.addColorStop(0, 'rgba(100, 200, 255, 0.1)');
        rayGradient.addColorStop(1, 'rgba(100, 200, 255, 0)');
        ctx.fillStyle = rayGradient;
        ctx.beginPath();
        ctx.moveTo(rayX - 100, 0);
        ctx.lineTo(rayX + 100, 0);
        ctx.lineTo(rayX + 300, height);
        ctx.lineTo(rayX - 100, height);
        ctx.fill();
      }
      ctx.restore();

      // Draw plants
      plants.forEach(plant => {
        ctx.beginPath();
        ctx.moveTo(plant.x, height);
        let currentX = plant.x;
        let currentY = height;
        const segmentHeight = plant.height / plant.segments;

        for (let i = 0; i < plant.segments; i++) {
          const sway = Math.sin(time + plant.swayOffset + i * 0.5) * 10;
          currentX += sway;
          currentY -= segmentHeight;
          ctx.lineTo(currentX, currentY);
        }
        ctx.strokeStyle = 'rgba(20, 100, 50, 0.4)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      });

      // Draw bubbles
      bubbles.forEach(bubble => {
        bubble.y -= bubble.speed;
        bubble.wobble += 0.05;
        const x = bubble.x + Math.sin(bubble.wobble) * 10;

        if (bubble.y < -10) {
          bubble.y = height + 10;
          bubble.x = Math.random() * width;
        }

        ctx.beginPath();
        ctx.arc(x, bubble.y, bubble.size, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
      });

      // Draw fishes
      fishes.forEach(fish => {
        fish.x += fish.speed * fish.direction;
        const y = fish.y + Math.sin(time * 2 + fish.offset) * 10;

        if (fish.x > width + 50 && fish.direction === 1) {
          fish.x = -50;
          fish.y = Math.random() * (height * 0.7) + height * 0.1;
        } else if (fish.x < -50 && fish.direction === -1) {
          fish.x = width + 50;
          fish.y = Math.random() * (height * 0.7) + height * 0.1;
        }

        ctx.save();
        ctx.translate(fish.x, y);
        if (fish.direction === -1) {
          ctx.scale(-1, 1);
        }

        ctx.fillStyle = fish.color;
        ctx.beginPath();
        // Fish body
        ctx.ellipse(0, 0, fish.size * 3, fish.size * 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Fish tail
        ctx.beginPath();
        ctx.moveTo(-fish.size * 2, 0);
        ctx.lineTo(-fish.size * 4, -fish.size * 1.5);
        ctx.lineTo(-fish.size * 4, fish.size * 1.5);
        ctx.fill();

        ctx.restore();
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
      className="absolute inset-0 z-0 pointer-events-none opacity-80"
    />
  );
}
