/**
 * LUMI BOOTH — Main Application Controller
 * Explore -> Setup -> Shoot (Camera permission first) -> Result & Celebration UI
 */

import { DEMO_IMAGES, FILTERS, FRAMES, LAYOUTS, PHOTOBOOTH_STYLES } from './data.js';
import { composePhotoboothCanvas, downloadCanvasPNG } from './composer.js';
import { CameraController, readUploadedImage } from './camera.js';
import { soundFX } from './audio.js';
import { launchConfetti } from './confetti.js';

const state = {
  view: 'explore', // explore | setup | shoot | result
  layoutId: 'strip-4',
  frameId: 'haru-sky',
  frameCategory: 'all',
  filterId: 'haru',
  caption: 'haru memory',
  showDate: true,
  doubleStrip: false,
  captureMode: 'camera', // camera (default) | upload | demo
  timerSeconds: 3,
  isMirrored: true,
  soundEnabled: true,
  photos: [],
  isShooting: false,
  retakeIndex: null,
  demoCursor: 0
};

const els = {};
let camera = null;
let toastTimer = null;

function getLayout() {
  return LAYOUTS.find((l) => l.id === state.layoutId) || LAYOUTS[0];
}

function getFrame() {
  return FRAMES.find((f) => f.id === state.frameId) || FRAMES[0];
}

function getFilter() {
  return FILTERS.find((f) => f.id === state.filterId) || FILTERS[0];
}

function ensurePhotoArraySize() {
  const target = getLayout().count;
  const next = new Array(target).fill(null);
  for (let i = 0; i < Math.min(state.photos.length, target); i++) {
    next[i] = state.photos[i];
  }
  state.photos = next;
}

function filledCount() {
  return state.photos.filter(Boolean).length;
}

