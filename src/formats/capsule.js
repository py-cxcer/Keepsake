/**
 * Time Capsule Format Renderer for Keepsake
 *
 * A sealed letter that cannot be opened before its date. While sealed it shows a
 * countdown; afterwards the strip tears off to reveal the letter.
 * For short links the server holds the letter back until the date, so it is not
 * in the page at all while sealed.
 */

import { createTearablePaper } from '../components/tear.js';
import { createBarcode } from '../components/barcode.js';
import { esc } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/** "14 FEB 2027 • 12:00 AM" in the reader's own time zone, or '' if there is no date. */
export function formatOpenDate(openAt) {
  const date = new Date(openAt);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day} • ${time}`.toUpperCase();
}

function formatTimeLeft(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(total / 86400);
  const pad = n => String(n).padStart(2, '0');
  const clock = `${pad(Math.floor(total / 3600) % 24)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
  if (days === 0) return clock;
  return `${days} ${days === 1 ? 'DAY' : 'DAYS'} ${clock}`;
}

/**
 * @param {Object} data - { id, title, to, from, openAt, tearReveal: { label, hiddenContent }, locked?, msLeft? }
 * @param {Object} [options]
 * @param {boolean} [options.showGrip=true] - false in the editor
 * @param {Function} [options.onReveal] - Called when the seal is torn
 * @param {Function} [options.onTimeUp] - Called once when a sealed capsule's countdown ends
 * @returns {HTMLDivElement} - Element with .isSealed, and .stopTyping() to stop the countdown
 */
export function renderCapsule(data = {}, options = {}) {
  const { showGrip = true, onReveal = null, onTimeUp = null } = options;
  const editor = !showGrip;
  const letter = data.tearReveal?.hiddenContent ?? '';

  // The server's answer wins; otherwise go by this device's clock
  const msLeft = typeof data.msLeft === 'number' ? data.msLeft : new Date(data.openAt).getTime() - Date.now();
  const sealed = !editor && (typeof data.locked === 'boolean' ? data.locked : msLeft > 0);

  const front = document.createElement('div');
  front.className = 'capsule-front';
  front.innerHTML = `
    <div class="capsule-banner">
      <div class="header-sans capsule-banner-title">TIME CAPSULE</div>
      <div class="mono bold capsule-label">SEALED LETTER • DO NOT OPEN EARLY</div>
    </div>
    <h2 class="header-sans capsule-title">${esc(data.title)}</h2>
    <div class="capsule-names">
      <div><div class="mono bold capsule-label">TO</div><div class="mono bold capsule-to">${esc(data.to)}</div></div>
      <div><div class="mono bold capsule-label">FROM</div><div class="mono bold capsule-from">${esc(data.from)}</div></div>
    </div>
    <div class="capsule-stamp">
      <div class="mono bold capsule-label">${sealed || editor ? 'OPENS ON' : 'OPENABLE SINCE'}</div>
      <div class="header-sans capsule-date">${esc(formatOpenDate(data.openAt))}</div>
    </div>
    ${sealed ? '<div class="mono bold capsule-countdown" role="timer"></div>' : ''}
  `;

  const slip = document.createElement('div');
  slip.className = 'capsule-slip';
  // While sealed the letter is never put in the page
  slip.innerHTML = sealed ? '' : `
    <div class="capsule-letter" style="display: none;">
      <div class="mono bold capsule-letter-text">${esc(letter)}</div>
    </div>
  `;
  slip.appendChild(createBarcode(data.id || 'CAPSULE', { height: 30, showDigits: true }));

  const paper = createTearablePaper({
    variant: 'capsule',
    orientation: 'horizontal',
    position: 'auto',
    primaryContent: front,
    tearContent: slip,
    tearLabel: data.tearReveal?.label || 'BREAK THE SEAL',
    showGrip: showGrip && !sealed,
    onTornComplete: () => {
      const box = slip.querySelector('.capsule-letter');
      if (box) {
        box.style.display = 'block';
        box.style.animation = 'fadeIn 0.35s ease-out forwards';
      }
      setTimeout(() => sound.playStamp(), 150);
      onReveal?.(letter);
    }
  });
  paper.isSealed = sealed;

  if (sealed) {
    const countdown = front.querySelector('.capsule-countdown');
    const deadline = Date.now() + Math.max(0, msLeft);
    let timer = null;
    const tick = () => {
      const left = deadline - Date.now();
      countdown.textContent = formatTimeLeft(left);
      if (left <= 0) {
        clearInterval(timer);
        setTimeout(() => onTimeUp?.(), 500);
      }
    };
    timer = setInterval(tick, 1000);
    tick();
    paper.stopTyping = () => clearInterval(timer);
  }

  return paper;
}
