/*
 * save-message.js — contact-form intake (Netlify Function)
 * ----------------------------------------------------------
 * The ONLY way a lead enters the database. The public anon key has NO
 * insert grant on `messages`; this server function validates every field
 * against allowlists, traps bots with a honeypot, throttles per IP, then
 * inserts with the service-role key from environment variables.
 *
 * Env vars (host dashboard, marked secret):
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Honest limits: the throttle is in-memory, so it is per server instance
 * and resets on deploy — it blunts bursts, it is not a WAF. The function
 * accepts same-origin posts; it does not issue CORS headers, so other
 * websites' browsers cannot read responses (scripts can still POST —
 * that is what the honeypot, allowlists and throttle are for).
 */

const URL = process.env.SUPABASE_URL;
const SRV = process.env.SUPABASE_SERVICE_ROLE_KEY;

const SERVICES = new Set([
  'Design & Engineering', 'Procurement', 'Sales / Equipment supply',
  'Installation', 'Maintenance / Repair', 'Monitoring', 'Training',
  'Consultancy', 'Solar Street Lights', 'Not sure — need advice',
]);

// naive per-IP throttle: 5 submissions per 10 minutes
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map(); // ip -> [timestamps]

function json(status, obj) {
  return { statusCode: status, headers: { 'content-type': 'application/json' }, body: JSON.stringify(obj) };
}

function allowlistsOk(body) {
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim();
  const service = String(body.service || '').trim();
  const message = String(body.message || '').trim();
  if (name.length < 2 || name.length > 120) return null;
  if (!/^[+0-9][0-9 ()\-]{6,19}$/.test(phone)) return null;
  if (email && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 160)) return null;
  if (!SERVICES.has(service)) return null;
  if (message.length < 5 || message.length > 2000) return null;
  return { name, phone, email, service, message };
}

exports.handler = async (event) => {
  if (!URL || !SRV) return json(500, { ok: false, error: 'Server not configured.' });
  if (event.httpMethod !== 'POST') return json(405, { ok: false, error: 'Method not allowed' });

  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return json(400, { ok: false, error: 'Bad request' }); }

  // honeypot: filled form = bot. Answer 200, store nothing.
  if (String(body.company || '').trim() !== '') return json(200, { ok: true });

  // per-IP throttle
  const ip = event.headers['x-nf-client-connection-ip'] || event.headers['client-ip'] || 'unknown';
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= MAX_PER_WINDOW) return json(429, { ok: false, error: 'Please wait a minute and try again.' });
  arr.push(now); hits.set(ip, arr);

  // allowlist validation — reject, don't fix
  const lead = allowlistsOk(body);
  if (!lead) return json(400, { ok: false, error: 'Please check the form and try again.' });

  const res = await fetch(`${URL}/rest/v1/messages`, {
    method: 'POST',
    headers: { apikey: SRV, Authorization: `Bearer ${SRV}`, 'content-type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(lead),
  });
  if (!res.ok) return json(500, { ok: false, error: 'Could not save your message.' });
  return json(200, { ok: true });
};
