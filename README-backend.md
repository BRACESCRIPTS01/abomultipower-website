# ABO Multi Power — Backend & Admin Panel

Sleek admin dashboard (`/admin`) for managing **customers, contact-form
messages, and staff**, backed by **Supabase**. The client **owns** the
Supabase account (created with their email) so nothing needs transferring
when we hand over.

---

## What was built

| File | Purpose |
|------|---------|
| `admin.html` | Login + dashboard UI (brand-matched) |
| `css/admin.css` | Sleek styling |
| `js/admin.js` | Auth, tabs, customer CRUD, WhatsApp follow-up, tasks, profile, staff + roles, 2FA (MFA) |
| `js/contact.js` | Contact-form handler (posts to the server function, opens WhatsApp) |
| `netlify/functions/save-message.js` | The ONLY door for leads: validates, honeypots, throttles, inserts server-side |
| `fonts/` + `css/fonts.css` | Self-hosted Plus Jakarta Sans (variable, OFL 1.1) — zero third-party font requests |
| `js/config.js` | **You fill this in** with the client's Supabase URL + anon key |
| `supabase/schema.sql` | Tables + Row Level Security + explicit grants + MFA-gated admin writes |
| `netlify/functions/create-staff.js` | Secure, admin-only staff creation (service-role, server-side only) |
| `netlify.toml` | Tells Netlify where the function lives |
| `contact.html` | Contact form → server function (lead saved to panel) + WhatsApp (non-breaking) |

---

## Roles & tasks
- **Manager (`admin`)** — everything: dashboard, customers, messages, all tasks, staff & role management.
- **Staff / CS (`staff`)** — dashboard, customers, messages, and **My Tasks** (only tasks assigned to them).
- **Technician (`technician`)** — sees **only** their **My Tasks** + **Profile**. The customer database and messages are **hidden** and **blocked by Row Level Security** (they cannot query them even from the console).
- **Tasks** — the Manager creates a task, assigns it to a staff member, sets a status (**Pending / In Progress / Done**) and a due date. Staff update the status of their own tasks.
- **Profile** — every user sees their own name, role, email, assigned tasks, and their 2FA status.
- Roles are changed from the **Staff tab** (Manager only). A user cannot change their own role.

---

## Setup — step by step (do this with the client's email)

> The contact form already works via WhatsApp today. These steps turn on
> the panel. Until `js/config.js` has real keys, the site is unchanged —
> the extra code simply no-ops.

### 1. Create the Supabase project (client's email)
1. Go to **supabase.com** → Sign up / log in with the **client's email**.
2. **New project** → name `abo-admin`, region closest to Nigeria (e.g. *EU West* or *Africa* if available), a strong DB password (save it).
3. Wait ~1 min for it to spin up.

### 2. Run the schema
1. In Supabase → **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this repo, paste the whole file, click **Run**.
3. This creates the `staff`, `customers`, `messages` tables + security rules.

### 3. Create the FIRST admin
1. Supabase → **Authentication → Users → Add user**.
2. Email = the admin's email, a strong password, **Auto Confirm User = ON**.
3. Copy that user's **User ID** (UUID).
4. Back in SQL Editor, uncomment the last `insert into public.staff (...)` line, paste the UUID + email + name + `'admin'`, and **Run**.
5. Log in at `/admin` with those credentials.
6. **Enable two-factor immediately** — Profile tab → *Enable 2FA* → scan the
   QR with Google Authenticator / Authy → enter the 6-digit code. Staff
   management and task management refuse to work without it (by design).

### 4. Put the keys in `js/config.js`
1. Supabase → **Project Settings → API**.
2. Copy **Project URL** → `SUPABASE_URL`.
3. Copy the **public / publishable** key (older projects label it *anon public*) → `SUPABASE_ANON_KEY`.
4. Edit `js/config.js` (replace the empty strings). Commit & push.
   *(The anon key is safe in the browser — RLS protects the data.)*

### 5. Add the server-only keys (Netlify)
1. Netlify → the site → **Site settings → Environment variables**.
2. Add:
   - `SUPABASE_URL` (same as step 4)
   - `SUPABASE_ANON_KEY` (same anon key)
   - `SUPABASE_SERVICE_ROLE_KEY` ← from **Project Settings → API** → **service_role** key. **NEVER put this in the browser or commit it.**
   - `SITE_URL` ← the site's public address, e.g. `https://abomultipower.netlify.app` (blocks cross-site calls to the staff function).
3. Deploy. The Staff tab now works (admin adds the rest of the team).

### 6. Cloudflare later (when you move hosting)
The app code is portable — only the function wrapper changes:
- Create the **same 4 env vars** as Cloudflare **Secrets** (same Supabase project: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SITE_URL).
- Copy `create-staff.js`'s `handler()` body into `functions/create-staff.js`
  exporting `export async function onRequestPost({ request }) { ... }`.
- Point `contact.html` / `admin.js` at the new function path if it differs.
No data migration needed — Supabase stays the single source of truth.

---

## Security self-audit — how we verify before handover

Run these **before** giving the client the keys / URL:

