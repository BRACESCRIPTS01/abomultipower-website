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

  // ---------- SLEEK PACK ----------
  // Scroll reveal with sibling stagger
  var revealSel = ".section-head, .project-card, .service-card, .stat, .testimonial-card, .cta-band, .contact-info-card, .form-card, .float-card";
  var revealEls = document.querySelectorAll(revealSel);
  if (revealEls.length && "IntersectionObserver" in window) {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add("reveal"); });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var sibs = Array.prototype.filter.call(en.target.parentNode.children, function (c) {
          return c.classList && c.classList.contains("reveal");
        });
        var idx = sibs.indexOf(en.target);
        en.target.style.transitionDelay = Math.min(idx, 5) * 70 + "ms";
        en.target.classList.add("in");
        rio.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    Array.prototype.forEach.call(revealEls, function (el) { rio.observe(el); });
  }

  // 3D card tilt (pointer devices only)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    Array.prototype.forEach.call(document.querySelectorAll(".project-card, .service-card, .testimonial-card"), function (card) {
      card.classList.add("tilt");
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(750px) rotateX(" + (-py * 5).toFixed(2) + "deg) rotateY(" + (px * 5).toFixed(2) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }
})();