function showToast(msg, { type = 'info', subtitle = '', duration = 2800 } = {}) {
  const container = els.toastContainer;
  if (!container) return;

  // Keep stack tidy (max 3 simultaneous toasts)
  while (container.children.length >= 3) {
    container.firstElementChild.remove();
  }

  const icons = {
    success: '✓',
    celebrate: '★',
    warning: '!',
    info: '•'
  };

  const item = document.createElement('div');
  item.className = `toast-item is-${type}`;
  item.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${icons[type] || '•'}</span>
    <span class="toast-body">
      <span class="toast-title"></span>
      ${subtitle ? '<span class="toast-sub"></span>' : ''}
    </span>
  `;
  item.querySelector('.toast-title').textContent = msg;
  if (subtitle) {
    item.querySelector('.toast-sub').textContent = subtitle;
  }

  let closed = false;
  const dismiss = () => {
    if (closed) return;
    closed = true;
    item.classList.add('is-leaving');
    setTimeout(() => item.remove(), 250);
  };

  item.addEventListener('click', dismiss);
  container.appendChild(item);
  setTimeout(dismiss, duration);
}

/* ==========================================================================
   Navigation & View Switching
   ========================================================================== */

async function switchView(nextView, { celebrate = false } = {}) {
  if (nextView === 'result' && filledCount() === 0) {
    showToast('Chụp ít nhất 1 ảnh trước nhé!', { type: 'warning' });
    return;
  }

  if (state.view === 'shoot' && nextView !== 'shoot') {
    state.isShooting = false;
    camera.stop();
  }

  state.view = nextView;

  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('is-active', sec.id === `view-${nextView}`);
  });

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === nextView);
  });

  updateResultTabState();
  syncMobileStickyFooter();
  // Collapse expanded mobile previews cleanly when switching views
  setPreviewExpanded(els.setupPreviewCard, els.setupPreviewExpand, false);
  setPreviewExpanded(els.resultStageCard, els.resultPreviewExpand, false);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (nextView === 'setup') {
    renderSetupPreview();
  } else if (nextView === 'shoot') {
    ensurePhotoArraySize();
    renderBoothSlots();
    updateBoothHUD();
    await syncCaptureModeUI();
  } else if (nextView === 'result') {
    syncResultControls();
    await renderResultCanvas();
    if (celebrate) {
      launchConfetti(2000);
      showToast('Chụp xong rồi! Bộ ảnh đã lên khung', {
        type: 'celebrate',
        subtitle: 'Đổi màu hoặc bấm Tải ảnh PNG ngay nhé',
        duration: 3600
      });
    }
  }
}

function setPreviewExpanded(cardEl, btnEl, expanded) {
  if (!cardEl || !btnEl) return;
  cardEl.classList.toggle('is-expanded', expanded);
  btnEl.textContent = expanded ? 'Thu gọn' : 'Phóng to';
  btnEl.setAttribute('aria-expanded', String(expanded));
}

function syncMobileStickyFooter() {
  if (!els.mobileStickyFooter) return;
  const v = state.view;

  if (v === 'explore') {
    els.mobileStickyFooter.classList.add('is-hidden');
    return;
  }

  els.mobileStickyFooter.classList.remove('is-hidden');
  els.mobileFooterPrimary.disabled = false;

  if (v === 'setup') {
    els.mobileFooterSecondary.textContent = '← Quay lại';
    els.mobileFooterPrimary.textContent = 'Mở máy ảnh & chụp →';
  } else if (v === 'shoot') {
    els.mobileFooterSecondary.textContent = '← Đổi khung';
    els.mobileFooterPrimary.textContent = 'Xem ảnh →';
    els.mobileFooterPrimary.disabled = filledCount() === 0;
  } else if (v === 'result') {
    els.mobileFooterSecondary.textContent = 'Chụp mới';
    els.mobileFooterPrimary.textContent = '↓ Tải ảnh PNG';
  }
}

function updateResultTabState() {
  const ready = filledCount() > 0;
  els.navResult.disabled = !ready;
  if (state.view === 'shoot' && els.mobileFooterPrimary) {
    els.mobileFooterPrimary.disabled = !ready;
  }
}

/* ==========================================================================
   VIEW 1: Hero Strips & 6 Clean Style Cards (No Tips)
   ========================================================================== */

async function renderHeroShowcases() {
  const configs = [
    {
      target: els.heroStripLeft,
      layoutId: 'strip-4',
      frameId: 'film-35mm',
      filterId: 'kodak',
      caption: 'KODAK 400TX',
      photos: [DEMO_IMAGES[3], DEMO_IMAGES[5], DEMO_IMAGES[0], DEMO_IMAGES[2]]
    },
    {
      target: els.heroStripMain,
      layoutId: 'strip-4',
      frameId: 'haru-sky',
      filterId: 'haru',
      caption: 'haru memory',
      photos: [DEMO_IMAGES[0], DEMO_IMAGES[1], DEMO_IMAGES[4], DEMO_IMAGES[3]]
    },
    {
      target: els.heroStripRight,
      layoutId: 'single-1',
      frameId: 'newspaper',
      filterId: 'bw-studio',
      caption: 'THE DAILY YOUTH',
      photos: [DEMO_IMAGES[2]]
    }
  ];

  for (const cfg of configs) {
    const c = await composePhotoboothCanvas({
      photos: cfg.photos,
      layoutId: cfg.layoutId,
      frameId: cfg.frameId,
      filterId: cfg.filterId,
      caption: cfg.caption,
      showDate: true,
      scale: 0.48
    });
    cfg.target.innerHTML = '';
    cfg.target.appendChild(c);
  }
}

async function renderStylesShowcase() {
  els.stylesGrid.innerHTML = '';

  for (const style of PHOTOBOOTH_STYLES) {
    const card = document.createElement('article');
    card.className = 'style-card';

    card.innerHTML = `
      <div class="style-visual" style="background: ${style.accentBg};">
        <span class="style-korean-tag">${style.koreanName}</span>
        <div class="style-canvas-slot" id="style-canvas-${style.id}"></div>
      </div>
      <div class="style-body">
        <p class="style-vibe">${style.vibe}</p>
        <h3 class="style-title">${style.name}</h3>
        <p class="style-desc">${style.description}</p>
        <div class="style-card-foot">
          <button type="button" class="btn-secondary btn-full apply-style-btn" data-style-id="${style.id}">
            Chọn kiểu này
          </button>
        </div>
      </div>
    `;

    els.stylesGrid.appendChild(card);

    const frameObj = FRAMES.find((f) => f.id === style.recommendedFrame) || FRAMES[0];
    const photos = style.previewPhotos.map((idx) => DEMO_IMAGES[idx % DEMO_IMAGES.length]);
    composePhotoboothCanvas({
      photos,
      layoutId: style.recommendedLayout,
      frameId: style.recommendedFrame,
      filterId: style.recommendedFilter,
      caption: frameObj.defaultCaption,
      showDate: true,
      scale: 0.36
    }).then((miniCanvas) => {
      const slot = card.querySelector(`#style-canvas-${style.id}`);
      if (slot) slot.appendChild(miniCanvas);
    });
  }

  els.stylesGrid.querySelectorAll('.apply-style-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const style = PHOTOBOOTH_STYLES.find((s) => s.id === btn.dataset.styleId);
      if (!style) return;
      applyStylePreset(style);
      switchView('setup');
      showToast(`Đã chọn kiểu ${style.name}`, { type: 'info', duration: 2200 });
    });
  });
}

function applyStylePreset(style) {
  state.layoutId = style.recommendedLayout;
  state.frameId = style.recommendedFrame;
  state.filterId = style.recommendedFilter;
  const frame = getFrame();
  state.caption = frame.defaultCaption;
  state.frameCategory = 'all';
  ensurePhotoArraySize();
  renderSetupControls();
}

/* ==========================================================================
   VIEW 2: Setup Controls & Live Preview
   ========================================================================== */

