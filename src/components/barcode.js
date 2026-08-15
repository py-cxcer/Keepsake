/**
 * Deterministic Barcode SVG Generator
 * Generates high-contrast Code-128 style thermal barcode SVGs
 * derived deterministically from any input string without external dependencies.
 */

/**
 * Computes a simple deterministic 32-bit hash for a string.
 * @param {string} str
 * @returns {number}
 */
function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Generates an SVG element containing deterministic barcode bars.
 * @param {string} text - Identifier string to encode
 * @param {Object} [options]
 * @param {number} [options.height=44] - Height of bars in pixels
 * @param {number} [options.width=240] - Width of the barcode container
 * @param {boolean} [options.showDigits=true] - Whether to render text digits below
 * @returns {HTMLDivElement} - Barcode container element
 */
export function createBarcode(text = '0301199412562126', options = {}) {
  const {
    height = 40,
    width = 240,
    showDigits = true
  } = options;

  const container = document.createElement('div');
  container.className = 'barcode-placeholder';

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', height.toString());
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.display = 'block';

  // Deterministic PRNG seeded by text hash
  let seed = hashString(text);
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Build bars pattern: start with guard bars
  const bars = [];
  let currentX = 8;
  const barWidths = [1.5, 2.5, 3.5, 4.5];
  const spaceWidths = [1.5, 2.5, 3.5];

  // Start guard
  bars.push({ x: currentX, w: 2 });
  currentX += 4;
  bars.push({ x: currentX, w: 2 });
  currentX += 5;

  while (currentX < width - 16) {
    const barW = barWidths[Math.floor(nextRand() * barWidths.length)];
    bars.push({ x: currentX, w: barW });
    const spaceW = spaceWidths[Math.floor(nextRand() * spaceWidths.length)];
    currentX += barW + spaceW;
  }

  // End guard
  bars.push({ x: width - 12, w: 2 });
  bars.push({ x: width - 7, w: 2 });

  // Render bars as rect elements
  bars.forEach(bar => {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', bar.x.toFixed(1));
    rect.setAttribute('y', '0');
    rect.setAttribute('width', bar.w.toFixed(1));
    rect.setAttribute('height', height.toString());
    rect.setAttribute('fill', '#0d0d0f');
    svg.appendChild(rect);
  });

  container.appendChild(svg);

  if (showDigits) {
    const digitsEl = document.createElement('div');
    digitsEl.className = 'barcode-digits';
    digitsEl.textContent = text;
    container.appendChild(digitsEl);
  }

  return container;
}

if (typeof window !== 'undefined') {
  window.createBarcode = createBarcode;
}
