/**
 * Receipt Format Renderer for Keepsake
 *
 * Renders thermal receipt paper artifacts from JSON data schema,
 * with deterministic barcode generation, tabular row leaders, and
 * optional perforated tear-to-reveal secret stubs.
 */

import { createPaper } from '../components/paper.js';
import { createTearablePaper } from '../components/tear.js';
import { createBarcode } from '../components/barcode.js';
import { esc } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/**
 * Builds the HTML content for the receipt body (header, item rows, total).
 * @param {Object} data - Receipt JSON data
 * @returns {string} - HTML string
 */
export function buildReceiptBodyHtml(data, { editor = false } = {}) {
  const { header = {}, rows = [], footer = {} } = data;

  // The editor keeps blank fields on the paper so they can be typed into again
  const title = header.title ?? 'RECEIPT';
  const subtitle = header.subtitle || editor ? `<div class="mono bold receipt-subtitle" style="font-size: 0.75rem; margin-top: 0.25rem;">${esc(header.subtitle)}</div>` : '';
  const address = header.address || editor ? `<div class="mono receipt-address" style="font-size: 0.7rem; color: var(--ink-secondary); margin-top: 0.2rem;">${esc(header.address).replace(/\n/g, '<br>')}</div>` : '';
  
  const dateParts = [];
  if (header.date) dateParts.push(header.date);
  if (header.time) dateParts.push(header.time);
  const dateTimeHtml = dateParts.length > 0 || editor ? `<div class="mono receipt-datetime" style="font-size: 0.7rem; margin-top: 0.35rem;">${esc(dateParts.join(' • '))}</div>` : '';

  const rowsHtml = (Array.isArray(rows) ? rows : []).map(row => `
    <div class="tabular-row">
      <span class="tabular-label">${esc(row?.label)}</span>
      <span class="tabular-leader"></span>
      <span class="tabular-value">${esc(row?.value)}</span>
    </div>
  `).join('');

  const totalHtml = footer.total || editor ? `
    <hr class="dotted-rule">
    <div class="tabular-row bold" style="font-size: 0.875rem;">
      <span class="tabular-label">TOTAL:</span>
      <span class="tabular-leader"></span>
      <span class="tabular-value">${esc(footer.total)}</span>
    </div>
  ` : '';

  return `
    <div class="text-center" style="margin-bottom: 0.75rem;">
      <h2 class="header-sans" style="font-size: 1.5rem; letter-spacing: 0.15em;">${esc(title)}</h2>
      ${subtitle}
      ${address}
      ${dateTimeHtml}
    </div>

    <hr class="dotted-rule">

    <div style="display: flex; flex-direction: column; gap: 0.35rem; margin: 0.5rem 0;">
      ${rowsHtml}
    </div>

    ${totalHtml}
  `;
}

/**
 * Renders a full receipt DOM element from JSON schema data.
 * @param {Object} data - Receipt JSON data schema
 * @param {Object} [options]
 * @param {boolean} [options.showGrip=true] - Whether to show the tear scissor grip tab
 * @param {Function} [options.onReveal] - Callback fired when tear-reveal is completed
 * @returns {HTMLDivElement} - Rendered receipt DOM element
 */
export function renderReceipt(data = {}, options = {}) {
  const { onReveal = null, showGrip = true } = options;
  const barcodeId = data.id || '0301199412562126';
  const editor = !showGrip;
  const hasTearReveal = Boolean(data.tearReveal && (data.tearReveal.hiddenContent || editor));

  if (hasTearReveal) {
    const primaryHtml = buildReceiptBodyHtml(data, { editor });
    const tearLabel = data.tearReveal.label || 'TEAR FOR REVEAL';
    const noteText = data.footer?.note || editor ? `<div class="mono text-center receipt-note" style="font-size: 0.7rem; margin-bottom: 0.75rem; line-height: 1.4; color: var(--ink-secondary);">${esc(data.footer?.note).replace(/\n/g, '<br>')}</div>` : '';

    // Slip initial teaser content
    const stubContainer = document.createElement('div');
    stubContainer.className = 'receipt-tear-slip';
    stubContainer.innerHTML = `
      ${noteText}
      <div class="receipt-reveal-content" style="display: none; padding: 0.75rem; background: rgba(201, 24, 24, 0.05); border: 1px dashed var(--stamp-red); margin-bottom: 0.75rem; text-align: center;">
        <div class="mono bold" style="font-size: 0.775rem; color: var(--stamp-red); line-height: 1.5; white-space: pre-line;">${esc(data.tearReveal.hiddenContent)}</div>
      </div>
    `;

    // Append deterministic barcode to slip
    const barcodeEl = createBarcode(barcodeId, { height: 38, showDigits: true });
    stubContainer.appendChild(barcodeEl);

    const tearableReceipt = createTearablePaper({
      variant: 'receipt',
      orientation: 'horizontal',
      position: '66%',
      primaryContent: primaryHtml,
      tearContent: stubContainer,
      tearLabel: tearLabel,
      showGrip: showGrip,
      onTornComplete: (event) => {
        // Reveal the secret content on slip
        const revealEl = stubContainer.querySelector('.receipt-reveal-content');
        if (revealEl) {
          revealEl.style.display = 'block';
          revealEl.style.animation = 'fadeIn 0.35s ease-out forwards';
        }

        // Play secondary stamp sound for revelation feedback
        setTimeout(() => {
          sound.playStamp();
        }, 150);

        if (typeof onReveal === 'function') {
          onReveal(data.tearReveal.hiddenContent, event);
        }
      }
    });

    return tearableReceipt;
  }

  // Standard non-tearable receipt
  const contentEl = document.createElement('div');
  contentEl.innerHTML = buildReceiptBodyHtml(data, { editor });

  if (data.footer?.note) {
    const noteEl = document.createElement('div');
    noteEl.className = 'mono text-center';
    noteEl.style.fontSize = '0.7rem';
    noteEl.style.marginTop = '1rem';
    noteEl.style.lineHeight = '1.4';
    noteEl.style.color = 'var(--ink-secondary)';
    noteEl.innerHTML = esc(data.footer.note).replace(/\n/g, '<br>');
    contentEl.appendChild(noteEl);
  }

  // Barcode
  const barcodeEl = createBarcode(barcodeId, { height: 42, showDigits: true });
  contentEl.appendChild(barcodeEl);

  const paperReceipt = createPaper('receipt', {
    content: contentEl,
    barcode: false
  });

  return paperReceipt;
}

if (typeof window !== 'undefined') {
  window.renderReceipt = renderReceipt;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.renderReceipt = renderReceipt;
}
