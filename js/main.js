(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(pointer: fine)").matches;
  var nav = document.querySelector(".nav");
  var burger = document.querySelector(".burger");
  var bar = document.querySelector(".progress");

  /* ---------- 1. Sayfa girişi: perde açılır, açılış animasyonu başlar ---------- */
  function enter() {
    root.classList.remove("leaving");
    function later(fn, ms) { setTimeout(function () { if (!root.classList.contains("leaving")) fn(); }, ms); }
    later(function () {
      root.classList.add("loaded");
      later(function () { root.classList.add("hero-in"); }, reduce ? 0 : 380);
      later(function () { root.classList.add("done"); }, 1300); // perde tamamen gizlenir
    }, 60);
  }
  if (document.readyState === "complete") enter(); else window.addEventListener("load", enter);
  // Geri tuşuyla dönülünce perde kapalı kalmasın
  window.addEventListener("pageshow", function (e) { if (e.persisted) enter(); });

  /* ---------- 2. Sayfadan sayfaya geçiş: çubuklar kapanır, sonra gidilir ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || reduce || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    var href = a.getAttribute("href");
    if (/^(https?:|tel:|mailto:|#)/.test(href)) return; // dış bağlantılar, telefon ve sayfa içi kaydırma
    var u = new URL(href, location.href);
    if (u.origin !== location.origin) return;
    var norm = function (p) { return p.replace(/index\.html$/, ""); };
    if (norm(u.pathname) === norm(location.pathname)) return; // aynı sayfadaki bölüme kaydırma, perde yok
    e.preventDefault();
    root.classList.remove("loaded", "hero-in", "done");
    root.classList.add("leaving");
    setTimeout(function () { location.href = href; }, 850);
  });

  /* ---------- 3. Menü, ilerleme çubuğu, paralaks ---------- */
  var parEls = [].slice.call(document.querySelectorAll("[data-par]"));
  var ticking = false;
  function onScroll() {
    if (nav) nav.classList.toggle("solid", window.scrollY > 30);
    if (bar) {
      var h = root.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? window.scrollY / h : 0) + ")";
    }
    if (!reduce && !ticking && parEls.length) {
      ticking = true;
      requestAnimationFrame(function () {
        var vh = window.innerHeight;
        parEls.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var off = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.par);
          el.style.transform = "translate3d(0," + off.toFixed(1) + "px,0)";
        });
        ticking = false;
      });
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (burger) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      root.classList.toggle("open-menu", open);
      burger.setAttribute("aria-expanded", open);
      burger.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    });
    function closeMenu() {
      nav.classList.remove("open"); root.classList.remove("open-menu");
      burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Menüyü aç");
    }
    // Menü dışına (karartılmış alana) dokununca kapan
    nav.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !e.target.closest(".menu") && !e.target.closest(".burger") && !e.target.closest(".brand")) closeMenu();
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("open") && !nav.contains(e.target)) closeMenu();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) closeMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1023 && nav.classList.contains("open")) closeMenu(); });
    document.querySelectorAll(".menu a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); root.classList.remove("open-menu"); burger.setAttribute("aria-expanded", "false"); });
    });
  }

  /* ---------- 3b. Mobil alt çubuk: açılıştaki ana düğme görünmezken ve randevu kartı ekranda değilken çıkar ---------- */
  var mainCta = document.querySelector(".hero .cta-row .btn-y, .page-hero .cta-row .btn-y");
  var formEl = document.getElementById("randevu");
  if ("IntersectionObserver" in window && mainCta) {
    var ctaSeen = true, formSeen = false;
    var upd = function () { root.classList.toggle("show-mbar", !ctaSeen && !formSeen); };
    new IntersectionObserver(function (es) { ctaSeen = es[0].isIntersecting; upd(); }).observe(mainCta);
    if (formEl) new IntersectionObserver(function (es) { formSeen = es[0].isIntersecting; upd(); }, { threshold: 0.2 }).observe(formEl);
  } else {
    root.classList.add("show-mbar");
  }

  /* ---------- 4. İstanbul saatine göre bugün + açık/kapalı rozeti ---------- */
  function istanbulNow() {
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: days[o.weekday], min: Number(o.hour) * 60 + Number(o.minute) };
  }
  var now = istanbulNow();
  document.querySelectorAll(".hours li[data-day]").forEach(function (li) {
    if (Number(li.dataset.day) === now.day) li.classList.add("today");
  });
  var live = document.getElementById("live");
  if (live) {
    var weekday = now.day >= 1 && now.day <= 5;
    var open = weekday && now.min >= 540 && now.min < 1020;
    var txt;
    if (open) txt = "Şu an açık · 17:00'a kadar";
    else if (weekday && now.min < 540) txt = "Şu an kapalı · Bugün 09:00'da açılıyor";
    else if (now.day >= 1 && now.day <= 4) txt = "Şu an kapalı · Yarın 09:00'da açılıyor";
    else txt = "Şu an kapalı · Pazartesi 09:00'da açılıyor";
    live.querySelector("span").textContent = txt;
    if (!open) live.classList.add("closed");
  }
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- 5. Başlıkları kelimelere böl ---------- */
  function wrapWord(node, i) {
    var w = document.createElement("span"); w.className = "w";
    var inner = document.createElement("span"); inner.style.setProperty("--i", i);
    inner.appendChild(node); w.appendChild(inner); return w;
  }
  document.querySelectorAll(".section h2, .page-hero h1").forEach(function (h) {
    if (h.closest(".form")) return;
    var i = 0, frag = document.createDocumentFragment();
    [].slice.call(h.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(" "));
          else frag.appendChild(wrapWord(document.createTextNode(part), i++));
        });
      } else frag.appendChild(wrapWord(n.cloneNode(true), i++));
    });
    h.textContent = ""; h.appendChild(frag); h.classList.add("split");
  });

  /* ---------- 6. Sıralı gecikme: aynı kapsayıcıdaki kartlar sırayla gelir ---------- */
  document.querySelectorAll(".rv").forEach(function (el) {
    var sibs = [].filter.call(el.parentElement.children, function (c) { return c.classList.contains("rv"); });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty("--d", (Math.min(i, 8) * 0.08) + "s");
  });

  /* ---------- 7. Görünür olunca: belirme, görsel perdesi, başlık, sayaç ---------- */
  function countUp(el) {
    var to = Number(el.dataset.to), t0 = null;
    function step(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / 1200, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); }
    el.textContent = "0"; requestAnimationFrame(step);
  }
  var targets = document.querySelectorAll(".rv, .reveal-img, .split, .count");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.classList.contains("count")) setTimeout(function () { countUp(e.target); }, 1300);
        else e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -50px 0px" });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 8. Fareyle etkileşimler (sadece bilgisayarda) ---------- */
  if (!reduce && fine) {
    var hero = document.querySelector(".hero"), spot = document.querySelector(".spot");
    if (hero && spot) hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      spot.style.setProperty("--mx", (e.clientX - r.left) + "px");
      spot.style.setProperty("--my", (e.clientY - r.top) + "px");
    });

    var tilt = document.getElementById("tilt");
    if (tilt) {
      var box = tilt.parentElement;
      box.addEventListener("pointermove", function (e) {
        var r = box.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.transform = "rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 10) + "deg)";
      });
      box.addEventListener("pointerleave", function () { tilt.style.transform = ""; });
    }

    document.querySelectorAll(".why-item, .step").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty("--x", (e.clientX - r.left) + "px");
        c.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });

    // Mıknatıs düğmeler
    document.querySelectorAll(".btn-y").forEach(function (b) {
      b.classList.add("mag");
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.3;
        b.style.transform = "translate(" + x + "px," + (y - 2) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Yüzen Google rozeti: yorumlar, iletişim kartları veya alt bilgi ekrandayken gizlenir ---------- */
  var gHideEls = [].slice.call(document.querySelectorAll("#yorumlar, #sss, .channels, .footer, .side-card, .prose, .faq-page, .legal"));
  if ("IntersectionObserver" in window && gHideEls.length) {
    var gSeen = new Set();
    var gio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) gSeen.add(e.target); else gSeen.delete(e.target); });
      root.classList.toggle("g-hide", gSeen.size > 0);
    }, { threshold: 0.05 });
    gHideEls.forEach(function (el) { gio.observe(el); });
  }
})();
