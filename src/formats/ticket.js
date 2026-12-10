/**
 * Ticket / Boarding Pass Format Renderer for Keepsake
 *
 * Renders wide boarding-pass style paper artifacts from JSON data schema,
 * featuring structured grid typography, flight/event badges, and a vertical
 * perforated tear-off stub to accept date proposals or confirm attendance.
 */

import { createPaper } from '../components/paper.js';
import { createTearablePaper } from '../components/tear.js';
import { createBarcode } from '../components/barcode.js';
import { esc } from '../components/safety.js';
import { sound } from '../audio/audio.js';

/**
 * Builds the primary left boarding-pass body HTML.
 * @param {Object} data - Ticket data schema
 * @returns {string} - HTML string
 */
export function buildTicketBodyHtml(data = {}) {
  const { header = {}, fields = {} } = data;

  const org = header.org ?? 'PICTURESQUE AIR';
  const eventTitle = header.eventTitle ?? 'BOARDING PASS';
  const flight = fields.flight ?? 'SZ818';
  const passenger = fields.passenger ?? 'GUEST';
  const from = fields.from ?? 'ORIGIN';
  const to = fields.to ?? 'DESTINATION';
  const date = fields.date ?? '02JUL';
  const time = fields.time ?? '18:30';
  const gate = fields.gate ?? 'GSZ';
  const seat = fields.seat ?? 'ZONE G';
  const fare = fields.fare ?? 'COMPLIMENTARY';

  return `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid var(--ink-black); padding-bottom: 0.4rem; margin-bottom: 0.6rem; gap: 0.75rem;">
      <div style="flex: 1; min-width: 0;">
        <div class="mono bold ticket-org" style="font-size: 0.625rem; letter-spacing: 0.12em; color: var(--ink-faint);">${esc(org)}</div>
        <div class="header-sans ticket-event-title" style="font-size: 1.5rem; letter-spacing: 0.08em; line-height: 0.95; margin-top: 0.15rem;">${esc(eventTitle)}</div>
      </div>
      <div class="text-right" style="flex-shrink: 0;">
        <div class="header-sans ticket-flight" style="font-size: 1.05rem; border: 1.5px solid var(--ink-black); padding: 0.1rem 0.45rem; display: inline-block;">${esc(flight)}</div>
        <div class="mono" style="font-size: 0.6rem; margin-top: 0.15rem; color: var(--ink-secondary);">PRIORITY CLASS</div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1.8fr 1.1fr 1.1fr; gap: 0.65rem; margin-bottom: 0.5rem;">
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.12em;">PASSENGER</div>
        <div class="header-sans ticket-passenger" style="font-size: 1.15rem; margin-top: 0.1rem;">${esc(passenger)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.12em;">FROM</div>
        <div class="header-sans ticket-from" style="font-size: 1.15rem; margin-top: 0.1rem;">${esc(from)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.12em;">TO</div>
        <div class="header-sans ticket-to" style="font-size: 1.15rem; margin-top: 0.1rem;">${esc(to)}</div>
      </div>
    </div>

    <hr class="dashed-rule" style="margin: 0.45rem 0;">

    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1.3fr; gap: 0.5rem; align-items: center;">
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.1em;">DATE</div>
        <div class="mono bold ticket-date" style="font-size: 0.775rem;">${esc(date)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.1em;">TIME</div>
        <div class="mono bold ticket-time" style="font-size: 0.775rem;">${esc(time)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.1em;">GATE / SEAT</div>
        <div class="mono bold ticket-gate-seat" style="font-size: 0.775rem;">${esc(seat ? `${gate} • ${seat}` : gate)}</div>
      </div>
      <div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); letter-spacing: 0.1em;">FARE</div>
        <div class="header-sans ticket-fare" style="font-size: 1.1rem;">${esc(fare)}</div>
      </div>
    </div>
  `;
}

/**
 * Renders a full ticket paper artifact from JSON schema data.
 * @param {Object} data - Ticket JSON schema data
 * @param {Object} [options]
 * @param {boolean} [options.showGrip=true] - Whether to show the tear scissor grip tab
 * @param {Function} [options.onAccept] - Callback fired when stub is torn off to accept
 * @returns {HTMLDivElement} - Rendered ticket DOM element
 */
export function renderTicket(data = {}, options = {}) {
  const { onAccept = null, showGrip = true } = options;
  const fields = data.fields || {};
  const stub = data.stub || null;
  const stubFlight = fields.flight ?? 'SZ818';
  const stubSeat = fields.seat ?? 'ZONE G';
  const barcodeId = data.id || `${fields.flight || 'SZ818'}-${fields.date || '02JUL'}`;

  const primaryHtml = buildTicketBodyHtml(data);

  if (stub) {
    const stubLabel = stub.label || 'TEAR STUB';
    const confirmMessage = stub.confirmationMessage ?? '✓ INVITATION ACCEPTED!';

    // Detachable right-hand stub
    const stubContainer = document.createElement('div');
    stubContainer.className = 'ticket-stub-slip';
    stubContainer.innerHTML = `
      <div style="text-align: center;">
        <div class="header-sans" style="font-size: 1.05rem; border-bottom: 1.5px solid var(--ink-black); padding-bottom: 0.2rem; margin-bottom: 0.35rem;">BOARDING STUB</div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint);">PASSENGER</div>
        <div class="mono bold ticket-stub-passenger" style="font-size: 0.7rem;">${esc(fields.passenger ?? 'GUEST')}</div>
        <div class="mono bold" style="font-size: 0.575rem; color: var(--ink-faint); margin-top: 0.25rem;">FLIGHT / SEAT</div>
        <div class="header-sans ticket-stub-flight-seat" style="font-size: 1rem;">${esc(stubSeat ? `${stubFlight} • ${stubSeat}` : stubFlight)}</div>
      </div>

      <div class="ticket-confirm-tag" style="display: none; padding: 0.4rem; background: rgba(201, 24, 24, 0.08); border: 1px dashed var(--stamp-red); margin: 0.5rem 0; text-align: center;">
        <div class="mono bold" style="font-size: 0.65rem; color: var(--stamp-red); letter-spacing: 0.05em;">${esc(confirmMessage)}</div>
      </div>
    `;

    // Append barcode to stub
    const barcodeEl = createBarcode(barcodeId, { height: 26, showDigits: true });
    stubContainer.appendChild(barcodeEl);

    const tearableTicket = createTearablePaper({
      variant: 'ticket',
      orientation: 'vertical',
      position: '68%',
      primaryContent: primaryHtml,
      tearContent: stubContainer,
      tearLabel: stubLabel,
      showGrip: showGrip,
      onTornComplete: (event) => {
        const confirmEl = stubContainer.querySelector('.ticket-confirm-tag');
        if (confirmEl && confirmMessage) {
          confirmEl.style.display = 'block';
          confirmEl.style.animation = 'fadeIn 0.35s ease-out forwards';
        }

        setTimeout(() => {
          sound.playStamp();
        }, 150);

        if (typeof onAccept === 'function') {
          onAccept(confirmMessage, event);
        }
      }
    });

    return tearableTicket;
  }

  // Non-tearable standard boarding pass
  const contentEl = document.createElement('div');
  contentEl.innerHTML = primaryHtml;

  const barcodeEl = createBarcode(barcodeId, { height: 32, showDigits: true });
  contentEl.appendChild(barcodeEl);

  const paperTicket = createPaper('ticket', {
    content: contentEl,
    barcode: false
  });

  return paperTicket;
}

if (typeof window !== 'undefined') {
  window.renderTicket = renderTicket;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.renderTicket = renderTicket;
}
