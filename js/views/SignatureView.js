/* ── Signature View ─────────────────────────────────────────────────────── */

let signatureCanvas, signatureCtx;
let drawingSignature = false;
let _firmaReadOnly   = false;

/* ── Clear & unlock for redrawing ────────────────────────────────────────── */
window.clearSignature = function () {
    signatureCanvas = document.getElementById('signatureCanvas');
    signatureCtx    = signatureCanvas ? signatureCanvas.getContext('2d') : null;
    if (!signatureCanvas || !signatureCtx) return;

    // Re-create context to clear any taint from cross-origin image
    signatureCanvas.width = signatureCanvas.width; // resets canvas
    signatureCtx = signatureCanvas.getContext('2d');
    signatureCtx.lineWidth   = 2;
    signatureCtx.lineCap     = 'round';
    signatureCtx.lineJoin    = 'round';
    signatureCtx.strokeStyle = '#0F1C3F';
    signatureCtx.fillStyle   = '#ffffff';
    signatureCtx.fillRect(0, 0, signatureCanvas.width, signatureCanvas.height);

    sessionStorage.removeItem('firma_temp');
    sessionStorage.removeItem('firma_url_db');

    _firmaReadOnly = false;
    _applyCanvasState(true);

    const errorFirma = document.getElementById('error-firma');
    if (errorFirma) errorFirma.textContent = '';
};

/* ── Visual state ────────────────────────────────────────────────────────── */
function _applyCanvasState(editable) {
    if (!signatureCanvas) return;
    signatureCanvas.style.cursor  = editable ? 'crosshair' : 'pointer';
    signatureCanvas.style.opacity = editable ? '1' : '0.95';

    const wrapper = signatureCanvas.closest('.signature-wrapper');
    if (wrapper) {
        wrapper.style.borderStyle = editable ? 'dashed' : 'solid';
        wrapper.style.borderColor = editable ? ''         : 'var(--green)';
    }

    // Keep actions visible always, toggle button text and visual badge
    const actions = signatureCanvas.closest('.form-section-body')
                  ?.querySelector('.signature-actions');
    if (actions) actions.style.display = '';

    const btnClear = actions?.querySelector('button') || document.getElementById('btn-clear-signature');
    const badge = document.getElementById('firma-existente-badge');

    if (btnClear) {
        if (editable) {
            btnClear.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 6h18" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
                Limpiar firma`;
            btnClear.className = 'btn btn-ghost btn-sm';
            btnClear.title = 'Limpiar trazo para volver a firmar';
        } else {
            btnClear.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Cambiar / Corregir firma`;
            btnClear.className = 'btn btn-outline btn-sm';
            btnClear.title = 'Haz clic para borrar esta firma y registrar una nueva';
        }
    }

    if (badge) {
        badge.style.display = editable ? 'none' : 'flex';
    }
}

