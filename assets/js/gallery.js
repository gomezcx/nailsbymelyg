/* ============================================================
   Nails by MelyG — galería
   Filtros, mosaico y visor. La lista de fotos está en tpl.js.
   Para añadir una foto: súbela a assets/img/galeria/ en dos tamaños
   (nombre.webp/.jpg de 800 px y nombre-s.webp/.jpg de 400 px),
   agrégala a T.PICS en tpl.js y ejecuta node tools/prerender.js.
   ============================================================ */
(function () {
  "use strict";
  var I = window.MELY_I18N;
  var t = function (es, en) { return I.t(es, en); };

  var T = window.MELY_TPL, CATS = T.CATS, PICS = T.PICS;
  function name(p) { return T.picName(p, I.lang); }
  function pic(p, small) { return T.pic(p, small, name(p)); }

  /* ---------- página de galería ---------- */
  // Filtros y mosaico ya vienen escritos en el HTML (tools/prerender.js).
  // Aquí solo se traducen los textos o se vuelve a pintar al filtrar.
  var grid = document.querySelector("[data-gallery]");
  if (!grid) return;
  var filters = document.querySelector("[data-gallery-filters]");
  var current = "all", view = PICS.slice();

  function renderFilters() { filters.innerHTML = T.galleryFilters(I.lang, current); }
  function renderGrid() {
    view = PICS.filter(function (p) { return current === "all" || p[1] === current; });
    grid.innerHTML = T.galleryItems(view, I.lang);
    if (grid.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      grid.querySelectorAll(".g-item").forEach(function (el, i) {
        el.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, delay: Math.min(i, 10) * 40, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
      });
    }
  }
  // cambio de idioma: textos de filtros y pies de foto, sin recrear las imágenes
  function translate() {
    filters.querySelectorAll("[data-cat]").forEach(function (b) {
      var c = CATS.filter(function (x) { return x.id === b.dataset.cat; })[0];
      if (c && b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = c[I.lang] + " ";
    });
    grid.querySelectorAll(".g-item").forEach(function (el) {
      var cap = el.querySelector("[data-cap]"), p = view[+el.dataset.i];
      if (cap && p && cap.textContent !== name(p)) cap.textContent = name(p);
    });
  }
  if (!grid.children.length) { renderFilters(); renderGrid(); }
  filters.addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]");
    if (!b || b.dataset.cat === current) return;
    current = b.dataset.cat;
    filters.querySelectorAll("[data-cat]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    renderGrid();
  });

  /* ---------- visor ---------- */
  var lb = document.getElementById("lightbox");
  var idx = 0;
  function show(i, dir) {
    idx = (i + view.length) % view.length;
    var p = view[idx];
    var fig = lb.querySelector("[data-lb-img]");
    fig.innerHTML = pic(p, false);
    lb.querySelector("[data-lb-cap]").textContent = name(p);
    lb.querySelector("[data-lb-count]").textContent = (idx + 1) + " / " + view.length;
    lb.querySelector("[data-lb-book]").href = "reservar.html?servicio=mani-gel&diseno=" + encodeURIComponent(t("Foto de la galería: ", "Gallery photo: ") + name(p));
    lb.querySelector("[data-lb-wa]").href = window.MELY_WA(t("Hola Mely, me encantó este diseño de tu galería: ", "Hi Mely, I love this design from your gallery: ") + name(p) + t(". ¿Me lo puedes hacer?", ". Can you do it for me?"));
    if (dir && fig.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fig.animate([{ opacity: 0, transform: "translateX(" + (dir * 60) + "px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
    }
  }
  grid.addEventListener("click", function (e) {
    var b = e.target.closest(".g-item");
    if (!b) return;
    show(+b.dataset.i);
    lb.showModal();
  });
  lb.querySelector("[data-lb-prev]").addEventListener("click", function () { show(idx - 1, -1); });
  lb.querySelector("[data-lb-next]").addEventListener("click", function () { show(idx + 1, 1); });
  lb.querySelector("[data-lb-close]").addEventListener("click", function () { lb.close(); });
  lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") show(idx + 1, 1);
    if (e.key === "ArrowLeft") show(idx - 1, -1);
  });
  // deslizar con el dedo
  var sx = null;
  lb.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") sx = e.clientX; });
  lb.addEventListener("pointerup", function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  // enlace directo a una foto (galeria.html#menta)
  var hash = location.hash.slice(1);
  if (hash) {
    var i = view.map(function (p) { return p[0]; }).indexOf(hash);
    if (i > -1) setTimeout(function () { show(i); lb.showModal(); }, 600);
  }
  document.addEventListener("langchange", translate);
})();
