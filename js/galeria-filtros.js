// Filtros de la Galería: las fotos actuales siguen a la vista hasta que las nuevas están listas.
// Lo carga js/main.js; si este archivo falla, los filtros funcionan igual, sin la espera.
(function () {
  window.filtrosGaleria = function (d) {
    var grid = d.grid, filtros = d.filtros, visor = d.visor, fotos = d.fotos, nombres = d.nombres, figura = d.figura;
    var fallidas = d.fallidas, deCategoria = d.deCategoria, pintar = d.pintar, ruta = d.ruta, ahorro = d.ahorro, aftermovie = d.aftermovie;
    var cajaVideosGaleria = d.cajaVideosGaleria, videosGaleria = d.videosGaleria, categoriaVideo = d.categoriaVideo, ponerVideos = d.ponerVideos;

    // Con la proporción y la miniatura (js/galeria-medidas.js), el sitio de la foto nunca es un hueco gris
    var ponerMedida = function (f, fig, img) {
      var medida = (window.MEDIDAS || {})[f.src];
      if (!medida) return;
      img.style.aspectRatio = medida[0] + " / " + medida[1];
      fig.style.background = "url(data:image/webp;base64," + medida[2] + ") center / cover";
    };
    d.figuras.forEach(function (fig, f) { ponerMedida(f, fig, fig.querySelector("img")); });

    var estado = d.estado;

    // Al filtrar, lo anterior sigue a la vista hasta que las fotos que se van a ver están descargadas y listas
    var mostrada = null;
    var turno = 0;
    var listas = new Set();
    var enCamino = new Map();
    var porReponer = new Set();

    // Avisa cuando la imagen está descargada y preparada (o ha fallado). No depende solo de decode():
    // hay casos en los que el navegador no llega a responder
    var imagenLista = function (img, envio) {
      return new Promise(function (hecho) {
        var reloj = 0;
        var fin = function (e) {
          var bien = img.complete && img.naturalWidth > 0;
          if (!envio.cancelado && !bien && !(e && e.type === "error")) return;
          clearInterval(reloj);
          img.removeEventListener("load", fin);
          img.removeEventListener("error", fin);
          if (envio.cancelado || !bien) { hecho(false); return; }
          var si = function () { hecho(true); };
          if (img.decode) img.decode().then(si, si);
          setTimeout(si, 600);
        };
        envio.cancelar = function () { envio.cancelado = true; fin(); };
        img.addEventListener("load", fin);
        img.addEventListener("error", fin);
        reloj = setInterval(fin, 400);
        fin();
      });
    };

    var traer = function (f, prioridad) {
      if (listas.has(f)) return Promise.resolve();
      var img = figura(f).querySelector("img");
      img.fetchPriority = prioridad;
      if (enCamino.has(f)) return enCamino.get(f).promesa;
      img.loading = "eager";
      if (porReponer.delete(f)) img.src = ruta(f.src);
      var envio = { cancelado: false };
      envio.promesa = imagenLista(img, envio).then(function (bien) {
        if (envio.cancelado) return;
        enCamino.delete(f);
        if (!bien) { fallidas.add(f); return; }
        listas.add(f);
        img.decoding = "sync"; // ya está preparada: se pinta en el mismo fotograma
        img.classList.add("cargada");
      });
      enCamino.set(f, envio);
      return envio.promesa;
    };
    // Al cambiar de idea, las descargas del filtro anterior se cancelan para que no frenen a las nuevas
    var cancelarOtras = function (cat) {
      enCamino.forEach(function (envio, f) {
        if (!cat || f.categoria === cat) return;
        var img = figura(f).querySelector("img");
        var r = img.getBoundingClientRect();
        if (img.isConnected && r.bottom > -200 && r.top < window.innerHeight + 200) return; // se está viendo
        envio.cancelar();
        enCamino.delete(f);
        img.removeAttribute("src");
        img.loading = "lazy";
        porReponer.add(f);
      });
    };
    // Las canceladas vuelven a su carga normal al terminar el cambio, o en cuanto la persona se desplaza
    var reponer = function () {
      porReponer.forEach(function (f) { figura(f).querySelector("img").src = ruta(f.src); });
      porReponer.clear();
    };
    window.addEventListener("scroll", reponer, { passive: true });

    var miniaturas = new Map();
    var traerMiniatura = function (v) {
      if (!miniaturas.has(v)) {
        // La misma imagen que pone ponerVideos() en el botón
        var caja = document.createElement("div");
        ponerVideos(caja, [v]);
        var ficha = { lista: !caja.firstChild };
        if (ficha.lista) { miniaturas.set(v, ficha); return Promise.resolve(); }
        var m = new Image();
        m.src = caja.firstChild.style.backgroundImage.replace(/^url\(["']?|["']?\)$/g, "");
        ficha.imagen = m;
        ficha.promesa = imagenLista(m, {}).then(function () { ficha.lista = true; });
        miniaturas.set(v, ficha);
      }
      return miniaturas.get(v).promesa;
    };
    var videosDe = function (cat) {
      return cajaVideosGaleria ? videosGaleria.filter(function (v) { return !cat || categoriaVideo(v) === cat; }) : [];
    };

    // Ensaya la categoría en una copia invisible para saber qué fotos se verán: las de la pantalla
    // actual y las de la primera pantalla de fotos (en el móvil quedan debajo de los vídeos)
    var necesarias = function (cat, soloPrimeras) {
      var lista = deCategoria(cat);
      if (!lista.length) return [];
      var bloque = document.getElementById("galeria-videos");
      var titulo = document.getElementById("galeria-fotos-titulo");
      var ensayo = document.createElement("div");
      ensayo.setAttribute("aria-hidden", "true");
      ensayo.style.cssText = "position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;width:" + grid.offsetWidth + "px";
      if (bloque && cajaVideosGaleria) {
        var copia = bloque.cloneNode(false);
        copia.hidden = false;
        copia.appendChild(bloque.querySelector("h2").cloneNode(true));
        var caja = document.createElement("div");
        caja.className = "videos";
        ponerVideos(caja, videosDe(cat));
        if (!cat && aftermovie) {
          var hueco = document.createElement("div");
          hueco.className = "video";
          caja.insertBefore(hueco, caja.firstChild);
          caja.hidden = false;
        }
        if (!caja.hidden) { copia.appendChild(caja); ensayo.appendChild(copia); }
      }
      if (titulo) {
        var t = titulo.cloneNode(true);
        t.hidden = false;
        ensayo.appendChild(t);
      }
      var rejilla = document.createElement("div");
      rejilla.className = "galeria";
      lista.forEach(function (f) {
        var fig = document.createElement("figure");
        var sitio = document.createElement("div");
        sitio.style.aspectRatio = figura(f).querySelector("img").style.aspectRatio || "3 / 4";
        fig.appendChild(sitio);
        rejilla.appendChild(fig);
      });
      ensayo.appendChild(rejilla);
      grid.parentNode.appendChild(ensayo);
      var e = ensayo.getBoundingClientRect();
      var inicio = filtros.getBoundingClientRect().bottom + parseFloat(getComputedStyle(filtros).marginBottom);
      var arriba = rejilla.getBoundingClientRect().top;
      // Si la página se acorta, el navegador sube el scroll hasta el nuevo final
      var alto = document.documentElement.scrollHeight + e.height - (grid.getBoundingClientRect().bottom - inicio);
      var subida = Math.max(0, window.scrollY - Math.max(0, alto - window.innerHeight));
      var salida = lista.filter(function (f, i) {
        if (!(window.MEDIDAS || {})[f.src] && !soloPrimeras) return true; // proporción desconocida: se espera siempre
        var r = rejilla.children[i].getBoundingClientRect();
        var y = r.top - e.top + inicio + subida;
        return r.top - arriba < window.innerHeight - 40 || (!soloPrimeras && y < window.innerHeight + 100 && y + r.height > 0);
      });
      ensayo.remove();
      return salida;
    };

    var nombre = function (cat) { return cat ? nombres[cat] || cat : "Todas"; };
    var marcarFiltro = function (cat) {
      filtros.querySelectorAll("button").forEach(function (x) {
        x.setAttribute("aria-pressed", x.textContent === nombre(cat) ? "true" : "false");
        x.classList.remove("cargando");
      });
    };

    // Lo que va debajo de los filtros aparece directamente en su sitio nuevo, sin contar como un salto de la
    // página. El alto se sujeta un instante para que el scroll no se mueva
    var recolocar = function () {
      var bloques = [];
      for (var n = filtros; n && n !== document.body; n = n.parentElement) {
        for (var s = n.nextElementSibling; s; s = s.nextElementSibling) {
          if (!/^(SCRIPT|TEMPLATE|DIALOG)$/.test(s.tagName) && !s.contains(visor) && getComputedStyle(s).position !== "fixed") bloques.push([s, s.style.display]);
        }
      }
      var cuerpo = document.body;
      cuerpo.style.minHeight = Math.max(document.documentElement.scrollHeight, window.scrollY + window.innerHeight) + "px";
      bloques.forEach(function (x) { x[0].style.display = "none"; });
      void cuerpo.offsetHeight;
      bloques.forEach(function (x) { x[0].style.display = x[1]; });
      cuerpo.style.minHeight = "";
    };

    var filtrar = function (cat, b) {
      var mio = ++turno; // manda siempre el último filtro pulsado
      var seguia = b.classList.contains("cargando");
      marcarFiltro(cat);
      if (seguia && cat !== mostrada) b.classList.add("cargando");
      grid.removeAttribute("aria-busy");
      if (cat === mostrada) { estado.textContent = ""; reponer(); seguirPrecarga(); return; }
      cancelarOtras(cat);
      // Una foto que falló antes se vuelve a pedir
      fotos.forEach(function (f) {
        if (!fallidas.has(f) || (cat && f.categoria !== cat)) return;
        fallidas.delete(f);
        var img = figura(f).querySelector("img");
        img.src = ruta(f.src);
      });
      var habia = deCategoria(cat).length;
      var aviso = setTimeout(function () {
        if (mio !== turno) return;
        b.classList.add("cargando");
        grid.setAttribute("aria-busy", "true");
        estado.textContent = "Cargando: " + nombre(cat);
      }, 150);
      var decidido = false;
      var revisar = function () {
        if (mio !== turno) { clearTimeout(aviso); return; }
        var faltan = necesarias(cat).filter(function (f) { return !listas.has(f); });
        // Si se pulsan varios filtros seguidos, los de paso no llegan a descargar nada
        if (faltan.length && !decidido) { decidido = true; setTimeout(revisar, 120); return; }
        var esperas = faltan.map(function (f) { return traer(f, "high"); });
        videosDe(cat).forEach(function (v) {
          var p = traerMiniatura(v);
          if (!miniaturas.get(v).lista) esperas.push(p);
        });
        if (esperas.length) { Promise.all(esperas).then(revisar); return; }
        clearTimeout(aviso);
        reponer();
        b.classList.remove("cargando");
        grid.removeAttribute("aria-busy");
        var n = deCategoria(cat).length;
        if (habia && !n) { // sin conexión: se queda lo que había
          marcarFiltro(mostrada);
          estado.textContent = "No se han podido cargar las fotos de " + nombre(cat);
          return;
        }
        mostrada = cat;
        estado.textContent = nombre(cat) + ": " + (n ? n + (n === 1 ? " foto" : " fotos") : "vídeos");
        var cambiar = function () {
          var raizHtml = document.documentElement;
          raizHtml.style.overflowAnchor = "none"; // que el navegador no recoloque la página al cambiar
          pintar(cat);
          recolocar();
          setTimeout(function () { raizHtml.style.overflowAnchor = ""; }, 100);
        };
        if (window.fundirCambio) window.fundirCambio(cambiar, [grid, document.getElementById("galeria-videos")]);
        else cambiar();
        seguirPrecarga();
      };
      revisar();
    };

    // Al acercarse a los filtros se adelantan, de una en una y con prioridad baja, las primeras fotos de
    // cada categoría. Con ahorro de datos o conexión muy lenta no se adelanta nada
    var cola = [];
    var precargando = false;
    var seguirPrecarga = function () {
      if (precargando) return;
      while (cola.length && listas.has(cola[0])) cola.shift();
      if (!cola.length) return;
      precargando = true;
      var mio = turno;
      traer(cola.shift(), "low").then(function () {
        precargando = false;
        // Si se acaba de pulsar un filtro, sus fotos van primero: la precarga sigue cuando termine
        if (mio === turno || !grid.hasAttribute("aria-busy")) seguirPrecarga();
      });
    };
    var prepararPrecarga = function (categorias) {
      if (ahorro || !("IntersectionObserver" in window)) return;
      var vigia = new IntersectionObserver(function (entradas) {
        if (!entradas[0].isIntersecting) return;
        vigia.disconnect();
        // Pocas, para no gastar datos: una por categoría en el móvil y dos en pantallas anchas
        var tope = window.innerWidth < 620 ? 1 : 2;
        var grupos = categorias.map(function (c) { return necesarias(c, true).slice(0, tope); });
        for (var i = 0; grupos.some(function (g) { return i < g.length; }); i++) {
          grupos.forEach(function (g) { if (g[i]) cola.push(g[i]); });
        }
        seguirPrecarga();
      }, { rootMargin: "300px 0px" });
      vigia.observe(filtros);
    };

    prepararPrecarga(d.cats);
    return filtrar;
  };
})();
