/**
 * LUMI BOOTH — Lightweight Canvas Confetti Celebration
 * Zero-dependency celebratory burst for shoot completion & photo download.
 */

const COLORS = ['#D94E2A', '#5E8B82', '#D9B77E', '#E38B70', '#96B5AE', '#5E4E42'];

export function launchConfetti(durationMs = 2200) {
  let canvas = document.getElementById('confetti-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'confetti-canvas';
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const pieces = Array.from({ length: 84 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = 7 + Math.random() * 11;
    return {
      x: w * (0.25 + Math.random() * 0.5),
      y: h * 0.58 + (Math.random() - 0.5) * 60,
      vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
      vy: Math.sin(angle) * speed - Math.random() * 4,
      size: 6 + Math.random() * 6,
      aspect: 0.45 + Math.random() * 0.45,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    };
  });

  const start = performance.now();

  function frame(now) {
    const elapsed = now - start;
    const progress = elapsed / durationMs;
    ctx.clearRect(0, 0, w, h);

    if (progress >= 1) {
      ctx.clearRect(0, 0, w, h);
      return;
    }

    const alpha = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;

    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32;
      p.vx *= 0.99;
      p.rot += p.vrot;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
