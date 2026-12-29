/* ABO Multi Power — contact/quote form
   Sends the lead to our own serverless endpoint (validated + throttled
   server-side) and opens WhatsApp so the visitor also gets an instant
   channel. The server, not this file, decides what is stored. */
(function () {
  'use strict';

  var SERVICES = [
    'Design & Engineering', 'Procurement', 'Sales / Equipment supply',
    'Installation', 'Maintenance / Repair', 'Monitoring', 'Training',
    'Consultancy', 'Solar Street Lights', 'Not sure — need advice'
  ];
  var WA_NUMBER = '2348112723853';

  var form = document.getElementById('quoteForm');
  var statusEl = document.getElementById('qStatus');
  var submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  var sending = false;

  function showStatus(msg, kind) {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.className = 'form-status ' + (kind === 'ok' ? 'form-status--ok' : 'form-status--error');
    statusEl.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;

    var name = document.getElementById('qName').value.trim();
    var phone = document.getElementById('qPhone').value.trim();
    var email = document.getElementById('qEmail').value.trim();
    var service = document.getElementById('qService').value;
    var message = document.getElementById('qMessage').value.trim();
    var company = document.getElementById('qCompany').value; // honeypot

    // Honeypot filled → almost certainly a bot. Pretend success, send nothing.
    if (company) { e.target.reset(); return; }

    if (!name || !phone || !service || !message) {
      showStatus('Please fill in your name, phone, service and message.', 'error');
      return;
    }

    sending = true;
    if (submitBtn) submitBtn.disabled = true;
    showStatus('Opening WhatsApp with your quote request…', 'ok');

    // Non-blocking: the server validates and stores the lead.
    try {
      fetch('/.netlify/functions/save-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, phone: phone, email: email, service: service, message: message })
      }).then(function (res) {
        if (!res.ok) {
          showStatus('WhatsApp opened. Note: we could not save a backup copy right now, so please hit Send in WhatsApp.', 'error');
        } else {
          showStatus('Request saved and WhatsApp opened — just hit Send to chat with us.', 'ok');
        }
      }).catch(function () {
        showStatus('WhatsApp opened. Note: we could not save a backup copy right now, so please hit Send in WhatsApp.', 'error');
      });
    } catch (err) { /* ignore */ }

    var text =
      'Hello ABO Multi Power! I requested a quote from your website.%0A%0A' +
      'Name: ' + encodeURIComponent(name) + '%0A' +
      'Phone: ' + encodeURIComponent(phone) + '%0A' +
      (email ? 'Email: ' + encodeURIComponent(email) + '%0A' : '') +
      'Service: ' + encodeURIComponent(service) + '%0A' +
      'Needs: ' + encodeURIComponent(message);

    window.open('https://wa.me/' + WA_NUMBER + '?text=' + text, '_blank', 'noopener');

    setTimeout(function () {
      sending = false;
      if (submitBtn) submitBtn.disabled = false;
    }, 2000);
  });
})();
