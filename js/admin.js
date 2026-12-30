/* ABO Multi Power — Admin panel logic
   Auth (Supabase), Dashboard, Customers, Messages, Tasks, My Tasks,
   Profile, Staff (manager-only). Roles: admin / staff / technician.
   Demo mode (?demo=1) previews everything with mock data — inert in prod. */
(function () {
  'use strict';

  const CFG = window.ABO_CONFIG || {};
  const sbReady = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  let sb = sbReady ? supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
  // Demo mode (preview only): shows the full panel with mock data when no
  // Supabase keys are set and the URL contains ?demo=1. Inert in production.
  const DEMO = !sbReady && /[?&]demo=1\b/.test(location.search);
  if (DEMO) sb = makeMock();

  const $ = (s) => document.querySelector(s);
  const el = (id) => document.getElementById(id);

  // ---- mock Supabase client for ?demo=1 preview ----
  function makeMock() {
    const data = {
      staff: [
        { id: 'demo', full_name: 'Demo Admin', role: 'admin', email: 'demo@abo.com', created_at: new Date().toISOString() },
        { id: 's1', full_name: 'Adaeze Okafor', role: 'staff', email: 'adaeze@abo.com', created_at: new Date().toISOString() },
        { id: 't1', full_name: 'Emeka Nwosu', role: 'technician', email: 'emeka@abo.com', created_at: new Date().toISOString() }
      ],
      customers: [
        { id: 'c1', name: 'Mr Bello', phone: '0811 272 3853', address: 'Benin City', system_installed: '5kVA Hybrid', install_date: '2026-01-02', amount_paid: 300000, next_maintenance_date: '2026-12-30', maintenance_fee: 15000, complaint: 'Inverter makes a hum at night', complaint_status: 'open' },
        { id: 'c2', name: 'Mrs Ameh', phone: '0701 946 326', address: 'Lekki, Lagos', system_installed: 'Inverter + Lithium', install_date: '2025-06-01', amount_paid: 150000, next_maintenance_date: '2027-02-01', maintenance_fee: 10000, complaint: '', complaint_status: 'sorted' }
      ],
      messages: [{ id: 'm1', name: 'Lead One', phone: '0801 234 5678', email: 'lead@mail.com', service: 'Installation', message: 'I need a 4-bedroom setup in Ibafo.', status: 'new', created_at: new Date().toISOString() }],
      tasks: [
        { id: 'k1', assigned_to: 't1', title: 'Service Mr Bello — inverter noise', description: 'Check the inverter fan and connections.', status: 'pending', due_date: '2026-12-28', created_at: new Date().toISOString() },
        { id: 'k2', assigned_to: 's1', title: 'Follow up Mrs Ameh — maintenance', description: 'Confirm next maintenance date.', status: 'in_progress', due_date: '2026-12-30', created_at: new Date().toISOString() }
      ]
    };
    const chain = (rows) => {
      const o = {};
      o.then = (fn) => fn({ data: rows, error: null });
      o.eq = (col, val) => chain(rows.filter((r) => r[col] === val));
      o.order = () => chain(rows);
      o.single = () => ({ then: (fn) => fn({ data: rows[0] || null, error: null }) });
      return o;
    };
    const rnd = () => 'x' + Math.random().toString(36).slice(2);
    const mfaFactors = [];
    return {
      auth: {
        getSession: async () => ({ data: { session: { user: { id: 'demo', email: 'demo@abo.com' } } } }),
        getUser: async () => ({ data: { user: { id: 'demo', email: 'demo@abo.com' } } }),
        signInWithPassword: async () => ({ error: null }),
        signOut: async () => {},
        mfa: {
          getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: 'aal1', nextLevel: 'aal1' } }),
          listFactors: async () => ({ data: { all: mfaFactors, totp: mfaFactors } }),
          enroll: async () => {
            const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="rgb(7,27,51)"/><text x="80" y="85" fill="rgb(255,194,32)" font-family="monospace" font-size="11" text-anchor="middle">DEMO QR CODE</text></svg>';
            return { data: { id: 'f-demo', type: 'totp', totp: { qr_code: 'data:image/svg+xml;base64,' + btoa(svg), secret: 'DEM0-KEY-AB12-CD34' } }, error: null };
          },
          challenge: async () => ({ data: { id: 'c-demo' }, error: null }),
          verify: async (p) => {
            if (!/^\d{6}$/.test(p.code || '')) return { error: { message: 'Invalid code' } };
            mfaFactors.push({ id: 'f-demo', type: 'totp', status: 'verified' });
            return { error: null };
          },
          unenroll: async () => { mfaFactors.length = 0; return { error: null }; }
        }
      },
      from: (t) => {
        const store = data[t] || (data[t] = []);
        const b = {};
        b.select = () => chain(store);
        b.insert = (p) => { const row = Object.assign({ id: rnd(), created_at: new Date().toISOString() }, Array.isArray(p) ? p[0] : p); store.unshift(row); return { error: null }; };
        b.update = (p) => { b._p = p; return b; };
        b.delete = () => { b._d = true; return b; };
        b.eq = (col, val) => {
          if (b._d) { const i = store.findIndex((r) => r[col] === val); if (i >= 0) store.splice(i, 1); }
          else if (b._p) { const r = store.find((x) => x[col] === val); if (r) Object.assign(r, b._p); }
          return { error: null };
        };
        return b;
      }
    };
  }

  // ---------- helpers ----------
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => (n == null || n === '' ? '—' : '₦' + Number(n).toLocaleString('en-NG'));
  const dstr = (d) => (d ? new Date(d).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
  const waLink = (phone, msg) => 'https://wa.me/' + String(phone || '').replace(/\D/g, '').replace(/^0/, '234') + '?text=' + encodeURIComponent(msg || 'Hello from ABO Multi Power Technologies');
  const STATUS = { pending: 'Pending', in_progress: 'In Progress', done: 'Done' };
  const ROLE_LABEL = { admin: 'Manager', staff: 'Staff (CS)', technician: 'Technician' };
  const roleBadge = (r) => '<span class="badge ' + (r === 'admin' ? 'badge-blue' : r === 'technician' ? 'badge-purple' : 'badge-amber') + '">' + esc(ROLE_LABEL[r] || r) + '</span>';
  const statusBadge = (s) => '<span class="badge ' + (s === 'done' ? 'badge-green' : s === 'in_progress' ? 'badge-blue' : 'badge-amber') + '">' + esc(STATUS[s] || s) + '</span>';

  let toastTimer;
  function toast(msg, type) {
    const t = el('toast');
    t.textContent = msg;
    t.className = 'toast show ' + (type || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.className = 'toast'), 3200);
  }

  // ---------- boot ----------
  if (!sb) {
    el('loginView').hidden = false;
    el('loginError').textContent = 'Backend not configured — add your Supabase keys to js/config.js.';
    el('loginSubmit').disabled = true;
    return;
  }

  let me = null; // { id, email, full_name, role }

  async function fetchMe() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return null;
    const { data } = await sb.from('staff').select('*').eq('id', user.id).single();
    return { id: user.id, email: user.email, full_name: data ? data.full_name : user.email, role: data ? data.role : 'staff' };
  }

  async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) { me = await fetchMe(); if (me) return showApp(); }
    el('loginView').hidden = false;
  }

  function showApp() {
    el('loginView').hidden = true;
    el('appView').hidden = false;
    el('meName').textContent = me.full_name;
    el('meRole').textContent = ROLE_LABEL[me.role] || me.role;
    applyRole();
    loadDashboard();
    switchTab('dashboard');
    if (DEMO) buildDemoSwitch();
  }

  // Role-based visibility: technicians see ONLY My Tasks + Profile.
  function applyRole() {
    const crm = me.role === 'admin' || me.role === 'staff';
    el('navDashboard').style.display = crm ? '' : 'none';
    el('navCustomers').style.display = crm ? '' : 'none';
    el('navMessages').style.display = crm ? '' : 'none';
    el('navTasks').style.display = me.role === 'admin' ? '' : 'none';
    el('navMytasks').style.display = me.role === 'admin' ? 'none' : '';
    el('navProfile').style.display = '';
    el('navStaff').style.display = me.role === 'admin' ? '' : 'none';
    if (!crm && me.role === 'technician') switchTab('mytasks');
  }

  // ---------- tabs ----------
  document.querySelectorAll('.nav-link').forEach((a) =>
    a.addEventListener('click', () => switchTab(a.dataset.tab))
  );
  function switchTab(name) {
    document.querySelectorAll('.nav-link').forEach((a) => a.classList.toggle('active', a.dataset.tab === name));
    document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.id !== 'tab-' + name));
    if (name === 'dashboard') loadDashboard();
    if (name === 'customers') loadCustomers();
    if (name === 'messages') loadMessages();
    if (name === 'tasks') loadTasks();
    if (name === 'mytasks') loadMyTasks();
    if (name === 'profile') loadProfile();
    if (name === 'staff') loadStaff();
  }

  // ---------- dashboard ----------
  async function loadDashboard() {
    const [c, m] = await Promise.all([
      sb.from('customers').select('*'),
      sb.from('messages').select('*').order('created_at', { ascending: false })
    ]);
    const customers = c.data || [];
    const msgs = m.data || [];
    const in30 = new Date(); in30.setDate(in30.getDate() + 30);
    el('statCustomers').textContent = customers.length;
    el('statMaint').textContent = customers.filter((x) => x.next_maintenance_date && new Date(x.next_maintenance_date) <= in30).length;
    el('statComplaints').textContent = customers.filter((x) => x.complaint_status === 'open').length;
    el('statMsgs').textContent = msgs.filter((x) => x.status === 'new').length;
    el('recentMsgs').innerHTML = msgs.slice(0, 5).map((x) =>
      '<li><b>' + esc(x.name || '—') + '</b> — ' + esc(x.service || 'General') + ' <span class="muted">· ' + dstr(x.created_at) + '</span></li>'
    ).join('') || '<li class="muted">No messages yet.</li>';
  }

  // ---------- customers ----------
  async function loadCustomers() {
    const { data, error } = await sb.from('customers').select('*').order('created_at', { ascending: false });
    if (error) return (el('customerRows').innerHTML = '<tr><td colspan="8" class="muted">' + esc(error.message) + '</td></tr>');
    el('customerRows').innerHTML = (data || []).map((c) => {
      const open = c.complaint_status === 'open';
      return '<tr>' +
        '<td><b>' + esc(c.name) + '</b>' + (c.address ? '<div class="muted">' + esc(c.address) + '</div>' : '') + '</td>' +
        '<td>' + esc(c.phone || '—') + '</td>' +
        '<td>' + esc(c.system_installed || '—') + '</td>' +
        '<td>' + dstr(c.install_date) + '</td>' +
        '<td>' + money(c.amount_paid) + '</td>' +
        '<td>' + dstr(c.next_maintenance_date) + '</td>' +
        '<td>' + (c.complaint ? esc(c.complaint) : '<span class="muted">—</span>') + ' <span class="badge ' + (open ? 'badge-red' : 'badge-green') + '">' + (open ? 'Open' : 'Sorted') + '</span></td>' +
        '<td class="row-actions">' +
          (c.phone ? '<a class="btn btn-wa" href="' + waLink(c.phone) + '" target="_blank" rel="noopener">💬 WhatsApp</a>' : '') +
          '<button class="btn btn-ghost" data-edit="' + c.id + '">Edit</button>' +
          '<button class="btn btn-danger" data-del="' + c.id + '">Delete</button>' +
        '</td></tr>';
    }).join('') || '<tr><td colspan="8" class="muted">No customers yet.</td></tr>';
    el('customerRows').querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openCustomerModal(b.dataset.edit)));
    el('customerRows').querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => delCustomer(b.dataset.del)));
  }

  const modal = el('customerModal');
  el('addCustomerBtn').addEventListener('click', () => openCustomerModal(null));
  el('modalClose').addEventListener('click', () => modal.classList.remove('show'));
  el('cancelCustomer').addEventListener('click', () => modal.classList.remove('show'));
  el('customerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: el('cName').value.trim(),
      phone: el('cPhone').value.trim(),
      address: el('cAddress').value.trim(),
      system_installed: el('cSystem').value.trim(),
      install_date: el('cInstall').value || null,
      amount_paid: el('cAmount').value === '' ? null : Number(el('cAmount').value),
      next_maintenance_date: el('cNext').value || null,
      maintenance_fee: el('cFee').value === '' ? null : Number(el('cFee').value),
      complaint: el('cComplaint').value.trim(),
      complaint_status: el('cStatus').value
    };
    const id = el('cId').value;
    const { error } = id
      ? await sb.from('customers').update(payload).eq('id', id)
      : await sb.from('customers').insert([payload]);
    if (error) return toast(error.message, 'err');
    modal.classList.remove('show'); loadCustomers(); toast('Saved.', 'ok');
  });

  async function openCustomerModal(id) {
    el('customerForm').reset(); el('cId').value = '';
    if (id) {
      const { data } = await sb.from('customers').select('*').eq('id', id).single();
      if (data) {
        el('modalTitle').textContent = 'Edit customer';
        el('cId').value = data.id; el('cName').value = data.name || ''; el('cPhone').value = data.phone || '';
        el('cAddress').value = data.address || ''; el('cSystem').value = data.system_installed || '';
        el('cInstall').value = data.install_date || ''; el('cNext').value = data.next_maintenance_date || '';
        el('cAmount').value = data.amount_paid == null ? '' : data.amount_paid;
        el('cFee').value = data.maintenance_fee == null ? '' : data.maintenance_fee;
        el('cComplaint').value = data.complaint || ''; el('cStatus').value = data.complaint_status || 'open';
      }
    } else el('modalTitle').textContent = 'Add customer';
    modal.classList.add('show');
  }

  async function delCustomer(id) {
    if (!confirm('Delete this customer?')) return;
    const { error } = await sb.from('customers').delete().eq('id', id);
    if (error) return toast(error.message, 'err');
    loadCustomers(); toast('Deleted.', 'ok');
  }

  // ---------- messages ----------
  async function loadMessages() {
    const { data, error } = await sb.from('messages').select('*').order('created_at', { ascending: false });
    if (error) return (el('messageRows').innerHTML = '<tr><td colspan="7" class="muted">' + esc(error.message) + '</td></tr>');
    el('messageRows').innerHTML = (data || []).map((m) =>
      '<tr class="' + (m.status === 'new' ? 'unread' : '') + '">' +
        '<td><b>' + esc(m.name || '—') + '</b></td><td>' + esc(m.phone || '—') + '</td>' +
        '<td>' + esc(m.email || '—') + '</td><td>' + esc(m.service || '—') + '</td>' +
        '<td class="msg-cell">' + esc(m.message || '') + '</td><td>' + dstr(m.created_at) + '</td>' +
        '<td class="row-actions">' +
          (m.phone ? '<a class="btn btn-wa" href="' + waLink(m.phone) + '" target="_blank" rel="noopener">💬 Reply</a>' : '') +
          '<button class="btn btn-ghost" data-read="' + m.id + '">' + (m.status === 'new' ? 'Mark read' : 'Mark new') + '</button>' +
          '<button class="btn btn-danger" data-delmsg="' + m.id + '">Delete</button>' +
        '</td></tr>'
    ).join('') || '<tr><td colspan="7" class="muted">No messages yet.</td></tr>';
    el('messageRows').querySelectorAll('[data-read]').forEach((b) =>
      b.addEventListener('click', async () => {
        const row = (await sb.from('messages').select('*').eq('id', b.dataset.read).single()).data;
        const next = row && row.status === 'new' ? 'read' : 'new';
        await sb.from('messages').update({ status: next }).eq('id', b.dataset.read);
        loadMessages();
      })
    );
    el('messageRows').querySelectorAll('[data-delmsg]').forEach((b) =>
      b.addEventListener('click', async () => {
        if (!confirm('Delete this message?')) return;
        const { error } = await sb.from('messages').delete().eq('id', b.dataset.delmsg);
        if (error) return toast(error.message, 'err');
        toast('Deleted.', 'ok');
        loadMessages();
      })
    );
  }

  // ---------- tasks (manager) ----------
  async function staffList() {
    const { data } = await sb.from('staff').select('*').order('full_name');
    return data || [];
  }
  const nameOf = (list, id) => { const s = list.find((x) => x.id === id); return s ? s.full_name : '—'; };

  async function loadTasks() {
    const [t, list] = await Promise.all([sb.from('tasks').select('*').order('created_at', { ascending: false }), staffList()]);
    const tasks = t.data || [];
    el('tAssign').innerHTML = '<option value="">— choose staff —</option>' +
      list.map((s) => '<option value="' + s.id + '">' + esc(s.full_name) + ' (' + esc(ROLE_LABEL[s.role] || s.role) + ')</option>').join('');
    el('taskRows').innerHTML = tasks.map((k) =>
      '<tr><td><b>' + esc(k.title) + '</b>' + (k.description ? '<div class="muted">' + esc(k.description) + '</div>' : '') + '</td>' +
        '<td>' + esc(nameOf(list, k.assigned_to)) + '</td>' +
        '<td>' + statusBadge(k.status) + '</td>' +
        '<td>' + dstr(k.due_date) + '</td>' +
        '<td class="row-actions"><button class="btn btn-danger" data-tdel="' + k.id + '">Delete</button></td></tr>'
    ).join('') || '<tr><td colspan="5" class="muted">No tasks yet.</td></tr>';
    el('taskRows').querySelectorAll('[data-tdel]').forEach((b) =>
      b.addEventListener('click', async () => {
        if (!confirm('Delete this task?')) return;
        await sb.from('tasks').delete().eq('id', b.dataset.tdel);
        loadTasks(); toast('Task deleted.', 'ok');
      })
    );
  }

  el('taskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const assigned = el('tAssign').value;
    if (!assigned) return toast('Choose who to assign this task to.', 'err');
    const { error } = await sb.from('tasks').insert([{
      assigned_to: assigned, created_by: me.id,
      title: el('tTitle').value.trim(), description: el('tDesc').value.trim(),
      status: el('tStatus').value, due_date: el('tDue').value || null
    }]);
    if (error) return toast(error.message, 'err');
    el('taskForm').reset(); loadTasks(); toast('Task created.', 'ok');
  });

  // ---------- my tasks (staff + technician) ----------
  async function loadMyTasks() {
    const { data, error } = await sb.from('tasks').select('*').eq('assigned_to', me.id).order('created_at', { ascending: false });
    if (error) return (el('myTaskRows').innerHTML = '<tr><td colspan="5" class="muted">' + esc(error.message) + '</td></tr>');
    el('myTaskRows').innerHTML = (data || []).map((k) =>
      '<tr><td><b>' + esc(k.title) + '</b></td><td>' + esc(k.description || '—') + '</td>' +
        '<td>' + statusBadge(k.status) + '</td><td>' + dstr(k.due_date) + '</td>' +
        '<td><select data-tstatus="' + k.id + '">' +
          ['pending', 'in_progress', 'done'].map((s) => '<option value="' + s + '"' + (s === k.status ? ' selected' : '') + '>' + STATUS[s] + '</option>').join('') +
        '</select></td></tr>'
    ).join('') || '<tr><td colspan="5" class="muted">No tasks assigned to you yet.</td></tr>';
    el('myTaskRows').querySelectorAll('[data-tstatus]').forEach((sel) =>
      sel.addEventListener('change', async () => {
        const { error } = await sb.from('tasks').update({ status: sel.value }).eq('id', sel.dataset.tstatus);
        if (error) return toast(error.message, 'err');
        toast('Status updated.', 'ok'); loadMyTasks();
      })
    );
  }

  // ---------- profile ----------
  async function loadProfile() {
    el('profName').textContent = me.full_name;
    el('profRole').textContent = ROLE_LABEL[me.role] || me.role;
    el('profEmail').textContent = me.email;
    el('profAvatar').textContent = (me.full_name || '?').trim().charAt(0).toUpperCase();
    const { data } = await sb.from('tasks').select('*').eq('assigned_to', me.id).order('created_at', { ascending: false });
    el('profTaskRows').innerHTML = (data || []).map((k) =>
      '<tr><td><b>' + esc(k.title) + '</b></td><td>' + statusBadge(k.status) + '</td><td>' + dstr(k.due_date) + '</td></tr>'
    ).join('') || '<tr><td colspan="3" class="muted">No tasks assigned yet.</td></tr>';
    renderMfa();
  }

  // ---------- two-factor authentication ----------
  let enrollId = null;
  async function renderMfa() {
    const { data } = await sb.auth.mfa.listFactors();
    const verified = (data.totp || []).find((f) => f.status === 'verified');
    el('mfaStatus').textContent = verified
      ? 'Enabled ✓ — staff & task management unlocked for this account.'
      : 'Not enabled. Staff & task management require two-factor on the manager account.';
    el('mfaToggleBtn').hidden = !!verified;
    el('mfaDisableBtn').hidden = !verified;
  }

  el('mfaToggleBtn').addEventListener('click', async () => {
    // clean up any stale UNVERIFIED factor from a previous attempt
    const { data: existing } = await sb.auth.mfa.listFactors();
    for (const f of (existing.totp || [])) {
      if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp' });
    if (error) return toast(error.message, 'err');
    enrollId = data.id;
    const qr = data.totp.qr_code || '';
    let svgMarkup = '';
    if (qr.includes('base64,')) {
      try { svgMarkup = atob(qr.split('base64,')[1].trim()); } catch { svgMarkup = ''; }
    } else if (qr.startsWith('data:image/svg')) {
      const comma = qr.indexOf(',');
      try { svgMarkup = comma >= 0 ? decodeURIComponent(qr.slice(comma + 1)) : ''; } catch { svgMarkup = ''; }
    } else if (qr.includes('<svg')) {
      svgMarkup = qr;
    }
    const secretLine = el('mfaSecret') && el('mfaSecret').parentElement;
    if (svgMarkup.includes('<svg')) {
      if (!/<svg[^>]*viewBox/i.test(svgMarkup)) {
        svgMarkup = svgMarkup.replace(/<svg([^>]*)>/i, function (m, attrs) {
          var w = /width\s*=\s*"([\d.]+)/i.exec(attrs);
          var h = /height\s*=\s*"([\d.]+)/i.exec(attrs);
          if (!w || !h) return m;
          var clean = attrs.replace(/\s+width\s*=\s*"[^"]*"/i, '').replace(/\s+height\s*=\s*"[^"]*"/i, '');
          return '<svg' + clean + ' viewBox="0 0 ' + w[1] + ' ' + h[1] + '">';
        });
      }
      el('mfaQr').innerHTML = svgMarkup;
      if (secretLine) secretLine.classList.remove('mfa-secret-prominent');
    } else {
      el('mfaQr').innerHTML = '';
      if (secretLine) secretLine.classList.add('mfa-secret-prominent');
    }
    el('mfaSecret').textContent = data.totp.secret || '';
    el('mfaCode').value = '';
    el('mfaModal').classList.add('show');
  });

  el('mfaVerify').addEventListener('click', async () => {
    const code = el('mfaCode').value.trim();
    if (!/^\d{6}$/.test(code)) return toast('Enter the 6-digit code from your app.', 'err');
    const c = await sb.auth.mfa.challenge({ factorId: enrollId });
    const { error } = await sb.auth.mfa.verify({ factorId: enrollId, challengeId: c.data.id, code });
    if (error) return toast('Invalid code — try again.', 'err');
    el('mfaModal').classList.remove('show');
    renderMfa();
    toast('Two-factor authentication enabled.', 'ok');
  });
  el('mfaCancel').addEventListener('click', () => el('mfaModal').classList.remove('show'));
  el('mfaModalClose').addEventListener('click', () => el('mfaModal').classList.remove('show'));

  el('mfaDisableBtn').addEventListener('click', async () => {
    const { data } = await sb.auth.mfa.listFactors();
    const verified = (data.totp || []).find((f) => f.status === 'verified');
    if (!verified) return;
    if (!confirm('Disable two-factor authentication? Staff & task management will be blocked until you re-enable it.')) return;
    const { error } = await sb.auth.mfa.unenroll({ factorId: verified.id });
    if (error) return toast(error.message, 'err');
    renderMfa();
    toast('Two-factor disabled.', 'ok');
  });

  // ---------- staff (manager only) ----------
  async function loadStaff() {
    const list = await staffList();
    el('staffRows').innerHTML = list.map((s) =>
      '<tr><td><b>' + esc(s.full_name) + '</b></td><td>' + esc(s.email) + '</td>' +
        '<td>' + roleBadge(s.role) + '</td>' +
        '<td><select data-role="' + s.id + '">' +
          ['staff', 'technician', 'admin'].map((r) => '<option value="' + r + '"' + (r === s.role ? ' selected' : '') + '>' + ROLE_LABEL[r] + '</option>').join('') +
        '</select></td>' +
        '<td>' + dstr(s.created_at) + '</td></tr>'
    ).join('') || '<tr><td colspan="5" class="muted">No staff yet.</td></tr>';
    el('staffRows').querySelectorAll('[data-role]').forEach((sel) =>
      sel.addEventListener('change', async () => {
        const id = sel.dataset.role;
        if (id === me.id) { toast('You cannot change your own role.', 'err'); sel.value = me.role; return; }
        const { error } = await sb.from('staff').update({ role: sel.value }).eq('id', id);
        if (error) return toast(error.message, 'err');
        toast('Role updated.', 'ok'); loadStaff();
      })
    );
  }

  el('staffForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (DEMO) { el('staffForm').reset(); loadStaff(); toast('Demo mode — staff not actually saved.', 'ok'); return; }
    const { data: sess } = await sb.auth.getSession();
    const token = sess && sess.session ? sess.session.access_token : '';
    const res = await fetch('/.netlify/functions/create-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({
        email: el('sEmail').value.trim(),
        password: el('sPassword').value,
        full_name: el('sName').value.trim(),
        role: el('sRole').value
      })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { el('staffError').textContent = body.error || 'Failed to add staff.'; return; }
    el('staffError').textContent = '';
    el('staffForm').reset();
    loadStaff();
    toast('Staff added — they can now sign in.', 'ok');
  });

  // ---------- demo role switcher (preview only) ----------
  const DEMO_USERS = {
    admin: { id: 'demo', full_name: 'Demo Admin', email: 'demo@abo.com' },
    staff: { id: 's1', full_name: 'Adaeze Okafor', email: 'adaeze@abo.com' },
    technician: { id: 't1', full_name: 'Emeka Nwosu', email: 'emeka@abo.com' }
  };
  function buildDemoSwitch() {
    const box = el('demoSwitch');
    box.hidden = false;
    box.innerHTML = '<span class="demo-label">Preview as:</span>' +
      ['admin', 'staff', 'technician'].map((r) =>
        '<button type="button" data-demo-role="' + r + '"' + (me.role === r ? ' class="on"' : '') + '>' + ROLE_LABEL[r] + '</button>'
      ).join('');
    box.querySelectorAll('[data-demo-role]').forEach((b) =>
      b.addEventListener('click', () => {
        const role = b.dataset.demoRole;
        Object.assign(me, DEMO_USERS[role]); // swap identity so tasks filter per person
        me.role = role;
        el('meName').textContent = me.full_name;
        el('meRole').textContent = ROLE_LABEL[me.role];
        box.querySelectorAll('[data-demo-role]').forEach((x) => x.classList.toggle('on', x === b));
        applyRole();
        switchTab(me.role === 'technician' ? 'mytasks' : 'dashboard');
        toast('Previewing as ' + ROLE_LABEL[me.role] + '.', 'ok');
      })
    );
  }

  // ---------- auth ----------
  el('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    el('loginError').textContent = '';

    // step 2: 2FA code (session exists at aal1, needs the code to reach aal2)
    if (!el('mfaField').hidden) {
      const code = el('loginMfa').value.trim();
      if (!/^\d{6}$/.test(code)) { el('loginError').textContent = 'Enter your 6-digit two-factor code.'; return; }
      const { data: { all } } = await sb.auth.mfa.listFactors();
      const factor = (all || []).find((f) => f.status === 'verified');
      const c = await sb.auth.mfa.challenge({ factorId: factor.id });
      const v = await sb.auth.mfa.verify({ factorId: factor.id, challengeId: c.data.id, code });
      if (v.error) { el('loginError').textContent = 'Invalid code — check your authenticator app.'; return; }
      me = await fetchMe();
      if (!me) { el('loginError').textContent = 'No staff record found for this account.'; return; }
      showApp();
      return;
    }

    // step 1: password
    const { error } = await sb.auth.signInWithPassword({ email: el('loginEmail').value.trim(), password: el('loginPassword').value });
    if (error) { el('loginError').textContent = 'Wrong email or password.'; return; }
    const al = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (al.data && al.data.nextLevel === 'aal2' && al.data.currentLevel !== 'aal2') {
      el('mfaField').hidden = false;
      el('loginMfa').focus();
      el('loginError').textContent = 'Enter your 6-digit two-factor code.';
      return;
    }
    me = await fetchMe();
    if (!me) { el('loginError').textContent = 'No staff record found for this account.'; return; }
    showApp();
  });
  el('logoutBtn').addEventListener('click', async () => {
    await sb.auth.signOut();
    el('appView').hidden = true;
    el('loginView').hidden = false;
  });

  boot();
})();
