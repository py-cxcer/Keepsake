/**
 * Vinyl 45-Record Sleeve Format Renderer for Keepsake
 *
 * Renders authentic vintage 45-RPM square paper record sleeves with
 * a circular die-cut center window, grooved vinyl disc, and tactile
 * slide-out interaction to reveal hidden dedication messages.
 */

import { createPaper } from '../components/paper.js';
import { createBarcode } from '../components/barcode.js';
import { esc, safeTrackUrl } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/**
 * Builds the HTML content for the square paper sleeve.
 * @param {Object} data - Vinyl data schema
 * @returns {string} - HTML string
 */
export function buildVinylSleeveHtml(data = {}, { editor = false } = {}) {
  const company = data.company ?? 'DHAKA GRAMOPHONE RECORDS';
  const catalog = data.catalog ?? 'DHK-45-RPM';
  const side = data.side ?? 'SIDE A • 45 RPM';
  const artist = (data.artist ?? 'ARNOB').toUpperCase();
  const songTitle = (data.songTitle ?? 'SHE JE BOSHE ACHHE').toUpperCase();

  return `
    <div style="width: 100%; display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid var(--ink-black); padding-bottom: 0.35rem; margin-bottom: 0.5rem;">
      <div>
        <div class="header-sans vinyl-sleeve-company" style="font-size: 1rem; letter-spacing: 0.12em; line-height: 1;">${esc(company)}</div>
        <div class="mono bold" style="font-size: 0.55rem; letter-spacing: 0.1em; color: var(--ink-faint); margin-top: 0.15rem;">ORIGINAL 7" MASTER RECORDING</div>
      </div>
      <div class="text-right">
        <div class="header-sans vinyl-sleeve-catalog" style="font-size: 0.95rem; border: 1px solid var(--ink-black); padding: 0.05rem 0.35rem;">${esc(catalog)}</div>
        <div class="mono vinyl-sleeve-side" style="font-size: 0.55rem; color: var(--ink-faint); margin-top: 0.1rem;">${esc(side)}</div>
      </div>
    </div>

    <!-- Center Die-Cut Window (shows center label) -->
    <div class="vinyl-sleeve-window" style="margin: 0.6rem auto;">
      <div style="width: 130px; height: 130px; border-radius: 50%; background: radial-gradient(circle, #c91818 0%, #9e1313 100%); color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0.35rem;">
        
        <div class="vinyl-spindle-hole" style="width: 18px; height: 18px; margin: 0.15rem 0;"></div>
        <span class="header-sans vinyl-window-title" style="font-size: 0.7rem; letter-spacing: 0.05em; line-height: 1; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${esc(songTitle)}</span>
        <span class="header-sans vinyl-window-artist" style="font-size: 0.55rem; letter-spacing: 0.04em; color: #fdfdfa; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 0.15rem;">${esc(artist)}</span>
      </div>
    </div>

    <div style="width: 100%; border-top: 1.5px solid var(--ink-black); padding-top: 0.4rem; margin-top: 0.5rem; text-align: center;">
      <div class="header-sans vinyl-sleeve-title" style="font-size: 1.25rem; letter-spacing: 0.06em; line-height: 1.1;">${esc(songTitle)}</div>
      <div class="mono bold vinyl-sleeve-artist" style="font-size: 0.75rem; color: var(--ink-secondary); letter-spacing: 0.08em; margin-top: 0.2rem;">${esc(artist)}</div>
      ${editor ? `
        <div class="vinyl-track-badge mono bold" style="font-size: 0.525rem; letter-spacing: 0.1em; color: var(--stamp-red); background: rgba(201, 24, 24, 0.08); border: 1px dashed var(--stamp-red); padding: 0.15rem 0.45rem; margin-top: 0.35rem; display: ${safeTrackUrl(data.trackUrl) ? 'inline-flex' : 'none'}; align-items: center; gap: 0.3rem;">
          <span>♫</span> TRACK ATTACHED: SLIDE RECORD TO PLAY
        </div>
      ` : ''}
    </div>
  `;
}

/**
 * Builds the interactive Vinyl Disc element.
 * @param {Object} data - Vinyl data
 * @returns {HTMLDivElement}
 */
