/* =============================================================
   ABO MULTI POWER — Customer Service Chatbot (v1: FAQ engine)
   Self-contained: injects its own styles + widget into any page.
   Phase 2b upgrade: swap answerEngine() for an LLM API call
   (via a serverless function so the API key stays secret).
   ============================================================= */
(function () {
  "use strict";

  var WA = "https://wa.me/2348112723853";
  /* Human customer-service agent — REPLACE the number when the digits arrive */
  var HUMAN_WA = "https://wa.me/2348112723853?text=" + encodeURIComponent("Hello, I was chatting with ABO Assistant on your website and I need help.");
  var PHONE_DISPLAY = "0811 272 3853";

  /* ---------- 1. Styles moved to css/chat.css (CSP: style-src 'self') ---------- */

  /* ---------- 2. Build widget ---------- */
  var fab = document.createElement("button");
  fab.type = "button";
  fab.className = "amp-fab";
  fab.setAttribute("aria-label", "Chat with us");
  fab.setAttribute("aria-expanded", "false");
  fab.innerHTML = '<img src="images/logo-owner.jpg" alt="" /><span class="amp-fab-x">×</span>';
  document.body.appendChild(fab);

  var panel = document.createElement("div");
  panel.className = "amp-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "ABO Assistant");
  panel.innerHTML =
    '<div class="amp-hd">' +
      '<img src="images/logo-owner.jpg" alt="ABO Multi Power" />' +
      '<div><b>ABO Assistant</b><span>Online — instant answers</span></div>' +
      '<button class="amp-close" aria-label="Close chat">×</button>' +
    "</div>" +
    '<div class="amp-msgs"></div>' +
    '<div class="amp-chips"></div>' +
    '<form class="amp-form"><input type="text" placeholder="Type a message…" autocomplete="off" /><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></form>';
  document.body.appendChild(panel);

  // Awareness label + intro greeting bubble
  var fabLabel = document.createElement("button");
  fabLabel.type = "button";
  fabLabel.className = "amp-fab-label";
  fabLabel.textContent = "Ask our AI \u2728";
  document.body.appendChild(fabLabel);

  var hello = document.createElement("button");
  hello.type = "button";
  hello.className = "amp-hello";
  hello.innerHTML = "\ud83d\udc4b Hi! Ask our AI anything about solar <span class=\"amp-hello-x\">\u00d7</span>";
  document.body.appendChild(hello);
  var helloSeen = false;

  var msgs = panel.querySelector(".amp-msgs");
  var chips = panel.querySelector(".amp-chips");
  var form = panel.querySelector(".amp-form");
  var input = form.querySelector("input");
  var started = false;

  /* ---------- 3. Widget behaviour ---------- */
  function toggle(open) {
    panel.classList.toggle("open", open);
    fab.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) { fabLabel.classList.add("hide"); hello.classList.remove("show"); helloSeen = true; }
    else { fabLabel.classList.remove("hide"); }
    if (open && !started) {
      started = true;
      botSay(GREETING, GREET_CHIPS);
      input.focus();
    } else if (open) {
      input.focus();
    }
  }
  fab.addEventListener("click", function () { toggle(!panel.classList.contains("open")); });
  fabLabel.addEventListener("click", function () { toggle(true); });
  hello.addEventListener("click", function (e) {
    if (e.target.classList.contains("amp-hello-x")) { hello.classList.remove("show"); helloSeen = true; return; }
    toggle(true);
  });
  setTimeout(function () {
    if (!helloSeen && !panel.classList.contains("open")) hello.classList.add("show");
  }, 2500);
  setTimeout(function () { hello.classList.remove("show"); }, 11000);
  panel.querySelector(".amp-close").addEventListener("click", function () { toggle(false); fab.focus(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("open")) {
      toggle(false);
      fab.focus();
    }
  });

  function addMsg(text, who) {
    var d = document.createElement("div");
    d.className = "amp-msg " + who;
    d.innerHTML = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function setChips(list) {
    chips.innerHTML = "";
    (list || []).forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "amp-chip";
      b.textContent = c.label;
      b.addEventListener("click", function () {
        chips.innerHTML = "";
        userSay(c.label);
        if (c.action === "url") { setTimeout(function () { window.location.href = c.url; }, 300); }
        else if (c.action === "page") { setTimeout(function () { window.location.href = c.url; }, 400); }
        else { setTimeout(function () { answerEngine(c.reply || c.label); }, 500); }
      });
      chips.appendChild(b);
    });
  }
  function userSay(t) { addMsg(escapeHtml(t), "user"); }
  function botSay(html, chipList) {
    var t = document.createElement("div");
    t.className = "amp-typing";
    t.innerHTML = "<i></i><i></i><i></i>";
    msgs.appendChild(t);
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(function () {
      t.remove();
      addMsg(html, "bot");
      if (chipList) setChips(chipList);
    }, 700);
  }
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) return;
    chips.innerHTML = "";
    userSay(v);
    input.value = "";
    setTimeout(function () { answerEngine(v); }, 350);
  });

  /* ---------- 4. Knowledge base ---------- */
  var GREETING =
    "Hello! 👋 Welcome to <b>ABO Multi Power Technologies</b>.\n" +
    "I can answer questions about our solar & power station services. What would you like to know?\n" +
    "If I can't help, I'll hand you to a human on WhatsApp.";
  var GREET_CHIPS = [
    { label: "💬 WhatsApp us", action: "url", url: HUMAN_WA },
    { label: "Our services", reply: "services" },
    { label: "Get a quote", reply: "quote" },
    { label: "Where are you?", reply: "location" },
    { label: "Prices?", reply: "price" }
  ];

  var WA_CHIPS = [
    { label: "💬 WhatsApp us now", action: "url", url: HUMAN_WA },
    { label: "📞 Call us", action: "url", url: "tel:+2347019446326" },
    { label: "See services", reply: "services" }
  ];

  var KB = [
    {
      keys: ["hello", "hi", "hey", "good morning", "good afternoon", "good evening", "how are you"],
      reply: "Hello! 😊 Ask me anything about solar — services, prices, locations or how to get a quote.",
      chips: GREET_CHIPS
    },
    {
      keys: ["services", "service", "what do you do", "what you do", "offer", "scope", "list"],
      reply: "We provide <b>9 services</b>:\n\n1️⃣ Design &amp; Engineering\n2️⃣ Procurement\n3️⃣ Sales\n4️⃣ Installation\n5️⃣ Maintenance\n6️⃣ Monitoring\n7️⃣ Training\n8️⃣ Consultancy\n9️⃣ Solar Street Lights\n\nAll for solar energy and power station systems.",
      chips: [
        { label: "Installation details", reply: "installation" },
        { label: "Training", reply: "training" },
        { label: "Get a quote", reply: "quote" }
      ]
    },
    {
      keys: ["street light", "street lights", "streetlight", "streetlights", "street lamp", "road light", "solar lamp"],
      reply: "✅ We <b>supply & install all-in-one solar street lights</b> — industrial & residential grades for estates, roads, schools, churches and filling stations.\n\nRetail & bulk supply, with pole mounting and after-sales maintenance.",
      chips: [{ label: "💬 Get street light price", action: "url", url: HUMAN_WA }, { label: "See photos", action: "page", url: "projects.html" }]
    },
    {
      keys: ["quote", "quotation", "price", "pricing", "cost", "how much", "fee", "charge", "budget", "amount"],
      reply: "Systems are priced per load — we size it to your actual appliances first, then send an <b>itemised quotation</b> (nothing padded).\n\nSend your appliance list on WhatsApp and we'll reply with a system size + price, usually the same day.",
      chips: [
        { label: "💬 Get price on WhatsApp", action: "url", url: HUMAN_WA },
        { label: "Fill quote form", action: "page", url: "contact.html" }
      ]
    },
    {
      keys: ["where", "location", "address", "office", "located", "branch", "benin", "ogun", "ibafo", "area", "map", "direction"],
      reply: "📍 <b>Head Office:</b> 45 Agwobasimwin Street, Golf Course G.R.A., Benin City, Edo State\n\n📍 <b>Operations:</b> Flat F, City Code Estate, Gideon Village Bus Stop, Ibafo, Ogun State\n\nWe deliver projects nationwide across Nigeria.",
      chips: [
        { label: "Open in Maps", action: "url", url: "https://www.google.com/maps/search/?api=1&query=Golf+Course+G.R.A.+Benin+City+Edo+State" },
        { label: "Get a quote", reply: "quote" }
      ]
    },
    {
      keys: ["phone", "number", "call", "contact", "tel", "whatsapp", "email", "mail", "reach"],
      reply: "📞 Call: 0701 944 6326\n💬 WhatsApp: 0811 272 3853\n📧 Abomultienterprise&#64;gmail.com",
      chips: WA_CHIPS
    },
    {
      keys: ["install", "installation", "mounting", "rooftop", "fixing", "crew"],
      reply: "<b>Installation</b> includes:\n• Site assessment &amp; load audit\n• Neat, labelled cabling with earthing &amp; surge protection\n• Rooftop, wall-mount or ground-mount\n• Testing + documented handover\n\nMost residential jobs are done in 1–3 days after materials arrive.",
      chips: [{ label: "See our projects", action: "page", url: "projects.html" }, { label: "Book installation", reply: "quote" }]
    },
    {
      keys: ["maintenance", "repair", "fault", "broken", "service", "cleaning", "servicing", "not working", "problem"],
      reply: "<b>Maintenance &amp; repair</b> — we diagnose and fix solar/inverter systems, <u>including systems installed by other companies</u>. Panel cleaning, battery checks and preventive plans are available too.",
      chips: [{ label: "Request a repair", reply: "quote" }]
    },
    {
      keys: ["training", "train", "learn", "course", "workshop", "academy", "skill", "certificate"],
      reply: "<b>Hands-on solar training</b> — installation, system sizing, commissioning &amp; maintenance, taught on real equipment.\n\nFor individuals, organisations and corporate teams. Send a WhatsApp message for the next session schedule.",
      chips: [{ label: "💬 Enquire on WhatsApp", action: "url", url: HUMAN_WA }]
    },
    {
      keys: ["consult", "consultancy", "consultant", "advice", "feasibility", "audit", "study"],
      reply: "<b>Consultancy</b> — feasibility studies, energy audits, system-choice advice and power station planning, so your money goes where it earns the most.",
      chips: [{ label: "Talk to a consultant", reply: "quote" }]
    },
    {
      keys: ["monitor", "monitoring", "tracking", "performance", "remote"],
      reply: "<b>Monitoring</b> — live performance tracking, early fault detection and production reporting so problems are caught before they become downtime. Remote options available for businesses.",
      chips: [{ label: "Ask about monitoring", reply: "quote" }]
    },
    {
      keys: ["battery", "batteries", "lithium", "tubular", "storage", "kwh"],
      reply: "We supply both <b>lithium</b> and <b>tubular</b> battery banks, configured for real Nigerian usage patterns — long service life, proper protection. Size depends on your backup hours and load.",
      chips: [{ label: "Get battery quote", reply: "quote" }]
    },
    {
      keys: ["inverter", "hybrid", "change over", "changeover", "ups"],
      reply: "We install <b>hybrid inverters</b> with automatic change-over — no midnight trips to the generator house. Solar charges by day, grid when it returns, generator becomes the backup — not the lifestyle.",
      chips: [{ label: "See installations", action: "page", url: "projects.html" }]
    },
    {
      keys: ["generator", "diesel", "petrol", "fuel", "gen", "nepa", "light bill", "electricity bill", "epco", "phcn", "save"],
      reply: "That's exactly what we fix! 💡 Our systems carry your loads through outages automatically — most clients cut generator/diesel spend drastically.\n\nSend your appliance list and we'll size a system that beats your current generator spend.",
      chips: [{ label: "💬 Get a quote on WhatsApp", action: "url", url: HUMAN_WA }, { label: "Fill quote form", action: "page", url: "contact.html" }]
    },
    {
      keys: ["solar", "panel", "panels", "power station", "portable", "555", "renewable", "energy"],
      reply: "We design, supply and install <b>solar energy systems and power stations</b> — from home backup systems to commercial arrays and portable power stations (retail &amp; wholesale).",
      chips: GREET_CHIPS
    },
    {
      keys: ["who are you", "about", "company", "abo", "multi power", "owner", "churchill", "experience", "years"],
      reply: "<b>ABO Multi Power Technologies</b> (RN: 7003797) is a 100% indigenous Nigerian energy company — subsidiary of Light Up Ninja — serving from Benin City &amp; Ogun State.",
      chips: [{ label: "More about us", action: "page", url: "about.html" }]
    },
    {
      keys: ["hours", "open", "time", "when", "schedule", "working"],
      reply: "You can reach us any day — fastest response is via WhatsApp 💬. Calls are picked during business hours.",
      chips: WA_CHIPS
    },
    {
      keys: ["thank", "thanks", "thank you", "appreciate", "great", "nice", "love"],
      reply: "You're welcome! 😊 Anything else I can help with?",
      chips: GREET_CHIPS
    },
    {
      keys: ["bye", "goodbye", "see you", "later"],
      reply: "Bye! 👋 Remember — free quote anytime on WhatsApp. Stay powered! ☀️",
      chips: [{ label: "💬 WhatsApp us", action: "url", url: HUMAN_WA }]
    }
  ];

  var FALLBACK =
    "Hmm, I want to make sure I get you the right info 🤔\n\n" +
    "Try one of these, or a human will pick up on WhatsApp:";
  var FALLBACK_CHIPS = [
    { label: "Our services", reply: "services" },
    { label: "Prices?", reply: "price" },
    { label: "Where are you?", reply: "location" },
    { label: "💬 WhatsApp a human", action: "url", url: HUMAN_WA }
  ];

  /* ---------- 5. Answer engine (Phase 2b: replace with LLM call) ---------- */
  function answerEngine(message) {
    var m = message.toLowerCase();
    var best = null, bestScore = 0;

    // alias mapping so casual words hit the right intent
    var aliases = { "price": "price", "cost": "price", "quote": "quote", "quotation": "quote" };

    for (var i = 0; i < KB.length; i++) {
      var item = KB[i], score = 0;
      for (var k = 0; k < item.keys.length; k++) {
        var key = item.keys[k];
        if (m.indexOf(key) !== -1) score += key.length > 4 ? 2 : 1;
      }
      if (score > bestScore) { bestScore = score; best = item; }
    }

    if (best && bestScore > 0) {
      botSay(best.reply, best.chips || WA_CHIPS);
    } else if (aliases[m]) {
      answerEngine(aliases[m]);
    } else {
      botSay(FALLBACK, FALLBACK_CHIPS);
    }
  }
})();
