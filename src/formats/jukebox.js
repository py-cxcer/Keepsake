/**
 * Jukebox Title Strip Format Renderer for Keepsake
 *
 * Renders authentic vintage jukebox selection strips from JSON data schema,
 * featuring a prominent letter-number selector code, bold artist name and song title,
 * clean single-rule separation, and an optional perforated tear-off dedication stub.
 */

import { createPaper } from '../components/paper.js';
import { createTearablePaper } from '../components/tear.js';
import { createBarcode } from '../components/barcode.js';
import { esc } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/**
 * Builds the HTML content for the primary jukebox title strip body.
 * @param {Object} data - Jukebox card JSON data
 * @returns {string} - HTML string
 */
export function buildJukeboxBodyHtml(data = {}) {
  const code = data.code ?? 'B-7';
  const artist = (data.artist ?? 'ARNOB').toUpperCase();
  const title = (data.title ?? 'SHE JE BOSHE ACHHE').toUpperCase();
  const side = data.side ?? 'A-SIDE • 45 RPM • HI-FI';

  return `
    <div style="display: grid; grid-template-columns: 90px 1fr; gap: 1.25rem; align-items: center;">
      <!-- Track Selection Code -->
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; border-right: 2px solid var(--ink-black); padding-right: 0.85rem;">
        <span class="mono bold" style="font-size: 0.55rem; letter-spacing: 0.15em; color: var(--ink-faint);">SELECT</span>
        <span class="header-sans jukebox-code" style="font-size: 2.75rem; line-height: 0.9; letter-spacing: 0.02em; color: var(--stamp-red); display: inline-block;">${esc(code)}</span>
      </div>

      <!-- Song & Artist Details -->
      <div style="display: flex; flex-direction: column; justify-content: center;">
        <div style="display: flex; justify-content: space-between; align-items: baseline;">
          <h3 class="header-sans jukebox-artist" style="font-size: 1.35rem; letter-spacing: 0.08em; margin: 0; line-height: 1.1;">${esc(artist)}</h3>
          <span class="mono bold jukebox-side" style="font-size: 0.575rem; letter-spacing: 0.12em; color: var(--ink-faint);">${esc(side)}</span>
        </div>

        <hr class="dotted-rule" style="margin: 0.35rem 0;">

        <div class="header-sans jukebox-title" style="font-size: 1.15rem; letter-spacing: 0.05em; color: var(--ink-secondary); line-height: 1.15;">${esc(title)}</div>
      </div>
    </div>
  `;
}

/**
 * Renders a full jukebox title strip DOM element from JSON schema data.
 * @param {Object} data - Jukebox JSON schema data
 * @param {Object} [options]
 * @param {boolean} [options.showGrip=true] - Whether to show the tear scissor grip tab
 * @param {Function} [options.onReveal] - Callback fired when dedication stub is torn
 * @returns {HTMLDivElement} - Rendered jukebox DOM element
 */
export function renderJukebox(data = {}, options = {}) {
  const { onReveal = null, showGrip = true } = options;
  const dedication = data.dedication || null;
  const barcodeId = data.id || `JUK-${data.code || 'B7'}`;

  const primaryHtml = buildJukeboxBodyHtml(data);

  if (dedication && (dedication.hiddenContent || !showGrip)) {
    const stubLabel = dedication.label || 'TEAR FOR DEDICATION';

    // Detachable dedication slip
    const stubContainer = document.createElement('div');
    stubContainer.className = 'jukebox-dedication-slip';
    stubContainer.innerHTML = `
      <div class="jukebox-dedication-content" style="display: none; padding: 0.65rem 0.85rem; background: rgba(201, 24, 24, 0.06); border: 1px dashed var(--stamp-red); margin-bottom: 0.5rem; text-align: center;">
        <div class="mono bold" style="font-size: 0.75rem; color: var(--stamp-red); line-height: 1.5; white-space: pre-line;">${esc(dedication.hiddenContent)}</div>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span class="mono bold" style="font-size: 0.575rem; letter-spacing: 0.12em; color: var(--ink-faint);">JUKEBOX ARCHIVE SELECTION</span>
        <span class="mono" style="font-size: 0.575rem; color: var(--ink-faint);">STEREO #45</span>
      </div>
    `;

    // Append compact barcode
    const barcodeEl = createBarcode(barcodeId, { height: 24, showDigits: true });
    stubContainer.appendChild(barcodeEl);

    const tearableJukebox = createTearablePaper({
      variant: 'jukebox',
      orientation: 'horizontal',
      position: '62%',
      primaryContent: primaryHtml,
      tearContent: stubContainer,
      tearLabel: stubLabel,
      showGrip: showGrip,
      onTornComplete: (event) => {
        const revealEl = stubContainer.querySelector('.jukebox-dedication-content');
        if (revealEl) {
          revealEl.style.display = 'block';
          revealEl.style.animation = 'fadeIn 0.35s ease-out forwards';
        }

        setTimeout(() => {
          sound.playStamp();
        }, 150);

        if (typeof onReveal === 'function') {
          onReveal(dedication.hiddenContent, event);
        }
      }
    });

    return tearableJukebox;
  }

  // Non-tearable standard jukebox strip
  const contentEl = document.createElement('div');
  contentEl.innerHTML = primaryHtml;

  const barcodeEl = createBarcode(barcodeId, { height: 26, showDigits: true });
  contentEl.appendChild(barcodeEl);

  const paperJukebox = createPaper('jukebox', {
    content: contentEl,
    barcode: false
  });

  return paperJukebox;
}

if (typeof window !== 'undefined') {
  window.renderJukebox = renderJukebox;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.renderJukebox = renderJukebox;
}
