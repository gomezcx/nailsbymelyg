/* ============================================================
   Nails by MelyG — plantillas compartidas
   Las usan el navegador (main.js, booking.js, gallery.js,
   course.js) y tools/prerender.js, que escribe el mismo HTML en
   las páginas para que se vea sin esperar al JS y sin saltos.
   Si cambias una plantilla, vuelve a ejecutar:
     node tools/prerender.js
   ============================================================ */
(function (W) {
  "use strict";
  var T = {};

  T.money = function (n) { return "$" + n; };
  T.dur = function (min) {
    var h = Math.floor(min / 60), m = min % 60;
    return (h ? h + " h" : "") + (h && m ? " " : "") + (m ? m + " min" : "");
  };
  var tr = function (lang, es, en) { return lang === "en" ? en : es; };

  /* ---------- horario ---------- */
  var DAYS = { es: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };
  function hour(h, lang) {
    var p = h.split(":"), hh = +p[0], mm = p[1], h12 = hh % 12 || 12;
    return h12 + (mm !== "00" ? ":" + mm : "") + (lang === "en" ? (hh < 12 ? " AM" : " PM") : (hh < 12 ? " a. m." : " p. m."));
  }
  T.hour = hour;
  T.hours = function (D, lang, today) {
    return [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var h = D.hours[d];
      return "<li" + (d === today ? ' class="today" aria-current="date"' : "") + "><span>" + DAYS[lang][d] + "</span><span>" +
        (h ? hour(h[0], lang) + " – " + hour(h[1], lang) : tr(lang, "Cerrado", "Closed")) + "</span></li>";
    }).join("");
  };

  /* ---------- menú de servicios ---------- */
  T.menuTabs = function (D, lang) {
    return D.groups.map(function (g) { return '<a href="#g-' + g.id + '" data-tab="' + g.id + '">' + g[lang] + "</a>"; }).join("");
  };
  T.menu = function (D, lang) {
    return D.groups.map(function (g) {
      var items = D.services.filter(function (s) { return s.group === g.id; }).map(function (s) {
        var tx = s[lang];
        return '<li class="menu-item"><div><h3>' + tx[0] + '</h3><p class="meta">' + tx[1] + " · " + T.dur(s.min) +
          '</p></div><span class="price">' + T.money(s.price) + "</span>" +
          (s.addon ? "" : '<a href="reservar.html?servicio=' + s.id + '">' + tr(lang, "Reservar", "Book") + '<span class="sr-only"> ' + tx[0] + "</span></a>") + "</li>";
      }).join("");
      return '<section class="menu-group" aria-labelledby="g-' + g.id + '"><div><h2 id="g-' + g.id + '">' + g[lang] + '</h2></div><ul class="menu-list">' + items + "</ul></section>";
    }).join("");
  };

  /* ---------- reserva: lista de servicios ---------- */
  T.bookingServices = function (D, lang) {
    return D.groups.map(function (g) {
      var list = D.services.filter(function (s) { return s.group === g.id && !s.addon; });
      if (!list.length) return "";
      return '<fieldset class="svc-group" style="border:0;padding:0;margin:0 0 36px"><legend class="sr-only">' + g[lang] + '</legend><h2 aria-hidden="true">' + g[lang] + '</h2><div class="svc-options">' +
        list.map(function (s) {
          var tx = s[lang];
          return '<label class="svc"><input type="checkbox" name="svc" value="' + s.id + '"><b>' + tx[0] + '</b><span class="p">$' + s.price + '</span><span class="d">' + T.dur(s.min) + " · " + tx[1] + "</span></label>";
        }).join("") + "</div></fieldset>";
    }).join("");
  };

  /* ---------- cursos: paso 1 de la inscripción ---------- */
  T.COURSES = {
    russian: { days: 2, es: ["Manicura rusa desde cero", "2 días · técnica completa con torno, preparación y esmaltado"], en: ["Russian manicure from scratch", "2 days · full e-file technique, prep and polish"] },
    gelx: { days: 1, es: ["Gel‑X", "1 día · aplicación, forma y retirada correcta"], en: ["Gel‑X", "1 day · application, shaping and safe removal"] }
  };
  T.coursePrice = function (D, k) { var P = (D && D.courses) || {}; return (P[k] && P[k].price) || 550; };
  T.courses = function (D, lang, current) {
    return Object.keys(T.COURSES).map(function (k) {
      var c = T.COURSES[k][lang];
      return '<label class="svc"><input type="radio" name="course" value="' + k + '"' + (current === k ? " checked" : "") + "><b>" + c[0] + '</b><span class="p">$' + T.coursePrice(D, k) + '</span><span class="d">' + c[1] + "</span></label>";
    }).join("");
  };
  T.courseHours = function (lang, need, left) {
    return tr(lang, "Horario de clase: de 9:00 a. m. a 5:00 p. m. (hora de Texas). Estos son los días que tengo libres completos. ", "Class hours: 9:00 a.m. to 5:00 p.m. (Texas time). These are the days I have fully free. ") +
      "<b>" + (need > 1
        ? (left > 0 ? tr(lang, "Elige " + left + (left === 1 ? " día más." : " días, los que tú quieras."), "Choose " + left + (left === 1 ? " more day." : " days, whichever you like.")) : tr(lang, "¡Listo! Ya elegiste tus 2 días.", "Done! You chose your 2 days."))
        : (left > 0 ? tr(lang, "Elige tu día.", "Choose your day.") : tr(lang, "¡Listo! Ya elegiste tu día.", "Done! You chose your day."))) + "</b>";
  };
  T.coursePay = function (lang, price, pickedLine) {
    var half = price / 2;
    return "<p><b>" + tr(lang, "Hoy pagas $", "Today you pay $") + half + "</b> " + tr(lang, "(50 %) para apartar tu fecha.", "(50 %) to hold your date.") + "</p>" +
      "<p>" + tr(lang, "Los otros $", "The other $") + half + tr(lang, " se cobran solos a la misma tarjeta al terminar el curso.", " are charged automatically to the same card when the course ends.") + "</p>" +
      (pickedLine ? '<p class="cb-pick">' + pickedLine + "</p>" : "");
  };

  /* ---------- galería ---------- */
  T.CATS = [
    { id: "all", es: "Todo", en: "All" },
    { id: "nude", es: "Nude y rosa", en: "Nude & pink" },
    { id: "rojos", es: "Rojos y vinos", en: "Reds & wines" },
    { id: "color", es: "Color", en: "Color" },
    { id: "diseno", es: "Diseños", en: "Nail art" },
    { id: "brillo", es: "Cromo y brillo", en: "Chrome & shimmer" }
  ];
  T.PICS = [
    ["rosa-cromo", "brillo", "Rosa cromado", "Pink chrome"],
    ["french-leopardo", "diseno", "French, leopardo y cromo", "French, leopard & chrome"],
    ["vino", "rojos", "Vino", "Wine"],
    ["nude-rosado", "nude", "Nude rosado", "Rosy nude"],
    ["menta", "color", "Menta", "Mint"],
    ["azul-noche", "brillo", "Azul noche con destellos", "Midnight blue shimmer"],
    ["otono-mix", "diseno", "Mix de otoño", "Autumn mix"],
    ["rojo-lazos", "rojos", "Rojo con lazos", "Red with bows"],
    ["amarillo-mantequilla", "color", "Amarillo mantequilla", "Butter yellow"],
    ["french-natural", "nude", "French natural", "Natural French"],
    ["cromo-plata", "brillo", "Cromado plata", "Silver chrome"],
    ["arcoiris", "diseno", "Arcoíris", "Rainbow"],
    ["rojo-almendra", "rojos", "Rojo almendra", "Almond red"],
    ["rosa-bebe", "nude", "Rosa bebé", "Baby pink"],
    ["azul-cielo", "color", "Azul cielo", "Sky blue"],
    ["chocolate-puntos", "diseno", "Chocolate con puntos", "Chocolate polka dots"],
    ["terracota", "rojos", "Terracota", "Terracotta"],
    ["rosa-perla", "brillo", "Rosa perla con puntos", "Pearl pink with dots"],
    ["coral", "color", "Coral", "Coral"],
    ["baby-boomer-rosa", "nude", "Baby boomer rosa", "Pink baby boomer"],
    ["chocolate-turquesa", "diseno", "Chocolate y turquesa", "Chocolate & turquoise"],
    ["amarillo-almendra", "color", "Amarillo almendra", "Almond yellow"],
    ["rojo-corto", "rojos", "Rojo clásico corto", "Short classic red"],
    ["otono-terracota", "diseno", "Otoño en terracota", "Terracotta autumn"],
    ["nude-melocoton", "nude", "Nude melocotón", "Peach nude"]
  ];
  T.picName = function (p, lang) { return lang === "en" ? p[3] : p[2]; };
  T.pic = function (p, small, alt, first) {
    var n = "/assets/img/galeria/" + p[0] + (small ? "-s" : "");
    return '<picture><source srcset="' + n + '.webp" type="image/webp"><img src="' + n + '.jpg" width="' + (small ? 400 : 800) + '" height="' + (small ? 533 : 1067) + '" alt="' + (alt || "") + '"' +
      (first ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></picture>';
  };
  T.galleryFilters = function (lang, current) {
    return T.CATS.map(function (c) {
      var n = c.id === "all" ? T.PICS.length : T.PICS.filter(function (p) { return p[1] === c.id; }).length;
      return '<button type="button" data-cat="' + c.id + '" aria-pressed="' + (c.id === current) + '">' + c[lang] + " <sup>" + n + "</sup></button>";
    }).join("");
  };
  // Mosaico sin huecos: algunas fotos van en grande (2×2) y, si hace falta,
  // alguna ancha (2×1) para que cada fila quede completa. Se calcula para
  // 2, 3 y 4 columnas y el CSS aplica la que toca (clases b2/w2, b3/w3, b4/w4).
  function holes(sizes, c) {
    var occ = [], rows = 0;
    function free(r, col, w, h) {
      if (col + w > c) return false;
      for (var y = r; y < r + h; y++) for (var x = col; x < col + w; x++) if (occ[y] && occ[y][x]) return false;
      return true;
    }
    sizes.forEach(function (sz) {
      var w = sz[0], h = sz[1];
      for (var r = 0; ; r++) for (var col = 0; col < c; col++) if (free(r, col, w, h)) {
        for (var y = r; y < r + h; y++) { occ[y] = occ[y] || []; for (var x = col; x < col + w; x++) occ[y][x] = 1; }
        rows = Math.max(rows, r + h);
        return;
      }
    });
    var used = 0; occ.forEach(function (row) { if (row) row.forEach(function (v) { used += v ? 1 : 0; }); });
    return rows * c - used;
  }
  T.mosaic = function (nItems, c) {
    var pref = Math.max(1, Math.round(nItems / (c < 3 ? 9 : 6)));
    var order = [pref];
    for (var d = 1; d <= nItems; d++) { if (pref - d >= 0) order.push(pref - d); if (pref + d <= nItems / 3) order.push(pref + d); }
    for (var oi = 0; oi < order.length; oi++) {
      var big = order[oi];
      for (var wide = 0; wide <= c * 2; wide++) {
        if ((nItems + 3 * big + wide) % c || big + wide > nItems) continue;
        var out = {}, i, k;
        for (i = 0; i < big; i++) out[Math.min(nItems - 1, Math.floor(i * nItems / big))] = "b";
        for (i = 0, k = nItems - 2; i < wide && k >= 0; k--) if (!out[k]) { out[k] = "w"; i++; }
        if (i < wide) continue;
        var sizes = [];
        for (i = 0; i < nItems; i++) sizes.push(out[i] === "b" ? [2, 2] : out[i] === "w" ? [2, 1] : [1, 1]);
        if (!holes(sizes, c)) return out;
      }
    }
    return {};
  };
  T.galleryItems = function (view, lang) {
    var m = [2, 3, 4].map(function (c) { return T.mosaic(view.length, c); });
    return view.map(function (p, i) {
      var cls = [2, 3, 4].map(function (c, j) { return m[j][i] ? m[j][i] + c : ""; }).filter(Boolean).join(" ");
      return '<button type="button" class="g-item' + (cls ? " " + cls : "") + '" id="' + p[0] + '" data-i="' + i + '">' + T.pic(p, false, "", i < 2) +
        '<span class="g-cap"><small>' + ("0" + (i + 1)).slice(-2) + "</small><span data-cap>" + T.picName(p, lang) + "</span></span></button>";
    }).join("");
  };

  W.MELY_TPL = T;
})(typeof window !== "undefined" ? window : globalThis);
