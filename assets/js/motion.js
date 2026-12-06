/* ============================================================
   Nails by MelyG — movimiento
   GSAP + ScrollTrigger + SplitText + Lenis, alojados en la propia
   web (assets/js/vendor). Movimiento editorial y contenido:
   - entrada del titular por líneas y foto que se descubre
   - titulares que se parten en líneas solo cuando se acercan
   - los pasos de la técnica se encienden al pasar
   Los revelados de texto y fotos son CSS (main.js pone .in).
   Sin GSAP o con "reducir movimiento", la web queda completa y quieta.
   ============================================================ */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var g = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  function done() { doc.classList.remove("motion-wait", "is-entering"); }

  if (!g || reduce) {
    doc.classList.add("no-gsap");
    done();
    return;
  }
  if (ST) g.registerPlugin(ST);
  if (Split) g.registerPlugin(Split);
  doc.classList.add("has-gsap");
  var E = "expo.out";

  /* ---------- Scroll suave (solo con ratón o trackpad) ---------- */
  var lenis = null;
  if (window.Lenis && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    lenis = new Lenis({ duration: 1, smoothWheel: true });
    if (ST) lenis.on("scroll", ST.update);
    g.ticker.add(function (t) { lenis.raf(t * 1000); });
    g.ticker.lagSmoothing(0);
    window.MELY_LENIS = lenis;
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (!a || a.target) return;
      var url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      var el = document.querySelector(url.hash);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: url.hash === "#main" ? 0 : -80, duration: 1.1 });
      history.replaceState(null, "", url.hash);
    });
    var menu = document.getElementById("mobile-menu");
    if (menu) new MutationObserver(function () { menu.classList.contains("open") ? lenis.stop() : lenis.start(); }).observe(menu, { attributes: true, attributeFilter: ["class"] });
    document.querySelectorAll("dialog").forEach(function (d) {
      new MutationObserver(function () { d.open ? lenis.stop() : lenis.start(); }).observe(d, { attributes: true, attributeFilter: ["open"] });
    });
  }

  /* ---------- Titular por líneas ---------- */
  // Se parte el elemento visible (en temporada, el texto navideño ya está
  // escrito en el HTML: no se repinta nada después de cargar).
  function visibleTarget(el) {
    var spans = el.querySelectorAll(":scope > .s-std, :scope > .s-xmas");
    for (var i = 0; i < spans.length; i++) if (spans[i].offsetParent !== null || getComputedStyle(spans[i]).display !== "none") return spans[i];
    return el;
  }
  function splitLines(el, vars) {
    var target = visibleTarget(el);
    if (!Split) return g.from(target, Object.assign({ y: 30, autoAlpha: 0, duration: 1, ease: E }, vars, { stagger: 0 }));
    var sp = Split.create(target, { type: "lines", mask: "lines", linesClass: "split-line", aria: "auto" });
    target._split = sp;
    el.classList.add("is-split");
    return g.from(sp.lines, Object.assign({ yPercent: 110, duration: 1.1, ease: E, stagger: .08 }, vars, {
      onComplete: function () { if (target._split === sp) { sp.revert(); target._split = null; } }
    }));
  }

  /* ---------- Entrada de la portada / cabecera interior ---------- */
  var heroTitle = document.querySelector("[data-hero-title]");
  var pageHero = document.querySelector(".page-hero h1");
  function intro() {
    var tl = g.timeline({ delay: .05, onStart: done });
    if (heroTitle) {
      tl.add(splitLines(heroTitle, { yPercent: 115, duration: 1.3, stagger: .1 }), 0);
      tl.from("[data-hero-fade]", { y: 22, autoAlpha: 0, duration: 1, ease: E, stagger: .07 }, .25);
      var photo = document.querySelector("[data-hero-photo]");
      if (photo) {
        var cover = photo.querySelector(".hero-cover");
        if (cover) tl.fromTo(cover, { scaleY: 1 }, { scaleY: 0, duration: 1.3, ease: "expo.inOut" }, 0);
        tl.from(photo.querySelector("img"), { scale: 1.12, duration: 1.8, ease: E }, .1);
      }
      tl.from("[data-hero-tag]", { y: 20, autoAlpha: 0, duration: .9, ease: E }, .8);
    } else if (pageHero) {
      tl.add(splitLines(pageHero, { yPercent: 115, duration: 1.2 }), 0);
      var ph = pageHero.closest(".page-hero");
      tl.from(ph.querySelectorAll(".eyebrow, .lead"), { y: 20, autoAlpha: 0, duration: 1, ease: E, stagger: .08 }, .25);
    } else done();
  }
  // las fuentes ya están precargadas; si tardan, no se espera más de 600 ms
  var started = false;
  function go() { if (!started) { started = true; intro(); } }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(go); setTimeout(go, 600); } else go();

  /* ---------- Titulares de sección: se parten cuando se acercan ---------- */
  // Nada se crea dentro de un refresh de ScrollTrigger: lo decide un
  // IntersectionObserver y la animación no depende del scroll.
  var heads = [].slice.call(document.querySelectorAll("[data-split], [data-statement]"));
  if ("IntersectionObserver" in window && heads.length) {
    heads.forEach(function (el) { el.classList.add("split-wait"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target;
        el.classList.remove("split-wait");
        splitLines(el, {});
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    heads.forEach(function (el) { io.observe(el); });
  }

  /* ---------- La técnica: pasos que se encienden ---------- */
  var steps = document.querySelector("[data-steps]");
  if (steps && ST) {
    steps.querySelectorAll("li").forEach(function (li) {
      ST.create({ trigger: li, start: "top 65%", end: "bottom 35%", toggleClass: "active" });
    });
    var line = steps.querySelector(".technique-line");
    if (line) ST.create({ trigger: steps, start: "top 60%", end: "bottom 60%", onUpdate: function (s) { line.style.setProperty("--p", s.progress.toFixed(3)); } });
  }

  // recalcular una vez cuando todo ha cargado; luego, ir al ancla si la hay
  addEventListener("load", function () {
    if (ST) ST.refresh();
    if (location.hash && lenis) {
      var target = document.querySelector(location.hash);
      if (target) setTimeout(function () { lenis.scrollTo(target, { offset: -80, duration: 1 }); }, 300);
    }
  });
})();
