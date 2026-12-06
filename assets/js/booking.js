/* ============================================================
   Reserva propia conectada a Square
   1 Servicio → 2 Fecha y hora → 3 Datos (+ tarjeta) → 4 Listo
   Sin apiBase: el paso 2 manda a la agenda de Square.
   Con ?demo=1: horarios de ejemplo, no crea citas (para enseñar).
   ============================================================ */
(function () {
  "use strict";
  var C = window.MELY_CONFIG, D = window.MELY_DATA, I = window.MELY_I18N;
  var t = function (es, en) { return I.t(es, en); };
  var $ = function (s) { return document.querySelector(s); };
  var TZ = C.timezone;
  var params = new URLSearchParams(location.search);
  var DEMO = params.has("demo");
  var LIVE = !!C.apiBase && !DEMO;

  var S = {
    step: 1, svcIds: params.get("servicio") ? [params.get("servicio")] : [], addon: false,
    staff: "", team: [],   // "" = la que esté disponible
    catalog: null,       // nombre en Square → { id, version }
    slots: null,         // [{ startAt, date, segments }]
    week: 0, day: null, slot: null,
    card: null, busy: false
  };

  if (DEMO) $("#bk-demo").hidden = false;

  // diseño elegido en el estudio de color de la portada
  var design = params.get("diseno");
  if (design) $("#f-note").value = t("Diseño elegido en la web: ", "Design picked on the website: ") + design.slice(0, 120);

  /* ---------- utilidades ---------- */
  function svc(id) { return D.services.filter(function (s) { return s.id === id; })[0]; }
  function removal() { return svc("removal"); }
  var MAX_SVC = 2;
  function picked() { return S.svcIds.map(svc).filter(Boolean); }
  function sum(k) { return picked().reduce(function (n, s) { return n + s[k]; }, 0) + (S.addon && picked().length ? removal()[k] : 0); }
  function totalMin() { return sum("min"); }
  function totalPrice() { return sum("price"); }
  function names() { return picked().map(function (s) { return s[I.lang][0]; }).join(" + ") + (S.addon && picked().length ? " + " + removal()[I.lang][0] : ""); }
  // preferencia de quién atiende (solo en la web: la cita va a la agenda de Mely con una nota)
  function isPref(id) { return /^pref:/.test(id || ""); }
  function staffName(id) {
    if (!id) return t("La que esté disponible", "Whoever is available");
    if (isPref(id)) return id.slice(5);
    var m = S.team.filter(function (x) { return x.id === id; })[0];
    return m ? m.short : "";
  }
  function locale() { return I.lang === "en" ? "en-US" : "es-US"; }
  function ymd(date) { // fecha (Y-M-D) en hora de Houston
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
    return p;
  }
  function dateFromYmd(s) { var p = s.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }
  function fmtDay(s, opts) { var r = new Intl.DateTimeFormat(locale(), Object.assign({ timeZone: "UTC" }, opts)).format(dateFromYmd(s)); return r.charAt(0).toUpperCase() + r.slice(1); }
  function fmtTime(iso) { return new Intl.DateTimeFormat(locale(), { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso)); }
  function addDays(s, n) { var d = dateFromYmd(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function showAlert(msg) { var a = $("#bk-alert"); a.textContent = msg || ""; a.hidden = !msg; if (msg) a.scrollIntoView({ block: "center", behavior: "smooth" }); }
  function uid() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); }

  function api(path, body) {
    return fetch(C.apiBase.replace(/\/$/, "") + path, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || "HTTP " + r.status); e.code = j.code; throw e; }
        return j;
      });
    });
  }

  /* ---------- navegación entre pasos ---------- */
  var firstGo = true;
  function go(n) {
    var changed = S.step !== n && !firstGo;
    S.step = n;
    document.querySelectorAll("[data-step]").forEach(function (el) {
      el.hidden = +el.dataset.step !== n;
      // la entrada suave solo al cambiar de paso, nunca al cargar
      el.classList.remove("is-entering");
      if (changed && !el.hidden) { void el.offsetWidth; el.classList.add("is-entering"); }
    });
    document.querySelectorAll("[data-stepper]").forEach(function (li) {
      var k = +li.dataset.stepper;
      li.className = k < n ? "done" : k === n ? "current" : "";
      if (k === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    showAlert("");
    var h = document.querySelector('[data-step="' + n + '"] h1');
    if (!firstGo) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (h) h.focus({ preventScroll: true });
    }
    firstGo = false;
    if (n === 2) enterStep2();
    if (n === 3) enterStep3();
    if (n === 4) { // la uña de la confirmación se pinta de burdeos
      var nb = document.querySelector(".nail-big");
      if (nb && nb._nail) setTimeout(function () { nb._nail.paint("#54202E"); }, 350);
    }
    renderSummary();
  }
  document.querySelectorAll("[data-go]").forEach(function (b) { b.addEventListener("click", function () { go(+b.dataset.go); }); });

  /* ---------- 1 · servicios ---------- */
  // La lista viene escrita en el HTML en español (tools/prerender.js, misma
  // plantilla que aquí). Solo se vuelve a pintar si cambia el idioma.
  var svcLang = $("#svc-list").children.length ? I.lang : null;
  function renderServices() {
    var root = $("#svc-list");
    if (svcLang !== I.lang) { root.innerHTML = window.MELY_TPL.bookingServices(D, I.lang); svcLang = I.lang; }
    root.querySelectorAll('input[name="svc"]').forEach(function (inp) {
      var on = S.svcIds.indexOf(inp.value) > -1;
      if (inp.checked !== on) inp.checked = on;
    });
    $("#to-2").disabled = !S.svcIds.length;
    renderStaff();
  }
  // ¿quién te atiende? (sale cuando en Square hay más de una profesional reservable)
  function renderStaff() {
    var box = $("#staff-box");
    if (!box) return;
    // solo sale si en Square hay más de una profesional reservable
    box.hidden = S.team.length < 2;
    if (box.hidden) return;
    var opts = [{ id: "", short: t("La que esté disponible", "Whoever is available") }].concat(S.team);
    $("#staff-list").style.gridTemplateColumns = "repeat(" + opts.length + ", 1fr)";
    $("#staff-list").innerHTML = opts.map(function (m) {
      return '<label><input type="radio" name="staff" value="' + m.id + '"' + (S.staff === m.id ? " checked" : "") + "><span>" + escapeHtml(m.short) + "</span></label>";
    }).join("");
  }
  function loadTeam() {
    if (!LIVE) return;
    api("/team").then(function (r) {
      S.team = (r.team || []).map(function (m) {
        var first = String(m.name || "").trim().split(/\s+/)[0];
        return { id: m.id, short: /^dilmelys$/i.test(first) ? "Mely" : first };
      });
      renderStaff(); renderSummary();
    }).catch(function () {});
  }
  $("#svc-form").addEventListener("change", function (e) {
    if (e.target.name === "svc") {
      var id = e.target.value, at = S.svcIds.indexOf(id);
      if (e.target.checked && at < 0) {
        S.svcIds.push(id);
        if (S.svcIds.length > MAX_SVC) { // se queda con los últimos elegidos
          var out = S.svcIds.shift();
          var old = document.querySelector('#svc-list input[value="' + out + '"]'); if (old) old.checked = false;
          if (window.MELY_TOAST) window.MELY_TOAST(t("Puedes elegir hasta 2 servicios.", "You can pick up to 2 services."));
        }
      } else if (!e.target.checked && at > -1) S.svcIds.splice(at, 1);
      S.slots = null; S.day = null; S.slot = null;
    }
    if (e.target.name === "staff") { S.staff = e.target.value; S.slots = null; S.day = null; S.slot = null; }
    if (e.target.id === "addon-removal") { S.addon = e.target.checked; S.slots = null; S.day = null; S.slot = null; }
    $("#to-2").disabled = !S.svcIds.length;
    renderSummary();
  });
  $("#svc-form").addEventListener("submit", function (e) { e.preventDefault(); if (S.svcIds.length) go(2); });

  /* ---------- 2 · fecha y hora ---------- */
  function enterStep2() {
    var fallback = !LIVE && !DEMO;
    $("#slots-ui").hidden = fallback;
    $("#square-fallback").hidden = !fallback;
    $("#to-3").hidden = fallback;
    if (fallback) { $("#square-link").href = C.squareBookingUrl; return; }
    if (S.slots) { renderDays(); return; }
    loadSlots();
  }

  function loadSlots() {
    renderDays(true);
    var p = DEMO ? demoSlots() : loadCatalog().then(function () {
      var ids = segmentIds();
      return api("/availability", { serviceVariationIds: ids.map(function (x) { return x.id; }), teamMemberId: isPref(S.staff) ? "" : S.staff, days: 28 })
        .then(function (r) { return r.slots || []; });
    });
    p.then(function (slots) {
      S.slots = slots.map(function (s) { s.date = ymd(new Date(s.startAt)); return s; });
      if (!S.day) {
        var first = S.slots[0];
        S.day = first ? first.date : ymd(new Date());
        S.week = first ? Math.floor(daysBetween(ymd(new Date()), first.date) / 7) : 0;
      }
      renderDays();
    }).catch(function (err) {
      console.error(err);
      S.slots = null;
      $("#days").innerHTML = "";
      $("#slots").innerHTML = '<p class="state-msg">' + t("No pudimos cargar la agenda. ", "We couldn't load the schedule. ") +
        '<a href="' + C.squareBookingUrl + '" target="_blank" rel="noopener">' + t("Reserva en Square", "Book on Square") + "</a> " +
        t("o escríbeme por WhatsApp.", "or message me on WhatsApp.") + "</p>";
    });
  }

  function daysBetween(a, b) { return Math.round((dateFromYmd(b) - dateFromYmd(a)) / 864e5); }

  function segmentIds() {
    var list = picked().slice();
    if (S.addon) list.unshift(removal()); // primero se retira, luego los servicios
    return list.map(function (s) {
      var c = S.catalog && S.catalog[norm(s.sq)];
      if (!c) throw new Error("Servicio no encontrado en Square: " + s.sq);
      return c;
    });
  }
  // tolera espacios dobles, mayúsculas y apóstrofos curvos (’) de los nombres en Square
  function norm(s) { return String(s).toLowerCase().replace(/[\u2018\u2019`]/g, "'").replace(/\s+/g, " ").trim(); }
  function loadCatalog() {
    if (S.catalog) return Promise.resolve();
    return api("/services").then(function (r) {
      S.catalog = {};
      (r.services || []).forEach(function (s) { S.catalog[norm(s.name)] = s; });
    });
  }

  function renderDays(loading) {
    var today = ymd(new Date());
    var start = addDays(today, S.week * 7);
    var days = $("#days"), maxWeek = 3;
    $("#wk-prev").disabled = S.week <= 0;
    $("#wk-next").disabled = S.week >= maxWeek;
    $("#wk-label").textContent = fmtDay(start, { month: "long", year: "numeric" });
    days.innerHTML = "";
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i);
      var has = !loading && S.slots && S.slots.some(function (s) { return s.date === d; });
      var b = document.createElement("button");
      b.type = "button"; b.className = "day"; b.dataset.day = d;
      b.disabled = loading || !has;
      b.setAttribute("aria-pressed", String(S.day === d && has));
      b.setAttribute("aria-label", fmtDay(d, { weekday: "long", day: "numeric", month: "long" }) + (has ? "" : t(", sin horarios", ", no times")));
      b.innerHTML = "<small>" + fmtDay(d, { weekday: "short" }).replace(".", "") + "</small><span>" + fmtDay(d, { day: "numeric" }) + "</span>";
      days.appendChild(b);
    }
    renderSlots(loading);
  }
  $("#days").addEventListener("click", function (e) {
    var b = e.target.closest(".day"); if (!b || b.disabled) return;
    S.day = b.dataset.day; S.slot = null; renderDays(); renderSummary();
  });
  $("#wk-prev").addEventListener("click", function () { S.week = Math.max(0, S.week - 1); renderDays(); });
  $("#wk-next").addEventListener("click", function () { S.week = Math.min(3, S.week + 1); renderDays(); });

  /* ---------- lista de espera del día elegido ---------- */
  function renderWaitlist() {
    var wl = $("#waitlist");
    if (!wl) return;
    wl.hidden = !LIVE || !S.day;
    if (S.day) $("#wl-day").textContent = t("Te aviso por correo si se libera un hueco el ", "I'll email you if a spot opens on ") + fmtDay(S.day, { weekday: "long", day: "numeric", month: "long" }) + ".";
  }
  if ($("#wl-form")) $("#wl-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#wl-name").value.trim(), email = $("#wl-email").value.trim(), phone = $("#wl-phone").value.trim();
    $("#wl-name").closest(".field").classList.toggle("invalid", !name);
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    $("#wl-email").closest(".field").classList.toggle("invalid", !okMail);
    if (!name || !okMail || !S.day) return;
    var s = picked().length ? { es: [names()], en: [names()] } : null;
    $("#wl-msg").textContent = t("Guardando…", "Saving…");
    api("/waitlist", { hp: ($("#wl-form input[name=website]") || {}).value || "", name: name, email: email, phone: phone, date: S.day, service: s ? s[I.lang][0] : "", lang: I.lang })
      .then(function () { $("#wl-msg").textContent = t("¡Listo! Estás en la lista de espera de ese día. Si se libera un hueco te escribo al correo.", "Done! You're on that day's waitlist. If a spot opens I'll email you."); })
      .catch(function () { $("#wl-msg").textContent = t("No se pudo guardar. Escríbeme por WhatsApp.", "Couldn't save. Message me on WhatsApp."); });
  });

  function renderSlots(loading) {
    renderWaitlist();
    var box = $("#slots");
    box.innerHTML = "";
    if (loading) {
      $("#slots-title").textContent = t("Buscando horarios…", "Finding times…");
      for (var k = 0; k < 6; k++) { var sk = document.createElement("div"); sk.className = "skeleton"; box.appendChild(sk); }
      return;
    }
    var list = (S.slots || []).filter(function (s) { return s.date === S.day; });
    $("#slots-title").textContent = S.day ? fmtDay(S.day, { weekday: "long", day: "numeric", month: "long" }) : "";
    if (!list.length) {
      box.innerHTML = '<p class="state-msg">' + t("No hay horarios este día. Prueba otro día o la semana siguiente.", "No times this day. Try another day or next week.") + "</p>";
    }
    list.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "slot"; b.textContent = fmtTime(s.startAt);
      b.setAttribute("aria-pressed", String(!!S.slot && S.slot.startAt === s.startAt));
      b.addEventListener("click", function () { S.slot = s; renderSlots(); renderSummary(); });
      box.appendChild(b);
    });
    $("#to-3").disabled = !S.slot;
  }
  $("#to-3").addEventListener("click", function () { if (S.slot) go(3); });

  /* ---------- 3 · datos + tarjeta ---------- */
  var cardReady = null;
  function payMode() { var r = document.querySelector('input[name="bk-pay"]:checked'); return r ? r.value : "card"; }
  function setPay(mode) {
    var gift = mode === "gift";
    var r = document.querySelector('input[name="bk-pay"][value="' + mode + '"]'); if (r) r.checked = true;
    $("#gift-field").hidden = !gift;
    $("#card-field").hidden = gift || !LIVE || !C.squareAppId || !C.squareLocationId;
  }
  function price() { return totalPrice(); }
  // saldo de la gift card (lo que diga Square)
  var gift = { gan: "", ok: false, balance: 0 };
  function checkGift() {
    var gan = $("#f-gift").value.replace(/\s/g, ""), out = $("#gift-out"), f = $("#f-gift").closest(".field");
    gift = { gan: gan, ok: false, balance: 0 };
    if (!/^[A-Za-z0-9]{8,20}$/.test(gan)) { f.classList.add("invalid"); out.textContent = t("Escribe el número completo de la gift card.", "Enter the full gift card number."); return Promise.resolve(false); }
    f.classList.remove("invalid");
    if (DEMO) { gift = { gan: gan, ok: true, balance: 100 }; out.innerHTML = giftText(); return Promise.resolve(true); }
    out.textContent = t("Consultando saldo en Square…", "Checking balance with Square…");
    return api("/giftcard/balance?gan=" + encodeURIComponent(gan)).then(function (r) {
      gift.ok = !!(r.found && r.state === "ACTIVE" && r.balance > 0); gift.balance = r.balance || 0;
      if (!gift.ok) { f.classList.add("invalid"); out.textContent = !r.found ? t("No encontré esa gift card. Revisa el número.", "I couldn't find that gift card. Check the number.") : t("Esta gift card no tiene saldo disponible.", "This gift card has no balance left."); }
      else out.innerHTML = giftText();
      return gift.ok;
    }).catch(function () { out.textContent = t("No se pudo consultar ahora. Inténtalo de nuevo.", "Couldn't check right now. Try again."); return false; });
  }
  function giftText() {
    var p = price(), rest = Math.max(0, p - gift.balance);
    return "<b>" + t("Saldo $", "Balance $") + gift.balance + "</b> · " + (rest
      ? t("tu servicio cuesta $" + p + ": pagas los $" + rest + " que faltan en la cita.", "your service is $" + p + ": you pay the remaining $" + rest + " at your appointment.")
      : t("cubre tu servicio de $" + p + ". Se cobra en tu cita.", "covers your $" + p + " service. It's charged at your appointment."));
  }
  document.querySelectorAll('input[name="bk-pay"]').forEach(function (r) { r.addEventListener("change", function () { setPay(payMode()); if (payMode() === "gift") $("#f-gift").focus(); }); });
  $("#gift-check").addEventListener("click", checkGift);
  $("#f-gift").addEventListener("change", checkGift);

  function enterStep3() {
    if (!LIVE && !DEMO) return;
    $("#pay-field").hidden = false;
    var preGift = params.get("giftcard");
    if (preGift && !$("#f-gift").value) { $("#f-gift").value = preGift; setPay("gift"); checkGift(); }
    setPay(payMode());
    if (!LIVE || !C.squareAppId || !C.squareLocationId) return;
    if (cardReady) return;
    var src = C.squareEnv === "sandbox" ? "https://sandbox.web.squarecdn.com/v1/square.js" : "https://web.squarecdn.com/v1/square.js";
    cardReady = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    }).then(function () {
      var payments = window.Square.payments(C.squareAppId, C.squareLocationId);
      return payments.card({ style: { input: { color: "#292321", fontSize: "16px" }, ".input-container": { borderColor: "#D9C3C0", borderRadius: "2px" }, ".input-container.is-focus": { borderColor: "#662E3A" } } });
    }).then(function (card) { S.card = card; return card.attach("#card-container"); })
      .catch(function (e) { console.error(e); cardReady = null; showAlert(t("No se pudo cargar el formulario de tarjeta. Recarga la página.", "The card form couldn't load. Please reload the page.")); });
  }

  function validate() {
    var ok = true;
    function mark(id, good) { var f = $(id).closest(".field"); f.classList.toggle("invalid", !good); if (!good && ok) $(id).focus(); ok = ok && good; }
    mark("#f-given", $("#f-given").value.trim().length > 0);
    mark("#f-family", $("#f-family").value.trim().length > 0);
    mark("#f-phone", $("#f-phone").value.replace(/\D/g, "").length >= 10);
    mark("#f-email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("#f-email").value.trim()));
    if (!$("#f-policy").checked) { if (ok) $("#f-policy").focus(); ok = false; showAlert(t("Acepta la política de cancelación para continuar.", "Please accept the cancellation policy to continue.")); }
    return ok;
  }
  function e164(p) { var d = p.replace(/\D/g, ""); if (d.length === 10) d = "1" + d; return "+" + d; }

  var rules = $("#rules-dialog");
  function openRules() {
    if (!rules || !rules.showModal) { S.rulesOk = window.confirm(t("Tu cita hay que confirmarla: el día antes te llega un mensaje y, si no la confirmas al menos 1 hora antes, se libera. ¿Aceptas?", "Your appointment must be confirmed: you'll get a message the day before and, if it isn't confirmed at least 1 hour before, it's released. Do you accept?")); if (S.rulesOk) $("#data-form").requestSubmit(); return; }
    rules.showModal();
    if (window.MELY_LENIS) window.MELY_LENIS.stop();
  }
  if (rules) {
    rules.addEventListener("close", function () { if (window.MELY_LENIS) window.MELY_LENIS.start(); });
    $("#rules-back").addEventListener("click", function () { rules.close(); });
    $("#rules-ok").addEventListener("click", function () { S.rulesOk = true; rules.close(); $("#data-form").requestSubmit(); });
  }
  $("#data-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (S.busy) return;
    showAlert("");
    if (!validate()) return;
    // aviso grande: sin aceptarlo no se reserva
    if (!S.rulesOk) { openRules(); return; }
    var btn = $("#confirm");
    S.busy = true; btn.disabled = true; btn.textContent = t("Confirmando…", "Confirming…");
    var customer = { givenName: $("#f-given").value.trim(), familyName: $("#f-family").value.trim(), phone: e164($("#f-phone").value), email: $("#f-email").value.trim() };
    var note = $("#f-note").value.trim();
    if (isPref(S.staff)) note = "Quiere que la atienda: " + staffName(S.staff) + (note ? "\n" + note : "");

    var useGift = payMode() === "gift";
    var giftP = useGift ? (gift.ok && gift.gan === $("#f-gift").value.replace(/\s/g, "") ? Promise.resolve(true) : checkGift()).then(function (ok) {
      if (!ok) throw Object.assign(new Error("gift"), { code: "GIFT" });
    }) : Promise.resolve();
    var tokenP = useGift ? giftP.then(function () { return null; }) : (LIVE && S.card) ? S.card.tokenize().then(function (r) {
      if (r.status !== "OK") throw Object.assign(new Error("card"), { code: "CARD" });
      return r.token;
    }) : Promise.resolve(null);

    var bookP = DEMO ? giftP.then(function () { return new Promise(function (res) { setTimeout(function () { res({ booking: { id: "DEMO" } }); }, 900); }); }) :
      tokenP.then(function (token) {
        return api("/book", { hp: ($("#data-form input[name=website]") || {}).value || "", idempotencyKey: uid(), startAt: S.slot.startAt, segments: S.slot.segments, customer: customer, note: note, cardToken: token, giftCardGan: useGift ? gift.gan : "", lang: I.lang });
      });

    bookP.then(function () {
      buildIcs();
      var dd = fmtDay(S.day, { weekday: "long", day: "numeric", month: "long" }), tm = fmtTime(S.slot.startAt);
      if (I.lang === "es") dd = dd.charAt(0).toLowerCase() + dd.slice(1);
      $("#done-text").textContent = useGift ? t("Pagas con tu gift card •••• ", "You're paying with your gift card •••• ") + gift.gan.slice(-4) + "." : "";
      ticket(customer.givenName, dd, tm, useGift);
      go(4);
    }).catch(function (err) {
      console.error(err);
      var msg = err.code === "CARD" ? t("Revisa los datos de la tarjeta.", "Please check your card details.")
        : err.code === "GIFT" ? t("Revisa tu gift card: no la encontré o no tiene saldo.", "Check your gift card: I couldn't find it or it has no balance.")
        : err.code === "SLOT_TAKEN" ? t("Ese horario se acaba de ocupar. Elige otro, por favor.", "That time was just taken. Please pick another.")
        : t("No pudimos confirmar tu cita. Inténtalo de nuevo o escríbeme por WhatsApp.", "We couldn't confirm your appointment. Try again or message me on WhatsApp.");
      showAlert(msg);
      if (err.code === "SLOT_TAKEN") { S.slots = null; S.slot = null; go(2); }
    }).then(function () { S.busy = false; btn.disabled = false; btn.textContent = t("Confirmar cita", "Confirm appointment"); });
  });

  /* ---------- tarjeta "te espero" ---------- */
  var T = {};
  function ticket(name, day, time, useGift) {
    T = {
      hi: t(name + ", te espero", name + ", I can't wait to see you"),
      msg: t("Ya tienes tu hora conmigo. Ven sin prisa: ese rato es solo tuyo y lo vamos a disfrutar.", "Your time with me is booked. Come relaxed: that time is all yours and we're going to enjoy it."),
      when: day.charAt(0).toUpperCase() + day.slice(1) + " · " + time,
      what: names() + (slotStaff() ? " · " + t("con ", "with ") + slotStaff() : "") + (useGift ? " · gift card" : "")
    };
    $("#t-hi").innerHTML = escapeHtml(T.hi).replace(/(te espero|I can't wait to see you)$/, "<em>$1</em>");
    $("#t-msg").textContent = T.msg;
    $("#t-when").textContent = T.when;
    $("#t-what").textContent = T.what;
  }
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(["500 40px 'Cormorant Garamond'", "italic 500 40px 'Cormorant Garamond'", "400 20px 'DM Sans'", "500 20px 'DM Sans'", "400 20px 'DM Mono'"]
      .map(function (f) { return document.fonts.load(f); })).catch(function () {});
  }
  function escapeHtml(x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ticketPng() {
    var W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d"), gr = x.createLinearGradient(0, 0, W, H);
    gr.addColorStop(0, "#66283A"); gr.addColorStop(.55, "#54202E"); gr.addColorStop(1, "#401720");
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    return new Promise(function (res) {
      var logo = new Image(); logo.onload = logo.onerror = function () { res(logo); }; logo.src = "/assets/img/logo-light.png";
    }).then(function (logo) {
      return (fontsReady()).then(function () { return logo; });
    }).then(function (logo) {
      var P = 96;
      if (logo.naturalWidth) x.drawImage(logo, P, P, 320, 163);
      x.fillStyle = "#D8C6AE"; x.font = "500 30px 'DM Sans', sans-serif"; x.textAlign = "right";
      x.fillText(t("T U   C I T A", "Y O U R   A P P O I N T M E N T"), W - P, P + 50); x.textAlign = "left";
      x.fillStyle = "#F5F0E9"; x.font = "italic 500 104px 'Cormorant Garamond', Georgia, serif";
      var y = wrapText(x, T.hi, P, 470, W - 2 * P, 116, 3);
      x.font = "400 38px 'DM Sans', sans-serif"; x.globalAlpha = .9;
      y = wrapText(x, T.msg, P, y + 40, W - 2 * P, 54, 4); x.globalAlpha = 1;
      [[t("CUÁNDO", "WHEN"), T.when], [t("QUÉ", "WHAT"), T.what], [t("DÓNDE", "WHERE"), "2727 N Mason Rd, Suite 301 · Katy, TX"]].forEach(function (row) {
        y += 44; x.fillStyle = "rgba(245,240,233,.22)"; x.fillRect(P, y, W - 2 * P, 2); y += 58;
        x.fillStyle = "#D8C6AE"; x.font = "500 26px 'DM Sans', sans-serif"; x.fillText(row[0], P, y);
        x.fillStyle = "#F5F0E9"; x.font = "500 36px 'DM Sans', sans-serif"; y = wrapText(x, row[1], P + 220, y, W - 2 * P - 220, 46, 2) - 46;
      });
      x.fillStyle = "#F5F0E9"; x.font = "italic 500 60px 'Cormorant Garamond', Georgia, serif"; x.textAlign = "right";
      x.fillText("— Mely", W - P, H - P); x.textAlign = "left";
      return cv;
    });
  }
  function wrapText(ctx, text, x0, y0, maxW, lh, max) {
    var words = String(text).split(" "), line = "", lines = [];
    words.forEach(function (w) { var test = line ? line + " " + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; });
    lines.push(line);
    lines.slice(0, max).forEach(function (l, i) { ctx.fillText(l, x0, y0 + i * lh); });
    return y0 + Math.min(lines.length, max) * lh;
  }
  $("#t-save").addEventListener("click", function () {
    ticketPng().then(function (cv) {
      var name = "mi-cita-nails-by-melyg.png";
      cv.toBlob(function (blob) {
        var file = blob && window.File ? new File([blob], name, { type: "image/png" }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
          navigator.share({ files: [file], title: "Nails by MelyG" }).catch(function () { openImg(cv); });
        } else if (matchMedia("(pointer: coarse)").matches) openImg(cv);
        else { var a = document.createElement("a"); a.download = name; a.href = cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove(); }
      }, "image/png");
    });
  });
  // sin menú de compartir (WhatsApp/Instagram por dentro): se enseña la imagen para guardarla con el dedo
  function openImg(cv) {
    var d = document.createElement("dialog"); d.className = "gc-save";
    d.innerHTML = '<img alt=""><p>' + t("Mantén presionada la imagen para guardarla en tus fotos.", "Press and hold the image to save it to your photos.") + '</p><div class="step-actions"><button class="back-link" type="button">' + t("Cerrar", "Close") + "</button></div>";
    d.querySelector("img").src = cv.toDataURL("image/png");
    document.body.appendChild(d);
    d.querySelector("button").addEventListener("click", function () { d.close(); d.remove(); });
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }

  function buildIcs() {
    var start = new Date(S.slot.startAt), end = new Date(start.getTime() + totalMin() * 6e4);
    var f = function (d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Nails by MelyG//ES", "BEGIN:VEVENT", "UID:" + uid() + "@nailsbymelyg.com",
      "DTSTAMP:" + f(new Date()), "DTSTART:" + f(start), "DTEND:" + f(end),
      "SUMMARY:" + names() + " · Nails by MelyG", "LOCATION:2727 N Mason Rd\\, Suite 301\\, Katy\\, TX 77449",
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    $("#ics").href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  }

  /* ---------- resumen ---------- */
  function renderSummary() {
    var s = picked().length;
    $("#sum-svc").textContent = s ? names() : t("Elige un servicio", "Choose a service");
    if ($("#sum-with")) $("#sum-with").textContent = slotStaff() || (S.team.length > 1 ? staffName(S.staff) : "Mely");
    $("#sum-price").textContent = s ? "$" + totalPrice() : "—";
    $("#sum-dur").textContent = s ? window.MELY_DUR(totalMin()) : "—";
    $("#sum-date").textContent = S.slot ? fmtDay(S.day, { weekday: "short", day: "numeric", month: "short" }) : "—";
    $("#sum-time").textContent = S.slot ? fmtTime(S.slot.startAt) : "—";
  }

  /* ---------- modo demostración ---------- */
  function demoSlots() {
    var out = [], today = ymd(new Date()), need = totalMin();
    for (var i = 1; i < 28; i++) {
      var d = addDays(today, i), wd = dateFromYmd(d).getUTCDay(), h = D.hours[wd];
      if (!h || (i * 7) % 5 === 0) continue; // algunos días llenos
      var open = +h[0].split(":")[0] * 60, close = +h[1].split(":")[0] * 60;
      for (var m = open; m + need <= close; m += 90) {
        if ((m / 30 + i) % 4 === 0) continue;
        // hora local de Houston → ISO (aprox. con desfase de CT)
        var off = new Date(d + "T12:00:00Z").toLocaleString("en-US", { timeZone: TZ, timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)/);
        var hrs = off ? -parseInt(off[1], 10) : 5;
        var iso = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), Math.floor(m / 60) + hrs, m % 60)).toISOString();
        out.push({ startAt: iso, segments: [] });
      }
    }
    return new Promise(function (res) { setTimeout(function () { res(out); }, 600); });
  }

  /* ---------- idioma ---------- */
  document.addEventListener("langchange", function () {
    renderServices();
    if (S.step === 2 && S.slots) renderDays();
    renderSummary();
  });

  // quién atiende el hueco elegido (Square lo dice en el hueco)
  function slotStaff() {
    if (isPref(S.staff)) return staffName(S.staff); // lo que eligió la clienta
    if (!S.staff && S.team.length < 2) return "";
    var seg = S.slot && S.slot.segments && S.slot.segments[0];
    return seg ? staffName(seg.team_member_id) : "";
  }
  S.svcIds = S.svcIds.filter(function (id) { return !!svc(id); });
  renderServices();
  loadTeam();
  go(1);
})();
