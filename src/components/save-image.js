/**
 * Save-as-Image Utility for Keepsake
 *
 * Uses html-to-image (loaded from CDN) to capture artifact DOM elements
 * as PNG images and trigger browser file downloads.
 * Works entirely client-side with no backend.
 */

// Lazily-loaded html-to-image module
let _htmlToImage = null;

/**
 * Dynamically imports html-to-image from esm.sh CDN.
 * Caches the module after the first load.
 * @returns {Promise<Object>} - The html-to-image module
 */
async function getHtmlToImage() {
  if (_htmlToImage) return _htmlToImage;
  _htmlToImage = await import('https://esm.sh/html-to-image@1.11.13');
  return _htmlToImage;
}

/**
 * Captures an artifact DOM element as a PNG and triggers a browser download.
 *
 * @param {HTMLElement} targetEl - The DOM element to capture
 * @param {string} filename - Download filename (e.g. 'keepsake-receipt.png')
 * @param {Object} [options]
 * @param {number} [options.pixelRatio=2] - Resolution multiplier for crisp output
 * @param {string} [options.backgroundColor='#fdfdfc'] - Background fill color
 * @returns {Promise<void>}
 */
export async function saveArtifactAsImage(targetEl, filename = 'keepsake-artifact.png', options = {}) {
  const {
    pixelRatio = 2,
    backgroundColor = '#fdfdfc'
  } = options;

  const htmlToImage = await getHtmlToImage();

  // Temporarily force overflow visible across target and wrappers
  const originalOverflow = targetEl.style.overflow;
  targetEl.style.overflow = 'visible';

  // Measure full visual bounding box of targetEl and all its children (including translated/rotated torn pieces)
  const targetRect = targetEl.getBoundingClientRect();
  let minX = targetRect.left;
  let minY = targetRect.top;
  let maxX = targetRect.right;
  let maxY = targetRect.bottom;

  const allDescendants = targetEl.querySelectorAll('*');
  allDescendants.forEach(el => {
    if (el.classList.contains('tear-grip') || el.style.display === 'none' || (el.offsetWidth === 0 && el.offsetHeight === 0)) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      if (rect.left < minX) minX = rect.left;
      if (rect.top < minY) minY = rect.top;
      if (rect.right > maxX) maxX = rect.right;
      if (rect.bottom > maxY) maxY = rect.bottom;
    }
  });

  const pad = 24;
  const captureWidth = Math.ceil(Math.max(targetEl.scrollWidth, targetEl.offsetWidth, maxX - minX) + pad * 2);
  const captureHeight = Math.ceil(Math.max(targetEl.scrollHeight, targetEl.offsetHeight, maxY - minY) + pad * 2);

  try {
    const dataUrl = await htmlToImage.toPng(targetEl, {
      pixelRatio,
      backgroundColor,
      cacheBust: true,
      width: captureWidth,
      height: captureHeight,
      style: {
        overflow: 'visible',
        padding: `${pad}px`,
        margin: '0 auto',
        boxSizing: 'border-box'
      },
      // Skip audio/video elements and interactive tear-grip scissors from the export
      filter: (node) => {
        if (!node || !node.tagName) return true;
        const tag = node.tagName.toLowerCase();
        if (tag === 'audio' || tag === 'video') return false;
        if (node.classList && (node.classList.contains('tear-grip') || node.classList.contains('btn-delete-row'))) return false;
        return true;
      }
    });

    // Trigger browser download
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    // Restore original overflow
    targetEl.style.overflow = originalOverflow;
  }
}

/**
 * Creates a styled "Save as Image" button consistent with the Keepsake design system.
 *
 * @param {Object} config
 * @param {Function} config.onClick - Click handler (receives the click event)
 * @param {string} [config.label='SAVE AS IMAGE'] - Button label text
 * @param {string} [config.id] - Optional element ID
 * @returns {HTMLButtonElement}
 */
export function createSaveImageButton({ onClick, label = 'SAVE AS IMAGE', id } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-outline btn-save-image';
  if (id) btn.id = id;
  btn.innerHTML = `<span class="save-image-icon">⬇</span> ${label}`;
  btn.setAttribute('aria-label', label);

  // Loading state management
  btn.addEventListener('click', async (e) => {
    if (btn.disabled) return;

    btn.disabled = true;
    const originalHtml = btn.innerHTML;
    btn.innerHTML = `<span class="save-image-icon save-image-spinner">◌</span> CAPTURING…`;
    btn.style.opacity = '0.7';

    try {
      await onClick(e);
    } catch (err) {
      console.error('Save as Image failed:', err);
      btn.innerHTML = `<span class="save-image-icon">✕</span> FAILED — RETRY`;
      setTimeout(() => {
        btn.innerHTML = originalHtml;
      }, 2000);
    } finally {
      btn.disabled = false;
      btn.style.opacity = '';
      // Restore label if not already changed by error handler
      if (!btn.innerHTML.includes('FAILED')) {
        btn.innerHTML = originalHtml;
      }
    }
  });

  return btn;
}
