/*
 * create-staff.js  —  secure staff creation (Netlify Function)
 * ------------------------------------------------------------
 * Only an AUTHENTICATED ADMIN may call this. It verifies the caller's
 * session, checks they are an admin, then creates the new auth user
 * (via the service-role Admin API) and the matching staff row.
 *
 * The service-role key is read from ENVIRONMENT VARIABLES only — it
 * is NEVER shipped to the browser. Set these in the host:
 *   SUPABASE_URL
 *   SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * PORTABILITY: this file uses only the global `fetch` (Node 18+).
 * For Cloudflare Pages, copy the `handler()` body into
 * functions/create-staff.js exporting `onRequestPost` (see README).
 */

async function handler(event) {
  const URL = process.env.SUPABASE_URL;
  const ANON = process.env.SUPABASE_ANON_KEY;
  const SRV = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL || !ANON || !SRV) {
    return json(500, { error: 'Server not configured (missing Supabase env vars).' });
  }
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  // Origin allow-list: reject browser calls from other sites. This stops
  // cross-site browser abuse, not scripts (scripts don't send Origin).
  const SITE_URL = process.env.SITE_URL; // e.g. https://abomultipower.netlify.app
  if (SITE_URL) {
    const origin = event.headers.origin || '';
    if (origin && origin !== SITE_URL) return json(403, { error: 'Forbidden origin' });
  }

  const auth = event.headers.authorization || event.headers.Authorization || '';
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'Missing auth token' });
  const token = auth.slice(7).trim();

  // 1) confirm the caller is a real, logged-in user
  let caller;
  try {
    const r = await fetch(`${URL}/auth/v1/user`, {
      headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return json(401, { error: 'Invalid token' });
    caller = await r.json();
  } catch {
    return json(401, { error: 'Auth check failed' });
  }
  if (!caller || !caller.id) return json(401, { error: 'Invalid token' });

  // 2) confirm the caller is an admin (service-role lookup bypasses RLS)
  const adminRes = await fetch(`${URL}/rest/v1/staff?select=role&id=eq.${caller.id}`, {
    headers: { apikey: SRV, Authorization: `Bearer ${SRV}` },
  });
  const adminRows = await adminRes.json();
  if (!adminRows.length || adminRows[0].role !== 'admin') {
    return json(403, { error: 'Only an administrator can create staff' });
  }

  // 3) validate input
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { error: 'Bad JSON' }); }
  const email = String(body.email || '').trim().toLowerCase();
  const full_name = String(body.full_name || '').trim();
  const password = String(body.password || '');
  const role = String(body.role || '').trim();
  const ALLOWED_ROLES = new Set(['admin', 'staff', 'technician']);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Invalid email address' });
  if (full_name.length < 2) return json(400, { error: 'Name is too short' });
  if (password.length < 8) return json(400, { error: 'Password must be at least 8 characters' });
  if (!ALLOWED_ROLES.has(role)) return json(400, { error: 'Invalid role' });

  // 4) create the auth user (service role)
  const createRes = await fetch(`${URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: SRV, Authorization: `Bearer ${SRV}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name } }),
  });
  const created = await createRes.json();
  if (!createRes.ok) {
    return json(createRes.status, { error: created.msg || created.message || 'User creation failed' });
  }
  const uid = created.id;

  // 5) create the staff row (service role)
  const insRes = await fetch(`${URL}/rest/v1/staff`, {
    method: 'POST',
    headers: { apikey: SRV, Authorization: `Bearer ${SRV}`, 'content-type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ id: uid, email, full_name, role }),
  });
  if (!insRes.ok) {
    // roll back the auth user we just created
    await fetch(`${URL}/auth/v1/admin/users/${uid}`, {
      method: 'DELETE',
      headers: { apikey: SRV, Authorization: `Bearer ${SRV}` },
    });
    return json(insRes.status, { error: 'Failed to register staff record' });
  }

  return json(200, { ok: true, id: uid });
}

function json(status, obj) {
  return { statusCode: status, headers: { 'content-type': 'application/json' }, body: JSON.stringify(obj) };
}

exports.handler = handler;