function renderLayoutOptions() {
  const layout = getLayout();
  els.selectedLayoutBadge.textContent = `${layout.count} ẢNH · ${layout.shortName.toUpperCase()}`;

  els.layoutOptions.innerHTML = LAYOUTS.map((item) => {
    const cells = Array.from({ length: item.count })
      .map(() => '<span></span>')
      .join('');
    const gridStyle = `grid-template-columns: repeat(${item.cols}, 1fr); grid-template-rows: repeat(${item.rows}, 1fr);`;

    return `
      <button
        type="button"
        class="layout-option ${item.id === state.layoutId ? 'is-selected' : ''}"
        data-layout-id="${item.id}"
        role="radio"
        aria-checked="${item.id === state.layoutId}"
      >
        <div class="layout-diagram" style="${gridStyle}" aria-hidden="true">${cells}</div>
        <div class="layout-info">
          <span class="layout-name">${item.name}</span>
          <span class="layout-badge">${item.badge}</span>
        </div>
      </button>
    `;
  }).join('');

  els.layoutOptions.querySelectorAll('.layout-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.layoutId = btn.dataset.layoutId;
      ensurePhotoArraySize();
      renderLayoutOptions();
      renderSetupPreview();
    });
  });
}

function renderFrameOptions() {
  const filtered =
    state.frameCategory === 'all'
      ? FRAMES
      : FRAMES.filter((f) => f.category === state.frameCategory);

  els.frameOptions.innerHTML = filtered
    .map((f) => {
      const selected = f.id === state.frameId;
      return `
        <button
          type="button"
          class="frame-option ${selected ? 'is-selected' : ''}"
          data-frame-id="${f.id}"
          role="radio"
          aria-checked="${selected}"
        >
          <div class="frame-swatch" style="background: ${f.swatch}; border-color: ${f.swatchBorder};">
            <span class="frame-swatch-tag">${f.styleTag}</span>
          </div>
          <span class="frame-name">${f.name}</span>
        </button>
      `;
    })
    .join('');

  els.frameOptions.querySelectorAll('.frame-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prevFrame = getFrame();
      state.frameId = btn.dataset.frameId;
      const nextFrame = getFrame();
      if (!state.caption || state.caption === prevFrame.defaultCaption) {
        state.caption = nextFrame.defaultCaption;
        els.setupCaptionInput.value = state.caption;
      }
      renderFrameOptions();
      renderSetupPreview();
    });
  });
}

function renderFilterChips(containerEl, onChange) {
  containerEl.innerHTML = FILTERS.map(
    (flt) => `
      <button
        type="button"
        class="filter-chip ${flt.id === state.filterId ? 'is-active' : ''}"
        data-filter-id="${flt.id}"
      >
        ${flt.short}
      </button>
    `
  ).join('');

  containerEl.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterId = btn.dataset.filterId;
      onChange();
    });
  });
}

function renderSetupControls() {
  renderLayoutOptions();

  els.frameCategoryPills.querySelectorAll('.pill').forEach((pill) => {
    pill.classList.toggle('is-active', pill.dataset.cat === state.frameCategory);
  });

  renderFrameOptions();
  renderFilterChips(els.setupFilterOptions, () => {
    renderSetupControls();
    renderSetupPreview();
  });

  els.setupCaptionInput.value = state.caption;
  els.setupDateToggle.checked = state.showDate;
}

async function renderSetupPreview() {
  const layout = getLayout();
  const frame = getFrame();
  els.setupPreviewMeta.textContent = `${layout.shortName} · ${frame.name}`;

  const samplePhotos = Array.from({ length: layout.count }, (_, idx) => {
    return state.photos[idx] || DEMO_IMAGES[idx % DEMO_IMAGES.length];
  });

  const composed = await composePhotoboothCanvas({
    photos: samplePhotos,
    layoutId: state.layoutId,
    frameId: state.frameId,
    filterId: state.filterId,
    caption: state.caption,
    showDate: state.showDate,
    scale: 0.65
  });

  const target = els.setupPreviewCanvas;
  target.width = composed.width;
  target.height = composed.height;
  target.getContext('2d').drawImage(composed, 0, 0);
  target.classList.remove('is-refreshing');
  void target.offsetWidth;
  target.classList.add('is-refreshing');
}

/* ==========================================================================
   VIEW 3: Live Shooting Booth (Requests Real Camera Permission)
   ========================================================================== */

