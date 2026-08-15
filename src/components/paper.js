/**
 * Base Paper Component Generator
 * 
 * Creates a tactile paper container element with SVG noise texture,
 * soft fold crease shadows, high-contrast black ink, and variant proportions.
 *
 * @param {('receipt'|'ticket'|'telegram')} variant - Paper size & aspect variant
 * @param {Object} [options] - Configuration options
 * @param {string|HTMLElement|Array<HTMLElement>} [options.content] - HTML string or DOM nodes to append inside
 * @param {boolean|string} [options.barcode=true] - Whether to render a barcode strip (or custom digits string)
 * @param {string} [options.className] - Additional CSS classes
 * @returns {HTMLDivElement} - The created .paper DOM container
 */
export function createPaper(variant = 'receipt', options = {}) {
    const {
        content = '',
        barcode = true,
        className = ''
    } = options;

    const validVariants = ['receipt', 'ticket', 'telegram', 'jukebox', 'vinyl'];
    const activeVariant = validVariants.includes(variant) ? variant : 'receipt';

    // Outer paper surface container
    const paperEl = document.createElement('div');
    paperEl.className = `paper paper--${activeVariant} ${className}`.trim();
    paperEl.dataset.paperVariant = activeVariant;

    // Inner content container (sits above texture & fold shadow overlays)
    const contentEl = document.createElement('div');
    contentEl.className = 'paper-content';

    // Inject content if provided
    if (typeof content === 'string') {
        contentEl.innerHTML = content;
    } else if (content instanceof HTMLElement) {
        contentEl.appendChild(content);
    } else if (Array.isArray(content)) {
        content.forEach((node) => {
            if (node instanceof HTMLElement) contentEl.appendChild(node);
        });
    }

    // Append barcode placeholder strip if enabled and not already supplied
    if (barcode && !contentEl.querySelector('.barcode-placeholder')) {
        const digits = typeof barcode === 'string' ? barcode : '0301199412562126';
        const barcodeEl = document.createElement('div');
        barcodeEl.className = 'barcode-placeholder';
        barcodeEl.innerHTML = `
      <div class="barcode-bars" aria-hidden="true"></div>
      <div class="barcode-digits">${digits}</div>
    `;
        contentEl.appendChild(barcodeEl);
    }

    paperEl.appendChild(contentEl);
    return paperEl;
}

// Global browser window fallback for script tags
if (typeof window !== 'undefined') {
    window.createPaper = createPaper;
    window.Keepsake = window.Keepsake || {};
    window.Keepsake.createPaper = createPaper;
}
