/* Suvreno — اسکریپت سایت سه‌بعدی (script_1.js)
   هر بخش جدا و داخل try/catch است تا خطای یکی بقیه را خراب نکند. بدون هیچ کتابخانه‌ی بیرونی. */
(function () {
  "use strict";

  var doc = document, root = doc.documentElement;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("suvreno-site:", e); } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- تنظیمات و تشخیص گوشی ضعیف ---------- */
  var q = location.search || "";
  var reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var lite = false;
  safe(function () {
    var weak = (navigator.deviceMemory && navigator.deviceMemory <= 3) ||
               (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    lite = !!weak;
    if (/[?&]lite=1/.test(q)) lite = true;
    if (/[?&]lite=0/.test(q)) lite = false;
    if (lite) root.classList.add("lite");
  });
  var finePointer = !!(window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches);

  var DEPTH = 900;          // باید با --depth در CSS یکی باشد
  var LAST = 5;             // آخرین صحنه

  /* ---------- عناصر ---------- */
  var nav = $("#nav"), menuBtn = $("#menuBtn"), drawer = $("#drawer"), drawerClose = $("#drawerClose"), scrim = $("#scrim");
  var rail = $("#rail"), journey = $("#journey"), stage = $("#stage"), rig = $("#rig"), world = $("#world");
  var hint = $("#hint"), bar = $("#bar"), carousel = $("#carousel"), phone = $("#phone");
  var scenes = $$(".scene"), portals = $$(".portal"), toks = $$(".tok", carousel || doc);
  var railBtns = rail ? $$("button[data-go]", rail) : [];

  var vh = window.innerHeight, jTop = 0, jValid = false;
  var cur = 0, target = 0;
  var needsRender = true, running = false;
  var lastY = -1, px = 0, py = 0, tpx = 0, tpy = 0;
  var journeyVisible = true;
  var sceneState = [];      // آخرین opacity و inert هر صحنه

  function absTop(el) {
    var r = el.getBoundingClientRect();
    return r.top + (window.pageYOffset || root.scrollTop || 0);
  }
  function measure() {
    safe(function () {
      vh = stage ? stage.offsetHeight || window.innerHeight : window.innerHeight;
      jTop = journey ? absTop(journey) : 0;
      jValid = !!(journey && stage);
    });
  }
  function scrollY() { return window.pageYOffset || root.scrollTop || 0; }

  function smoothTo(y, instant) {
    y = Math.max(0, Math.round(y));
    try {
      window.scrollTo({ top: y, behavior: (reduced || instant) ? "auto" : "smooth" });
    } catch (e) { window.scrollTo(0, y); }
  }
  function sceneY(i) { return jTop + clamp(i, 0, LAST) * vh + (i >= LAST ? 2 : 0); }

  /* ---------- موتور سفر سه‌بعدی ---------- */
  function setScene(i, op) {
    var el = scenes[i]; if (!el) return;
    var st = sceneState[i] || (sceneState[i] = { op: -1, off: null });
    if (Math.abs(st.op - op) > 0.004) { el.style.opacity = op.toFixed(3); st.op = op; }
    var off = op < 0.32;
    if (st.off !== off) {
      st.off = off;
      if (off) { el.setAttribute("inert", ""); el.setAttribute("aria-hidden", "true"); }
      else { el.removeAttribute("inert"); el.removeAttribute("aria-hidden"); }
    }
  }

  var typed = false;
  var TYPE_TEXT = "یک کافه‌ی کتاب با نوبت‌دهی آنلاین؛ هر هفته یک تخفیف برای مشتری‌های همیشگی.";
  function typeOnce() {
    if (typed) return; typed = true;
    var el = $("#typeOut"); if (!el) return;
    if (reduced) { el.textContent = TYPE_TEXT; return; }
    var n = 0;
    var iv = setInterval(function () {
      n++; el.textContent = TYPE_TEXT.slice(0, n);
      if (n >= TYPE_TEXT.length) clearInterval(iv);
    }, 36);
  }

  function renderJourney(time) {
    if (!jValid) return;
    var span = world ? 1 : 0; if (!span) return;
    world.style.transform = "translate3d(0,0," + (cur * DEPTH).toFixed(1) + "px)";

    for (var i = 0; i < scenes.length; i++) {
      var d = i - cur, op;
      if (d < 0) op = clamp(1 + d * 2.6, 0, 1);
      else op = clamp(1 - d * 2.2, 0, 1);
      setScene(i, op);
    }
    for (var p = 0; p < portals.length; p++) {
      var pd = Math.abs((p + 0.5) - cur);
      portals[p].style.opacity = (clamp(1 - pd * 2.2, 0, 1) * 0.9).toFixed(3);
    }
    if (bar) bar.style.transform = "scaleX(" + clamp(cur / LAST, 0, 1).toFixed(4) + ")";
    if (hint) hint.style.opacity = cur > 0.2 ? "0" : "1";

    // دکمه‌های ریل
    var idx = Math.round(cur);
    for (var b = 0; b < railBtns.length; b++) {
      var on = (+railBtns[b].getAttribute("data-go")) === idx;
      if (on !== railBtns[b]._on) {
        railBtns[b]._on = on;
        railBtns[b].classList.toggle("on", on);
        if (on) railBtns[b].setAttribute("aria-current", "step"); else railBtns[b].removeAttribute("aria-current");
      }
    }

    // گوشی: با نزدیک‌شدن می‌چرخد
    if (phone && Math.abs(cur - 4) < 1.3) {
      var ry = -12 + (cur - 4) * 30;
      phone.style.transform = "rotateY(" + ry.toFixed(1) + "deg) rotateX(6deg)";
    }

    // چرخ‌فلک ابزارها
    if (toks.length && Math.abs(cur - 3) < 1.3) {
      var R = 150, base = cur * 70 + ((reduced || lite) ? 0 : (time || 0) * 0.012);
      for (var k = 0; k < toks.length; k++) {
        var th = (k * (360 / toks.length) + base) * Math.PI / 180;
        var x = Math.sin(th) * R * 1.35, z = Math.cos(th) * R;
        var f = (z + R) / (2 * R);                 // ۰ تا ۱ (پشت تا جلو)
        var sc = 0.72 + 0.34 * f;
        toks[k].style.transform = "translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) scale(" + sc.toFixed(3) + ")";
        toks[k].style.opacity = (0.32 + 0.68 * f).toFixed(3);
        toks[k].style.zIndex = Math.round(f * 10);
      }
    }

    if (cur > 0.55) typeOnce();
  }

  /* ---------- ستاره‌ها ---------- */
  var cv = $("#stars"), cx = null, stars = [], cw = 0, ch = 0, dpr = 1;
  function initStars() {
    if (!cv || !cv.getContext) return;
    cx = cv.getContext("2d");
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cw = window.innerWidth; ch = window.innerHeight;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    var n = lite ? 40 : 90; stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({ x: Math.random() * cw, y: Math.random() * ch, r: Math.random() * 1.3 + 0.3,
                   z: Math.random() * 0.9 + 0.1, t: Math.random() * 6.28, c: Math.random() < 0.3 ? "168,150,255" : "190,215,255" });
    }
  }
  function drawStars(time) {
    if (!cx) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, cw, ch);
    var sy = scrollY();
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var y = (s.y - sy * 0.12 * s.z) % ch; if (y < 0) y += ch;
      var a = lite || reduced ? 0.7 * s.z : (0.35 + 0.55 * Math.abs(Math.sin(s.t + (time || 0) * 0.0012))) * s.z + 0.12;
      cx.fillStyle = "rgba(" + s.c + "," + a.toFixed(3) + ")";
      cx.beginPath(); cx.arc(s.x, y, s.r, 0, 6.2832); cx.fill();
    }
  }

  /* ---------- حلقه‌ی اصلی ---------- */
  function tick(time) {
    running = false;
    if (doc.hidden) return;

    var y = scrollY();
    if (jValid) {
      var raw = (y - jTop) / vh;
      target = clamp(raw, 0, LAST);
      var diff = target - cur;
      if (reduced || lite && Math.abs(diff) < 0.0008) cur = target;
      else cur += diff * (lite ? 0.16 : 0.09);
      if (Math.abs(target - cur) < 0.0006) cur = target;

      // دیده‌شدن سفر (برای ریل)
      var rTop = jTop - y, rBot = rTop + journey.offsetHeight;
      journeyVisible = rTop < vh * 0.5 && rBot > vh * 0.5;
      if (rail) rail.classList.toggle("show", journeyVisible);
    }

    // پارالاکس موشواره
    var movingPointer = false;
    if (rig && finePointer && !reduced && !lite) {
      px += (tpx - px) * 0.07; py += (tpy - py) * 0.07;
      if (Math.abs(tpx - px) > 0.002 || Math.abs(tpy - py) > 0.002) movingPointer = true;
      rig.style.transform = "rotateY(" + (px * 3.2).toFixed(2) + "deg) rotateX(" + (-py * 2.2).toFixed(2) + "deg)";
    }

    if (nav) nav.classList.toggle("solid", y > 20);

    if (journeyVisible || needsRender) renderJourney(time);
    needsRender = false;
    drawStars(time);

    var settling = jValid && Math.abs(target - cur) > 0.0006;
    var animated = journeyVisible && !lite && !reduced;   // چرخ‌فلک و چشمک ستاره‌ها
    if (settling || movingPointer || animated) wake();
  }
  function wake() {
    if (running) return;
    running = true;
    window.requestAnimationFrame(tick);
  }
  function request() { needsRender = true; wake(); }

  /* ---------- ناوبری و پیوندها ---------- */
  function goToHash(hash, instant) {
    if (!hash || hash === "#") return false;
    var id = hash.slice(1), el = null;
    try { el = doc.getElementById(decodeURIComponent(id)); } catch (e) {}
    if (!el) return false;
    measure();
    if (el.classList && el.classList.contains("scene") && journey && journey.contains(el)) {
      smoothTo(sceneY(+el.getAttribute("data-i") || 0), instant);
    } else if (el === journey) {
      smoothTo(jTop, instant);
    } else {
      var navH = nav ? nav.offsetHeight : 64;
      smoothTo(absTop(el) - navH - 8, instant);
    }
    return true;
  }

  safe(function () {
    doc.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a[href^='#']") : null;
      if (!a) return;
      var h = a.getAttribute("href");
      if (!h || h === "#") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      var sc = a.getAttribute("data-scene");
      var done = false;
      if (sc !== null && journey) { measure(); smoothTo(sceneY(+sc)); done = true; }
      else done = goToHash(h, false);
      if (done) {
        e.preventDefault();
        closeDrawer(true);
        try { history.replaceState(null, "", h); } catch (er) {}
      }
    });
  });

  safe(function () {
    railBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        measure(); smoothTo(sceneY(+b.getAttribute("data-go")));
      });
    });
  });

  /* ---------- منوی کناری ---------- */
  var drawerOpen = false;
  function openDrawer() {
    if (!drawer || drawerOpen) return;
    drawerOpen = true;
    drawer.classList.add("open"); if (scrim) scrim.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
    root.style.overflow = "hidden";
    safe(function () { setTimeout(function () { if (drawerClose) drawerClose.focus(); }, 60); });
  }
  function closeDrawer(noFocus) {
    if (!drawer || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove("open"); if (scrim) scrim.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    if (menuBtn) { menuBtn.setAttribute("aria-expanded", "false"); if (!noFocus) menuBtn.focus(); }
    root.style.overflow = "";
  }
  safe(function () {
    if (menuBtn) menuBtn.addEventListener("click", function () { drawerOpen ? closeDrawer() : openDrawer(); });
    if (drawerClose) drawerClose.addEventListener("click", function () { closeDrawer(); });
    if (scrim) scrim.addEventListener("click", function () { closeDrawer(); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") closeDrawer();
      if (e.key === "Tab" && drawerOpen && drawer) {            // نگه‌داشتن فوکوس داخل منو
        var f = $$("a[href],button", drawer);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  });

  /* ---------- نمایش تدریجی و شمارنده ---------- */
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function fa(n) { return String(n).replace(/\d/g, function (d) { return FA.charAt(+d); }); }
  safe(function () {
    var items = $$(".reveal");
    if (!("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("in"); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      items.forEach(function (el) { io.observe(el); });
    }

    var counters = $$("[data-count]");
    function run(el) {
      var to = +el.getAttribute("data-count") || 0;
      if (reduced || to === 0) { el.textContent = fa(to); return; }
      var t0 = null, dur = 1100;
      function step(t) {
        if (t0 === null) t0 = t;
        var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fa(Math.round(to * e));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
    if (!("IntersectionObserver" in window)) counters.forEach(run);
    else {
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { run(en.target); io2.unobserve(en.target); } });
      }, { threshold: 0.6 });
      counters.forEach(function (el) { io2.observe(el); });
    }
  });

  /* ---------- سوالات متداول ---------- */
  safe(function () {
    var list = $("#faqList"); if (!list) return;
    list.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".qa > button") : null;
      if (!btn) return;
      var qa = btn.parentNode, open = !qa.classList.contains("open");
      $$(".qa.open", list).forEach(function (o) {
        if (o !== qa) { o.classList.remove("open"); o.firstElementChild.setAttribute("aria-expanded", "false"); }
      });
      qa.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  /* ---------- کج‌شدن کارت‌ها با موشواره (فقط دسکتاپ) ---------- */
  safe(function () {
    if (!finePointer || lite || reduced) return;
    $$(".tilt").forEach(function (c) {
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.setProperty("--ry", (x * 8).toFixed(2) + "deg");
        c.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
      });
      c.addEventListener("pointerleave", function () {
        c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg");
      });
    });
  });

  /* ---------- رویدادها ---------- */
  safe(function () {
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () {
      measure(); initStars();
      if (drawerOpen && window.innerWidth > 900) closeDrawer(true);
      request();
    });
    window.addEventListener("orientationchange", function () { setTimeout(function () { measure(); initStars(); request(); }, 250); });
    doc.addEventListener("visibilitychange", function () { if (!doc.hidden) request(); });
    window.addEventListener("load", function () { measure(); request(); });
    if (finePointer && !reduced && !lite) {
      window.addEventListener("pointermove", function (e) {
        tpx = (e.clientX / window.innerWidth - 0.5) * 2;
        tpy = (e.clientY / window.innerHeight - 0.5) * 2;
        wake();
      }, { passive: true });
    }
  });

  /* ---------- شروع ---------- */
  safe(function () {
    measure(); initStars();
    scenes.forEach(function (s, i) { sceneState[i] = { op: -1, off: null }; });
    if (location.hash) {
      window.addEventListener("load", function () {
        setTimeout(function () { goToHash(location.hash, true); request(); }, 60);
      });
    }
    // اگر صفحه از وسط سفر بازیابی شد، پرش اولیه‌ی نرم نباشد
    cur = jValid ? clamp((scrollY() - jTop) / vh, 0, LAST) : 0;
    request();
  });
})();