async function syncCaptureModeUI() {
  document.querySelectorAll('.mode-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.mode === state.captureMode);
  });

  els.cameraRequesting.classList.add('is-hidden');
  els.cameraFallback.classList.add('is-hidden');
  els.uploadOverlay.classList.add('is-hidden');
  els.cameraVideo.classList.add('is-hidden');
  els.demoPreviewImg.classList.add('is-hidden');

  const layout = getLayout();
  els.uploadHintText.textContent = `Chọn tối đa ${layout.count} ảnh để ghép vào khung`;

  applyLiveViewfinderFilter();

  if (state.captureMode === 'camera') {
    els.cameraVideo.classList.remove('is-hidden');
    els.cameraVideo.classList.toggle('is-mirrored', state.isMirrored);
    els.cameraRequesting.classList.remove('is-hidden');

    try {
      await camera.start();
      els.cameraRequesting.classList.add('is-hidden');
      showToast('Đã mở máy ảnh', { type: 'success', duration: 2000 });
    } catch (err) {
      els.cameraRequesting.classList.add('is-hidden');
      if (err.code === 'denied') {
        els.cameraErrorTitle.textContent = 'Bạn chưa cấp quyền máy ảnh';
        els.cameraErrorDesc.textContent =
          'Bấm biểu tượng máy ảnh trên thanh địa chỉ trình duyệt để bật lại quyền, rồi thử lại.';
      } else if (err.code === 'not_found') {
        els.cameraErrorTitle.textContent = 'Không tìm thấy máy ảnh';
        els.cameraErrorDesc.textContent =
          'Thiết bị hiện không có camera khả dụng. Bạn có thể tải ảnh sẵn có từ máy.';
      } else if (err.code === 'busy') {
        els.cameraErrorTitle.textContent = 'Máy ảnh đang được ứng dụng khác dùng';
        els.cameraErrorDesc.textContent =
          'Hãy tắt ứng dụng đang dùng camera rồi bấm mở lại.';
      } else {
        els.cameraErrorTitle.textContent = 'Cần quyền truy cập máy ảnh';
        els.cameraErrorDesc.textContent =
          'Bấm nút bên dưới để cho phép trình duyệt mở máy ảnh.';
      }
      els.cameraFallback.classList.remove('is-hidden');
    }
  } else if (state.captureMode === 'demo') {
    camera.stop();
    els.demoPreviewImg.classList.remove('is-hidden');
    updateDemoPreviewImage();
  } else if (state.captureMode === 'upload') {
    camera.stop();
    els.uploadOverlay.classList.remove('is-hidden');
  }

  renderShootFilters();
  updateBoothHUD();
}

function updateDemoPreviewImage() {
  const nextSlot = getNextEmptySlotIndex();
  const poseIdx = (nextSlot !== -1 ? nextSlot : state.demoCursor) % DEMO_IMAGES.length;
  els.demoPreviewImg.src = DEMO_IMAGES[poseIdx];
}

function applyLiveViewfinderFilter() {
  const flt = getFilter();
  const cssFilter = flt.css === 'none' ? '' : flt.css;
  els.cameraVideo.style.filter = cssFilter;
  els.demoPreviewImg.style.filter = cssFilter;
  els.hudFilterName.textContent = flt.short;
}

function renderShootFilters() {
  renderFilterChips(els.shootFilterOptions, () => {
    applyLiveViewfinderFilter();
    renderShootFilters();
  });
}

function getNextEmptySlotIndex() {
  if (state.retakeIndex !== null) return state.retakeIndex;
  return state.photos.findIndex((p) => !p);
}

function updateBoothHUD() {
  const layout = getLayout();
  const count = filledCount();
  const remaining = layout.count - count;

  els.hudShotCounter.textContent =
    state.retakeIndex !== null
      ? `Chụp lại #${state.retakeIndex + 1}`
      : `${count} / ${layout.count}`;

  if (state.retakeIndex !== null) {
    els.shutterBtnLabel.textContent = `Chụp lại #${state.retakeIndex + 1}`;
  } else if (remaining > 0) {
    els.shutterBtnLabel.textContent = `Chụp ${remaining} tấm`;
  } else {
    els.shutterBtnLabel.textContent = `Chụp lại (${layout.count} tấm)`;
  }

  els.sidebarSlotsTitle.textContent = `Đã chụp ${count} / ${layout.count}`;
  els.finishShootBtn.disabled = count === 0;
  updateResultTabState();
}

function renderBoothSlots() {
  const layout = getLayout();
  const nextIdx = getNextEmptySlotIndex();
  const flt = getFilter();

  els.capturedSlotsList.innerHTML = state.photos
    .map((photo, idx) => {
      const isFilled = Boolean(photo);
      const isNext = idx === nextIdx;
      return `
        <div class="slot-tile ${isFilled ? 'is-filled' : ''} ${isNext ? 'is-next' : ''}">
          ${
            isFilled
              ? `<img src="${photo}" alt="Ảnh ${idx + 1}" style="filter:${flt.css}" />
                 <button type="button" class="slot-retake-btn" data-retake-idx="${idx}">Chụp lại</button>`
              : `<span class="slot-num">0${idx + 1}</span>`
          }
        </div>
      `;
    })
    .join('');

  els.capturedSlotsList.querySelectorAll('.slot-retake-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.retakeIndex = Number(btn.dataset.retakeIdx);
      renderBoothSlots();
      updateBoothHUD();
      if (state.captureMode === 'demo') updateDemoPreviewImage();
      showToast(`Chọn chụp lại tấm #${state.retakeIndex + 1}`);
    });
  });

  els.sidebarSlotsTitle.textContent = `Đã chụp ${filledCount()} / ${layout.count}`;
  els.finishShootBtn.disabled = filledCount() === 0;
}

