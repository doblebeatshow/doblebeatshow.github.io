(function () {
  var raiz = document.body.getAttribute("data-raiz") || "";
  var cfg = window.DOBLEBEAT || {};
  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ICONO_PAUSA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
  var ICONO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  var cabecera = document.querySelector(".cabecera");
  var botonMenu = document.querySelector(".boton-menu");
  if (botonMenu) {
    var fijarMenu = function (abierto) {
      cabecera.classList.toggle("menu-abierto", abierto);
      botonMenu.setAttribute("aria-expanded", abierto ? "true" : "false");
      botonMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
    };
    botonMenu.addEventListener("click", function () {
      fijarMenu(!cabecera.classList.contains("menu-abierto"));
    });
    document.querySelectorAll(".menu a").forEach(function (a) {
      a.addEventListener("click", function () { fijarMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && cabecera.classList.contains("menu-abierto")) {
        fijarMenu(false);
        botonMenu.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (cabecera.classList.contains("menu-abierto") && !cabecera.contains(e.target)) fijarMenu(false);
    });
  }


  // Aviso de cookies: Google Tag Manager solo se carga tras aceptar
  var CLAVE_COOKIES = "doblebeat-cookies";
  var leerCookies = function () {
    try {
      var c = JSON.parse(localStorage.getItem(CLAVE_COOKIES) || "null");
      if (c && Date.now() - c.fecha < 3.4e10) return c;
    } catch (e) {}
    return null;
  };
  var guardarCookies = function (si) {
    try { localStorage.setItem(CLAVE_COOKIES, JSON.stringify({ analitica: si, fecha: Date.now() })); } catch (e) {}
  };
  var borrarCookiesGA = function () {
    var dominio = location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (par) {
      var nombre = par.split("=")[0].trim();
      if (!/^_ga/.test(nombre)) return;
      ["", "; domain=." + dominio, "; domain=" + dominio].forEach(function (d) {
        document.cookie = nombre + "=; Max-Age=0; path=/" + d;
      });
    });
  };
  var aviso = null;
  var cerrarAviso = function () { if (aviso) aviso.hidden = true; };
  var abrirAviso = function (conFoco) {
    if (!aviso) {
      aviso = document.createElement("section");
      aviso.className = "panel-medicion";
      aviso.setAttribute("aria-label", "Aviso de cookies");
      aviso.innerHTML = '<p><strong>¿Nos dejas medir las visitas?</strong> Usamos Google Analytics solo si lo aceptas, para saber qué páginas se consultan. <a href="' + raiz + 'privacidad/#cookies">Más información</a></p>' +
        '<div class="panel-medicion-botones"><button type="button" class="btn btn-hueco" data-cookies="no">Rechazar</button><button type="button" class="btn btn-hueco" data-cookies="si">Aceptar</button></div>';
      aviso.querySelectorAll("[data-cookies]").forEach(function (b) {
        b.addEventListener("click", function () {
          var si = b.getAttribute("data-cookies") === "si";
          guardarCookies(si);
          if (si) {
            if (typeof window.cargarGTM === "function") window.cargarGTM();
          } else {
            if (typeof window.gtag === "function") window.gtag("consent", "update", { analytics_storage: "denied" });
            borrarCookiesGA();
          }
          cerrarAviso();
        });
      });
      document.body.appendChild(aviso);
    }
    aviso.hidden = false;
    if (conFoco) aviso.querySelector("button").focus();
  };
  document.querySelectorAll(".pie .creditos").forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "enlace-cookies";
    b.textContent = "Configurar cookies";
    b.addEventListener("click", function () { abrirAviso(true); });
    c.appendChild(b);
  });
  if (!leerCookies()) abrirAviso(false);

  // Mide un contacto en Analytics, solo si el visitante aceptó las cookies y sin enviar ningún dato personal.
  // Formato gtag: lo recoge la etiqueta de Google Analytics del contenedor sin crear activadores en Tag Manager
  var medir = function (nombre, datos) {
    if (!window.gtmCargado || typeof window.gtag !== "function") return;
    var c = leerCookies();
    if (c && c.analitica === true) window.gtag("event", nombre, datos);
  };
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    var h = a.getAttribute("href");
    var via = /^https:\/\/wa\.me\//.test(h) ? "whatsapp" : (/^tel:/.test(h) ? "llamada" : (/^mailto:/.test(h) ? "email" : ""));
    if (!via) return;
    var zona = a.closest(".barra-movil") ? "barra del móvil" : (a.closest(".pie") ? "pie" : (a.closest(".mensaje-form") ? "tras el formulario" : "contenido"));
    medir("contacto_" + via, { zona: zona });
  });

  // Short de YouTube con fachada: solo se carga YouTube cuando el visitante pulsa
  document.querySelectorAll(".short-play[data-youtube]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + a.getAttribute("data-youtube") + "?autoplay=1&rel=0&playsinline=1";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.title = a.getAttribute("data-titulo") || "Vídeo de Doblebeat Show";
      a.parentNode.replaceChild(f, a);
      f.focus();
    });
  });

  var año = document.getElementById("anio");
  if (año) año.textContent = new Date().getFullYear();

  // Cinta: se mueve solo con JavaScript, sin movimiento reducido, con pausa y mientras se ve
  document.querySelectorAll(".cinta").forEach(function (cinta) {
    if (reducir) return;
    cinta.classList.add("en-marcha");
    var pausa = document.createElement("button");
    pausa.type = "button";
    pausa.className = "cinta-pausa";
    pausa.setAttribute("aria-label", "Pausar la cinta");
    pausa.innerHTML = ICONO_PAUSA;
    pausa.addEventListener("click", function () {
      var parada = cinta.classList.toggle("en-pausa");
      pausa.setAttribute("aria-label", parada ? "Reanudar la cinta" : "Pausar la cinta");
      pausa.innerHTML = parada ? ICONO_PLAY : ICONO_PAUSA;
    });
    cinta.appendChild(pausa);
    if ("IntersectionObserver" in window) {
      var pista = cinta.querySelector(".pista");
      new IntersectionObserver(function (entradas) {
        pista.style.animationPlayState = entradas[0].isIntersecting ? "" : "paused";
      }).observe(cinta);
    }
  });

  // Comparativa de paquetes: plegada en móvil, siempre abierta en pantallas grandes
  var comparar = document.querySelector("details.comparar");
  if (comparar && window.matchMedia) {
    var movilComparar = window.matchMedia("(max-width: 620px)");
    var ajustarComparar = function () { comparar.open = !movilComparar.matches; };
    ajustarComparar();
    if (movilComparar.addEventListener) movilComparar.addEventListener("change", ajustarComparar);
  }

  // Vídeos automáticos: tras cargar la página, con pausa, y nunca con ahorro de datos o movimiento reducido
  var conexion = navigator.connection || {};
  var ahorro = conexion.saveData || /(^|-)2g$/.test(conexion.effectiveType || "");
  var iniciarVideos = function () {
    if (reducir || ahorro) return;
    document.querySelectorAll("video.video-auto[data-src]").forEach(function (v) {
      if (!v.offsetParent) return;
      v.src = v.getAttribute("data-src");

      var pausadoAMano = false;
      var boton = document.createElement("button");
      boton.type = "button";
      boton.className = "video-pausa";
      // El botón refleja siempre el estado real: si el sistema bloquea la reproducción automática
      // (p. ej. modo de bajo consumo del iPhone), muestra «reproducir» para arrancarlo con un toque
      var pintar = function () {
        boton.setAttribute("aria-label", v.paused ? "Reproducir el vídeo" : "Pausar el vídeo");
        boton.innerHTML = v.paused ? ICONO_PLAY : ICONO_PAUSA;
      };
      boton.addEventListener("click", function () {
        if (v.paused) {
          pausadoAMano = false;
          var q = v.play();
          if (q && q.catch) q.catch(pintar);
        } else {
          pausadoAMano = true;
          v.pause();
        }
      });
      v.addEventListener("play", pintar);
      v.addEventListener("pause", pintar);
      v.parentNode.appendChild(boton);
      boton.setAttribute("aria-label", "Pausar el vídeo");
      boton.innerHTML = ICONO_PAUSA;
      var intento = v.play();
      if (intento && intento.catch) intento.catch(pintar);

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entradas) {
          if (pausadoAMano) return;
          if (entradas[0].isIntersecting) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else {
            v.pause();
          }
        }).observe(v);
      }
    });
  };
  if (document.readyState === "complete") iniciarVideos();
  else window.addEventListener("load", iniciarVideos);

  document.querySelectorAll(".resena").forEach(function (r) {
    var p = r.querySelector("blockquote p");
    var b = r.querySelector(".leer-mas");
    if (!p || !b || p.scrollHeight <= p.clientHeight + 2) return;
    b.hidden = false;
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", function () {
      var abierta = r.classList.toggle("abierta");
      b.textContent = abierta ? "Leer menos" : "Leer completa";
      b.setAttribute("aria-expanded", abierta ? "true" : "false");
    });
  });

  document.querySelectorAll("dialog.captura").forEach(function (dlg) {
    if (typeof dlg.showModal !== "function") return;
    // La imagen se crea aquí para no dejar en el HTML un <img> sin src
    var img = dlg.querySelector("img");
    if (!img) {
      img = document.createElement("img");
      img.alt = "";
      dlg.appendChild(img);
    }
    dlg.parentNode.querySelectorAll("a.ver-captura").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        img.src = a.getAttribute("href");
        img.alt = a.closest(".resena").querySelector("h3").textContent;
        dlg.showModal();
      });
    });
    dlg.querySelector(".cerrar").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  });

  var grid = document.getElementById("galeria-grid");
  if (grid) {
    // data-categoria limita la galería a una sola categoría (p. ej. la página de la Hora Loca)
    var soloCategoria = grid.getAttribute("data-categoria");
    var fotos = (window.FOTOS || []).filter(function (f) { return !soloCategoria || f.categoria === soloCategoria; });
    var filtros = document.getElementById("galeria-filtros");
    var visor = document.getElementById("visor");
    var visorImg = visor.querySelector("img");
    if (!visorImg) {
      visorImg = document.createElement("img");
      visorImg.alt = "";
      visor.insertBefore(visorImg, visor.querySelector(".siguiente"));
    }
    var nombres = { boda: "Bodas", horaloca: "Hora Loca", fuego: "Fuego frío", atrezzo: "Atrezzo", equipo: "Equipo", verbena: "Verbenas", empresa: "Empresas", glitter: "Glitter Bar", otros: "Otros" };
    var visibles = [];
    var actual = 0;
    var origenFoco = null;

    var ruta = function (src) { return /^(https?:)?\//.test(src) ? src : raiz + src; };

    var abrir = function (i, origen) {
      actual = (i + visibles.length) % visibles.length;
      visorImg.src = ruta(visibles[actual].src);
      visorImg.alt = visibles[actual].alt || "";
      if (visor.hidden) {
        origenFoco = origen || document.activeElement;
        visor.hidden = false;
        document.body.style.overflow = "hidden";
        visor.querySelector(".cerrar").focus();
      }
    };
    var cerrar = function () {
      visor.hidden = true;
      visorImg.removeAttribute("src");
      document.body.style.overflow = "";
      if (origenFoco && origenFoco.focus) origenFoco.focus();
    };

    var cajaVideosGaleria = document.querySelector('[data-videos="galeria"]');
    var videosGaleria = (window.VIDEOS || []).filter(function (v) { return !soloCategoria || categoriaVideo(v) === soloCategoria; });

    // En la Galería, primero los verticales (van en fila) y debajo los horizontales
    if (cajaVideosGaleria) {
      videosGaleria = videosGaleria.filter(function (v) { return v.formato !== "horizontal"; })
        .concat(videosGaleria.filter(function (v) { return v.formato === "horizontal"; }));
    }
    var aftermovie = cajaVideosGaleria && cajaVideosGaleria.querySelector(".aftermovie");
    if (aftermovie) {
      // Mismo aspecto que los demás: los controles aparecen al pulsar Play
      var peli = aftermovie.querySelector("video");
      var play = document.createElement("button");
      play.type = "button";
      play.className = "video-tapa";
      play.setAttribute("aria-label", "Reproducir vídeo: Aftermovie de Doblebeat Show");
      play.addEventListener("click", function () {
        peli.controls = true;
        aftermovie.classList.add("cargado");
        play.remove();
        peli.focus();
        var p = peli.play();
        if (p && p.catch) p.catch(function () {});
      });
      peli.controls = false;
      aftermovie.appendChild(play);
    }

    // Cada foto se crea una sola vez y se reutiliza al filtrar: así no vuelve a cargarse ni deja huecos
    var figuras = new Map();
    var figura = function (f) {
      if (figuras.has(f)) return figuras.get(f);
      var fig = document.createElement("figure");
      var img = document.createElement("img");
      // «lazy» antes de «src»: si no, el navegador ya ha pedido la foto y la descarga diferida no actúa
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = f.alt || "";
      var marcar = function () { img.classList.add("cargada"); };
      img.addEventListener("load", marcar);
      img.addEventListener("error", marcar);
      img.src = ruta(f.src);
      fig.appendChild(img);
      fig.tabIndex = 0;
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", "Ampliar foto: " + (f.alt || "Doblebeat Show"));
      fig.addEventListener("click", function () { abrir(visibles.indexOf(f), fig); });
      fig.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          abrir(visibles.indexOf(f), fig);
        }
      });
      figuras.set(f, fig);
      return fig;
    };

    var fallidas = new Set();
    var deCategoria = function (cat) {
      return fotos.filter(function (f) { return (!cat || f.categoria === cat) && !fallidas.has(f); });
    };

    var pintar = function (cat) {
      if (cajaVideosGaleria) ponerVideos(cajaVideosGaleria, videosGaleria.filter(function (v) { return !cat || categoriaVideo(v) === cat; }));
      grid.innerHTML = "";
      visibles = deCategoria(cat);
      if (aftermovie && !cat) { cajaVideosGaleria.insertBefore(aftermovie, cajaVideosGaleria.firstChild); cajaVideosGaleria.hidden = false; }
      var bloqueVideos = document.getElementById("galeria-videos");
      if (bloqueVideos) bloqueVideos.hidden = cajaVideosGaleria.hidden;
      var tituloFotos = document.getElementById("galeria-fotos-titulo");
      if (tituloFotos) tituloFotos.hidden = !visibles.length;
      visibles.forEach(function (f) { grid.appendChild(figura(f)); });
    };

    // Los filtros de la Galería están en js/galeria-filtros.js. Se carga cuando la página ha terminado (o al
    // pulsar un filtro antes) para no retrasar la primera foto
    var filtrar = null;
    var pendiente = null;
    var pedido = false;
    var estado = null;
    var marcarFiltro = function (b) {
      filtros.querySelectorAll("button").forEach(function (o) {
        o.setAttribute("aria-pressed", o === b ? "true" : "false");
        o.classList.remove("cargando");
      });
    };
    var cargarFiltros = function () {
      if (pedido) return;
      pedido = true;
      var listo = function () {
        if (!window.filtrosGaleria && navigator.onLine === false) { // sin conexión: se queda lo que había
          pedido = false;
          if (pendiente) {
            marcarFiltro(filtros.querySelector("button"));
            estado.textContent = "No se han podido cargar las fotos";
          }
          pendiente = null;
          return;
        }
        filtrar = window.filtrosGaleria ? window.filtrosGaleria({
          estado: estado, grid: grid, filtros: filtros, visor: visor, fotos: fotos, cats: cats, nombres: nombres, figuras: figuras, figura: figura,
          fallidas: fallidas, deCategoria: deCategoria, pintar: pintar, ruta: ruta, ahorro: ahorro, aftermovie: aftermovie,
          cajaVideosGaleria: cajaVideosGaleria, videosGaleria: videosGaleria, categoriaVideo: categoriaVideo, ponerVideos: ponerVideos
        }) : function (cat, b) {
          marcarFiltro(b);
          pintar(cat);
        };
        if (pendiente) filtrar(pendiente.cat, pendiente.b);
      };
      // Las medidas llevan la misma versión que js/fotos.js: Doblebeat Studio la sube al cambiar las fotos
      var deFotos = document.querySelector('script[src*="js/fotos.js"]');
      var version = deFotos ? (deFotos.getAttribute("src").split("?")[1] || "") : "";
      ["js/galeria-medidas.js?" + version, "js/galeria-filtros.js?v=1"].forEach(function (src, i) {
        var s = document.createElement("script");
        s.src = raiz + src;
        s.async = false; // en orden
        if (i) s.onload = s.onerror = listo;
        document.head.appendChild(s);
      });
    };

    visor.querySelector(".cerrar").addEventListener("click", cerrar);
    visor.querySelector(".anterior").addEventListener("click", function () { abrir(actual - 1); });
    visor.querySelector(".siguiente").addEventListener("click", function () { abrir(actual + 1); });
    visor.addEventListener("click", function (e) { if (e.target === visor) cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (visor.hidden) return;
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowLeft") abrir(actual - 1);
      if (e.key === "ArrowRight") abrir(actual + 1);
      if (e.key === "Tab") {
        var botones = visor.querySelectorAll("button");
        var primero = botones[0];
        var ultimo = botones[botones.length - 1];
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
      }
    });

    var cats = [];
    fotos.forEach(function (f) { if (cats.indexOf(f.categoria) === -1) cats.push(f.categoria); });
    videosGaleria.forEach(function (v) { var c = categoriaVideo(v); if (cats.indexOf(c) === -1) cats.push(c); });
    var boton = function (texto, cat, activo) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = texto;
      b.setAttribute("aria-pressed", activo ? "true" : "false");
      b.addEventListener("click", function () {
        if (filtrar) { filtrar(cat, b); return; }
        marcarFiltro(b);
        if (!cat) { pendiente = null; estado.textContent = ""; return; } // «Todas» ya se está viendo
        var mio = pendiente = { cat: cat, b: b };
        setTimeout(function () {
          if (filtrar || pendiente !== mio) return;
          b.classList.add("cargando");
          estado.textContent = "Cargando: " + texto;
        }, 150);
        cargarFiltros();
      });
      filtros.appendChild(b);
    };
    if (filtros && cats.length > 1) {
      boton("Todas", null, true);
      cats.forEach(function (c) { boton(nombres[c] || c, c, false); });
      estado = document.createElement("p");
      estado.className = "solo-lector";
      estado.setAttribute("role", "status");
      filtros.parentNode.insertBefore(estado, filtros);
      if (document.readyState === "complete") cargarFiltros();
      else window.addEventListener("load", cargarFiltros);
    }
    pintar(null);
  }

  document.querySelectorAll("[data-videos]").forEach(function (cajaVideos) {
    var donde = cajaVideos.getAttribute("data-videos");
    // En la Galería los pinta su filtro; aquí solo las páginas de verbenas
    if (donde === "galeria" && grid) return;
    var lista = (window.VIDEOS || []).filter(function (v) { return categoriaVideo(v) === "verbena"; });
    ponerVideos(cajaVideos, lista);
    if (!cajaVideos.children.length) {
      var sec = cajaVideos.closest("[data-si-videos]");
      if (sec) sec.hidden = true;
    }
  });

  function categoriaVideo(v) {
    return v.categoria || (v.seccion === "verbenas" ? "verbena" : "otros");
  }

  function ponerVideos(cajaVideos, lista) {
    cajaVideos.innerHTML = "";
    var idYoutube = function (url) {
      var m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
      return m ? m[1] : (/^[\w-]{11}$/.test(url) ? url : null);
    };
    lista.forEach(function (v) {
      var id = idYoutube(v.youtube);
      if (!id) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "video" + (v.formato === "horizontal" ? " horizontal" : "");
      b.style.backgroundImage = v.miniatura ? "url(" + (/^(https?:)?\//.test(v.miniatura) ? v.miniatura : raiz + v.miniatura) + ")" : "url(https://i.ytimg.com/vi_webp/" + id + "/hqdefault.webp)";
      b.setAttribute("aria-label", "Reproducir vídeo: " + (v.titulo || "Doblebeat Show"));
      b.addEventListener("click", function () {
        // El reproductor sustituye al botón: dentro de un <button>, Firefox no deja usar sus controles
        var caja = document.createElement("div");
        caja.className = b.className + " cargado";
        var f = document.createElement("iframe");
        f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
        f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        f.allowFullscreen = true;
        f.title = v.titulo || "Vídeo de Doblebeat Show";
        caja.appendChild(f);
        b.parentNode.replaceChild(caja, b);
        f.focus();
      });
      cajaVideos.appendChild(b);
    });
    cajaVideos.hidden = !cajaVideos.children.length;
  }

  var parsearGoogle = function (url) {
    if (!url) return null;
    try {
      var u = new URL(url);
      var accion = u.origin + u.pathname.replace(/\/(viewform|formResponse)$/, "") + "/formResponse";
      var mapa = {};
      u.searchParams.forEach(function (valor, clave) {
        if (clave.indexOf("entry.") === 0) mapa[valor.trim().toUpperCase()] = clave;
      });
      return { accion: accion, mapa: mapa };
    } catch (e) {
      return null;
    }
  };

  // El formulario llega ya con el tipo de evento de la página en la que está
  var preseleccionar = function () {
    var campoEvento = document.getElementById("f-evento");
    if (!campoEvento) return;
    var ruta = location.pathname;
    var evento = null;
    if (/\/(verbenas|discomovil-fiestas-[^/]+)\//.test(ruta)) evento = "Verbena o fiesta patronal";
    else if (/\/empresas\//.test(ruta)) evento = "Evento de empresa";
    else if (/\/eventos-privados\//.test(ruta)) evento = "Evento privado";
    if (evento) campoEvento.value = evento;
  };
  preseleccionar();

  document.querySelectorAll("[data-servicio]").forEach(function (a) {
    a.addEventListener("click", function () {
      // El paquete elegido viaja con la solicitud aunque el formulario no lo pregunte
      document.querySelectorAll("form.form-presupuesto").forEach(function (f) {
        f.setAttribute("data-paquete", a.getAttribute("data-servicio"));
        f.querySelectorAll("input[name=paquete]").forEach(function (r) { if (r.value === a.getAttribute("data-servicio")) r.checked = true; });
        var det = f.closest("details");
        if (det) det.open = true;
      });
    });
  });

  document.querySelectorAll("form.form-presupuesto").forEach(function (form) {
    var aviso = form.querySelector(".mensaje-form");
    var boton = form.querySelector("button[type=submit]");
    var textoBoton = boton.textContent;
    var fecha = form.querySelector("[name=fecha]");
    // Fecha de hoy en hora local: toISOString() da la de Londres y de madrugada dejaría elegir ayer
    if (fecha) {
      var hoy = new Date();
      fecha.min = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    }

    // El paquete de boda solo se pide (y es obligatorio) cuando el evento es una boda
    var elegir = form.querySelector(".elegir-paquete");
    var tipoEvento = form.querySelector("[name=evento]");
    var ajustarPaquete = function () {
      if (!elegir) return;
      var boda = !tipoEvento || tipoEvento.value === "Boda";
      elegir.hidden = !boda;
      elegir.disabled = !boda;
    };
    ajustarPaquete();
    if (tipoEvento) tipoEvento.addEventListener("change", ajustarPaquete);
    form.addEventListener("reset", function () { setTimeout(ajustarPaquete); });

    var mostrar = function (tipo, html) {
      aviso.className = "mensaje-form " + tipo;
      aviso.innerHTML = html;
      aviso.hidden = false;
      aviso.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "nearest" });
    };

    // Un único envío por solicitud: el cierre «enviando» ignora cualquier segundo envío (doble clic, Intro repetido…)
    var enviando = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (enviando) return;
      if (form.querySelector("[name=web]").value) return;
      if (!form.checkValidity()) {
        // Un campo con error dentro de un desplegable cerrado no podría mostrar su aviso
        form.querySelectorAll("details").forEach(function (det) { if (det.querySelector(":invalid")) det.open = true; });
        form.reportValidity();
        return;
      }
      enviando = true;
      boton.disabled = true;
      var d = {};
      new FormData(form).forEach(function (v, k) { d[k] = String(v).trim(); });
      // Si el evento ya no es una boda, el paquete que se hubiera pulsado antes no se envía
      var paquete = d.paquete || (elegir && elegir.disabled ? "" : form.getAttribute("data-paquete")) || "";
      var fechaTxt = d.fecha ? d.fecha.split("-").reverse().join("/") : "";
      var datos = {
        NOMBRE: d.nombre,
        TELEFONO: d.telefono,
        EMAIL: d.email,
        EVENTO: d.evento,
        FECHA: fechaTxt,
        LUGAR: d.lugar,
        INVITADOS: d.invitados,
        SERVICIO: paquete || "A concretar", // la pregunta es obligatoria en el formulario de Google
        ORIGEN: d.origen,
        MENSAJE: d.mensaje,
        PAGINA: document.title
      };
      var texto = "Hola Doblebeat Show, quiero pedir presupuesto.%0A%0A" + [
        ["Nombre", datos.NOMBRE], ["Teléfono", datos.TELEFONO], ["Email", datos.EMAIL],
        ["Evento", datos.EVENTO], ["Fecha", datos.FECHA], ["Lugar", datos.LUGAR],
        ["Invitados", datos.INVITADOS], ["Paquete", paquete], ["Mensaje", datos.MENSAJE]
      ].filter(function (p) { return p[1]; }).map(function (p) {
        return encodeURIComponent(p[0] + ": " + p[1]);
      }).join("%0A");
      var urlWa = "https://wa.me/" + cfg.whatsapp + "?text=" + texto;
      var google = parsearGoogle(cfg.formularioGoogle);

      if (!google) {
        enviando = false;
        boton.disabled = false;
        window.open(urlWa, "_blank", "noopener");
        mostrar("ok", "<strong>¡Casi listo!</strong> Se ha abierto WhatsApp con tu solicitud. Solo tienes que pulsar enviar. Si no se abre, <a href=\"" + urlWa + "\" target=\"_blank\" rel=\"noopener\">pulsa aquí</a> o llámanos al <a href=\"tel:+34651306185\">651 306 185</a>.");
        return;
      }

      var cuerpo = new URLSearchParams();
      Object.keys(google.mapa).forEach(function (token) {
        if (datos[token] !== undefined) cuerpo.append(google.mapa[token], datos[token] || "-");
      });
      boton.textContent = "Enviando…";
      form.setAttribute("aria-busy", "true");
      var enviado = false;
      fetch(google.accion, { method: "POST", mode: "no-cors", body: cuerpo })
        .then(function () {
          enviado = true;
          form.reset();
          preseleccionar();
          boton.textContent = "Solicitud enviada ✓";
          mostrar("ok", "<strong>¡Solicitud recibida!</strong> Te contestamos en menos de 24 horas. Si tienes prisa, <a href=\"" + urlWa + "\" target=\"_blank\" rel=\"noopener\">escríbenos por WhatsApp</a>.");
          medir("generate_lead", { paquete: datos.SERVICIO, tipo_evento: datos.EVENTO || "Sin indicar" });
        })
        .catch(function () {
          mostrar("error", "No se ha podido enviar. <a href=\"" + urlWa + "\" target=\"_blank\" rel=\"noopener\">Envíalo por WhatsApp</a> o llámanos al <a href=\"tel:+34651306185\">651 306 185</a>.");
        })
        .then(function () {
          form.removeAttribute("aria-busy");
          // Tras un envío correcto el botón queda bloqueado para siempre (hasta recargar la página): nunca sale una segunda fila
          if (enviado) return;
          enviando = false;
          boton.disabled = false;
          boton.textContent = textoBoton;
        });
    });
  });
})();