export function createVinylDiscElement(data = {}) {
  const artist = (data.artist ?? 'ARNOB').toUpperCase();
  const songTitle = (data.songTitle ?? 'SHE JE BOSHE ACHHE').toUpperCase();
  const side = data.side ?? 'SIDE A • 45 RPM';
  const company = data.company ?? 'DHAKA SOUND ARCHIVES';

  const disc = document.createElement('div');
  disc.className = 'vinyl-disc-slider';

  disc.innerHTML = `
    <div class="vinyl-label-center">
      <div class="mono bold vinyl-disc-company" style="font-size: 0.5rem; letter-spacing: 0.12em; opacity: 0.9; text-transform: uppercase;">${esc(company)}</div>
      <div class="header-sans vinyl-disc-title" style="font-size: 0.95rem; letter-spacing: 0.06em; line-height: 1.1; margin: 0.25rem 0 0.1rem; color: #fff;">${esc(songTitle)}</div>
      <div class="vinyl-spindle-hole"></div>
      <div class="header-sans vinyl-disc-artist" style="font-size: 0.8rem; letter-spacing: 0.04em; color: #fdfdfa;">${esc(artist)}</div>
      <div class="mono vinyl-disc-side" style="font-size: 0.475rem; letter-spacing: 0.1em; margin-top: 0.15rem; opacity: 0.85;">${esc(side)}</div>
    </div>
  `;

  return disc;
}

/**
 * Renders a full vinyl 45 sleeve and sliding record DOM element.
 * @param {Object} data - Vinyl JSON schema data
 * @param {Object} [options]
 * @param {boolean} [options.showGrip=true] - Whether interactive drag is enabled (false in editor mode)
 * @param {Function} [options.onReveal] - Callback fired when record is fully slid out
 * @returns {HTMLDivElement} - Rendered vinyl artifact DOM element
 */