function sleep(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

async function runCountdown(seconds) {
  if (seconds <= 0) return true;
  els.countdownOverlay.classList.remove('is-hidden');

  for (let s = seconds; s >= 1; s--) {
    if (!state.isShooting) {
      els.countdownOverlay.classList.add('is-hidden');
      return false;
    }
    els.countdownNumber.textContent = String(s);
    soundFX.playTick(s === 1);
    await sleep(900);
  }

  els.countdownOverlay.classList.add('is-hidden');
  return state.isShooting;
}

function triggerFlash() {
  els.shutterFlash.classList.remove('is-flashing');
  void els.shutterFlash.offsetWidth;
  els.shutterFlash.classList.add('is-flashing');
  soundFX.playShutter();
}

function grabCurrentPhoto(slotIdx) {
  if (state.captureMode === 'camera' && camera.active) {
    return camera.captureFrame(getLayout().aspectSlot);
  }
  return DEMO_IMAGES[(slotIdx + state.demoCursor) % DEMO_IMAGES.length];
}

async function captureOneShot() {
  if (state.isShooting) return;
  if (state.captureMode === 'upload') {
    els.photoUploadInput.click();
    return;
  }
  if (state.captureMode === 'camera' && !camera.active) {
    await syncCaptureModeUI();
    if (!camera.active) return;
  }

  let targetIdx = getNextEmptySlotIndex();
  if (targetIdx === -1) {
    state.photos = new Array(getLayout().count).fill(null);
    targetIdx = 0;
    renderBoothSlots();
  }

  state.isShooting = true;
  setShootingButtonsDisabled(true);

  const ok = await runCountdown(state.timerSeconds);
  if (ok) {
    triggerFlash();
    state.photos[targetIdx] = grabCurrentPhoto(targetIdx);
    state.retakeIndex = null;
    renderBoothSlots();
    updateBoothHUD();
    if (state.captureMode === 'demo') updateDemoPreviewImage();

    if (filledCount() === getLayout().count) {
      await sleep(420);
      state.isShooting = false;
      setShootingButtonsDisabled(false);
      switchView('result', { celebrate: true });
      return;
    }
  }

  state.isShooting = false;
  setShootingButtonsDisabled(false);
}

async function runAutoShootSequence() {
  if (state.isShooting) return;
  if (state.captureMode === 'upload') {
    els.photoUploadInput.click();
    return;
  }
  if (state.captureMode === 'camera' && !camera.active) {
    await syncCaptureModeUI();
    if (!camera.active) return;
  }

  if (state.retakeIndex !== null) {
    await captureOneShot();
    return;
  }

  if (filledCount() === getLayout().count) {
    state.photos = new Array(getLayout().count).fill(null);
    state.demoCursor = (state.demoCursor + 1) % DEMO_IMAGES.length;
    renderBoothSlots();
  }

  state.isShooting = true;
  setShootingButtonsDisabled(true);

  const total = getLayout().count;
  for (let i = 0; i < total; i++) {
    if (!state.isShooting) break;
    if (state.photos[i]) continue;

    updateBoothHUD();
    if (state.captureMode === 'demo') {
      els.demoPreviewImg.src = DEMO_IMAGES[(i + state.demoCursor) % DEMO_IMAGES.length];
    }

    const ok = await runCountdown(state.timerSeconds);
    if (!ok) break;

    triggerFlash();
    state.photos[i] = grabCurrentPhoto(i);
    renderBoothSlots();
    updateBoothHUD();

    if (i < total - 1) {
      await sleep(600);
    }
  }

  state.isShooting = false;
  setShootingButtonsDisabled(false);

  if (filledCount() === total) {
    await sleep(420);
    switchView('result', { celebrate: true });
  }
}

function setShootingButtonsDisabled(disabled) {
  els.autoShootBtn.disabled = disabled;
  els.singleShootBtn.disabled = disabled;
}

async function handleFileUploads(files) {
  if (!files || !files.length) return;
  ensurePhotoArraySize();
  const layout = getLayout();

  let slotCursor = state.retakeIndex !== null ? state.retakeIndex : state.photos.findIndex((p) => !p);
  if (slotCursor === -1) slotCursor = 0;

  for (const file of Array.from(files)) {
    if (slotCursor >= layout.count) break;
    try {
      const dataUrl = await readUploadedImage(file);
      state.photos[slotCursor] = dataUrl;
      slotCursor++;
    } catch {
      showToast('Không đọc được ảnh này, thử ảnh khác nhé.');
    }
  }

  state.retakeIndex = null;
  renderBoothSlots();
  updateBoothHUD();
  els.photoUploadInput.value = '';

  if (filledCount() === layout.count) {
    switchView('result', { celebrate: true });
  } else {
    showToast(`Đã thêm ${filledCount()}/${layout.count} ảnh`);
  }
}

/* ==========================================================================
   VIEW 4: Result, Download & Celebration Modal
   ========================================================================== */

function syncResultControls() {
  const layout = getLayout();

  els.doublePrintWrap.classList.toggle('is-hidden', !layout.supportsDoublePrint);
  if (!layout.supportsDoublePrint) {
    state.doubleStrip = false;
  }
  els.doublePrintToggle.checked = state.doubleStrip;

  els.resultFrameSwatches.innerHTML = FRAMES.map(
    (f) => `
      <button
        type="button"
        class="swatch-dot ${f.id === state.frameId ? 'is-selected' : ''}"
        data-frame-id="${f.id}"
        title="${f.name}"
        aria-label="Khung ${f.name}"
        style="background: ${f.swatch};"
      ></button>
    `
  ).join('');

  els.resultFrameSwatches.querySelectorAll('.swatch-dot').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prevFrame = getFrame();
      state.frameId = btn.dataset.frameId;
      const nextFrame = getFrame();
      if (!state.caption || state.caption === prevFrame.defaultCaption) {
        state.caption = nextFrame.defaultCaption;
        els.resultCaptionInput.value = state.caption;
      }
      syncResultControls();
      renderResultCanvas();
    });
  });

  renderFilterChips(els.resultFilterOptions, () => {
    syncResultControls();
    renderResultCanvas();
  });

  els.resultCaptionInput.value = state.caption;
  els.resultDateToggle.checked = state.showDate;

  els.resultRetakeThumbs.innerHTML = state.photos
    .map(
      (src, idx) => `
        <button type="button" class="mini-retake-thumb" data-retake-idx="${idx}" title="Chụp lại tấm #${idx + 1}">
          ${src ? `<img src="${src}" alt="Tấm ${idx + 1}" />` : ''}
          <span>Lại #${idx + 1}</span>
        </button>
      `
    )
    .join('');

  els.resultRetakeThumbs.querySelectorAll('.mini-retake-thumb').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.retakeIndex = Number(btn.dataset.retakeIdx);
      switchView('shoot');
    });
  });
}

