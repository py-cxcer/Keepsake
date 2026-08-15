/**
 * Logo Component for Keepsake
 *
 * Renders an authentic vintage postal stamp / letterpress inline SVG wordmark.
 * Uses scalable vector paths, crisp typography tokens, and stamp accent styling.
 */

export function createLogoSvg(options = {}) {
  const { width = 148, height = 32, className = 'keepsake-logo' } = options;

  return `
    <svg class="${className}" width="${width}" height="${height}" viewBox="0 0 148 32" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Keepsake Logo">
      <!-- Outer Postmark / Letterpress Stamp Border -->
      <rect x="1" y="1" width="146" height="30" rx="1.5" stroke="currentColor" stroke-width="1.5" />
      
      <!-- Inner Perforation / Dotted Rule -->
      <rect x="4" y="4" width="140" height="24" rx="1" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2.5 2.5" opacity="0.45" />
      
      <!-- Decorative Stamp Accent Stars -->
      <text x="12.5" y="20.5" font-family="'Courier Prime', monospace" font-size="10" font-weight="700" fill="var(--stamp-red, #c91818)" text-anchor="middle">★</text>
      <text x="135.5" y="20.5" font-family="'Courier Prime', monospace" font-size="10" font-weight="700" fill="var(--stamp-red, #c91818)" text-anchor="middle">★</text>

      <!-- Primary Brand Wordmark -->
      <text x="74" y="21" font-family="'Barlow Condensed', 'Bebas Neue', sans-serif" font-weight="800" font-size="16" letter-spacing="0.26em" fill="currentColor" text-anchor="middle">KEEPSAKE</text>
      
      <!-- Miniature Perforated Tear Notch Motifs (Left & Right Midpoints) -->
      <circle cx="1" cy="16" r="2.5" fill="var(--bg-page, #f3f2ee)" stroke="currentColor" stroke-width="1" />
      <circle cx="147" cy="16" r="2.5" fill="var(--bg-page, #f3f2ee)" stroke="currentColor" stroke-width="1" />
    </svg>
  `;
}

export function renderLogo(container, options = {}) {
  if (typeof container === 'string') {
    container = document.querySelector(container);
  }
  if (!container) return;
  container.innerHTML = createLogoSvg(options);
}

if (typeof window !== 'undefined') {
  window.createLogoSvg = createLogoSvg;
  window.renderLogo = renderLogo;
  window.Keepsake = window.Keepsake || {};
  window.Keepsake.createLogoSvg = createLogoSvg;
  window.Keepsake.renderLogo = renderLogo;
}
