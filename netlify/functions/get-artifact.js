/**
 * Netlify Function: get-artifact
 * Handles GET requests to retrieve a keepsake artifact by UUID from Supabase.
 * Keeps Supabase URL and anon keys completely private on the server.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Allow-Methods': 'GET, OPTIONS'
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

  if (!id || !UUID_REGEX.test(id)) {
    return new Response(
      JSON.stringify({ error: 'Invalid or missing artifact ID parameter.' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const cleanUrl = supabaseUrl.replace(/\/+$/, '');
    // The table is not readable directly; this function returns only the requested row
    const endpoint = `${cleanUrl}/rest/v1/rpc/get_artifact`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ target_id: id })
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

    return new Response(
      JSON.stringify({
        success: true,
        artifact: {
          id: artifact.id,
          format: artifact.format,
          content: artifact.content,
          created_at: artifact.created_at,
          opened_at: artifact.opened_at
        }
      }),
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60, s-maxage=300'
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
