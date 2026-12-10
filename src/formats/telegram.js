/**
 * Telegram Format Renderer for Keepsake
 *
 * Renders vintage telegraph / cablegram paper artifacts from JSON data schema,
 * featuring printed form-field labels, ruled line backgrounds, animated typewriter/clacking
 * text reveal, and optional horizontal perforated pull-tab for secrets.
 */

import { createPaper } from '../components/paper.js';
import { createTearablePaper } from '../components/tear.js';
import { createBarcode } from '../components/barcode.js';
import { esc } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/**
 * Animates text typing into a target container with authentic typewriter clack audio.
 * @param {HTMLElement} targetEl - Container DOM element to receive typed characters
 * @param {string} fullText - The full message string to type
 * @param {Object} [options]
 * @param {number} [options.speed=28] - Delay per character in milliseconds
 * @param {boolean} [options.audio=true] - Whether to synthesize typewriter clacks
 * @param {Function} [options.onComplete] - Callback on completion
 * @returns {Object} - Controls { cancel, completeImmediately }
 */
export function animateTypewriter(targetEl, fullText, options = {}) {
  const {
    speed = 30,
    audio = true,
    onComplete = null
  } = options;

  let index = 0;
  let timerId = null;
  targetEl.textContent = '';

  const step = () => {
    if (index < fullText.length) {
      const char = fullText[index];
      targetEl.textContent += char;

      // Play audio on non-whitespace characters
      if (audio && char.trim().length > 0) {
        sound.playClack();
      }

      index++;
      // Variable typing delay for organic mechanical cadence
      const delay = char === ' ' ? speed * 0.5 : (char === '.' ? speed * 2.5 : speed + (Math.random() * 12 - 6));
      timerId = setTimeout(step, Math.max(10, delay));
    } else {
      if (typeof onComplete === 'function') {
        onComplete();
      }
    }
  };

  timerId = setTimeout(step, 100);

  return {
    cancel: () => {
      if (timerId) clearTimeout(timerId);
    },
    completeImmediately: () => {
      if (timerId) clearTimeout(timerId);
      targetEl.textContent = fullText;
      if (typeof onComplete === 'function') onComplete();
    }
  };
}

/**
 * Builds the top form-field layout HTML for the telegram.
 * @param {Object} fields - Telegram field values
 * @returns {string} - HTML string
 */
export function buildTelegramHeaderHtml(fields = {}) {
  const service = fields.service ?? 'WESTERN UNION TELEGRAPH CO.';
  const origin = fields.origin ?? 'NEW YORK NY #4';
  const date = fields.date ?? '14-OCT-1928';
  const to = fields.to ?? 'ARTHUR CONAN, 221B BAKER ST, LONDON';
  const from = fields.from ?? 'WATSON';

  return `
    <div style="border: 2px solid var(--ink-black); padding: 0.4rem 0.6rem; text-align: center; margin-bottom: 0.85rem;">
      <div class="header-sans" style="font-size: 1.35rem; letter-spacing: 0.15em; line-height: 1;">${esc(service)}</div>
      <div class="mono bold" style="font-size: 0.65rem; letter-spacing: 0.12em; margin-top: 0.2rem;">TELEGRAPHIC DISPATCH & CABLE SERVICE</div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.65rem; border-bottom: 1.5px solid var(--ink-black); padding-bottom: 0.5rem;">
      <div>
        <div class="mono bold" style="font-size: 0.6rem; color: var(--ink-faint); letter-spacing: 0.15em;">ORIGIN STATION:</div>
        <div class="mono" style="font-size: 0.75rem; font-weight: 700; border-bottom: 1px dotted rgba(0,0,0,0.3); padding-bottom: 1px;">${esc(origin)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.6rem; color: var(--ink-faint); letter-spacing: 0.15em;">FILED DATE / TIME:</div>
        <div class="mono" style="font-size: 0.75rem; font-weight: 700; border-bottom: 1px dotted rgba(0,0,0,0.3); padding-bottom: 1px;">${esc(date)}</div>
      </div>
    </div>

    <div style="margin-bottom: 0.75rem;">
      <div class="mono bold" style="font-size: 0.6rem; color: var(--ink-faint); letter-spacing: 0.15em;">TO (RECIPIENT & ADDRESS):</div>
      <div class="mono" style="font-size: 0.8rem; font-weight: 700; border-bottom: 1px dotted rgba(0,0,0,0.3); padding-bottom: 2px; line-height: 1.3;">${esc(to)}</div>
    </div>
  `;
}

/**
 * Renders a full telegram paper artifact from JSON schema data.
 * @param {Object} data - Telegram JSON data schema
 * @param {Object} [options]
 * @param {boolean} [options.animate=true] - Whether to trigger the typewriter animation
 * @param {boolean} [options.showGrip=true] - Whether to show the scissors grip tab
 * @param {Function} [options.onReveal] - Callback when pull-tab is torn
 * @returns {HTMLDivElement} - Rendered telegram DOM element
 */
