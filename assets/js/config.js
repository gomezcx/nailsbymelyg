/* ============================================================
   Configuración — lo único que hay que tocar para activar
   la reserva propia conectada a Square.
   Mientras apiBase esté vacío, la web funciona igual pero el
   último paso de la reserva manda a la página de Square.
   ============================================================ */
// "nailsbymelyg.com." (con punto final) → "nailsbymelyg.com": mismo sitio, pero el
// navegador lo trata como otro dominio y la agenda de Square lo rechazaría.
if (/\.$/.test(location.hostname)) {
  location.replace(location.href.replace(location.hostname, location.hostname.replace(/\.$/, "")));
}

window.MELY_CONFIG = {
  // URL del Worker de Cloudflare (ver /worker/README.md). Ej: "https://api.nailsbymelyg.com"
  apiBase: "https://nailsbymelyg-api.nailsbymelyg.workers.dev",

  // Web Payments SDK de Square (tarjeta de garantía de la reserva y pago de gift cards).
  // App de Square: "Web nailsbymelyg", en PRODUCCIÓN. Para volver a pruebas:
  //   squareEnv: "sandbox", squareAppId: "sandbox-sq0idb-SWer2OtA1EUd0pcITtaXcw", squareLocationId: "L12K90NNX8GG7"
  squareEnv: "production",
  squareAppId: "sq0idp-as0w6-6pNTmIv70WkB-yyw",
  squareLocationId: "LB3NRH4R7V151",

  // Respaldo: reserva de Square de siempre
  squareBookingUrl: "https://book.squareup.com/appointments/k5i21phbyenjqm/location/LB3NRH4R7V151",

  whatsapp: "18323104747",
  // Correo de Mely (opcional). Si se rellena, los pedidos de gift card también se pueden mandar por correo.
  email: "",
  phoneDisplay: "+1 (832) 310-4747",
  instagram: "https://instagram.com/nailsbymelyg",
  tiktok: "https://tiktok.com/@nailsbymelyg",
  maps: "https://maps.app.goo.gl/jeEr8PQE1xyBjdHz8",
  timezone: "America/Chicago"
};

/* ------------------------------------------------------------
   Temporada navideña
   Se enciende sola entre "desde" y "hasta" (hora de Katy) y se apaga
   sola después: la web vuelve al modo normal sin tocar nada.
   Vista previa sin publicar: abrir cualquier página con ?navidad=1
   (se recuerda en esa pestaña; ?navidad=0 la quita).
   ------------------------------------------------------------ */
window.MELY_SEASON = { id: "navidad", desde: "2026-11-27", hasta: "2027-01-08" };
(function () {
  var S = window.MELY_SEASON, q = new URLSearchParams(location.search).get("navidad"), on = false;
  try {
    if (q === "1") sessionStorage.setItem("mely-navidad", "1");
    if (q === "0") sessionStorage.removeItem("mely-navidad");
    on = sessionStorage.getItem("mely-navidad") === "1";
  } catch (e) { on = q === "1"; }
  var hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
  if (S.desde && hoy >= S.desde && hoy < S.hasta) on = true;
  S.on = on;
  if (on) document.documentElement.classList.add("xmas");
})();

