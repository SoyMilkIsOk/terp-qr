(() => {
  const $ = id => document.getElementById(id);
  const urlInput = $('url-input');
  const genBtn = $('gen-btn');
  const qrCanvas = $('qr-canvas');
  const qrSvgWrap = $('qr-svg-wrap');
  const emptyState = $('empty-state');
  const qrDisplay = $('qr-display');
  const dlPng = $('dl-png');
  const dlSvg = $('dl-svg');
  const toggleBg = $('toggle-bg');
  const ecSelect = $('ec-level');
  const sizeSelect = $('qr-size');
  const fgColor = $('fg-color');
  const bgColor = $('bg-color');
  const feedback = $('feedback');

  const EC_MAP = ['L', 'M', 'Q', 'H'];
  let currentQR = null;
  let settings = { bg: true, ec: 0, size: 1024, fg: '#000000', bgCol: '#ffffff' };

  function showFeedback(msg, isError = false) {
    feedback.textContent = msg;
    feedback.className = 'feedback' + (isError ? ' error' : ' success');
    feedback.hidden = false;
    clearTimeout(feedback._t);
    feedback._t = setTimeout(() => feedback.hidden = true, 3000);
  }

  function generateQR() {
    const url = urlInput.value.trim();
    if (!url) { showFeedback('Please enter a URL', true); return; }
    try {
      const qr = qrcode(0, EC_MAP[settings.ec]);
      qr.addData(url);
      qr.make();
      currentQR = qr;
      renderQR();
      emptyState.hidden = true;
      qrDisplay.hidden = false;
      showFeedback('QR code generated');
    } catch (e) {
      showFeedback(e.message || 'Failed to generate QR code', true);
    }
  }

  function renderQR() {
    if (!currentQR) return;
    const modCount = currentQR.getModuleCount();
    const quiet = 2;
    const total = modCount + quiet * 2;
    const px = settings.size;
    const scale = px / total;

    // Canvas
    const ctx = qrCanvas.getContext('2d');
    qrCanvas.width = px;
    qrCanvas.height = px;
    if (settings.bg) {
      ctx.fillStyle = settings.bgCol;
      ctx.fillRect(0, 0, px, px);
    } else {
      ctx.clearRect(0, 0, px, px);
    }
    ctx.fillStyle = settings.fg;
    for (let r = 0; r < modCount; r++) for (let c = 0; c < modCount; c++) {
      if (currentQR.isDark(r, c)) {
        ctx.fillRect(Math.floor((c + quiet) * scale), Math.floor((r + quiet) * scale),
          Math.ceil(scale), Math.ceil(scale));
      }
    }

    // SVG
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">`;
    if (settings.bg) svg += `<rect width="${total}" height="${total}" fill="${settings.bgCol}"/>`;
    svg += `<path fill="${settings.fg}" d="`;
    for (let r = 0; r < modCount; r++) for (let c = 0; c < modCount; c++) {
      if (currentQR.isDark(r, c)) svg += `M${c + quiet},${r + quiet}h1v1h-1z`;
    }
    svg += `"/></svg>`;
    qrSvgWrap.innerHTML = svg;
    qrSvgWrap._svg = svg;
  }

  function downloadPNG() {
    if (!currentQR) return;
    const a = document.createElement('a');
    a.download = 'qrcode.png';
    a.href = qrCanvas.toDataURL('image/png');
    a.click();
  }

  function downloadSVG() {
    if (!currentQR || !qrSvgWrap._svg) return;
    const blob = new Blob([qrSvgWrap._svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.download = 'qrcode.svg';
    a.href = URL.createObjectURL(blob);
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // Events
  genBtn.onclick = generateQR;
  urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') generateQR(); });

  dlPng.onclick = downloadPNG;
  dlSvg.onclick = downloadSVG;

  toggleBg.onchange = () => { settings.bg = toggleBg.checked; renderQR(); };
  ecSelect.onchange = () => { settings.ec = +ecSelect.value; if (currentQR) generateQR(); };
  sizeSelect.onchange = () => { settings.size = +sizeSelect.value; renderQR(); };
  fgColor.oninput = () => { settings.fg = fgColor.value; renderQR(); };
  bgColor.oninput = () => { settings.bgCol = bgColor.value; renderQR(); };

  // Init paste support
  urlInput.addEventListener('paste', () => setTimeout(generateQR, 50));
})();
