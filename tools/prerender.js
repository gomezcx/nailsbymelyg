#!/usr/bin/env node
/* ============================================================
   Nails by MelyG — prerender
   Escribe en el HTML (en español) lo que antes pintaba el JS al
   cargar: menú de servicios, pestañas, galería, servicios de la
   reserva, paso 1 de la inscripción y horario. Usa exactamente las
   mismas plantillas que el navegador (assets/js/tpl.js) y los mismos
   datos (assets/js/data.js), así que no se pueden desincronizar.

   Además genera la versión en inglés de cada página en /en/, ya
   escrita (con assets/js/i18n-en.js y las mismas plantillas en
   inglés), y pone en todas los enlaces de idioma y los hreflang.

   Uso:   node tools/prerender.js
   Ejecútalo cada vez que cambies un .html, data.js, tpl.js o
   i18n-en.js: las páginas de /en/ se generan, no se editan a mano.
   La carpeta tools/ no se publica (está excluida en _config.yml).
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const ctx = { console };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
["assets/js/data.js", "assets/js/tpl.js", "assets/js/i18n-en.js"].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f }));
const D = ctx.MELY_DATA, T = ctx.MELY_TPL, EN = ctx.MELY_EN;

// Rellena el elemento cuya etiqueta de apertura empieza por `openTag` (único en la página).
function fill(html, openTag, inner, file) {
  const i = html.indexOf(openTag);
  if (i < 0) throw new Error(file + ": no encuentro " + openTag);
  if (html.indexOf(openTag, i + 1) > -1) throw new Error(file + ": " + openTag + " aparece más de una vez");
  const tag = openTag.match(/^<([a-z0-9]+)/i)[1];
  // busca el cierre que corresponde contando aperturas y cierres del mismo tipo
  let depth = 1, pos = html.indexOf(">", i) + 1;
  const re = new RegExp("<(/?)" + tag + "\\b[^>]*>", "gi");
  re.lastIndex = pos;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) depth--; else if (!/\/>$/.test(m[0])) depth++;
    if (!depth) return html.slice(0, pos) + inner + html.slice(m.index);
  }
  throw new Error(file + ": " + openTag + " sin cierre");
}

const jobs = (lang) => ({
  "servicios.html": [
    ['<div class="wrap" data-menu-tabs>', () => T.menuTabs(D, lang)],
    ['<div class="wrap" id="menu">', () => T.menu(D, lang)]
  ],
  "galeria.html": [
    ['<div class="wrap" data-gallery-filters>', () => T.galleryFilters(lang, "all")],
    ['<div class="g-grid" data-gallery>', () => T.galleryItems(T.PICS, lang)]
  ],
  "reservar.html": [
    ['<div id="svc-list">', () => T.bookingServices(D, lang)]
  ],
  "inscripcion.html": [
    ['<div class="svc-options" id="cb-courses">', () => T.courses(D, lang, "russian")],
    ['<p class="note" id="cb-hours">', () => T.courseHours(lang, T.COURSES.russian.days, T.COURSES.russian.days)],
    ['<div class="cb-dates" id="cb-dates"', () => '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>'],
    ['<div class="cb-pay" id="cb-pay">', () => T.coursePay(lang, T.coursePrice(D, "russian"), "")]
  ],
  "index.html": [
    ['<ul class="hours reveal" data-hours', () => T.hours(D, lang, -1)]
  ]
});

const SITE = "https://nailsbymelyg.com";
const PAGES = ["index.html", "servicios.html", "cursos.html", "galeria.html", "giftcard.html", "reservar.html", "inscripcion.html", "confirmar.html", "opinion.html", "privacidad.html", "terminos.html"];
const urlOf = (file, lang) => (lang === "en" ? "/en/" : "/") + (file === "index.html" ? "" : file);
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

// Interruptor de idioma: enlaces reales a la otra versión de la misma página.
function langLinks(html, file, lang) {
  return html.replace(/<(button|a)\b[^>]*\bdata-lang="(es|en)"[^>]*>(ES|EN|Español|English)<\/(?:button|a)>/g, (m, t, l, label) => {
    const cur = l === lang ? ' aria-current="true"' : "";
    return '<a href="' + urlOf(file, l) + '" hreflang="' + l + '" lang="' + l + '" data-lang="' + l + '"' + cur + ">" + label + "</a>";
  });
}
// hreflang en la cabecera, justo después del canonical
function hreflang(html, file, lang) {
  html = html.replace(/\n<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, "");
  html = html.replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + SITE + urlOf(file, lang) + '">' +
    '\n<link rel="alternate" hreflang="es" href="' + SITE + urlOf(file, "es") + '">' +
    '\n<link rel="alternate" hreflang="en" href="' + SITE + urlOf(file, "en") + '">' +
    '\n<link rel="alternate" hreflang="x-default" href="' + SITE + urlOf(file, "es") + '">');
  return html;
}
// el diccionario ya no hace falta en el navegador: cada página viene en su idioma
const dropDict = (html) => html.replace(/\n?<script src="\/?assets\/js\/i18n-en\.js[^"]*" defer><\/script>/, "");

// Traduce al inglés todo lo marcado con data-i18n y data-i18n-attr.
function toEnglish(html, file) {
  html = html.replace('<html lang="es"', '<html lang="en"');
  // atributos
  html = html.replace(/<[a-z][a-z0-9]*\b[^>]*\bdata-i18n-attr="([^"]*)"[^>]*>/gi, (tag, spec) => {
    spec.split(";").forEach((pair) => {
      const [attr, key] = pair.split(":");
      if (EN[key] == null) return;
      const val = String(EN[key]).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      const re = new RegExp("(\\s" + attr + '=")[^"]*(")');
      tag = re.test(tag) ? tag.replace(re, (m, a, b) => a + val + b) : tag.replace(/\s*(\/?)>$/, " " + attr + '="' + val + '"$1>');
    });
    return tag;
  });
  // contenido: de atrás hacia delante para no mover lo que falta por recorrer
  const opens = [];
  const re = /<([a-z][a-z0-9]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) opens.push({ i: m.index, end: m.index + m[0].length, tag: m[1], key: m[2] });
  for (let k = opens.length - 1; k >= 0; k--) {
    const o = opens[k];
    if (VOID.test(o.tag) || EN[o.key] == null) continue;
    let depth = 1;
    const rt = new RegExp("<(/?)" + o.tag + "\\b[^>]*>", "gi");
    rt.lastIndex = o.end;
    let c;
    while ((c = rt.exec(html))) {
      if (c[1]) depth--; else if (!/\/>$/.test(c[0])) depth++;
      if (!depth) { html = html.slice(0, o.end) + EN[o.key] + html.slice(c.index); break; }
    }
    if (depth) throw new Error(file + ": sin cierre para data-i18n=" + o.key);
  }
  // título de la pestaña
  const page = (html.match(/<body data-page="([^"]+)"/) || [])[1];
  const t = EN["meta.title." + page];
  if (t && file !== "inscripcion.html") html = html.replace(/<title>[^<]*<\/title>/, "<title>" + t.replace(/&/g, "&amp;") + "</title>");
  // la página vive en /en/: rutas de recursos absolutas
  html = html.replace(/="assets\//g, '="/assets/').replace(/, assets\//g, ", /assets/").replace(/url\(assets\//g, "url(/assets/")
    .replace(/="favicon\.ico"/g, '="/favicon.ico"').replace(/="site\.webmanifest"/g, '="/site.webmanifest"');
  return html;
}

let changed = 0;
function write(rel, html) {
  const p = path.join(ROOT, rel);
  const before = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
  if (html !== before) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); changed++; console.log("✓ " + rel); }
  else console.log("= " + rel + " (sin cambios)");
}
function prerender(html, file, lang) {
  for (const [tag, fn] of (jobs(lang)[file] || [])) {
    if (html.indexOf(tag) < 0) { console.warn("  (omitido) " + file + ": " + tag); continue; }
    html = fill(html, tag, fn(), file);
  }
  return html;
}

for (const file of PAGES) {
  let es = fs.readFileSync(path.join(ROOT, file), "utf8");
  es = dropDict(hreflang(langLinks(prerender(es, file, "es"), file, "es"), file, "es"));
  write(file, es);
  let en = toEnglish(es, file);
  en = hreflang(langLinks(prerender(en, file, "en"), file, "en"), file, "en");
  write("en/" + file, en);
}
// 404: solo el interruptor (GitHub Pages sirve un único 404.html)
let nf = fs.readFileSync(path.join(ROOT, "404.html"), "utf8");
write("404.html", dropDict(nf.replace(/<(button|a)\b[^>]*\bdata-lang="(es|en)"[^>]*>(ES|EN|Español|English)<\/(?:button|a)>/g, (m, t, l, label) =>
  '<a href="' + (l === "en" ? "/en/" : "/") + '" hreflang="' + l + '" lang="' + l + '" data-lang="' + l + '"' + (l === "es" ? ' aria-current="true"' : "") + ">" + label + "</a>")));

console.log(changed ? "Listo." : "Nada que actualizar.");