export function renderVinyl(data = {}, options = {}) {
  const { onReveal = null, showGrip = true } = options;
  const hiddenMessage = data.hiddenMessage ?? '★ HIDDEN TRACK NOTE ★\nDedicated to the quiet tea stalls of Dhanmondi Lake at sunset.';
  // Only Spotify / YouTube links are ever linked to or opened
  const trackUrl = safeTrackUrl(data.trackUrl);
  const hasReveal = Boolean(hiddenMessage || trackUrl);

  const container = document.createElement('div');
  container.className = 'vinyl-interactive-container';

  // 1. Paper Sleeve
  const sleeveEl = document.createElement('div');
  sleeveEl.className = 'paper paper--vinyl';
  sleeveEl.style.zIndex = '5';
  sleeveEl.innerHTML = `
    <div class="paper-content">
      ${buildVinylSleeveHtml(data, { editor: !showGrip })}
    </div>
  `;

  // 2. Sliding Vinyl Disc
  const discEl = createVinylDiscElement(data);
  discEl.style.position = 'relative';
  discEl.style.marginTop = showGrip ? '-250px' : '-60px';
  discEl.style.zIndex = '2';

  // 3. Hidden Message Reveal Box (Revealed when disc is slid out)
  const messageCard = document.createElement('div');
  messageCard.className = 'vinyl-hidden-message-card';
  messageCard.style.width = '380px';
  messageCard.style.maxWidth = '100%';
  messageCard.style.background = '#faf9f4';
  messageCard.style.border = '1px dashed var(--stamp-red)';
  messageCard.style.padding = '0.85rem 1rem';
  messageCard.style.marginTop = '1rem';
  messageCard.style.textAlign = 'center';
  messageCard.style.display = showGrip ? 'none' : 'block';
  messageCard.innerHTML = `
    <div class="mono bold" style="font-size: 0.775rem; color: var(--stamp-red); line-height: 1.5; white-space: pre-line;">${esc(hiddenMessage)}</div>
    ${trackUrl || !showGrip ? `
      <div class="vinyl-track-play" style="display: ${trackUrl ? 'block' : 'none'}; margin-top: 0.75rem; padding-top: 0.6rem; border-top: 1px dashed rgba(201, 24, 24, 0.3);">
        <a href="${esc(trackUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-solid" style="display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.65rem; padding: 0.35rem 0.85rem; text-decoration: none; background: #0d0d0f; color: #fff;">
          ▶ PLAY ATTACHED TRACK ↗
        </a>
      </div>
    ` : ''}
  `;

  // Grip / Hint label if in viewing mode
  let hintEl = null;
  if (showGrip) {
    hintEl = document.createElement('div');
    hintEl.className = 'tear-grip';
    hintEl.tabIndex = 0;
    hintEl.setAttribute('role', 'button');
    hintEl.style.position = 'relative';
    hintEl.style.margin = '0.75rem auto 0';
    hintEl.innerHTML = `
      <span class="grip-arrow">▼</span>
      <span class="grip-label mono">${trackUrl ? 'DRAG RECORD TO PLAY TRACK' : 'DRAG RECORD DOWNWARD'}</span>
    `;
    sleeveEl.appendChild(hintEl);
  }

  container.appendChild(sleeveEl);
  container.appendChild(discEl);
  container.appendChild(messageCard);

  // Interaction Drag Physics
  let isDragging = false;
  let startY = 0;
  let currentProgress = 0;
  let isRevealed = false;

  const updateSlideVisuals = (progress) => {
    currentProgress = Math.max(0, Math.min(1, progress));
    const translateY = currentProgress * 190;
    const rotation = currentProgress * 12;

    discEl.style.transform = `translate3d(0, ${translateY}px, 0) rotate(${rotation}deg)`;
    discEl.style.boxShadow = currentProgress > 0.05
      ? `0 ${8 + currentProgress * 10}px ${16 + currentProgress * 12}px rgba(0,0,0,${(0.35 + currentProgress * 0.2).toFixed(2)})`
      : '';
  };

  const onPointerDown = (e) => {
    if (isRevealed || !showGrip) return;
    isDragging = true;
    startY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    discEl.style.transition = 'none';

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('touchmove', onPointerMove);
    window.addEventListener('touchend', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('touchcancel', onPointerCancel);
  };

  const onPointerMove = (e) => {
    if (!isDragging || isRevealed) return;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    const deltaY = clientY - startY;
    const progress = Math.max(0, deltaY / 100);
    updateSlideVisuals(progress);
  };

  const stopDragging = () => {
    isDragging = false;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('touchmove', onPointerMove);
    window.removeEventListener('touchend', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('touchcancel', onPointerCancel);
  };

  // The browser took over the gesture: put the record back
  const onPointerCancel = () => {
    if (!isDragging) return;
    stopDragging();
    snapBack();
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    stopDragging();

    discEl.style.transition = 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.35s ease';

    if (currentProgress >= 0.40) {
      completeSlide();
    } else {
      snapBack();
    }
  };

  const snapBack = () => {
    currentProgress = 0;
    discEl.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    discEl.style.boxShadow = '';
  };

  const completeSlide = () => {
    isRevealed = true;
    discEl.style.transform = 'translate3d(0, 200px, 0) rotate(12deg)';
    discEl.style.boxShadow = '0 14px 25px rgba(0,0,0,0.45)';

    // Play slide and stamp audio
    sound.playSlide();
    setTimeout(() => {
      sound.playStamp();
    }, 200);

    // The record drops 200px, so the note moves down by the same amount to stay readable
    messageCard.style.marginTop = 'calc(1rem + 200px)';
    messageCard.style.display = hasReveal ? 'block' : 'none';
    messageCard.style.animation = 'fadeIn 0.35s ease-out forwards';
    if (hintEl) hintEl.style.display = 'none';

    // If track URL attached, open in a new tab without navigating away
    if (trackUrl && typeof window !== 'undefined') {
      try {
        window.open(trackUrl, '_blank', 'noopener,noreferrer');
      } catch (err) {
        console.warn('Unable to auto-open track URL:', err);
      }
    }

    if (typeof onReveal === 'function') {
      onReveal(hiddenMessage);
    }
  };

  // Reset helper
  container.resetTear = () => {
    isRevealed = false;
    currentProgress = 0;
    discEl.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
    discEl.style.boxShadow = '';
    messageCard.style.display = 'none';
    messageCard.style.marginTop = '1rem';
    if (hintEl) hintEl.style.display = 'flex';
  };

  if (showGrip) {
    discEl.addEventListener('pointerdown', onPointerDown);
    if (hintEl) {
      hintEl.addEventListener('pointerdown', onPointerDown);
      hintEl.addEventListener('keydown', (e) => {
        if (isRevealed || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        discEl.style.transition = 'transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2), box-shadow 0.35s ease';
        completeSlide();
      });
    }
  }

  return container;
}

if (typeof window !== 'undefined') {
  window.renderVinyl = renderVinyl;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.renderVinyl = renderVinyl;
}
