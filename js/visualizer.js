window.AetherVisualizer = (function () {
  let heroCanvas = null;
  let heroCtx = null;
  let mainCanvas = null;
  let mainCtx = null;

  let mode = 'orbital'; // 'orbital' | 'bars' | 'wave'
  let accentColors = ['#ff2a85', '#7928ca', '#00d2ff'];
  let freqData = new Uint8Array(256);
  let timeData = new Uint8Array(256);
  let smoothedBass = 0;
  let phase = 0;
  let particles = [];

  function init() {
    heroCanvas = document.getElementById('hero-canvas');
    mainCanvas = document.getElementById('main-visualizer');
    if (heroCanvas) heroCtx = heroCanvas.getContext('2d');
    if (mainCanvas) mainCtx = mainCanvas.getContext('2d');

    for (let i = 0; i < 42; i++) {
      particles.push({
        angle: Math.random() * Math.PI * 2,
        radius: 110 + Math.random() * 140,
        speed: 0.002 + Math.random() * 0.005,
        size: 1.2 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.65
      });
    }

    resizeCanvases();
    window.addEventListener('resize', resizeCanvases);
    requestAnimationFrame(renderLoop);
  }

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (heroCanvas && heroCanvas.parentElement) {
      const rect = heroCanvas.parentElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        heroCanvas.width = Math.floor(rect.width * dpr);
        heroCanvas.height = Math.floor(rect.height * dpr);
      }
    }
    if (mainCanvas && mainCanvas.parentElement) {
      const rect = mainCanvas.parentElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mainCanvas.width = Math.floor(rect.width * dpr);
        mainCanvas.height = Math.floor(rect.height * dpr);
      }
    }
  }

  function setColors(colors) {
    if (Array.isArray(colors) && colors.length >= 3) {
      accentColors = colors;
    }
  }

  function setMode(newMode) {
    mode = newMode;
    const hud = document.getElementById('viz-center-hud');
    if (hud) {
      hud.classList.toggle('compact', newMode !== 'orbital');
    }
  }

  function renderHero(bass) {
    if (!heroCtx || !heroCanvas) return;
    const w = heroCanvas.width;
    const h = heroCanvas.height;
    if (w === 0 || h === 0) return;

    heroCtx.clearRect(0, 0, w, h);

    const isPlaying = window.AetherAudio.getIsPlaying();
    const bars = 56;
    const barW = w / bars;
    const grad = heroCtx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, accentColors[0]);
    grad.addColorStop(0.5, accentColors[2]);
    grad.addColorStop(1, accentColors[1]);

    heroCtx.fillStyle = grad;

    for (let i = 0; i < bars; i++) {
      let val;
      if (isPlaying) {
        const binIdx = Math.floor((i / bars) * 90);
        val = freqData[binIdx] / 255;
      } else {
        val = 0.09 + 0.06 * Math.sin(phase * 1.8 + i * 0.28);
      }
      const barH = Math.max(4, val * h * 0.84);
      const x = i * barW + barW * 0.22;
      const y = (h - barH) / 2;
      const bw = Math.max(2, barW * 0.56);

      heroCtx.beginPath();
      heroCtx.roundRect(x, y, bw, barH, 4);
      heroCtx.fill();
    }
  }

  function renderMain(bass) {
    if (!mainCtx || !mainCanvas) return;
    const viewViz = document.getElementById('view-visualizer');
    if (!viewViz || !viewViz.classList.contains('active')) return;

    if (mainCanvas.width === 0 || mainCanvas.height === 0) {
      resizeCanvases();
      return;
    }

    const w = mainCanvas.width;
    const h = mainCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const isPlaying = window.AetherAudio.getIsPlaying();

    mainCtx.clearRect(0, 0, w, h);

    if (mode === 'orbital') {
      const baseRadius = Math.min(w, h) * 0.22 + bass * 26;
      const count = 96;

      // Ambient outer pulse circle
      const haloGrad = mainCtx.createRadialGradient(cx, cy, baseRadius * 0.5, cx, cy, baseRadius * 2.1);
      haloGrad.addColorStop(0, accentColors[0] + '33');
      haloGrad.addColorStop(0.55, accentColors[1] + '18');
      haloGrad.addColorStop(1, 'transparent');
      mainCtx.fillStyle = haloGrad;
      mainCtx.fillRect(0, 0, w, h);

      // Orbiting reactive particles
      particles.forEach((p, idx) => {
        p.angle += p.speed * (1 + bass * 2.6);
        const r = p.radius + bass * 45 * Math.sin(phase + idx);
        const px = cx + Math.cos(p.angle) * r;
        const py = cy + Math.sin(p.angle) * r;
        mainCtx.beginPath();
        mainCtx.arc(px, py, p.size * (1 + bass * 0.9), 0, Math.PI * 2);
        mainCtx.fillStyle = idx % 2 === 0 ? accentColors[2] : accentColors[0];
        mainCtx.globalAlpha = p.alpha;
        mainCtx.fill();
      });
      mainCtx.globalAlpha = 1;

      // Radial bars
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + phase * 0.15;
        let mag;
        if (isPlaying) {
          const bin = Math.floor((i / count) * 110);
          mag = freqData[bin] / 255;
        } else {
          mag = 0.08 + 0.05 * Math.sin(phase * 2 + i * 0.35);
        }
        const len = 10 + mag * Math.min(w, h) * 0.2;
        const x1 = cx + Math.cos(angle) * baseRadius;
        const y1 = cy + Math.sin(angle) * baseRadius;
        const x2 = cx + Math.cos(angle) * (baseRadius + len);
        const y2 = cy + Math.sin(angle) * (baseRadius + len);

        const mixColor = i % 3 === 0 ? accentColors[0] : i % 3 === 1 ? accentColors[2] : accentColors[1];
        mainCtx.strokeStyle = mixColor;
        mainCtx.lineWidth = Math.max(2.5, (w / 420) * 2.2);
        mainCtx.lineCap = 'round';
        mainCtx.beginPath();
        mainCtx.moveTo(x1, y1);
        mainCtx.lineTo(x2, y2);
        mainCtx.stroke();
      }
    } else if (mode === 'bars') {
      const bars = 64;
      const paddingX = w * 0.06;
      const usableW = w - paddingX * 2;
      const step = usableW / bars;
      const grad = mainCtx.createLinearGradient(0, h * 0.15, 0, h * 0.9);
      grad.addColorStop(0, accentColors[2]);
      grad.addColorStop(0.5, accentColors[0]);
      grad.addColorStop(1, accentColors[1]);

      for (let i = 0; i < bars; i++) {
        let mag;
        if (isPlaying) {
          const bin = Math.floor((i / bars) * 120);
          mag = freqData[bin] / 255;
        } else {
          mag = 0.1 + 0.07 * Math.sin(phase * 2 + i * 0.25);
        }
        const barH = Math.max(8, mag * h * 0.62);
        const x = paddingX + i * step + step * 0.18;
        const bw = Math.max(4, step * 0.64);
        const y = h * 0.72 - barH;

        mainCtx.fillStyle = grad;
        mainCtx.beginPath();
        mainCtx.roundRect(x, y, bw, barH, 6);
        mainCtx.fill();

        // Subtle reflection
        mainCtx.globalAlpha = 0.18;
        mainCtx.beginPath();
        mainCtx.roundRect(x, h * 0.73, bw, barH * 0.26, 6);
        mainCtx.fill();
        mainCtx.globalAlpha = 1;
      }
    } else {
      // Waveform Oscilloscope
      const layers = [
        { color: accentColors[0], offset: 0, amp: 1.0, width: 4 },
        { color: accentColors[2], offset: 0.6, amp: 0.72, width: 2.5 }
      ];

      layers.forEach((layer) => {
        mainCtx.beginPath();
        mainCtx.strokeStyle = layer.color;
        mainCtx.lineWidth = layer.width;
        mainCtx.shadowBlur = 18;
        mainCtx.shadowColor = layer.color;

        const len = timeData.length;
        for (let i = 0; i < len; i++) {
          const x = (i / (len - 1)) * w;
          let v;
          if (isPlaying) {
            v = (timeData[i] - 128) / 128;
          } else {
            v = Math.sin(phase * 2.2 + i * 0.09 + layer.offset) * 0.14;
          }
          const y = cy + v * (h * 0.28) * layer.amp;
          if (i === 0) mainCtx.moveTo(x, y);
          else mainCtx.lineTo(x, y);
        }
        mainCtx.stroke();
        mainCtx.shadowBlur = 0;
      });
    }
  }

  function renderLoop() {
    phase += 0.025;
    const rawBass = window.AetherAudio.getAnalyserData(freqData, timeData);
    smoothedBass = smoothedBass * 0.78 + rawBass * 0.22;

    document.documentElement.style.setProperty('--beat-energy', smoothedBass.toFixed(3));

    renderHero(smoothedBass);
    renderMain(smoothedBass);

    requestAnimationFrame(renderLoop);
  }

  return {
    init,
    setColors,
    setMode,
    resizeCanvases
  };
})();
