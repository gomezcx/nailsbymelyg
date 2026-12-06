/* ============================================================
   Nails by MelyG — temporada navideña
   Solo actúa si MELY_SEASON.on (fechas en config.js o vista previa
   con ?navidad=1). Al terminar la temporada no se ve nada de esto.
   - Textos de temporada (portada, gift cards)
   - Tarjeta "Diciembre vuela" con citas libres reales de la agenda
   - Objetos 3D de terciopelo flotando (imágenes sobre blanco, fusión "multiplicar")
   ============================================================ */
(function () {
  "use strict";
  var SEA = window.MELY_SEASON || {};
  if (!SEA.on) return;
  var C = window.MELY_CONFIG, D = window.MELY_DATA, I = window.MELY_I18N;
  var t = function (es, en) { return I.t(es, en); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var embedded = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  var TZ = (C && C.timezone) || "America/Chicago";
  var IMG = "assets/img/navidad/";
  var page = document.body.dataset.page || "";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- burdeos de fiesta ---------- */
  ["hero", "gc-hero"].forEach(function (c) { var el = document.querySelector("." + c); if (el) el.classList.add("on-wine", "xmas-wine"); });

  /* ---------- textos de temporada ---------- */
  var COPY = {
    "home.eyebrow": ["Edición de fiestas · Katy, Texas", "Holiday edition · Katy, Texas"],
    "home.h1": ["Uñas de <em>fiesta</em>", "Holiday <em>nails</em>"],
    "home.lead": ["Llega a la cena de Navidad con las manos que todas van a mirar. Manicura rusa que te dura de Navidad a Año Nuevo.",
      "Walk into Christmas dinner with the hands everyone notices. A Russian manicure that lasts from Christmas to New Year’s."],
    "home.giftT": ["Regálale uñas de fiesta", "Give her holiday nails"],
    "home.giftS": ["Llega en un minuto por WhatsApp. Perfecta si se te olvidó.", "Arrives in a minute on WhatsApp. Perfect if you forgot."],
    "gc.eyebrow": ["Gift cards de Navidad", "Holiday gift cards"],
    "gc.h1": ["¿No sabes qué regalarle? <em>Ella sí sabe lo que quiere.</em>", "Not sure what to get her? <em>She knows exactly what she wants.</em>"],
    "gc.lead": ["El regalo que no se devuelve. Tú eliges el monto y el mensaje; ella elige su diseño. Llega en un minuto por WhatsApp o por correo.",
      "The gift that never gets returned. You choose the amount and the message; she chooses her design. It arrives in a minute on WhatsApp or email."]
  };
  function applyCopy() {
    Object.keys(COPY).forEach(function (k) {
      document.querySelectorAll('[data-i18n="' + k + '"]').forEach(function (el) {
        if (el.querySelector(".split-line")) return; // la animación del título está en curso
        el.innerHTML = t(COPY[k][0], COPY[k][1]);
      });
    });
    var heroBtn = $(".hero .hero-ctas .btn:not(.btn--ghost) span");
    if (heroBtn) heroBtn.textContent = t("Ver horas libres", "See open times");
  }
  applyCopy();
  document.addEventListener("langchange", function () { applyCopy(); paintAgenda(); paintBar(); });

  /* ---------- barra de arriba ---------- */
  var bar = null;
  if (!embedded) {
    bar = document.createElement("a");
    bar.className = "xmas-bar";
    bar.href = page === "giftcard" ? "reservar.html" : "reservar.html";
    document.body.insertBefore(bar, document.body.firstChild);
  }
  function paintBar() {
    if (!bar) return;
    var n = agenda && agenda.total;
    bar.innerHTML = "<b>" + t("Temporada de fiestas", "Holiday season") + '</b><span class="xb-sep"> · </span><span class="xb-msg">' +
      (n != null ? t("Quedan " + n + " citas libres antes de Navidad", n + " appointments left before Christmas")
                 : t("Reserva tus uñas para Navidad", "Book your nails for Christmas")) +
      '</span><span class="xmas-bar-go">' + t("Ver horas", "See times") + " &rarr;</span>";
  }
  paintBar();

  /* ---------- objetos 3D flotando ---------- */
  var SIZE = {"corazon":[218,190],"regalo":[193,215],"arbol":[184,247],"regalo2":[217,224],"jengibre":[208,238],"corona":[208,204],"caballo":[209,214],"taza":[222,208],"lazo":[200,204],"guantes":[221,134],"baston":[144,243],"gorro":[320,274]};
  function obj(name, cls, w) {
    var i = document.createElement("img");
    i.src = IMG + name + ".webp"; i.alt = ""; i.decoding = "async"; var sz = SIZE[name] || [w, w]; i.width = sz[0]; i.height = sz[1];
    i.className = "xmas-obj " + cls; i.setAttribute("aria-hidden", "true");
    return i;
  }
  var floaters = [];
  function tile(name, cls, w) {
    var f = document.createElement("span"); f.className = "xmas-tile " + cls;
    f.appendChild(obj(name, "", w)); return f;
  }
  function deco(host, list) {
    if (!host) return;
    var box = document.createElement("div"); box.className = "xmas-deco"; box.setAttribute("aria-hidden", "true");
    list.forEach(function (o) { var el = tile(o[0], o[1], o[2]); box.appendChild(el); floaters.push(el); });
    host.appendChild(box);
  }
  // estrellas doradas que brillan
  function sparks(host, n) {
    if (!host) return;
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "xmas-spark"; sp.setAttribute("aria-hidden", "true");
      sp.style.left = (4 + Math.random() * 92) + "%"; sp.style.top = (6 + Math.random() * 88) + "%";
      sp.style.setProperty("--s", (0.5 + Math.random() * 0.9).toFixed(2)); sp.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
      host.appendChild(sp);
    }
  }
  // polvo dorado que cae despacio
  function dust(host, n) {
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var box = document.createElement("div"); box.className = "xmas-dust"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < n; i++) {
      var d = document.createElement("i");
      d.style.left = (Math.random() * 100).toFixed(1) + "%";
      d.style.setProperty("--d", (2 + Math.random() * 5).toFixed(1) + "px");
      d.style.setProperty("--t", (8 + Math.random() * 9).toFixed(1) + "s");
      d.style.setProperty("--dl", (-Math.random() * 16).toFixed(1) + "s");
      d.style.setProperty("--x", (Math.random() * 60 - 30).toFixed(0) + "px");
      box.appendChild(d);
    }
    host.insertBefore(box, host.firstChild);
  }
  dust(document.querySelector(".hero.xmas-wine"), 34);
  dust(document.querySelector(".gc-hero.xmas-wine"), 24);
  sparks(document.querySelector(".hero.xmas-wine"), 14);
  sparks(document.querySelector(".gc-hero.xmas-wine"), 10);
  deco($(".hero-media"), [["regalo2", "o-a", 150], ["arbol", "o-b", 120], ["lazo", "o-c", 110]]);
  deco($(".gc-hero"), [["regalo", "o-gc1", 150], ["guantes", "o-gc2", 120], ["jengibre", "o-gc3", 110]]);

  /* ---------- tarjeta "Diciembre vuela" ---------- */
  var card = document.createElement("section");
  card.className = "xmas-card on-wine"; card.setAttribute("aria-label", t("Agenda de diciembre", "December schedule"));
  card.innerHTML =
    '<div class="xmas-card-in">' +
      '<div class="xmas-card-art" aria-hidden="true">' +
        '<span class="xmas-tile t1"><img class="xmas-obj" src="' + IMG + 'corona.webp" alt="" width="208" height="204" loading="lazy"></span>' +
        '<span class="xmas-tile t2"><img class="xmas-obj" src="' + IMG + 'gorro.webp" alt="" width="320" height="274" loading="lazy"></span>' +
        '<span class="xmas-tile t3"><img class="xmas-obj" src="' + IMG + 'regalo.webp" alt="" width="193" height="215" loading="lazy"></span>' +
      '</div>' +
      '<div class="xmas-card-txt">' +
        '<p class="eyebrow" data-x="eyebrow"></p>' +
        '<h2 data-x="h"></h2>' +
        '<p class="xmas-count" data-x="count"></p>' +
        '<ul class="xmas-weeks" data-x="weeks"></ul>' +
        '<p class="xmas-last" data-x="last"></p>' +
        '<figure class="xmas-quote"><span class="xmas-stars" aria-hidden="true">★★★★★</span><blockquote data-x="q"></blockquote><figcaption data-x="qa"></figcaption></figure>' +
        '<a class="btn" href="reservar.html" data-x="cta"><span></span></a>' +
      '</div>' +
    '</div>';
  var where = null;
  if (page === "home") where = $(".marquee") || $(".hero");
  if (where) where.parentNode.insertBefore(card, where.nextSibling);
  var bk = $(".booking .stepper");
  if (bk) { card.classList.add("is-compact"); var art = card.querySelector(".xmas-card-art"); if (art) art.remove(); bk.parentNode.insertBefore(card, bk.nextSibling); }
  if (card.parentNode) $("a.btn", card).hidden = !!bk; // en la reserva ya estás reservando
  if (card.parentNode) card.querySelectorAll(".xmas-tile").forEach(function (el) { floaters.push(el); });
  sparks(card, 8); dust(card, 26);

  /* ---------- citas libres reales antes de Navidad ---------- */
  var agenda = null; // { total, weeks: [{ start, n }], last }
  function ymd(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); }
  function fmt(ymdStr, o) { return new Intl.DateTimeFormat(I.lang === "en" ? "en-US" : "es-US", Object.assign({ timeZone: "UTC" }, o)).format(new Date(ymdStr + "T12:00:00Z")); }
  function weekStart(ymdStr) { var d = new Date(ymdStr + "T12:00:00Z"), wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd); return d.toISOString().slice(0, 10); }
  function loadAgenda() {
    if (!C || !C.apiBase) return;
    try { var c = JSON.parse(sessionStorage.getItem("mely-xmas-agenda") || "null"); if (c && Date.now() - c.at < 6e5) { agenda = c.v; paint(); return; } } catch (e) {}
    var API = C.apiBase.replace(/\/$/, ""), svc = D.services.filter(function (s) { return s.id === "mani-gel"; })[0];
    var norm = function (s) { return String(s).toLowerCase().replace(/[‘’`]/g, "'").replace(/\s+/g, " ").trim(); };
    var today = ymd(new Date()), xmas = today.slice(0, 4) + "-12-24";
    if (today >= xmas) return;
    var days = Math.min(31, Math.ceil((Date.parse(xmas) - Date.parse(today)) / 864e5) + 1);
    fetch(API + "/services").then(function (r) { return r.json(); }).then(function (r) {
      var v = (r.services || []).filter(function (x) { return norm(x.name) === norm(svc.sq); })[0];
      if (!v) throw new Error("svc");
      return fetch(API + "/availability", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceVariationIds: [v.id], days: days }) });
    }).then(function (r) { return r.json(); }).then(function (r) {
      var byDay = {};
      (r.slots || []).forEach(function (s) { var d = ymd(new Date(s.startAt)); if (d < xmas) (byDay[d] = byDay[d] || []).push(Date.parse(s.startAt)); });
      var total = 0, weeks = {}, last = null;
      Object.keys(byDay).sort().forEach(function (d) {
        var list = byDay[d].sort(), end = -Infinity, n = 0;
        list.forEach(function (st) { if (st >= end) { n++; end = st + svc.min * 6e4; } }); // citas que caben sin pisarse
        total += n; var w = weekStart(d); weeks[w] = (weeks[w] || 0) + n; if (n) last = d;
      });
      var wl = [], w0 = weekStart(today);
      for (var d = new Date(w0 + "T12:00:00Z"); d.toISOString().slice(0, 10) < xmas; d.setUTCDate(d.getUTCDate() + 7)) {
        var k = d.toISOString().slice(0, 10); wl.push({ start: k, n: weeks[k] || 0 });
      }
      agenda = { total: total, weeks: wl, last: last };
      try { sessionStorage.setItem("mely-xmas-agenda", JSON.stringify({ at: Date.now(), v: agenda })); } catch (e) {}
      paint();
    }).catch(function () { agenda = null; paint(); });
  }
  function paint() { paintBar(); paintAgenda(); countUp(); }
  // el número cuenta hacia arriba cuando la tarjeta aparece en pantalla
  var counted = false;
  function countUp() {
    var el = card.querySelector(".xmas-num");
    if (!el || counted || reduce || !("IntersectionObserver" in window)) return;
    var to = +el.textContent; el.textContent = "0";
    new IntersectionObserver(function (e, o) {
      if (!e[0].isIntersecting) return; o.disconnect(); counted = true;
      var t0 = performance.now();
      (function step(now) { var k = Math.min(1, (now - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
    }, { threshold: 0.4 }).observe(el);
  }
  function paintAgenda() {
    if (!card.parentNode) return;
    var x = function (k) { return card.querySelector('[data-x="' + k + '"]'); };
    x("eyebrow").textContent = t("Agenda de diciembre", "December schedule");
    x("h").innerHTML = t("Diciembre <em>vuela.</em>", "December <em>flies by.</em>");
    $("span", x("cta")).textContent = t("Ver horas libres", "See open times");
    if (!agenda) {
      x("count").textContent = t("Las mejores horas de las fiestas se van primero. Asegura la tuya.", "The best holiday times go first. Lock in yours.");
      x("weeks").innerHTML = ""; x("last").textContent = "";
    } else {
      x("count").innerHTML = agenda.total
        ? t("Quedan <b><span class=\"xmas-num\">" + agenda.total + "</span> citas libres</b> antes de Navidad.", "Only <b><span class=\"xmas-num\">" + agenda.total + "</span> appointments left</b> before Christmas.")
        : t("Las citas antes de Navidad están <b>completas</b>. Apúntate a la lista de espera por si se libera una.", "Appointments before Christmas are <b>fully booked</b>. Join the waitlist in case one opens up.");
      x("weeks").innerHTML = agenda.weeks.map(function (w) {
        var st = w.n === 0 ? ["full", t("Llena", "Full")] : w.n <= 4 ? ["last", t("Últimas horas", "Last times")] : w.n <= 10 ? ["busy", t("Casi llena", "Almost full")] : ["open", t("Con horas", "Open")];
        return '<li class="is-' + st[0] + '"><span>' + t("Semana del ", "Week of ") + fmt(w.start, { day: "numeric", month: "short" }) + "</span><b>" + st[1] + "</b></li>";
      }).join("");
      x("last").textContent = agenda.last ? t("Última cita libre antes de Nochebuena: ", "Last open appointment before Christmas Eve: ") + fmt(agenda.last, { weekday: "long", day: "numeric", month: "long" }) + "." : "";
    }
    x("q").textContent = t("“Me encantó el trabajo. La limpieza le doy 10 de 10. Calidad de trabajo a perfección.”", "“Loved my nails! The Russian manicure is a must! My nails turned out so pretty and clean.”");
    x("qa").textContent = t("Andreina F. · 5.0 en Google", "Barbara C. · 5.0 on Google");
  }
  paintAgenda(); loadAgenda();

  /* ---------- movimiento ---------- */
  if (reduce || !floaters.length) return;
  var g = window.gsap, ST = window.ScrollTrigger;
  floaters.forEach(function (el, i) {
    var amp = 10 + (i % 3) * 5, dur = 2.6 + (i % 4) * 0.5, rot = (i % 2 ? 1 : -1) * (6 + (i % 3) * 3);
    if (!g) { el.classList.add("is-floating"); return; }
    var inCard = !!el.closest(".xmas-card");
    // entrada: caen desde arriba girando y rebotan
    g.fromTo(el, { y: -140, opacity: 0, scale: 0.4, rotation: rot * 6 },
      { y: 0, opacity: 1, scale: 1, rotation: rot, duration: 1.4, delay: (inCard ? 0 : 0.5) + i % 3 * 0.18, ease: "elastic.out(1, 0.55)",
        scrollTrigger: inCard ? { trigger: el.closest(".xmas-card"), start: "top 80%", once: true } : undefined });
    // flotan y se mecen sin parar
    var img = el.firstChild;
    g.to(img, { y: -amp, rotation: -rot * 0.8, duration: dur, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.25 });
    g.to(img, { scale: 1.05, duration: dur * 1.3, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.4 });
    // con el scroll se separan y giran
    if (ST) g.to(el, { yPercent: (i % 2 ? -1 : 1) * (40 + i % 3 * 20), ease: "none",
      scrollTrigger: { trigger: el.closest("section, header, .hero, .gc-hero") || el, start: "top top", end: "bottom top", scrub: 1 } });
    // al tocarlas saltan y dan una vuelta
    el.addEventListener("click", function () {
      g.timeline().to(el, { y: "-=46", scaleX: 0.9, scaleY: 1.12, duration: 0.28, ease: "power2.out" })
        .to(el, { rotation: "+=360", duration: 0.6, ease: "power2.inOut" }, 0)
        .to(el, { y: "+=46", scaleX: 1.1, scaleY: 0.9, duration: 0.3, ease: "power2.in" })
        .to(el, { scaleX: 1, scaleY: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" });
    });
  });
  // la cuenta de semanas entra una a una
  if (g && card.parentNode && !card.classList.contains("is-compact")) {
    g.from(card.querySelectorAll(".xmas-card-txt > *"), { y: 30, opacity: 0, duration: 0.8, stagger: 0.09, ease: "power3.out",
      scrollTrigger: { trigger: card, start: "top 75%", once: true } });
  }
  // siguen al ratón / al inclinar el móvil
  var mx = 0, my = 0, raf = 0;
  function move() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      floaters.forEach(function (el, i) {
        var k = (i % 3 + 1) * 12;
        el.style.translate = (mx * k).toFixed(1) + "px " + (my * k).toFixed(1) + "px";
      });
    });
  }
  addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; move(); }, { passive: true });
  addEventListener("deviceorientation", function (e) { if (e.gamma == null) return; mx = Math.max(-0.5, Math.min(0.5, e.gamma / 60)); my = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 60)); move(); }, { passive: true });
})();