async function renderResultCanvas() {
  const composed = await composePhotoboothCanvas({
    photos: state.photos,
    layoutId: state.layoutId,
    frameId: state.frameId,
    filterId: state.filterId,
    caption: state.caption,
    showDate: state.showDate,
    scale: 1,
    doubleStrip: state.doubleStrip
  });

  const canvas = els.resultPreviewCanvas;
  canvas.width = composed.width;
  canvas.height = composed.height;
  canvas.getContext('2d').drawImage(composed, 0, 0);
  canvas.classList.remove('is-refreshing');
  void canvas.offsetWidth;
  canvas.classList.add('is-refreshing');

  els.resultDimensionsMeta.textContent = `${composed.width * 2} × ${composed.height * 2}px · PNG`;
}

function openCelebrationModal(previewDataUrl) {
  els.celebrateThumb.src = previewDataUrl;
  els.celebrateModal.classList.remove('is-hidden');
  launchConfetti(2600);
}

function closeCelebrationModal() {
  els.celebrateModal.classList.add('is-hidden');
}

async function handleDownloadPNG() {
  els.downloadPngBtn.disabled = true;
  els.downloadPngBtn.textContent = 'Đang lưu ảnh...';

  try {
    const hiResCanvas = await composePhotoboothCanvas({
      photos: state.photos,
      layoutId: state.layoutId,
      frameId: state.frameId,
      filterId: state.filterId,
      caption: state.caption,
      showDate: state.showDate,
      scale: 2,
      doubleStrip: state.doubleStrip
    });

    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = state.doubleStrip ? '-double' : '';
    const filename = `lumibooth-${state.layoutId}-${state.frameId}${suffix}-${stamp}.png`;
    await downloadCanvasPNG(hiResCanvas, filename);

    const previewUrl = els.resultPreviewCanvas.toDataURL('image/png');
    openCelebrationModal(previewUrl);
    showToast('Đã lưu ảnh PNG về máy!', {
      type: 'success',
      subtitle: filename,
      duration: 3400
    });
  } catch (err) {
    console.error(err);
    showToast('Không thể lưu ảnh, thử lại nhé.', { type: 'warning' });
  } finally {
    els.downloadPngBtn.disabled = false;
    els.downloadPngBtn.textContent = '↓ Tải ảnh PNG';
  }
}

