// Movimiento de Doblebeat Show. Si este archivo falla o el navegador no es compatible, la web funciona igual.
(function () {
  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  var raiz = document.documentElement;

  // Al tocar una tarjeta o un botón, responde encogiéndose un instante. Si el dedo se mueve, es scroll y no se nota
  var tocado = null;
  var espera = 0;
  var soltar = function () { clearTimeout(espera); if (tocado) tocado.classList.remove("tocado"); tocado = null; };
  var pulsar = function () { if (tocado) tocado.classList.add("tocado"); };
  document.addEventListener("touchstart", function (e) {
    soltar();
    if (reducir.matches || e.touches.length > 1) return;
    tocado = e.target.closest(".boda-real, .evento, .btn");
    if (tocado) espera = setTimeout(pulsar, 100);
  }, { passive: true });
  document.addEventListener("touchmove", soltar, { passive: true });
  document.addEventListener("touchcancel", soltar, { passive: true });
  document.addEventListener("touchend", function () {
    clearTimeout(espera);
    pulsar();
    espera = setTimeout(soltar, 120);
  }, { passive: true });

  // Fundido al cambiar un filtro de la Galería: lo viejo se va mientras entra lo nuevo
  window.fundirCambio = function (cambiar, bloques) {
    if (reducir.matches) { cambiar(); return; }
    if (document.startViewTransition) {
      var t = document.startViewTransition(cambiar);
      t.ready.catch(function () {});
      t.finished.catch(function () {});
      return;
    }
    cambiar();
    bloques.forEach(function (b) {
      if (b && b.animate) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: "ease" });
    });
  };

  // Viaje de la foto y el nombre entre la tarjeta y la página de la boda
  var limpiarRuta = function (url) { return new URL(url, location.href).pathname.replace(/index\.html$/, ""); };
  var esBoda = function (ruta) { return /\/boda-[^/]+\/$/.test(ruta); };
  var seVe = function (el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  };
  var tarjetaDe = function (ruta) {
    return Array.prototype.find.call(document.querySelectorAll(".boda-real"), function (a) { return limpiarRuta(a.href) === ruta; });
  };
  var quitar = function () {
    raiz.classList.remove("viaje");
    document.querySelectorAll(".viaje-foto, .viaje-nombre").forEach(function (e) { e.classList.remove("viaje-foto", "viaje-nombre"); });
  };
  var marcar = function (ruta) {
    quitar();
    var tarjeta = tarjetaDe(ruta);
    var foto = tarjeta && tarjeta.querySelector("img");
    if (!foto || !seVe(foto)) return false;
    raiz.classList.add("viaje");
    foto.classList.add("viaje-foto");
    tarjeta.querySelector("strong").classList.add("viaje-nombre");
    return true;
  };

  var pulsado = "";
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    pulsado = a ? a.href : "";
  }, true);

  // Al salir: solo se anima tarjeta → boda, y la vuelta mientras la foto de cabecera esté a la vista
  window.addEventListener("pageswap", function (e) {
    if (!e.viewTransition) return;
    var destino = (e.activation && e.activation.entry && e.activation.entry.url) || pulsado;
    var aqui = limpiarRuta(location.href);
    var ruta = destino ? limpiarRuta(destino) : "";
    var foto = document.querySelector("[data-boda] .portada-interior .foto");
    var anima = esBoda(aqui) ? !!foto && seVe(foto) && /\/(bodas\/|galeria\/)?$/.test(ruta) && !esBoda(ruta) : esBoda(ruta) && marcar(ruta);
    if (!anima) e.viewTransition.skipTransition();
  });
  window.addEventListener("pagereveal", function (e) {
    if (!e.viewTransition) { quitar(); return; }
    var de = window.navigation && navigation.activation && navigation.activation.from;
    if (de && !esBoda(limpiarRuta(location.href)) && esBoda(limpiarRuta(de.url)) && !marcar(limpiarRuta(de.url))) e.viewTransition.skipTransition();
    e.viewTransition.finished.then(quitar, quitar);
  });

  // En estas dos bodas la cabecera usa otra foto: se pide al acercarse a la tarjeta para que el fundido no enseñe un hueco
  var otraFoto = { "boda-finca-las-nieves": "img/bodas/nieves-llegada.webp", "boda-hacienda-la-membrilleja": "img/movil/boda.webp" };
  var conexion = navigator.connection || {};
  if (!reducir.matches && !conexion.saveData && "IntersectionObserver" in window && "onpageswap" in window) {
    var base = document.body.getAttribute("data-raiz") || "";
    var vigia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        vigia.unobserve(en.target);
        var carpeta = limpiarRuta(en.target.href).split("/").slice(-2)[0];
        var img = new Image();
        img.fetchPriority = "low";
        img.src = base + otraFoto[carpeta];
      });
    });
    window.addEventListener("load", function () {
      document.querySelectorAll(".boda-real").forEach(function (a) {
        if (otraFoto[limpiarRuta(a.href).split("/").slice(-2)[0]]) vigia.observe(a);
      });
    });
  }
})();
