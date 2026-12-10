/**
 * LUMI BOOTH — Camera & Capture Controller
 * Requests real browser camera permission cleanly and handles errors with clear codes.
 */

export class CameraController {
  constructor(videoEl) {
    this.videoEl = videoEl;
    this.stream = null;
    this.facingMode = 'user';
    this.isMirrored = true;
    this.active = false;
  }

  async checkPermissionState() {
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const res = await navigator.permissions.query({ name: 'camera' });
        return res.state; // 'granted' | 'prompt' | 'denied'
      }
    } catch {
      // Safari/older browsers may not support camera permission query
    }
    return 'prompt';
  }

  async start(facingMode = this.facingMode) {
    this.stop();
    this.facingMode = facingMode;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const err = new Error('Trình duyệt không hỗ trợ camera hoặc cần mở qua HTTPS.');
      err.code = 'unsupported';
      throw err;
    }

    const constraints = {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 960 }
      },
      audio: false
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.stream = stream;
      this.videoEl.srcObject = stream;
      await this.videoEl.play();
      this.active = true;
      return true;
    } catch (rawErr) {
      const err = new Error(rawErr?.message || 'Không thể mở camera');
      if (rawErr?.name === 'NotAllowedError' || rawErr?.name === 'PermissionDeniedError') {
        err.code = 'denied';
      } else if (rawErr?.name === 'NotFoundError' || rawErr?.name === 'DevicesNotFoundError') {
        err.code = 'not_found';
      } else if (rawErr?.name === 'NotReadableError' || rawErr?.name === 'TrackStartError') {
        err.code = 'busy';
      } else {
        err.code = 'unknown';
      }
      throw err;
    }
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    this.active = false;
  }

  async toggleFacing() {
    const next = this.facingMode === 'user' ? 'environment' : 'user';
    this.isMirrored = next === 'user';
    await this.start(next);
    return this.facingMode;
  }

  setMirrored(val) {
    this.isMirrored = Boolean(val);
  }

  captureFrame(targetAspect = 4 / 3) {
    if (!this.active || !this.videoEl.videoWidth) return null;

    const vw = this.videoEl.videoWidth;
    const vh = this.videoEl.videoHeight;
    const videoAspect = vw / vh;

    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (videoAspect > targetAspect) {
      sw = vh * targetAspect;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / targetAspect;
      sy = (vh - sh) / 2;
    }

    const outW = 1080;
    const outH = Math.round(outW / targetAspect);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');

    if (this.isMirrored) {
      ctx.translate(outW, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(this.videoEl, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL('image/jpeg', 0.94);
  }
}

export function readUploadedImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (Math.max(w, h) > maxDim) {
          const ratio = maxDim / Math.max(w, h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