export function renderTelegram(data = {}, options = {}) {
  const {
    animate = true,
    showGrip = true,
    onReveal = null
  } = options;

  const fields = data.fields || {};
  const bodyText = (data.body || '').toUpperCase();
  const pullTab = data.pullTab || null;
  const barcodeId = data.id || `TEL-${fields.date || '1928'}`;

  // Primary body container
  const primaryContainer = document.createElement('div');
  primaryContainer.innerHTML = buildTelegramHeaderHtml(fields);

  // Message field label & container
  const messageLabel = document.createElement('div');
  messageLabel.className = 'mono bold';
  messageLabel.style.fontSize = '0.6rem';
  messageLabel.style.color = 'var(--ink-faint)';
  messageLabel.style.letterSpacing = '0.15em';
  messageLabel.style.marginTop = '0.4rem';
  messageLabel.textContent = 'TELEGRAPHIC MESSAGE:';
  primaryContainer.appendChild(messageLabel);

  const messageBox = document.createElement('div');
  messageBox.className = 'telegram-message-box';
  messageBox.style.background = 'rgba(255, 255, 255, 0.7)';
  messageBox.style.border = '1px dashed rgba(24, 24, 27, 0.35)';
  messageBox.style.padding = '0.85rem 1rem';
  messageBox.style.margin = '0.35rem 0 0.85rem';
  messageBox.style.minHeight = '90px';
  messageBox.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.04)';

  const typedTextEl = document.createElement('div');
  typedTextEl.className = 'mono bold';
  typedTextEl.style.fontSize = '0.85rem';
  typedTextEl.style.lineHeight = '1.75';
  typedTextEl.style.letterSpacing = '0.06em';
  typedTextEl.style.color = 'var(--ink-black)';
  typedTextEl.style.textTransform = 'uppercase';

  if (!animate) {
    typedTextEl.textContent = bodyText;
  }

  messageBox.appendChild(typedTextEl);
  primaryContainer.appendChild(messageBox);

  // Sender sign-off
  const senderEl = document.createElement('div');
  senderEl.style.display = 'flex';
  senderEl.style.justifyContent = 'space-between';
  senderEl.style.alignItems = 'center';
  senderEl.innerHTML = `
    <div class="mono bold" style="font-size: 0.75rem;">
      <span style="color: var(--ink-faint); font-size: 0.6rem;">SIGNED:</span> ${esc((fields.from ?? 'SENDER').toUpperCase())}
    </div>
    <div class="mono" style="font-size: 0.65rem; color: var(--ink-faint); letter-spacing: 0.1em;">
      [OFFICIAL SEAL]
    </div>
  `;
  primaryContainer.appendChild(senderEl);

  let paperElement = null;

  if (pullTab && (pullTab.hiddenContent || !showGrip)) {
    const pullTabLabel = pullTab.label || 'TEAR CIPHER SEAL';

    // Detachable bottom slip
    const stubContainer = document.createElement('div');
    stubContainer.className = 'telegram-pulltab-slip';
    stubContainer.innerHTML = `
      <div class="telegram-hidden-cipher" style="display: none; padding: 0.75rem; background: rgba(201, 24, 24, 0.06); border: 1px dashed var(--stamp-red); margin-bottom: 0.75rem; text-align: center;">
        <div class="mono bold" style="font-size: 0.75rem; color: var(--stamp-red); line-height: 1.55; white-space: pre-line;">${esc(pullTab.hiddenContent)}</div>
      </div>
    `;

    // Append barcode
    const barcodeEl = createBarcode(barcodeId, { height: 32, showDigits: true });
    stubContainer.appendChild(barcodeEl);

    paperElement = createTearablePaper({
      variant: 'telegram',
      orientation: 'horizontal',
      position: '70%',
      primaryContent: primaryContainer,
      tearContent: stubContainer,
      tearLabel: pullTabLabel,
      showGrip: showGrip,
      onTornComplete: (event) => {
        const cipherEl = stubContainer.querySelector('.telegram-hidden-cipher');
        if (cipherEl) {
          cipherEl.style.display = 'block';
          cipherEl.style.animation = 'fadeIn 0.35s ease-out forwards';
        }

        setTimeout(() => {
          sound.playStamp();
        }, 150);

        if (typeof onReveal === 'function') {
          onReveal(pullTab.hiddenContent, event);
        }
      }
    });
  } else {
    // Non-tearable standard telegram
    const barcodeEl = createBarcode(barcodeId, { height: 34, showDigits: true });
    primaryContainer.appendChild(barcodeEl);

    paperElement = createPaper('telegram', {
      content: primaryContainer,
      barcode: false
    });
  }

  // Trigger typewriter reveal if enabled
  if (animate && bodyText.length > 0) {
    let typing = null;
    const startTimer = setTimeout(() => {
      typing = animateTypewriter(typedTextEl, bodyText, {
        speed: 28,
        audio: true
      });
    }, 180);

    // Call before discarding the element, or the typing and clacks carry on
    paperElement.stopTyping = () => {
      clearTimeout(startTimer);
      typing?.cancel();
    };
  }

  return paperElement;
}

if (typeof window !== 'undefined') {
  window.renderTelegram = renderTelegram;
  window.animateTypewriter = animateTypewriter;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.renderTelegram = renderTelegram;
}
