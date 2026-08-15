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

  // Temporarily override overflow to avoid clipped captures on mobile
  const originalOverflow = targetEl.style.overflow;
  targetEl.style.overflow = 'visible';

  try {
    const dataUrl = await htmlToImage.toPng(targetEl, {
      pixelRatio,
      backgroundColor,
      cacheBust: true,
      // Skip audio/video elements and interactive grips from the capture
      filter: (node) => {
        if (!node || !node.tagName) return true;
        const tag = node.tagName.toLowerCase();
        if (tag === 'audio' || tag === 'video') return false;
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
