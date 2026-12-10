/**
 * LUMI BOOTH — High-Resolution Photobooth Canvas Composer
 * Procedurally renders print-quality photo strips, grids, newspaper covers, and 35mm film rolls.
 */

import { FILTERS, FRAMES, LAYOUTS } from './data.js';

const imageCache = new Map();

/**
 * Load an image URL or DataURL into an HTMLImageElement with caching.
 */
export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src));
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!src.startsWith('data:')) {
        imageCache.set(src, img);
      }
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Draw an image with CSS `object-fit: cover` math inside (x, y, w, h)
 */
function drawImageCover(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Draw subtle four-point Y2K star
 */
function drawSparkle(ctx, cx, cy, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx + size * 0.16, cy - size * 0.16, cx + size, cy);
  ctx.quadraticCurveTo(cx + size * 0.16, cy + size * 0.16, cx, cy + size);
  ctx.quadraticCurveTo(cx - size * 0.16, cy + size * 0.16, cx - size, cy);
  ctx.quadraticCurveTo(cx - size * 0.16, cy - size * 0.16, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw cute coquette ribbon bow
 */
function drawRibbonBow(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left loop
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.bezierCurveTo(cx - size, cy - size * 0.75, cx - size * 1.15, cy + size * 0.55, cx, cy);
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.bezierCurveTo(cx + size, cy - size * 0.75, cx + size * 1.15, cy + size * 0.55, cx, cy);
  ctx.stroke();

  // Tails
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.08, cy + size * 0.06);
  ctx.quadraticCurveTo(cx - size * 0.45, cy + size * 0.75, cx - size * 0.62, cy + size * 1.02);
  ctx.moveTo(cx + size * 0.08, cy + size * 0.06);
  ctx.quadraticCurveTo(cx + size * 0.45, cy + size * 0.75, cx + size * 0.62, cy + size * 1.02);
  ctx.stroke();

  // Center knot
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Format current date in stylish photobooth format
 */
export function formatBoothDate(style = 'dot') {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const yy = String(yyyy).slice(-2);

  if (style === 'film') return `'${yy} ${mm} ${dd}`;
  if (style === 'news') {
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${months[now.getMonth()]} ${dd}, ${yyyy}`;
  }
  return `${dd}.${mm}.${yyyy}`;
}

/**
 * Compute layout geometry for a single photobooth print at target resolution scale.
 */
function computeMetrics(layout, frame, scale = 1) {
  const isFilm = frame.decoration === 'film-sprockets';
  const isNewspaper = frame.decoration === 'newspaper';

  let slotW = 540 * scale;
  let slotH = Math.round(slotW / layout.aspectSlot);

  if (layout.id === 'single-1') {
    slotW = 760 * scale;
    slotH = Math.round(slotW / (isNewspaper ? 1.08 : 1.15));
  } else if (layout.id === 'strip-2') {
    slotW = 640 * scale;
    slotH = Math.round(slotW / 1.28);
  } else if (layout.id === 'grid-4') {
    slotW = 460 * scale;
    slotH = Math.round(slotW / 1.25);
  } else if (layout.id === 'grid-6') {
    slotW = 420 * scale;
    slotH = Math.round(slotW / 1.25);
  }

  const sidePad = Math.round((isFilm ? 82 : isNewspaper ? 52 : 44) * scale);
  const topPad = Math.round((isNewspaper ? 190 : 48) * scale);
  const gap = Math.round((isFilm ? 28 : 24) * scale);
  const footerH = Math.round((isNewspaper ? 132 : 148) * scale);

  const width = sidePad * 2 + layout.cols * slotW + (layout.cols - 1) * gap;
  const height = topPad + layout.rows * slotH + (layout.rows - 1) * gap + footerH;

  const slots = [];
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      slots.push({
        x: sidePad + c * (slotW + gap),
        y: topPad + r * (slotH + gap),
        w: slotW,
        h: slotH,
        index: r * layout.cols + c
      });
    }
  }

  return { width, height, sidePad, topPad, gap, footerH, slotW, slotH, slots };
}

/**
 * Draw background pattern/texture for each designer frame
 */
function drawFrameBackground(ctx, frame, m, scale) {
  const { width, height } = m;

  if (frame.decoration === 'chrome') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#F4F4F5');
    grad.addColorStop(0.28, '#C8C8D0');
    grad.addColorStop(0.55, '#F8F8FA');
    grad.addColorStop(0.82, '#A1A1AA');
    grad.addColorStop(1, '#E4E4E7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle metallic sheen diagonal
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.14);
    ctx.lineTo(width, height * 0.04);
    ctx.lineTo(width, height * 0.13);
    ctx.lineTo(0, height * 0.23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.fillStyle = frame.bg;
  ctx.fillRect(0, 0, width, height);

  if (frame.decoration === 'gingham') {
    const cell = Math.round(32 * scale);
    ctx.save();
    ctx.fillStyle = 'rgba(244, 114, 182, 0.16)';
    for (let x = 0; x < width; x += cell * 2) {
      ctx.fillRect(x, 0, cell, height);
    }
    for (let y = 0; y < height; y += cell * 2) {
      ctx.fillRect(0, y, width, cell);
    }
    ctx.restore();
  }

  if (frame.decoration === 'newspaper') {
    // Subtle aged paper grain lines
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.04)';
    ctx.lineWidth = Math.max(1, scale);
    for (let y = 0; y < height; y += Math.round(18 * scale)) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Draw decorative overlays (sprockets, newspaper masthead, Y2K stars, coquette bows, captions)
 */
function drawFrameDecorations(ctx, frame, layout, m, options, scale) {
  const { width, height, sidePad, topPad, footerH, slots } = m;
  const caption = (options.caption || frame.defaultCaption || 'LUMI BOOTH').trim();
  const showDate = options.showDate !== false;

  // Newspaper Masthead Header
  if (frame.decoration === 'newspaper') {
    ctx.save();
    const inset = sidePad;
    const innerW = width - inset * 2;
    ctx.fillStyle = frame.textColor;
    ctx.strokeStyle = frame.textColor;

    // Top double rule
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(inset, 28 * scale);
    ctx.lineTo(width - inset, 28 * scale);
    ctx.stroke();

    // Masthead Title
    ctx.font = `900 ${Math.round(52 * scale)}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const masthead = caption.toUpperCase().slice(0, 22);
    ctx.fillText(masthead, width / 2, 76 * scale, innerW);

    // Sub-header strip with edition & date
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(inset, 114 * scale);
    ctx.lineTo(width - inset, 114 * scale);
    ctx.moveTo(inset, 146 * scale);
    ctx.lineTo(width - inset, 146 * scale);
    ctx.stroke();

    ctx.font = `700 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('VOL. 26 — SPECIAL EDITION', inset, 130 * scale);
    ctx.textAlign = 'right';
    ctx.fillText(showDate ? formatBoothDate('news') : 'LUMI PRESS', width - inset, 130 * scale);

    // Headline teaser
    ctx.font = `italic 700 ${Math.round(19 * scale)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('"Captured live — best moments of the season"', width / 2, 169 * scale, innerW);

    // Bottom editorial columns
    const footTop = height - footerH + 18 * scale;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(inset, footTop);
    ctx.lineTo(width - inset, footTop);
    ctx.stroke();

    ctx.font = `700 ${Math.round(15 * scale)}px Georgia, serif`;
    ctx.textAlign = 'left';
    ctx.fillText('EXCLUSIVE PHOTOSTRIP', inset, footTop + 28 * scale);
    ctx.font = `400 ${Math.round(12.5 * scale)}px Georgia, serif`;
    ctx.fillStyle = frame.mutedColor;
    ctx.fillText('Printed instantly at LUMI BOOTH · Youth Culture Archive', inset, footTop + 52 * scale);

    ctx.font = `700 ${Math.round(12 * scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = frame.textColor;
    ctx.textAlign = 'right';
    ctx.fillText(`NO. 0${layout.count}04`, width - inset, footTop + 28 * scale);

    // Tiny barcode bar bottom-right
    const bx = width - inset - 82 * scale;
    const by = footTop + 42 * scale;
    for (let i = 0; i < 18; i++) {
      const bw = (i % 3 === 0 ? 3.5 : 1.8) * scale;
      ctx.fillRect(bx + i * 4.5 * scale, by, bw, 22 * scale);
    }

    ctx.restore();
    return;
  }

  // 35mm Film Sprocket Holes & Frame Indices
  if (frame.decoration === 'film-sprockets') {
    ctx.save();
    const holeW = 24 * scale;
    const holeH = 34 * scale;
    const holeStep = 58 * scale;
    const leftX = 24 * scale;
    const rightX = width - 24 * scale - holeW;

    ctx.fillStyle = '#F5F0E6';
    for (let y = 34 * scale; y < height - 34 * scale; y += holeStep) {
      roundRectPath(ctx, leftX, y, holeW, holeH, 5 * scale);
      ctx.fill();
      roundRectPath(ctx, rightX, y, holeW, holeH, 5 * scale);
      ctx.fill();
    }

    // Amber frame numbers next to slots
    ctx.fillStyle = '#F59E0B';
    ctx.font = `700 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    slots.forEach((slot, idx) => {
      ctx.fillText(`▲ ${idx + 1}A`, width - 12 * scale, slot.y + slot.h * 0.5);
    });
    ctx.restore();
  }

  // Y2K Sparkles
  if (frame.decoration === 'y2k-stars') {
    drawSparkle(ctx, sidePad * 0.52, topPad * 0.58, 13 * scale, frame.textColor, 0.92);
    drawSparkle(ctx, width - sidePad * 0.55, height - footerH + 34 * scale, 18 * scale, frame.textColor, 0.95);
    drawSparkle(ctx, sidePad * 0.65, height - footerH + 86 * scale, 11 * scale, frame.mutedColor, 0.85);
    drawSparkle(ctx, width - sidePad * 0.5, topPad + 16 * scale, 10 * scale, frame.mutedColor, 0.85);
  }

  // Coquette Ribbon Bows
  if (frame.decoration === 'coquette') {
    drawRibbonBow(ctx, width * 0.18, height - footerH + 62 * scale, 18 * scale, frame.mutedColor);
    drawRibbonBow(ctx, width * 0.82, height - footerH + 62 * scale, 18 * scale, frame.mutedColor);
  }

  // Haru Pastel Soft Sparkles
  if (frame.decoration === 'haru-dots') {
    drawSparkle(ctx, sidePad + 12 * scale, height - footerH + 54 * scale, 10 * scale, frame.mutedColor, 0.65);
    drawSparkle(ctx, width - sidePad - 12 * scale, height - footerH + 78 * scale, 12 * scale, frame.mutedColor, 0.65);
  }

  // Warm Stickers
  if (frame.decoration === 'stickers-warm') {
    drawSparkle(ctx, sidePad + 18 * scale, height - footerH + 64 * scale, 14 * scale, '#D97706', 0.85);
    drawSparkle(ctx, width - sidePad - 18 * scale, height - footerH + 64 * scale, 14 * scale, '#D97706', 0.85);
  }

  // Chrome Cyber Borders
  if (frame.decoration === 'chrome') {
    ctx.save();
    ctx.strokeStyle = 'rgba(24,24,27,0.55)';
    ctx.lineWidth = 2 * scale;
    const inset = 14 * scale;
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    drawSparkle(ctx, width - 38 * scale, height - 38 * scale, 14 * scale, '#18181B', 0.8);
    ctx.restore();
  }

  // Footer Caption & Date Stamp
  const footerCenterY = height - footerH * 0.52;
  ctx.save();
  ctx.fillStyle = frame.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const titleFontSize = Math.round((layout.cols === 1 ? 30 : 34) * scale);
  const fontFamily =
    frame.decoration === 'film-sprockets' || frame.decoration === 'chrome'
      ? '"JetBrains Mono", monospace'
      : '"Be Vietnam Pro", "Plus Jakarta Sans", sans-serif';

  ctx.font = `800 ${titleFontSize}px ${fontFamily}`;
  ctx.fillText(caption, width / 2, footerCenterY - (showDate ? 12 * scale : 0), width - sidePad * 2);

  if (showDate) {
    ctx.fillStyle = frame.mutedColor;
    ctx.font = `600 ${Math.round(16 * scale)}px "JetBrains Mono", monospace`;
    const dateStr = frame.decoration === 'film-sprockets' ? formatBoothDate('film') : formatBoothDate('dot');
    ctx.fillText(dateStr, width / 2, footerCenterY + 24 * scale);
  }

  ctx.restore();
}

/**
 * Render one complete photobooth canvas (high-res or preview scale).
 * @param {object} params
 * @param {string[]} params.photos - array of image URLs / DataURLs
 * @param {string} params.layoutId
 * @param {string} params.frameId
 * @param {string} params.filterId
 * @param {string} params.caption
 * @param {boolean} params.showDate
 * @param {number} [params.scale=1]
 * @param {boolean} [params.doubleStrip=false]
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function composePhotoboothCanvas({
  photos = [],
  layoutId = 'strip-4',
  frameId = 'classic-white',
  filterId = 'natural',
  caption = '',
  showDate = true,
  scale = 1,
  doubleStrip = false
}) {
  const layout = LAYOUTS.find((l) => l.id === layoutId) || LAYOUTS[0];
  const frame = FRAMES.find((f) => f.id === frameId) || FRAMES[0];
  const filter = FILTERS.find((f) => f.id === filterId) || FILTERS[0];

  const m = computeMetrics(layout, frame, scale);
  const singleCanvas = document.createElement('canvas');
  singleCanvas.width = m.width;
  singleCanvas.height = m.height;
  const ctx = singleCanvas.getContext('2d');

  // 1. Frame background
  drawFrameBackground(ctx, frame, m, scale);

  // 2. Load images in parallel
  const loadedImgs = await Promise.all(
    m.slots.map((_, idx) => loadImage(photos[idx] || null).catch(() => null))
  );

  // 3. Draw each photo slot
  m.slots.forEach((slot, idx) => {
    const img = loadedImgs[idx];
    const radius = frame.slotRadius * scale;

    ctx.save();
    roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius);
    ctx.clip();

    if (img) {
      ctx.filter = filter.css && filter.css !== 'none' ? filter.css : 'none';
      drawImageCover(ctx, img, slot.x, slot.y, slot.w, slot.h);
      ctx.filter = 'none';

      // Optional subtle vignette for film/Y2K vibes
      if (filter.vignette > 0) {
        const vig = ctx.createRadialGradient(
          slot.x + slot.w / 2,
          slot.y + slot.h / 2,
          slot.w * 0.28,
          slot.x + slot.w / 2,
          slot.y + slot.h / 2,
          slot.w * 0.78
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${filter.vignette})`);
        ctx.fillStyle = vig;
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
      }

      // Film orange timestamp on bottom-right of last shot for Kodak/35mm
      if (frame.decoration === 'film-sprockets' && idx === m.slots.length - 1 && showDate) {
        ctx.font = `700 ${Math.round(18 * scale)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = 'rgba(255, 138, 36, 0.92)';
        ctx.shadowColor = 'rgba(255, 90, 0, 0.65)';
        ctx.shadowBlur = 6 * scale;
        ctx.textAlign = 'right';
        ctx.fillText(formatBoothDate('film'), slot.x + slot.w - 14 * scale, slot.y + slot.h - 14 * scale);
        ctx.shadowBlur = 0;
      }
    } else {
      // Clean empty slot placeholder
      ctx.fillStyle = frame.bg === '#141417' || frame.bg === '#1C1917' ? '#27272A' : '#F4F4F5';
      ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
      ctx.fillStyle = '#A1A1AA';
      ctx.font = `700 ${Math.round(28 * scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
    }

    ctx.restore();

    // Subtle crisp inner border on slot for newspaper/chrome/white
    if (frame.decoration === 'newspaper' || frame.decoration === 'chrome') {
      ctx.save();
      ctx.strokeStyle = 'rgba(24,24,27,0.22)';
      ctx.lineWidth = Math.max(1.5, 1.5 * scale);
      roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, radius);
      ctx.stroke();
      ctx.restore();
    }
  });

  // 4. Decorations, typography, date stamp
  drawFrameDecorations(ctx, frame, layout, m, { caption, showDate }, scale);

  // 5. Optional Double Strip Print (two side-by-side 1x4 strips — classic Korean 4x6 kiosk cut!)
  if (doubleStrip && layout.supportsDoublePrint) {
    const cutGap = Math.round(6 * scale);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = singleCanvas.width * 2 + cutGap;
    outCanvas.height = singleCanvas.height;
    const octx = outCanvas.getContext('2d');
    octx.fillStyle = '#E4E4E7';
    octx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    octx.drawImage(singleCanvas, 0, 0);
    octx.drawImage(singleCanvas, singleCanvas.width + cutGap, 0);

    // Subtle dashed cut line between the two strips
    octx.save();
    octx.strokeStyle = 'rgba(24,24,27,0.25)';
    octx.setLineDash([10 * scale, 10 * scale]);
    octx.lineWidth = Math.max(1, scale);
    octx.beginPath();
    octx.moveTo(singleCanvas.width + cutGap / 2, 0);
    octx.lineTo(singleCanvas.width + cutGap / 2, outCanvas.height);
    octx.stroke();
    octx.restore();

    return outCanvas;
  }

  return singleCanvas;
}

/**
 * Trigger instant PNG download from a composed canvas.
 */
export function downloadCanvasPNG(canvas, filename) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve();
    }, 'image/png');
  });
}