async function handleSharePhoto() {
  try {
    const hiResCanvas = await composePhotoboothCanvas({
      photos: state.photos,
      layoutId: state.layoutId,
      frameId: state.frameId,
      filterId: state.filterId,
      caption: state.caption,
      showDate: state.showDate,
      scale: 2,
      doubleStrip: state.doubleStrip
    });

    const blob = await new Promise((resolve) => hiResCanvas.toBlob(resolve, 'image/png'));
    const file = new File([blob], 'lumibooth.png', { type: 'image/png' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'Ảnh chụp tại LUMI BOOTH',
        files: [file]
      });
      showToast('Đã chia sẻ ảnh!', { type: 'success' });
      return;
    }

    await handleDownloadPNG();
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      await handleDownloadPNG();
    }
  }
}

/* ==========================================================================
   Bootstrap & Events
   ========================================================================== */

function cacheElements() {
  const ids = [
    'brand-home-link', 'quick-start-btn', 'nav-explore', 'nav-setup', 'nav-shoot', 'nav-result',
    'hero-start-booth', 'hero-strip-left', 'hero-strip-main',
    'hero-strip-right', 'styles-grid', 'selected-layout-badge', 'layout-options',
    'frame-category-pills', 'frame-options', 'setup-filter-options', 'setup-caption-input',
    'setup-date-toggle', 'setup-preview-card', 'setup-preview-expand', 'setup-preview-meta',
    'setup-preview-canvas', 'back-to-explore-btn',
    'proceed-to-shoot-btn', 'camera-video', 'demo-preview-img', 'camera-requesting',
    'upload-overlay', 'upload-hint-text', 'photo-upload-input', 'camera-fallback',
    'camera-error-title', 'camera-error-desc', 'retry-camera-btn', 'switch-to-demo-btn',
    'switch-to-upload-btn', 'countdown-overlay', 'countdown-number', 'shutter-flash',
    'hud-shot-counter', 'hud-filter-name', 'toggle-mirror-btn', 'toggle-sound-btn',
    'flip-camera-btn', 'auto-shoot-btn', 'shutter-btn-label', 'single-shoot-btn',
    'shoot-filter-options', 'sidebar-slots-title', 'captured-slots-list', 'clear-shots-btn',
    'finish-shoot-btn', 'back-to-setup-btn', 'result-stage-card', 'result-preview-expand',
    'result-preview-canvas',
    'result-dimensions-meta', 'download-png-btn', 'double-print-wrap', 'double-print-toggle',
    'share-photo-btn', 'retake-all-btn', 'result-frame-swatches', 'result-filter-options',
    'result-caption-input', 'result-date-toggle', 'result-retake-thumbs',
    'mobile-sticky-footer', 'mobile-footer-secondary', 'mobile-footer-primary',
    'celebrate-modal', 'celebrate-thumb', 'celebrate-close-x', 'celebrate-close-btn',
    'celebrate-new-btn', 'toast-container'
  ];

  ids.forEach((id) => {
    const camel = id.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    els[camel] = document.getElementById(id);
  });
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  // Mobile sticky preview expand/collapse toggles (button or tapping preview canvas)
  const toggleSetupExpand = () => {
    const next = !els.setupPreviewCard.classList.contains('is-expanded');
    setPreviewExpanded(els.setupPreviewCard, els.setupPreviewExpand, next);
  };
  const toggleResultExpand = () => {
    const next = !els.resultStageCard.classList.contains('is-expanded');
    setPreviewExpanded(els.resultStageCard, els.resultPreviewExpand, next);
  };

  els.setupPreviewExpand.addEventListener('click', toggleSetupExpand);
  els.setupPreviewCanvas.addEventListener('click', () => {
    if (window.innerWidth <= 1024) toggleSetupExpand();
  });

  els.resultPreviewExpand.addEventListener('click', toggleResultExpand);
  els.resultPreviewCanvas.addEventListener('click', () => {
    if (window.innerWidth <= 1024) toggleResultExpand();
  });

  // Contextual Mobile Sticky Action Footer
  els.mobileFooterSecondary.addEventListener('click', () => {
    if (state.view === 'setup') switchView('explore');
    else if (state.view === 'shoot') switchView('setup');
    else if (state.view === 'result') {
      state.photos = new Array(getLayout().count).fill(null);
      state.retakeIndex = null;
      switchView('shoot');
    }
  });

  els.mobileFooterPrimary.addEventListener('click', () => {
    if (state.view === 'setup') switchView('shoot');
    else if (state.view === 'shoot') switchView('result', { celebrate: true });
    else if (state.view === 'result') handleDownloadPNG();
  });

  els.brandHomeLink.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('explore');
  });

  els.quickStartBtn.addEventListener('click', () => switchView('setup'));
  els.heroStartBooth.addEventListener('click', () => switchView('setup'));

  // Setup
  els.frameCategoryPills.querySelectorAll('.pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      state.frameCategory = pill.dataset.cat;
      els.frameCategoryPills.querySelectorAll('.pill').forEach((p) => {
        p.classList.toggle('is-active', p === pill);
      });
      renderFrameOptions();
    });
  });

  els.setupCaptionInput.addEventListener('input', (e) => {
    state.caption = e.target.value;
    renderSetupPreview();
  });

  els.setupDateToggle.addEventListener('change', (e) => {
    state.showDate = e.target.checked;
    renderSetupPreview();
  });

  els.backToExploreBtn.addEventListener('click', () => switchView('explore'));
  els.proceedToShootBtn.addEventListener('click', () => switchView('shoot'));

  // Shoot
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.isShooting) return;
      state.captureMode = btn.dataset.mode;
      syncCaptureModeUI();
    });
  });

  els.retryCameraBtn.addEventListener('click', () => syncCaptureModeUI());
  els.switchToDemoBtn.addEventListener('click', () => {
    state.captureMode = 'demo';
    syncCaptureModeUI();
    showToast('Đang dùng ảnh mẫu', { type: 'info', duration: 2000 });
  });
  els.switchToUploadBtn.addEventListener('click', () => {
    state.captureMode = 'upload';
    syncCaptureModeUI();
  });

  els.photoUploadInput.addEventListener('change', (e) => handleFileUploads(e.target.files));

  document.querySelectorAll('[data-timer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.timerSeconds = Number(btn.dataset.timer);
      document.querySelectorAll('[data-timer]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
    });
  });

  els.toggleMirrorBtn.addEventListener('click', () => {
    state.isMirrored = !state.isMirrored;
    camera.setMirrored(state.isMirrored);
    els.cameraVideo.classList.toggle('is-mirrored', state.isMirrored);
    els.toggleMirrorBtn.classList.toggle('is-active', state.isMirrored);
    els.toggleMirrorBtn.setAttribute('aria-pressed', String(state.isMirrored));
  });

  els.toggleSoundBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    soundFX.setEnabled(state.soundEnabled);
    els.toggleSoundBtn.classList.toggle('is-active', state.soundEnabled);
    els.toggleSoundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  });

  els.flipCameraBtn.addEventListener('click', async () => {
    if (state.captureMode !== 'camera') {
      showToast('Bật chế độ Máy ảnh để đổi cam trước/sau.', { type: 'warning' });
      return;
    }
    try {
      await camera.toggleFacing();
      state.isMirrored = camera.isMirrored;
      els.cameraVideo.classList.toggle('is-mirrored', state.isMirrored);
      els.toggleMirrorBtn.classList.toggle('is-active', state.isMirrored);
      showToast('Đã đổi máy ảnh', { type: 'success', duration: 1800 });
    } catch {
      showToast('Thiết bị chỉ có 1 máy ảnh.', { type: 'warning' });
    }
  });

  els.autoShootBtn.addEventListener('click', runAutoShootSequence);
  els.singleShootBtn.addEventListener('click', captureOneShot);

  els.clearShotsBtn.addEventListener('click', () => {
    if (filledCount() === 0) return;
    state.photos = new Array(getLayout().count).fill(null);
    state.retakeIndex = null;
    renderBoothSlots();
    updateBoothHUD();
    showToast('Đã xóa toàn bộ ảnh', { type: 'info', duration: 2000 });
  });

  els.finishShootBtn.addEventListener('click', () => switchView('result', { celebrate: true }));
  els.backToSetupBtn.addEventListener('click', () => switchView('setup'));

  // Result & Celebration Modal
  els.downloadPngBtn.addEventListener('click', handleDownloadPNG);
  els.sharePhotoBtn.addEventListener('click', handleSharePhoto);
  els.retakeAllBtn.addEventListener('click', () => {
    state.photos = new Array(getLayout().count).fill(null);
    state.retakeIndex = null;
    switchView('shoot');
  });

  els.doublePrintToggle.addEventListener('change', (e) => {
    state.doubleStrip = e.target.checked;
    renderResultCanvas();
  });

  els.resultCaptionInput.addEventListener('input', (e) => {
    state.caption = e.target.value;
    els.setupCaptionInput.value = state.caption;
    renderResultCanvas();
  });

  els.resultDateToggle.addEventListener('change', (e) => {
    state.showDate = e.target.checked;
    els.setupDateToggle.checked = state.showDate;
    renderResultCanvas();
  });

  els.celebrateCloseX.addEventListener('click', closeCelebrationModal);
  els.celebrateCloseBtn.addEventListener('click', closeCelebrationModal);
  els.celebrateModal.addEventListener('click', (e) => {
    if (e.target === els.celebrateModal) closeCelebrationModal();
  });
  els.celebrateNewBtn.addEventListener('click', () => {
    closeCelebrationModal();
    state.photos = new Array(getLayout().count).fill(null);
    state.retakeIndex = null;
    switchView('shoot');
  });
}

function registerPWA() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

async function init() {
  cacheElements();
  camera = new CameraController(els.cameraVideo);
  ensurePhotoArraySize();
  bindEvents();
  renderSetupControls();
  registerPWA();

  await Promise.all([renderHeroShowcases(), renderStylesShowcase()]);
}

document.addEventListener('DOMContentLoaded', init);
