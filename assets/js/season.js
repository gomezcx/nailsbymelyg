/* ============================================================
   Nails by MelyG — temporada navideña
   Solo actúa con html.xmas (fechas en config.js y en el script del
   <head>, o vista previa con ?navidad=1). Toda la decoración (barra,
   textos, figuras y la franja "Diciembre vuela") está escrita en el
   HTML y la muestra el CSS antes de pintar: aquí solo se rellenan los
   datos reales de la agenda y algo de brillo, sin mover nada de sitio.
   El 8 de enero deja de aplicarse sola.
   ============================================================ */
(function () {
  "use strict";
  var SEA = window.MELY_SEASON || {};
  if (!SEA.on || !document.documentElement.classList.contains("xmas")) return;
  var C = window.MELY_CONFIG, D = window.MELY_DATA, I = window.MELY_I18N;
  var t = function (es, en) { return I.t(es, en); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var TZ = (C && C.timezone) || "America/Chicago";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var card = $("[data-xmas-card]"), bar = $("[data-xbar-msg]");

  /* ---------- estrellas y polvo dorado (absolutos: no ocupan sitio) ---------- */
  function sparks(host, n) {
    if (!host) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < n; i++) {
      var sp = document.createElement("span"); sp.className = "xmas-spark"; sp.setAttribute("aria-hidden", "true");
      sp.style.left = (4 + Math.random() * 92) + "%"; sp.style.top = (6 + Math.random() * 88) + "%";
      sp.style.setProperty("--s", (0.5 + Math.random() * 0.9).toFixed(2)); sp.style.animationDelay = (Math.random() * 4).toFixed(2) + "s";
      frag.appendChild(sp);
    }
    host.appendChild(frag);
  }
  function dust(host, n) {
    if (!host || reduce) return;
    var box = document.createElement("div"); box.className = "xmas-dust"; box.setAttribute("aria-hidden", "true");
    for (var i = 0; i < n; i++) {
      var d = document.createElement("i");
      d.style.left = (Math.random() * 100).toFixed(1) + "%";
      d.style.setProperty("--d", (2 + Math.random() * 4).toFixed(1) + "px");
      d.style.setProperty("--t", (10 + Math.random() * 10).toFixed(1) + "s");
      d.style.setProperty("--dl", (-Math.random() * 18).toFixed(1) + "s");
      d.style.setProperty("--x", (Math.random() * 60 - 30).toFixed(0) + "px");
      box.appendChild(d);
    }
    host.insertBefore(box, host.firstChild);
  }
  var wine = document.querySelectorAll(".xmas-wine");
  wine.forEach(function (el) { dust(el, 18); sparks(el, 10); });
  if (card && !card.classList.contains("is-compact")) { dust(card, 16); sparks(card, 8); }

  /* ---------- figuras: flotan suave (CSS) y dan una vuelta al tocarlas ---------- */
  document.querySelectorAll(".xmas-tile").forEach(function (el) {
    if (!reduce) el.classList.add("is-floating");
    el.addEventListener("click", function () {
      if (reduce || !el.animate) return;
      el.animate([{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(-30px) rotate(180deg)" }, { transform: "translateY(0) rotate(360deg)" }],
        { duration: 800, easing: "cubic-bezier(.22,1,.36,1)" });
    });
  });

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
  function paintBar() {
    if (!bar) return;
    var n = agenda && agenda.total;
    bar.textContent = n ? t("Quedan " + n + " citas libres antes de Navidad", n + " appointments left before Christmas")
                        : t("Reserva tus uñas para Navidad", "Book your nails for Christmas");
  }
  var counted = false;
  function countUp() {
    var el = card && card.querySelector(".xmas-num");
    if (!el || counted || reduce || !("IntersectionObserver" in window)) return;
    var to = +el.textContent;
    new IntersectionObserver(function (e, o) {
      if (!e[0].isIntersecting) return; o.disconnect(); counted = true;
      var t0 = performance.now();
      (function step(now) { var k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
    }, { threshold: 0.6 }).observe(el);
  }
  function paintAgenda() {
    if (!card || !agenda) return; // sin datos se queda el texto escrito en el HTML
    var x = function (k) { return card.querySelector('[data-x="' + k + '"]'); };
    x("count").innerHTML = agenda.total
      ? t("Quedan <b><span class=\"xmas-num\">" + agenda.total + "</span> citas libres</b> antes de Navidad.", "Only <b><span class=\"xmas-num\">" + agenda.total + "</span> appointments left</b> before Christmas.")
      : t("Las citas antes de Navidad están <b>completas</b>. Apúntate a la lista de espera por si se libera una.", "Appointments before Christmas are <b>fully booked</b>. Join the waitlist in case one opens up.");
    x("weeks").innerHTML = agenda.weeks.map(function (w) {
      var st = w.n === 0 ? ["full", t("Llena", "Full")] : w.n <= 4 ? ["last", t("Últimas horas", "Last times")] : w.n <= 10 ? ["busy", t("Casi llena", "Almost full")] : ["open", t("Con horas", "Open")];
      return '<li class="is-' + st[0] + '"><span>' + t("Semana del ", "Week of ") + fmt(w.start, { day: "numeric", month: "short" }) + "</span><b>" + st[1] + "</b></li>";
    }).join("");
    x("last").textContent = agenda.last ? t("Última cita libre antes de Nochebuena: ", "Last open appointment before Christmas Eve: ") + fmt(agenda.last, { weekday: "long", day: "numeric", month: "long" }) + "." : "";
  }
  document.addEventListener("langchange", function () { paintBar(); paintAgenda(); });
  // la agenda se pide cuando el navegador está libre, sin competir con la carga
  (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(loadAgenda);
})();
