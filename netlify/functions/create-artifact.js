/**
 * Netlify Function: create-artifact
 * Handles POST requests to create a new keepsake artifact in Supabase.
 * Keeps Supabase URL and anon keys completely private on the server.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Accept',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const ALLOWED_FORMATS = ['receipt', 'ticket', 'telegram', 'jukebox', 'vinyl', 'combined'];
const MAX_PAYLOAD_BYTES = 250 * 1024; // 250 KB limit to prevent abuse

export default async function handler(req, context) {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: CORS_HEADERS
    });
  }

  if (req.method !== 'POST') {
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

  let bodyText;
  try {
    bodyText = await req.text();
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Failed to read request body.' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }

  if (bodyText.length > MAX_PAYLOAD_BYTES) {
    return new Response(JSON.stringify({ error: 'Payload size exceeds allowable limit.' }), {
      status: 413,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }

  let body;
  try {
    body = JSON.parse(bodyText);
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload.' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }

  const { format, content } = body || {};

  if (!format || !ALLOWED_FORMATS.includes(format)) {
    return new Response(
      JSON.stringify({ error: `Invalid or missing format. Supported formats: ${ALLOWED_FORMATS.join(', ')}` }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  if (!content || typeof content !== 'object') {
    return new Response(JSON.stringify({ error: 'Missing or invalid content payload.' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
    });
  }

  try {
    const cleanUrl = supabaseUrl.replace(/\/+$/, '');
    const endpoint = `${cleanUrl}/rest/v1/artifacts`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        format: format,
        content: content
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Supabase insert error:', response.status, errText);
      return new Response(
        JSON.stringify({ error: 'Failed to persist artifact to database.' }),
        { status: 502, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const insertedRows = await response.json();
    if (!Array.isArray(insertedRows) || insertedRows.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No row returned from database insert.' }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    const createdRecord = insertedRows[0];

    return new Response(
      JSON.stringify({
        success: true,
        id: createdRecord.id,
        format: createdRecord.format,
        created_at: createdRecord.created_at
      }),
      {
        status: 201,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' }
      }
    );
  } catch (err) {
    console.error('create-artifact handler exception:', err);
    return new Response(
      JSON.stringify({ error: 'Internal server error while saving artifact.' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }
}
