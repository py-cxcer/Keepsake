/**
 * Netlify Function: get-artifact
 * Handles GET requests to retrieve a keepsake artifact by its short code or UUID from Supabase.
 * Keeps Supabase URL and anon keys completely private on the server.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Allow-Methods': 'GET, OPTIONS'
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CODE_REGEX = /^[a-km-np-z2-9]{10}$/;

// A time capsule's letter stays on the server until its date. While sealed, only
// the outside of the envelope is sent. The server's clock decides, not the reader's.
function sealCapsule(content) {
  const msLeft = Date.parse(content.openAt) - Date.now();
  if (!(msLeft > 0)) return { ...content, locked: false };
  const { id, title, to, from, openAt, tearReveal } = content;
  return { id, title, to, from, openAt, tearReveal: { label: tearReveal?.label }, locked: true, msLeft };
}

export default async function handler(req, context) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: CORS_HEADERS
    });
  }

  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables.');
    return new Response(
      JSON.stringify({ error: 'Server database configuration is missing.' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  // Parse id query param from URL
  const requestUrl = new URL(req.url);
  const id = requestUrl.searchParams.get('id');

  const isCode = CODE_REGEX.test(id || '');

  if (!isCode && !UUID_REGEX.test(id || '')) {
    return new Response(
      JSON.stringify({ error: 'Invalid or missing artifact ID parameter.' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const cleanUrl = supabaseUrl.replace(/\/+$/, '');
    // The table is not readable directly; this function returns only the requested row
    // Links made before short codes carry the UUID
    const endpoint = `${cleanUrl}/rest/v1/rpc/${isCode ? 'get_artifact_by_code' : 'get_artifact'}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(isCode ? { target_code: id } : { target_id: id })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Supabase fetch error:', response.status, errText);
      return new Response(
        JSON.stringify({ error: 'Failed to retrieve artifact from database.' }),
        { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Artifact not found.' }),
        { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const artifact = rows[0];
    const content = artifact.format === 'capsule' ? sealCapsule(artifact.content) : artifact.content;

    return new Response(
      JSON.stringify({
        success: true,
        artifact: {
          id: artifact.id,
          format: artifact.format,
          content,
          created_at: artifact.created_at,
          opened_at: artifact.opened_at
        }
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/json',
          // A cached "sealed" answer would outlast the seal
          'Cache-Control': content.locked ? 'no-store' : 'public, max-age=60, s-maxage=300'
        }
      }
    );
  } catch (err) {
    console.error('get-artifact handler exception:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error while fetching artifact.' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
}