1. **Row Level Security is ON for every table.**
   Supabase → **Database → Tables** → each table → confirm *RLS enabled*.
   Re-run `schema.sql` if needed.

2. **Run Supabase's built-in Advisor.**
   Supabase → **Security & Policies** (or **Database → Security Advisor**).
   It flags: RLS off, tables readable by anon, permissive policies, etc.
   Fix every item it lists (the schema here is built to pass it).

3. **Confirm the service_role key never reaches the browser.**
   - Grep the repo: `grep -rn "service_role" .` → must return **only**
     `netlify/functions/create-staff.js` and `README-backend.md`.
   - Open DevTools → Network on `/admin` → the `supabase` client must use
     the **anon** key (green lock icon), never service_role.

4. **Check the public can't read private data.**
   With the anon key, try `supabase.from('customers').select('*')` in the
   browser console → should return **0 rows** (RLS blocks it).
   `supabase.from('messages').select('*')` → **0 rows** for anon.
   `supabase.from('messages').insert([{name:'test'}])` → **must FAIL** (anon has
   NO insert grant; leads enter only through `save-message.js`, which validates
   + honeypots + throttles: 6th submit in 10 min from one IP → **429**).

5. **Staff creation is admin-only.**
   Log in as a *staff* account → the Staff tab is hidden and calling
   `/.netlify/functions/create-staff` returns **403**.

6. **Technicians cannot see the database.**
   Log in as a *technician* → only **My Tasks** + **Profile** are visible.
   In the browser console, `supabase.from('customers').select('*')` and
   `supabase.from('messages').select('*')` must return **0 rows** (RLS blocks
   them), while `supabase.from('tasks').select('*')` returns **only their own**
   tasks. A technician also cannot change another person's task status.

7. **npm / supply-chain scan** (optional, for the build tooling):
   ```
   npm audit --audit-level=high
   ```
   The site is static + Supabase, so there are no server deps to worry about.

8. **Manual OWASP quick-list**
   - [ ] Passwords: Supabase Auth enforces them; staff passwords min 8 chars.
   - [ ] No secrets in the repo (`git log` / `grep` for keys).
   - [ ] `/admin` and API are HTTPS-only (Netlify/Cloudflare enforce this).
   - [ ] Contact form input is escaped on render (`admin.js` `esc()`) — no XSS.
   - [ ] One-tap WhatsApp uses user-supplied phone only via `wa.me` (no eval).

> Bottom line: data safety rests on **RLS + explicit grants** (steps 1–2),
> **keeping the service_role key server-side** (step 3) and **MFA-gated admin
> writes**. All are enforced by design here. See `SECURITY.md` for the threat
> model and the evidence-backed audit list.

---

## Two-factor authentication (manager)
- **Enable:** `/admin` → Profile → *Enable 2FA* → scan QR (Google
  Authenticator, Authy…) → enter the 6-digit code → badge shows **Enabled**.
- **Effect:** staff + task management policies check the session's MFA level
  (`aal2`) server-side — a stolen password alone cannot manage staff.
- **Login:** password first, then a 6-digit code prompt.
- **Lost device:** Supabase dashboard → Authentication → Users → remove the
  manager's MFA factor (or keep a copy of the secret when enrolling), then
  re-enroll.
- Technicians/staff are not required to use 2FA (only admin actions are gated).
- Known issue: Supabase's built-in QR SVG is broken (no viewBox, bloated
  SVGo output). We render the QR client-side from totp.uri with a vendored
  qrcode-generator@2.0.4 (MIT) — the secret never leaves the browser.

## Backups & restore (free tier = no automatic backups — plan for it)
- **Weekly export (2 min):** Supabase → **Table Editor** → each table
  (`customers`, `messages`, `tasks`, `staff`) → *Export CSV* → save into the
  client's Drive folder as `abo-backups/YYYY-MM-DD/`.
- **Restore test (once before handover):** scratch Supabase project → run
  `schema.sql` → *Import CSV* per table → log in, confirm a customer row
  appears. Date tested: __________
- **Worst day:** service_role key leaked → Supabase → Settings → API →
  **Rotate keys**, update the Netlify env var, redeploy; or **Pause** the
  project to stop everything.

## If the manager forgets their password
Supabase dashboard → **Authentication → Users** → the admin user →
**Send recovery email** (or set a new password directly), then log in at
`/admin`. Staff password resets follow the same path, or re-issue via the
Staff tab (create new account → remove old).

---

## Notes
- Live domain: https://abomultipower.com (bought 2026-12-31 at Cloudflare Registrar under client's email; DNS = 2 grey-cloud CNAMEs → Netlify; netlify.app 301-redirects to it).
- The contact form **still opens WhatsApp** (instant ping) **and** posts the
  lead to `save-message.js` (validated + stored). To disable the WhatsApp
  step later, remove the `window.open(...)` line in `js/contact.js`.
- `admin.html` is `noindex` + `Cache-Control: no-store`, **not linked from
  the public site** — staff reach it by typing `/admin` (button removed by
  request). Preview the demo at `/admin.html?demo=1` while unconfigured.
- `SECURITY.md` holds the threat model + evidence-based audit checklist.
