// src/components/ui/LushWave.jsx
import React, { useEffect, useRef } from 'react';

/**
 * LushWave Component
 * Single Liquid Water Wave Engine:
 * Generates ONE continuous, organic undulating liquid water wave line in real-time.
 * - Morphing Sine Physics: Wave crests actively swell, roll, and crest like real liquid water.
 * - Scroll Responsive: Scrolling dynamically accelerates and rolls the wave across the screen.
 * - Always Fluid: Gently ripples like a serene ocean even when stationary or on short pages.
 * - Edge-to-Edge: Calculated from pixel 0 to window width — zero cuts, gaps, or straight lines.
 * - Exactly ONE clean, elegant champagne gold liquid line.
 */
export const LushWave = ({
  color = 'rgba(212, 175, 55, 0.85)', // Crisp champagne metallic gold
  height = 'h-7 sm:h-9',
  className = '',
  speed = 0.007, // Scroll sensitivity
}) => {
  const containerRef = useRef(null);
  const pathRef = useRef(null);

  useEffect(() => {
    let rafId;
    let autoTime = 0;
    let targetScroll = window.scrollY;
    let currentScroll = window.scrollY;

    const onScroll = () => {
      targetScroll = window.scrollY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    // Smooth Bézier curve generator through wave points
    const getSmoothPath = (points) => {
      if (points.length < 2) return '';
      let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const midX = ((p0.x + p1.x) / 2).toFixed(1);
        const midY = ((p0.y + p1.y) / 2).toFixed(1);
        d += ` Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} ${midX} ${midY}`;
      }
      const last = points[points.length - 1];
      d += ` T ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
      return d;
    };

    const render = () => {
      // Smooth scroll inertia
      currentScroll += (targetScroll - currentScroll) * 0.14;
      // Ambient fluid time (peaceful liquid undulation)
      autoTime += 0.024;

      const W = containerRef.current?.clientWidth || window.innerWidth || 1200;
      const H = containerRef.current?.clientHeight || 32;
      const centerY = H / 2;

      // Phase is driven by BOTH ambient liquid drift and page scroll
      const phase = autoTime + currentScroll * speed;

      const numPoints = Math.max(Math.round(W / 45), 20);
      const step = W / (numPoints - 1);

      const points = [];

      for (let i = 0; i < numPoints; i++) {
        const x = i * step;

        // Harmonic superposition for organic liquid water wave crests
        const y =
          centerY +
          Math.sin(x * 0.0055 + phase) * 6.5 +
          Math.sin(x * 0.012 + phase * 1.5) * 3.2;

        points.push({ x, y });
      }

      if (pathRef.current) {
        pathRef.current.setAttribute('d', getSmoothPath(points));
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden leading-none pointer-events-none relative select-none ${height} ${className}`}
      aria-hidden="true"
    >
      <svg
        className="w-full h-full block"
        style={{ overflow: 'visible' }}
        fill="none"
      >
        {/* Exactly One Single Fluid Liquid Wave Line */}
        <path
          ref={pathRef}
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </div>
  );
};

export default LushWave;
