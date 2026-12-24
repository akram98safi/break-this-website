import { useEffect, useRef } from 'react';
import { EMOJIS_PER_STORM, MAX_EMOJIS, STORM_EMOJIS } from '../constants/effects.js';

const createEmojiParticle = (width, height) => {
  const size = 26 + Math.random() * 20;
  const speed = 2.4 + Math.random() * 3.8;
  const angle = Math.random() * Math.PI * 2;
  return {
    glyph: STORM_EMOJIS[Math.floor(Math.random() * STORM_EMOJIS.length)],
    x: size + Math.random() * Math.max(20, width - size * 2),
    y: size + Math.random() * Math.max(20, height - size * 2),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size,
    rotation: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.08,
  };
};

export default function EmojiStormCanvas({ emojiCount, burstSignal, reduceMotion }) {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const lastBurstRef = useRef(0);

  // Sync particle pool count when server state changes (e.g., page load or Nuke reset)
  useEffect(() => {
    const targetCount = Math.min(MAX_EMOJIS, Math.max(0, emojiCount || 0));
    const width = window.innerWidth || 1024;
    const height = window.innerHeight || 768;

    if (targetCount === 0) {
      particlesRef.current = [];
      return;
    }

    if (particlesRef.current.length < targetCount) {
      const toAdd = targetCount - particlesRef.current.length;
      for (let i = 0; i < toAdd; i += 1) {
        particlesRef.current.push(createEmojiParticle(width, height));
      }
    } else if (particlesRef.current.length > targetCount) {
      particlesRef.current.length = targetCount;
    }
  }, [emojiCount]);

  // Spawn an energetic fresh burst of 20 emojis on every emoji_storm event (strictly capped at 120)
  useEffect(() => {
    if (burstSignal <= lastBurstRef.current) return;
    lastBurstRef.current = burstSignal;

    const width = window.innerWidth || 1024;
    const height = window.innerHeight || 768;
    const freshBurst = Array.from({ length: EMOJIS_PER_STORM }, () => createEmojiParticle(width, height));
    const combined = [...particlesRef.current, ...freshBurst];

    if (combined.length > MAX_EMOJIS) {
      particlesRef.current = combined.slice(combined.length - MAX_EMOJIS);
    } else {
      particlesRef.current = combined;
    }
  }, [burstSignal]);

  // Main physics + render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    if (reduceMotion) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = null;

    const tick = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      const list = particlesRef.current;
      if (list.length > 0) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < list.length; i += 1) {
          const p = list[i];
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.vRot;

          const r = p.size * 0.5;
          if (p.x - r <= 0) {
            p.x = r;
            p.vx = Math.abs(p.vx);
          } else if (p.x + r >= width) {
            p.x = width - r;
            p.vx = -Math.abs(p.vx);
          }

          if (p.y - r <= 0) {
            p.y = r;
            p.vy = Math.abs(p.vy);
          } else if (p.y + r >= height) {
            p.y = height - r;
            p.vy = -Math.abs(p.vy);
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.font = `${p.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
          ctx.fillText(p.glyph, 0, 0);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none"
    />
  );
}
