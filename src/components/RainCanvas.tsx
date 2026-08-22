import { useEffect, useRef } from 'react';
import { RAINFALL_PARTICLES } from '../lib/simulation';
import type { RainfallLevel } from '../lib/types';

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  width: number;
}

interface Splash {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

interface Props {
  rainfall: RainfallLevel;
  active: boolean; // storm currently running
  width: number;
  height: number;
}

// Rainfall is rendered on a raw <canvas> (not SVG) purely for performance —
// hundreds of moving particles are much cheaper here than as DOM nodes.
// Monsoon look: wind-slanted streaks, heavier stroke at higher intensity,
// and small impact splashes where drops hit the ground.
export default function RainCanvas({ rainfall, active, width, height }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dropsRef = useRef<Drop[]>([]);
  const splashesRef = useRef<Splash[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const count = RAINFALL_PARTICLES[rainfall];
    const widthMult = rainfall === 'extreme' ? 1.6 : rainfall === 'heavy' ? 1.2 : 1;
    const drops: Drop[] = [];
    for (let i = 0; i < count; i++) {
      drops.push({
        x: Math.random() * (width + 200) - 100,
        y: Math.random() * height,
        len: 10 + Math.random() * 16,
        speed: 7 + Math.random() * 8,
        opacity: 0.18 + Math.random() * 0.4,
        width: widthMult * (0.8 + Math.random() * 0.6),
      });
    }
    dropsRef.current = drops;
    splashesRef.current = [];
  }, [rainfall, width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const speedMult = rainfall === 'extreme' ? 1.9 : rainfall === 'heavy' ? 1.4 : 0.9;
    const windSlant = rainfall === 'extreme' ? 0.32 : rainfall === 'heavy' ? 0.22 : 0.12;
    const splashChance = rainfall === 'extreme' ? 0.35 : rainfall === 'heavy' ? 0.18 : 0.08;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // faint blue monsoon haze wash
      if (active) {
        ctx.fillStyle = 'rgba(26, 86, 136, 0.05)';
        ctx.fillRect(0, 0, width, height);
      }

      if (active) {
        ctx.strokeStyle = 'rgba(158, 214, 232, 0.6)';
        for (const d of dropsRef.current) {
          ctx.globalAlpha = d.opacity;
          ctx.lineWidth = d.width;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * windSlant, d.y + d.len);
          ctx.stroke();
          d.y += d.speed * speedMult;
          d.x -= d.speed * speedMult * windSlant * 0.3;
          if (d.y > height) {
            if (Math.random() < splashChance) {
              splashesRef.current.push({ x: d.x, y: height - 2, age: 0, maxAge: 14 + Math.random() * 8 });
            }
            d.y = -10;
            d.x = Math.random() * (width + 200) - 100;
          }
        }
        ctx.globalAlpha = 1;

        // ground splashes
        ctx.strokeStyle = 'rgba(180, 224, 236, 0.55)';
        ctx.lineWidth = 1;
        splashesRef.current.forEach((s) => {
          const p = s.age / s.maxAge;
          const r = 2 + p * 5;
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y, r, r * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();
          s.age += 1;
        });
        ctx.globalAlpha = 1;
        splashesRef.current = splashesRef.current.filter((s) => s.age < s.maxAge);
      }
      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, rainfall, width, height]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
