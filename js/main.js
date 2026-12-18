/* ABO Multi Power Technologies — site interactions */
(function () {
  "use strict";

  // Sticky header shadow on scroll
  var header = document.getElementById("siteHeader");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Mobile menu toggle
  var hamburger = document.getElementById("hamburger");
  var navLinks = document.getElementById("navLinks");
  if (hamburger && navLinks) {
    hamburger.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // Close menu after tapping a link
    navLinks.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        navLinks.classList.remove("open");
        hamburger.setAttribute("aria-expanded", "false");
      }
    });
  }

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Animated counters for stats (progressive enhancement)
  var stats = document.querySelectorAll(".stat-number");
  if (stats.length && "IntersectionObserver" in window) {
    var animate = function (el) {
      var full = el.textContent;
      var match = full.match(/^(\d+)/);
      if (!match) return;
      var target = parseInt(match[1], 10);
      if (!target || target > 100) return; // skip odd values
      var suffix = full.slice(match[1].length);
      var start = null;
      var dur = 1100;
      var step = function (ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.innerHTML = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            animate(en.target);
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    stats.forEach(function (s) { io.observe(s); });
  }
})();