/* ── Setup ───────────────────────────────────────────────────────────────── */
function setupSignature() {
    signatureCanvas = document.getElementById('signatureCanvas');
    if (!signatureCanvas) return;

    signatureCanvas.width  = 400;
    signatureCanvas.height = 160;
    signatureCanvas.style.width       = '100%';
    signatureCanvas.style.height      = '130px';
    signatureCanvas.style.touchAction = 'none';

    signatureCtx = signatureCanvas.getContext('2d');
    signatureCtx.lineWidth   = 2;
    signatureCtx.lineCap     = 'round';
    signatureCtx.lineJoin    = 'round';
    signatureCtx.strokeStyle = '#0F1C3F';
    signatureCtx.fillStyle   = '#ffffff';
    signatureCtx.fillRect(0, 0, signatureCanvas.width, signatureCanvas.height);

    // Remove previous listeners
    ['mousedown','mousemove','mouseup','mouseleave','touchstart','touchmove','touchend','touchcancel']
        .forEach(ev => {
            signatureCanvas.removeEventListener(ev, _startDrawing);
            signatureCanvas.removeEventListener(ev, _draw);
            signatureCanvas.removeEventListener(ev, _stopDrawing);
        });
    signatureCanvas.removeEventListener('mousedown',  _startDrawing);
    signatureCanvas.removeEventListener('mousemove',  _draw);
    signatureCanvas.removeEventListener('mouseup',    _stopDrawing);
    signatureCanvas.removeEventListener('mouseleave', _stopDrawing);
    signatureCanvas.removeEventListener('touchstart', _startDrawing);
    signatureCanvas.removeEventListener('touchmove',  _draw);
    signatureCanvas.removeEventListener('touchend',   _stopDrawing);
    signatureCanvas.removeEventListener('touchcancel',_stopDrawing);

    signatureCanvas.addEventListener('mousedown',  _startDrawing);
    signatureCanvas.addEventListener('mousemove',  _draw);
    signatureCanvas.addEventListener('mouseup',    _stopDrawing);
    signatureCanvas.addEventListener('mouseleave', _stopDrawing);
    signatureCanvas.addEventListener('touchstart', _startDrawing, { passive: false });
    signatureCanvas.addEventListener('touchmove',  _draw,         { passive: false });
    signatureCanvas.addEventListener('touchend',   _stopDrawing);
    signatureCanvas.addEventListener('touchcancel',_stopDrawing);

    const firmaGuardada = sessionStorage.getItem('firma_temp');
    const firmaUrlDB    = sessionStorage.getItem('firma_url_db');

    if (firmaGuardada && firmaGuardada.length > 1000) {
        // Restore freshly drawn firma from this session
        const img = new Image();
        img.onload = () => signatureCtx.drawImage(img, 0, 0);
        img.src = firmaGuardada;
        _firmaReadOnly = false;
        _applyCanvasState(true);

    } else if (firmaUrlDB) {
        // Load existing firma from public GCS URL and display read-only
        _loadFirmaDirectly(firmaUrlDB);

    } else {
        _firmaReadOnly = false;
        _applyCanvasState(true);
    }
}

/* ── Load firma from public URL directly (bucket must be public) ─────────── */
function _loadFirmaDirectly(url) {
    const img = new Image();

    img.onload = () => {
        try {
            signatureCtx.drawImage(img, 0, 0, signatureCanvas.width, signatureCanvas.height);
        } catch (e) {
            // Canvas may become tainted — just visual, validation uses firma_url_db
            console.warn('[SignatureView] Canvas draw error (tainted canvas):', e.message);
        }
        _firmaReadOnly = true;
        _applyCanvasState(false);
    };

    img.onerror = () => {
        console.warn('[SignatureView] Could not load firma image from URL — allowing redraw');
        // firma_url_db still valid for submit; canvas stays unlocked
        _firmaReadOnly = false;
        _applyCanvasState(true);
    };

    // Append timestamp to bust browser cache — GCS ignores unknown query params for public objects
    img.src = url.includes('?') ? `${url}&_t=${Date.now()}` : `${url}?_t=${Date.now()}`;
}

/* ── Drawing ─────────────────────────────────────────────────────────────── */
function _startDrawing(e) {
    e.preventDefault();
    if (_firmaReadOnly) {
        // Unlock on click/touch so employee can redraw right away
        clearSignature();
    }
    drawingSignature = true;
    const pos = _getCoords(e);
    signatureCtx.beginPath();
    signatureCtx.moveTo(pos.x, pos.y);
    const errorFirma = document.getElementById('error-firma');
    if (errorFirma) errorFirma.textContent = '';
}

function _draw(e) {
    e.preventDefault();
    if (!drawingSignature || _firmaReadOnly) return;
    const pos = _getCoords(e);
    signatureCtx.lineTo(pos.x, pos.y);
    signatureCtx.stroke();
    signatureCtx.beginPath();
    signatureCtx.moveTo(pos.x, pos.y);
}

function _stopDrawing(e) {
    e.preventDefault();
    if (!drawingSignature) return;
    drawingSignature = false;
    signatureCtx.beginPath();
    _saveSignature();
}

function _saveSignature() {
    if (!signatureCanvas || _firmaReadOnly) return;
    try {
        const b64 = signatureCanvas.toDataURL('image/png');
        if (b64 && b64.length > 1000) sessionStorage.setItem('firma_temp', b64);
    } catch (err) {
        console.error('[SignatureView] Error saving firma:', err);
    }
}

function _getCoords(e) {
    const rect   = signatureCanvas.getBoundingClientRect();
    const scaleX = signatureCanvas.width  / rect.width;
    const scaleY = signatureCanvas.height / rect.height;
    let clientX, clientY;
    if (e.touches) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }
    return {
        x: Math.max(0, Math.min(signatureCanvas.width,  (clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(signatureCanvas.height, (clientY - rect.top)  * scaleY))
    };
}
