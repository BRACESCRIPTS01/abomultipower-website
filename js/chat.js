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

  /* ---------- 1. Inject styles ---------- */
  var css = [
    ".amp-fab{position:fixed;right:22px;bottom:92px;z-index:95;width:60px;height:60px;border-radius:50%;border:none;cursor:pointer;background:linear-gradient(135deg,#1B9BE8,#0B2545);box-shadow:0 10px 28px rgba(12,124,219,.45),0 4px 10px rgba(11,37,69,.3);display:grid;place-items:center;transition:transform .22s cubic-bezier(.34,1.56,.64,1),box-shadow .22s ease;outline:3px solid rgba(255,194,32,.35)}",
    ".amp-fab:hover{transform:scale(1.09) translateY(-2px);box-shadow:0 16px 36px rgba(12,124,219,.55)}",
    ".amp-fab:active{transform:scale(.97)}",
    ".amp-fab img{width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #FFC220}",
    ".amp-fab .amp-fab-x{display:none;color:#fff;font-size:26px;font-weight:700;line-height:1}",
    ".amp-fab.open img{display:none}.amp-fab.open .amp-fab-x{display:block}",
    ".amp-panel{position:fixed;right:22px;bottom:168px;z-index:96;width:380px;max-width:calc(100vw - 32px);height:570px;max-height:calc(100vh - 210px);background:#fff;border-radius:20px;box-shadow:0 36px 80px rgba(11,37,69,.42),0 8px 24px rgba(11,37,69,.18);display:flex;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(22px) scale(.95);pointer-events:none;transition:opacity .28s ease,transform .32s cubic-bezier(.22,1,.36,1);font-family:inherit}",
    ".amp-panel.open{opacity:1;transform:none;pointer-events:auto}",
    ".amp-hd{background:linear-gradient(125deg,#0B2545 0%,#123A6B 60%,#164B8A 100%);color:#fff;padding:17px;display:flex;align-items:center;gap:12px;position:relative}",
    ".amp-hd::after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;background:linear-gradient(90deg,#FFC220,#0C7CDB)}",
    ".amp-hd img{width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #FFC220;box-shadow:0 4px 12px rgba(0,0,0,.3)}",
    ".amp-hd b{display:block;font-size:15.5px;letter-spacing:.3px}",
    ".amp-hd span{display:flex;align-items:center;gap:6px;font-size:12px;color:#9FE870}",
    ".amp-hd span::before{content:'';width:8px;height:8px;border-radius:50%;background:#4ADE80;display:inline-block;animation:ampPulse 1.6s infinite}",
    "@keyframes ampPulse{0%,100%{box-shadow:0 0 0 0 rgba(74,222,128,.6)}70%{box-shadow:0 0 0 6px rgba(74,222,128,0)}}",
    ".amp-hd .amp-close{margin-left:auto;background:none;border:none;color:#B9CBE3;font-size:26px;cursor:pointer;line-height:1;padding:4px;transition:color .15s,transform .15s}",
    ".amp-hd .amp-close:hover{color:#fff;transform:rotate(90deg)}",
    ".amp-msgs{flex:1;overflow-y:auto;padding:18px 15px;background:linear-gradient(180deg,#F7FAFD,#F2F6FB);display:flex;flex-direction:column;gap:10px;scrollbar-width:thin;scrollbar-color:#C7D5E5 transparent}",
    ".amp-msgs::-webkit-scrollbar{width:6px}.amp-msgs::-webkit-scrollbar-thumb{background:#C7D5E5;border-radius:8px}",
    ".amp-msg{max-width:84%;padding:11px 14px;border-radius:16px;font-size:14px;line-height:1.55;white-space:pre-line;animation:ampIn .28s cubic-bezier(.22,1,.36,1)}",
    "@keyframes ampIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}",
    ".amp-msg.bot{background:#fff;color:#12263F;box-shadow:0 2px 8px rgba(11,37,69,.08);border-bottom-left-radius:5px;align-self:flex-start}",
    ".amp-msg.user{background:linear-gradient(135deg,#0C7CDB,#0A62B4);color:#fff;box-shadow:0 4px 12px rgba(12,124,219,.3);border-bottom-right-radius:5px;align-self:flex-end}",
    ".amp-msg a{color:#0C7CDB;font-weight:700}",
    ".amp-msg.user a{color:#FFC220}",
    ".amp-typing{display:flex;gap:5px;align-items:center;background:#fff;box-shadow:0 2px 8px rgba(11,37,69,.08);padding:13px 16px;border-radius:16px;border-bottom-left-radius:5px;align-self:flex-start;width:fit-content}",
    ".amp-typing i{width:7px;height:7px;border-radius:50%;background:#8496AC;animation:ampB 1.2s infinite}",
    ".amp-typing i:nth-child(2){animation-delay:.2s}.amp-typing i:nth-child(3){animation-delay:.4s}",
    "@keyframes ampB{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}",
    ".amp-chips{display:flex;flex-wrap:wrap;gap:7px;padding:11px 14px;background:#F7FAFD;border-top:1px solid #E9EFF7}",
    ".amp-chips:empty{display:none}",
    ".amp-chip{background:#fff;border:1px solid #BBD9F2;color:#0C7CDB;font-size:12.5px;font-weight:700;padding:7px 14px;border-radius:100px;cursor:pointer;font-family:inherit;transition:all .16s ease;box-shadow:0 1px 3px rgba(11,37,69,.06)}",
    ".amp-chip:hover{background:linear-gradient(135deg,#0C7CDB,#0A62B4);border-color:#0C7CDB;color:#fff;transform:translateY(-1px);box-shadow:0 4px 10px rgba(12,124,219,.3)}",
    ".amp-form{display:flex;gap:9px;padding:12px 14px;background:#fff;border-top:1px solid #E9EFF7}",
    ".amp-form input{flex:1;border:1px solid #E1E9F2;background:#F7FAFD;border-radius:100px;padding:12px 17px;font-size:14px;font-family:inherit;outline:none;transition:border .15s,box-shadow .15s,background .15s}",
    ".amp-form input:focus{border-color:#0C7CDB;background:#fff;box-shadow:0 0 0 4px rgba(12,124,219,.14)}",
    ".amp-form button{width:44px;height:44px;border-radius:50%;border:none;background:linear-gradient(135deg,#FFC220,#F2A900);cursor:pointer;display:grid;place-items:center;flex:none;transition:transform .15s,box-shadow .15s;box-shadow:0 4px 12px rgba(242,169,0,.4)}",
    ".amp-form button:hover{transform:scale(1.06)}.amp-form button:active{transform:scale(.95)}",
    ".amp-form button svg{width:20px;height:20px;color:#0B2545}",
    "@media(max-width:480px){.amp-panel{right:12px;left:12px;width:auto;bottom:160px;height:72vh;border-radius:18px}.amp-fab{right:16px}}"
  ,
    ".amp-fab-label{position:fixed;right:92px;bottom:106px;z-index:95;background:#fff;color:#0B2545;font-size:13px;font-weight:800;padding:9px 15px;border-radius:100px;box-shadow:0 8px 24px rgba(11,37,69,.28);cursor:pointer;border:1.5px solid #FFC220;transition:opacity .25s ease,transform .25s ease;letter-spacing:.2px;white-space:nowrap;font-family:inherit}",
    ".amp-fab-label::after{content:'';position:absolute;right:-6px;bottom:50%;transform:translateY(50%) rotate(45deg);width:11px;height:11px;background:#fff;border-right:1.5px solid #FFC220;border-bottom:1.5px solid #FFC220;border-radius:2px}",
    ".amp-fab-label.hide{opacity:0;transform:translateX(10px);pointer-events:none}",
    ".amp-hello{position:fixed;right:22px;bottom:164px;z-index:94;max-width:255px;background:#fff;color:#12263F;text-align:left;font-size:13.5px;line-height:1.45;font-weight:600;padding:13px 34px 13px 16px;border-radius:16px;border-bottom-right-radius:4px;box-shadow:0 16px 40px rgba(11,37,69,.3);cursor:pointer;border:none;font-family:inherit;opacity:0;transform:translateY(10px) scale(.96);pointer-events:none;transition:all .3s cubic-bezier(.22,1,.36,1)}",
    ".amp-hello.show{opacity:1;transform:none;pointer-events:auto}",
    ".amp-hello .amp-hello-x{position:absolute;top:7px;right:10px;font-size:16px;color:#8496AC;line-height:1}",
    "@media(max-width:480px){.amp-fab-label{right:86px;bottom:102px;font-size:12px;padding:8px 12px}.amp-hello{right:12px;bottom:158px;max-width:225px}}"].join("");
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- 2. Build widget ---------- */
  var fab = document.createElement("button");
  fab.className = "amp-fab";
  fab.setAttribute("aria-label", "Chat with us");
  fab.innerHTML = '<img src="images/logo-owner.jpg" alt="" /><span class="amp-fab-x">×</span>';
  document.body.appendChild(fab);

  var panel = document.createElement("div");
  panel.className = "amp-panel";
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
    if (open) { fabLabel.classList.add("hide"); hello.classList.remove("show"); helloSeen = true; }
    else { fabLabel.classList.remove("hide"); }
    if (open && !started) {
      started = true;
      botSay(GREETING, GREET_CHIPS);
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
  panel.querySelector(".amp-close").addEventListener("click", function () { toggle(false); });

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
    { label: "📞 Call us", action: "url", url: "tel:+234701946326" },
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
      reply: "📞 Call: 0701 946 326\n💬 WhatsApp: 0811 272 3853\n📧 Abomultienterprise&#64;gmail.com",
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
