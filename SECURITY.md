# Security — ABO Multi Power Technologies

Security first, performance second, polish third. This file is the threat
model + the self-audit checklist. Claims are backed by evidence listed in
the third column; "unverified" means it must be checked at deploy time.

## Threat model

| | |
|---|---|
| Assets | Customer PII (name, phone, address, install & payment records, complaints), staff credentials, site availability |
| Adversaries | Contact-form spammers/bots; a stolen service-role key; a staff member exceeding their role; drive-by XSS via stored fields |
| What we protect with | RLS on all 4 tables; server-validated, throttled, honeypotted lead intake; role-scoped policies; escaped rendering; admin writes gated on MFA session |
| Worst day | service_role key leaks → attacker bypasses RLS. **Kill switch:** Supabase → Settings → API → *Rotate keys* (also rotate Netlify env var), or *Pause* the project. Backups: weekly manual export (free tier has none) |
| Not in scope (yet) | Payments (none), email sending (none), file uploads (none) |

## Self-audit checklist (run before handover — evidence required)

1. **Secrets** — `grep -rniE "service_role|SUPABASE_SERVICE|sk_|secret" .` → only
   env-var reads in `netlify/functions/*.js` and docs. `.env*` git-ignored.
   Anon key is public by design; service_role only in Netlify env, marked secret.
2. **Server decides access** — roles enforced by RLS policies
   (`supabase/schema.sql`), not the UI. Evidence: technician token query on
   `customers` → 0 rows; non-admin `create-staff` call → 403.
3. **Webhooks** — N/A (no payments). When Paystack comes: verify signature on
   raw body, constant-time compare, idempotency, before any order flips to paid.
4. **Headers** — `netlify.toml` (CSP, nosniff, DENY, Referrer, Permissions,
   no-store/noindex on `/admin*`). Evidence after deploy: `curl -sI https://site/`.
5. **Input validation** — `save-message.js` allowlists (name 2–120, phone
   7–20, service enum, message 5–2000) + DB CHECK constraints + schema grants.
   Admin panel inputs escaped (`esc()` in `js/admin.js`).
6. **Rate limits** — lead intake: 5/10 min/IP (in-memory, honest limit);
   login: Supabase's built-in limits. Evidence: 6th submit → 429.
7. **Dependencies** — exactly one runtime script: supabase-js **2.121.0**
   pinned with SRI (`admin.html`), computed from the fetched file 2026-12-26.
   Fonts self-hosted (OFL). Contact page loads zero third-party JS.
8. **Backups** — Supabase free tier: none automatic. Weekly export procedure
   in `README-backend.md`; test one restore before handover.
9. **Performance** — measure Lighthouse mobile on the deployed site before
   handover; record numbers here. JS on content pages ≈ 15 KB gzipped (own).
10. **Chatbot** — no model API/key/cost; site-text-only; escalates to human
    WhatsApp. Layer 3 N/A except: no secrets in client code ✓.
11. **Handover** — client owns Supabase/Netlify-Cloudflare accounts; 2FA on
    manager account (MFA-gated policies enforce it); rotate keys at handover;
    test data removed; honest labels everywhere.
12. **Access control** — policies verify ownership/role per row (assignee-only
    task updates, admin-only staff writes, CRM blocked for technicians).
13. **CSRF / SSRF / uploads** — no cookies used (Supabase auth in
    localStorage, Bearer tokens); no server-side URL fetches; no uploads.
14. **CI checks** — no build pipeline (static site); run the greps in 1 and
    `node --check` on every JS file before each handover.
