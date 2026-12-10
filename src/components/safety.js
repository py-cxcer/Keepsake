/**
 * Guards for artifact data, which can come from anyone via a shared link.
 */

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Escapes a value for use inside innerHTML text or a quoted attribute.
 * @param {*} value
 * @returns {string}
 */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => HTML_ESCAPES[c]);
}

/**
 * Returns the URL (upgraded to https) if it points to Spotify or YouTube, otherwise ''.
 * @param {*} raw
 * @returns {string}
 */
export function safeTrackUrl(raw) {
  try {
    const url = new URL(String(raw ?? '').trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    const allowed = url.hostname === 'youtu.be' || /(^|\.)(spotify\.com|youtube\.com)$/.test(url.hostname);
    if (!allowed) return '';
    url.protocol = 'https:';
    return url.href;
  } catch {
    return '';
  }
}
