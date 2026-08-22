/**
 * Keepsake Remote Artifact API Client
 * Facilitates saving and fetching artifacts via Netlify Functions backend proxy.
 */

const API_TIMEOUT_MS = 6000;

/**
 * Persist an artifact to the remote backend.
 * @param {string} format - The artifact format ('receipt', 'ticket', 'telegram', 'jukebox', 'vinyl', 'combined')
 * @param {object} content - The structured artifact JSON data
 * @returns {Promise<{success: boolean, id?: string, error?: string}>}
 */
export async function saveArtifact(format, content) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch('/.netlify/functions/create-artifact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ format, content }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errData.error || `Server responded with status ${response.status}`
      };
    }

    const data = await response.json();
    if (data && data.id) {
      return { success: true, id: data.id, format: data.format };
    }

    return { success: false, error: 'Malformed response from server.' };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      success: false,
      error: err.name === 'AbortError' ? 'Request timed out' : (err.message || 'Network error')
    };
  }
}

/**
 * Fetch a remote artifact by its unique UUID.
 * @param {string} id - The artifact UUID
 * @returns {Promise<{success: boolean, artifact?: {id: string, format: string, content: object}, error?: string}>}
 */
export async function fetchArtifact(id) {
  if (!id || typeof id !== 'string') {
    return { success: false, error: 'Invalid artifact identifier.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(`/.netlify/functions/get-artifact?id=${encodeURIComponent(id.trim())}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errData.error || `Server responded with status ${response.status}`
      };
    }

    const data = await response.json();
    if (data && data.artifact) {
      return { success: true, artifact: data.artifact };
    }

    return { success: false, error: 'Artifact data unavailable.' };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      success: false,
      error: err.name === 'AbortError' ? 'Request timed out' : (err.message || 'Network error')
    };
  }
}
