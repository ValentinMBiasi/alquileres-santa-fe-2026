/*
 * El 95% paga. Mirá a costa de qué.
 * Relato con scroll: un edificio de 100 ventanas que cambia de estado en cada paso.
 * Todas las cifras salen de window.DATOS (datos.js). Script clásico, sin dependencias.
 */
(function () {
  "use strict";

  var D = window.DATOS;
  var raiz = document.documentElement;
  if (!D) { return; }

  raiz.classList.remove("no-js");
  raiz.classList.add("js");

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- Lectura y formato de datos ---------- */

  function leer(ruta) {
    var partes = ruta.split(".");
    var o = D;
    for (var i = 0; i < partes.length; i++) {
      if (o === undefined || o === null) { return undefined; }
      o = o[partes[i]];
    }
    return o;
  }

  function fmt(v, f) {
    if (v === undefined || v === null) { return ""; }
    if (f === "pct") { return Number(v).toFixed(1).replace(".", ",") + "%"; }
    if (f === "pct0") { return String(Math.round(Number(v))) + "%"; }
    if (f === "num") { return String(v).replace(".", ","); }
    return String(v);
  }

  /* Cada [data-d] trae su cifra escrita en el HTML (para leer sin JS); acá se pisa con la de DATOS. */
  $$("[data-d]").forEach(function (el) {
    var v = leer(el.getAttribute("data-d"));
    if (v === undefined) { return; }
    el.textContent = fmt(v, el.getAttribute("data-f") || "txt");
  });

  /* [data-w] alimenta el ancho de barras con --v */
  $$("[data-w]").forEach(function (el) {
    var v = leer(el.getAttribute("data-w"));
    if (typeof v === "number") { el.style.setProperty("--v", String(v)); }
  });

  var ranking = $("#ranking");
  if (ranking) {
    var maxRecorte = D.pago.recortes.items.reduce(function (m, it) { return Math.max(m, it.v); }, 0);
    ranking.style.setProperty("--max", String(maxRecorte));
  }

  /* ---------- El edificio ---------- */

  var escena = $("#escena");
  var edificio = $("#edificio");
  var clave = $("#clave");
  var pasos = $$(".paso");
  if (!escena || !edificio || !clave || !pasos.length) { return; }

  var NS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs, padre) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) { el.setAttribute(k, attrs[k]); }
    }
    if (padre) { padre.appendChild(el); }
    return el;
  }

  var COLS = 10, FILAS = 10;
  var VW = 20, VH = 28, PASO_X = 28, PASO_Y = 38, X0 = 14, Y0 = 48;

  /* Dibuja el edificio dentro de un contenedor y devuelve sus 100 ventanas, de arriba a abajo */
  function construirEdificio(contenedor) {
    var lista = [];
    var svg = svgEl("svg", { viewBox: "0 0 300 474", "aria-hidden": "true", focusable: "false" });
    /* azotea: tanque y antena */
    svgEl("rect", { "class": "ed-fachada", x: 206, y: 8, width: 44, height: 22 }, svg);
    svgEl("rect", { "class": "ed-fachada", x: 212, y: 4, width: 32, height: 5 }, svg);
    svgEl("rect", { "class": "ed-fachada", x: 60, y: 0, width: 3, height: 30 }, svg);
    svgEl("rect", { "class": "ed-fachada", x: 40, y: 18, width: 30, height: 12 }, svg);
    /* fachada */
    svgEl("rect", { "class": "ed-fachada", x: 0, y: 30, width: 300, height: 440 }, svg);
    svgEl("rect", { "class": "ed-detalle", x: 0, y: 30, width: 300, height: 5 }, svg);
    /* planta baja */
    svgEl("rect", { "class": "ed-detalle", x: 0, y: 427, width: 300, height: 3 }, svg);
    svgEl("rect", { "class": "ed-detalle", x: 136, y: 438, width: 28, height: 32 }, svg);
    svgEl("rect", { "class": "ed-detalle", x: 14, y: 440, width: 104, height: 20 }, svg);
    svgEl("rect", { "class": "ed-detalle", x: 182, y: 440, width: 104, height: 20 }, svg);
    svgEl("rect", { "class": "ed-suelo", x: 0, y: 470, width: 300, height: 4 }, svg);

    for (var f = 0; f < FILAS; f++) {
      for (var c = 0; c < COLS; c++) {
        var i = f * COLS + c;
        var g = svgEl("g", {
          "class": "v t-apag",
          transform: "translate(" + (X0 + c * PASO_X) + " " + (Y0 + f * PASO_Y) + ")"
        }, svg);
        g.style.setProperty("--i", String(i));
        g.style.setProperty("--n", "0");
        svgEl("path", { "class": "v__techo", d: "M-2 -1 L10 -8 L22 -1 Z" }, g);
        svgEl("rect", { "class": "v__vidrio", width: VW, height: VH, rx: 1 }, g);
        svgEl("rect", { "class": "v__alq", width: VW, height: VH, rx: 1 }, g);
        lista.push(g);
      }
    }
    contenedor.appendChild(svg);
    return lista;
  }

  var ventanas = construirEdificio(edificio);

  /* ---------- Estados ---------- */

  var P = D.pago;
  var C = D.contrato;

  /* Ventanas salteadas: las que deben (2020, 2023, 2026 comparten posiciones) y las que quedaron vacías */
  var POS_DEUDA = [23, 67, 41, 85, 8, 52, 30, 96, 14, 79, 59, 3];
  var POS_CAIDA = [36, 72, 15, 90, 58];

  /* Altura ilustrativa del rojo por tramo de pago.proporcionIngresos (índice del tramo -> nivel) */
  var NIVEL = [0, 0.2, 0.4, 0.5, 0.625, 0.875];
  var TRAMO_CORTO = ["No se hace cargo del pago", "Menos de 1/3", "Entre 1/3 y 1/2", "La mitad", "Entre 1/2 y 3/4", "Más de 3/4"];
  var ORDEN_TRAMOS = [5, 4, 3, 2, 1, 0];

  function resto() {
    var s = 0;
    for (var i = 0; i < arguments.length; i++) { s += arguments[i]; }
    return 100 - s;
  }

  function gruposSueldo(atenuarBajos) {
    return ORDEN_TRAMOS.map(function (i) {
      return {
        t: i === 0 ? "apag" : "sueldo",
        v: P.proporcionIngresos[i].v,
        n: NIVEL[i],
        tenue: !!atenuarBajos && i < 2
      };
    });
  }
  function claveSueldo(atenuarBajos) {
    return ORDEN_TRAMOS.map(function (i, pos) {
      return {
        g: pos,
        t: i === 0 ? "apag" : "sueldo",
        n: NIVEL[i],
        d: "pago.proporcionIngresos." + i + ".v",
        f: "pct",
        txt: TRAMO_CORTO[i],
        tenue: !!atenuarBajos && i < 2
      };
    });
  }
  function estadoDeuda(idx, verbo) {
    var s = P.serieAlDia[idx];
    return {
      titulo: "Pago del alquiler en " + s.anio + (s.nota ? " (" + s.nota + ")" : ""),
      grupos: [
        { t: "rojo", v: s.debe, pos: POS_DEUDA },
        { t: "luz", v: s.alDia }
      ],
      clave: [
        { g: 1, t: "luz", d: "pago.serieAlDia." + idx + ".alDia", f: "pct0", txt: verbo[0] },
        { g: 0, t: "rojo", d: "pago.serieAlDia." + idx + ".debe", f: "pct0", txt: verbo[1] }
      ]
    };
  }

  var ESTADOS = {
    aldia: {
      titulo: "Último pago del alquiler",
      grupos: [
        { t: "rojo", v: P.ultimoPago[1].v + P.ultimoPago[2].v, pos: POS_DEUDA },
        { t: "luz", v: P.ultimoPago[0].v }
      ],
      clave: [
        { g: 1, t: "luz", d: "pago.ultimoPago.0.v", f: "pct", txt: "Está al día" },
        { g: 0, t: "rojo", d: "pago.ultimoPago.1.v", f: "pct", txt: "Debe hasta dos meses" },
        { g: 0, t: "rojo", d: "pago.ultimoPago.2.v", f: "pct", txt: "Debe más de dos meses" }
      ]
    },
    mitad: {
      titulo: "Parte del ingreso que se va en el alquiler",
      grupos: [
        { t: "sueldo", v: P.mitadOMas.v, n: 1 },
        { t: "sueldo", v: resto(P.mitadOMas.v), n: 0 }
      ],
      clave: [
        { g: 0, t: "rojo", d: "pago.mitadOMas.v", f: "pct", txt: "La mitad o más" },
        { g: 1, t: "luz", txt: "Menos de la mitad, o no se hace cargo del pago" }
      ],
      nota: "Elaboración propia sobre el reporte."
    },
    tramos: {
      titulo: "Parte del ingreso que se va en el alquiler",
      grupos: gruposSueldo(false),
      clave: claveSueldo(false),
      nota: "Rojo: alquiler. Celeste: lo que queda. Altura ilustrativa por tramo.",
      notaCorta: "Altura del rojo: ilustrativa."
    },
    tercio: {
      titulo: "Más de un tercio del ingreso: " + fmt(P.masDeUnTercio.v, "pct"),
      grupos: gruposSueldo(true),
      clave: claveSueldo(true),
      nota: "Elaboración propia sobre el reporte: suma de los cuatro tramos de arriba.",
      notaCorta: "Elaboración propia sobre el reporte."
    },
    dificil: {
      titulo: "Pagar el alquiler hoy, comparado con febrero de 2025",
      grupos: [
        { t: "rojo", v: P.vsFeb2025[0].v },
        { t: "apag", v: P.vsFeb2025[1].v },
        { t: "luz", v: P.vsFeb2025[2].v }
      ],
      clave: [
        { g: 0, t: "rojo", d: "pago.vsFeb2025.0.v", f: "pct", txt: "Más difícil" },
        { g: 1, t: "apag", d: "pago.vsFeb2025.1.v", f: "pct", txt: "Igual" },
        { g: 2, t: "luz", d: "pago.vsFeb2025.2.v", f: "pct", txt: "Más fácil" }
      ]
    },
    recorte: {
      titulo: "¿Recortó otros gastos para pagar el alquiler?",
      grupos: [
        { t: "rojo", v: P.recorto[0].v },
        { t: "luz", v: P.recorto[1].v }
      ],
      clave: [
        { g: 0, t: "rojo", d: "pago.recorto.0.v", f: "pct", txt: "Sí, recortó" },
        { g: 1, t: "luz", d: "pago.recorto.1.v", f: "pct", txt: "No recortó" }
      ]
    },
    d2020: estadoDeuda(0, ["Estaba al día", "Debía el alquiler"]),
    d2023: estadoDeuda(1, ["Estaba al día", "Debía el alquiler"]),
    d2026: estadoDeuda(2, ["Está al día", "Debe el alquiler"]),
    caida: {
      titulo: "Situación respecto del año anterior",
      grupos: [
        { t: "vacia", v: C.dejaronDeAlquilar.totalPct, pos: POS_CAIDA },
        { t: "luz", v: resto(C.dejaronDeAlquilar.totalPct) }
      ],
      clave: [
        { g: 0, t: "vacia", d: "contrato.dejaronDeAlquilar.totalPct", f: "pct", txt: "Dejó de alquilar (unas " + C.dejaronDeAlquilar.casosAprox + " personas)" },
        { g: 1, t: "luz", txt: "Otras situaciones: sigue, renovó, cambió de vivienda o empezó a alquilar" }
      ],
      nota: "Base muy chica: señal, no titular."
    },
    plazo: {
      titulo: "Plazo del contrato",
      grupos: [
        { t: "rojo", v: C.plazo[3].v },
        { t: "luz", v: C.plazo[5].v },
        { t: "apag", v: resto(C.plazo[3].v, C.plazo[5].v) }
      ],
      clave: [
        { g: 0, t: "rojo", d: "contrato.plazo.3.v", f: "pct", txt: "2 años" },
        { g: 1, t: "luz", d: "contrato.plazo.5.v", f: "pct", txt: "3 años, el plazo más frecuente en 2023" },
        { g: 2, t: "apag", txt: "Otros plazos" }
      ]
    },
    actualiza: {
      titulo: "Cada cuánto se actualiza el precio",
      grupos: [
        { t: "rojo", v: C.actualizaCada4MesesOMenos.v },
        { t: "luz", v: resto(C.actualizaCada4MesesOMenos.v) }
      ],
      clave: [
        { g: 0, t: "rojo", d: "contrato.actualizaCada4MesesOMenos.v", f: "pct", txt: "Cada cuatro meses o menos" },
        { g: 1, t: "luz", txt: "Con menos frecuencia, sin fecha fija o Ns/Nc" }
      ],
      nota: "Elaboración propia sobre el reporte."
    },
    garantias: {
      titulo: "Principal problema al alquilar",
      grupos: [
        { t: "rojo", v: D.problemas.principal[0].v },
        { t: "luz", v: D.problemas.principal[1].v },
        { t: "apag", v: resto(D.problemas.principal[0].v, D.problemas.principal[1].v) }
      ],
      clave: [
        { g: 0, t: "rojo", d: "problemas.principal.0.v", f: "pct", txt: "Garantías requeridas" },
        { g: 1, t: "luz", d: "problemas.principal.1.v", f: "pct", txt: "Precios" },
        { g: 2, t: "apag", txt: "Otras respuestas" }
      ]
    },
    futuro: {
      titulo: "Dónde espera vivir en cinco años",
      grupos: [
        { t: "casa", v: D.futuro.expectativa5Anios[1].v },
        { t: "luz", v: D.futuro.expectativa5Anios[0].v },
        { t: "apag", v: resto(D.futuro.expectativa5Anios[1].v, D.futuro.expectativa5Anios[0].v) }
      ],
      clave: [
        { g: 0, t: "casa", d: "futuro.expectativa5Anios.1.v", f: "pct", txt: "En una vivienda propia" },
        { g: 1, t: "luz", d: "futuro.expectativa5Anios.0.v", f: "pct", txt: "Seguir alquilando" },
        { g: 2, t: "apag", txt: "Otras respuestas" }
      ]
    }
  };

  /* Reparte 100 ventanas entre los grupos (método del resto mayor) */
  function repartir(vals) {
    var total = vals.reduce(function (a, b) { return a + b; }, 0);
    var exactos = vals.map(function (v) { return Math.round(v * 100 / total * 1e6) / 1e6; });
    var enteros = exactos.map(Math.floor);
    var faltan = 100 - enteros.reduce(function (a, b) { return a + b; }, 0);
    var orden = exactos
      .map(function (e, i) { return { i: i, r: Math.round((e - Math.floor(e)) * 1e6) / 1e6 }; })
      .sort(function (a, b) { return b.r - a.r || a.i - b.i; });
    for (var k = 0; k < faltan && k < orden.length; k++) { enteros[orden[k].i] += 1; }
    return enteros;
  }

  var cache = {};
  function armar(nombre) {
    if (cache[nombre]) { return cache[nombre]; }
    var e = ESTADOS[nombre];
    var n = repartir(e.grupos.map(function (g) { return g.v; }));
    var celdas = new Array(COLS * FILAS);

    function celda(g, gi) { return { t: g.t, g: gi, n: g.n || 0, tenue: !!g.tenue }; }

    e.grupos.forEach(function (g, gi) {
      if (!g.pos) { return; }
      for (var k = 0; k < n[gi] && k < g.pos.length; k++) { celdas[g.pos[k]] = celda(g, gi); }
    });
    var i = 0;
    e.grupos.forEach(function (g, gi) {
      if (g.pos) { return; }
      var faltan = n[gi];
      while (faltan > 0 && i < celdas.length) {
        if (!celdas[i]) { celdas[i] = celda(g, gi); faltan--; }
        i++;
      }
    });
    for (var j = 0; j < celdas.length; j++) {
      if (!celdas[j]) { celdas[j] = { t: "apag", g: -1, n: 0, tenue: false }; }
    }
    cache[nombre] = { celdas: celdas, n: n };
    return cache[nombre];
  }

  function el(tag, cls, txt) {
    var x = document.createElement(tag);
    if (cls) { x.className = cls; }
    if (txt !== undefined) { x.textContent = txt; }
    return x;
  }

  var estadoActual = null;
  function pintar(nombre) {
    if (!ESTADOS[nombre] || nombre === estadoActual) { return; }
    estadoActual = nombre;
    var e = ESTADOS[nombre];
    var a = armar(nombre);

    ventanas.forEach(function (v, i) {
      var c = a.celdas[i];
      v.setAttribute("class", "v t-" + c.t + (c.tenue ? " es-tenue" : ""));
      v.setAttribute("data-g", String(c.g));
      v.style.setProperty("--n", String(c.n));
    });
    edificio.removeAttribute("data-hl");
    clave.removeAttribute("data-hl");

    /* clave */
    while (clave.firstChild) { clave.removeChild(clave.firstChild); }
    clave.appendChild(el("p", "clave__tit", e.titulo));
    var ul = el("ul", "clave__lista");
    var frases = [];
    e.clave.forEach(function (fila) {
      var li = el("li", "clave__fila" + (fila.tenue ? " es-tenue" : ""));
      li.setAttribute("data-g", String(fila.g));
      var mues = el("span", "mues mues--" + fila.t);
      if (fila.t === "sueldo") { mues.style.setProperty("--n", String(fila.n)); }
      mues.setAttribute("aria-hidden", "true");
      li.appendChild(mues);
      var cuerpo = el("span");
      var valor = fila.d ? fmt(leer(fila.d), fila.f) : "";
      if (valor) {
        cuerpo.appendChild(el("b", "", valor));
        cuerpo.appendChild(document.createTextNode(" "));
      }
      cuerpo.appendChild(document.createTextNode(fila.txt));
      li.appendChild(cuerpo);
      ul.appendChild(li);
      frases.push((valor ? valor + " " : "") + fila.txt);
    });
    clave.appendChild(ul);
    if (e.nota) {
      clave.appendChild(el("p", "clave__nota" + (e.notaCorta ? " clave__nota--larga" : ""), e.nota));
      if (e.notaCorta) { clave.appendChild(el("p", "clave__nota clave__nota--corta", e.notaCorta)); }
    }
    clave.appendChild(el("p", "clave__pie", "1 ventana = 1 de cada 100 respuestas. Los porcentajes se redondean para dibujar."));

    edificio.setAttribute("aria-label",
      "Edificio de 100 ventanas; cada ventana es 1 de cada 100 respuestas. " + e.titulo + ". " + frases.join("; ") + ".");
    ajustarClave();
  }

  /* Si la clave no entra en el alto de la escena (pantallas bajas), la compacta por niveles.
     Los niveles están definidos en styles.css, en .escena__cuerpo[data-c]. */
  var cuerpo = $(".escena__cuerpo");
  var NIVEL_MAX = 4;
  function ajustarClave() {
    if (!cuerpo) { return; }
    cuerpo.removeAttribute("data-c");
    var cs = window.getComputedStyle(cuerpo);
    var libre = cuerpo.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var nivel = 0;
    while (clave.offsetHeight > libre + 1 && nivel < NIVEL_MAX) {
      nivel++;
      cuerpo.setAttribute("data-c", String(nivel));
    }
  }

  /* Portada (pantallas anchas): el mismo edificio, quieto, con el pago de 2026 */
  var portadaEd = $("#portada-ed");
  if (portadaEd) {
    var foto = armar("d2026");
    construirEdificio(portadaEd).forEach(function (v, i) {
      v.setAttribute("class", "v t-" + foto.celdas[i].t);
    });
    portadaEd.setAttribute("aria-label",
      "Edificio de 100 ventanas: " + foto.n[1] + " con la luz prendida, al día con el alquiler, y " + foto.n[0] + " en rojo, que deben.");
  }

  /* Resaltado con el mouse (mejora opcional: la misma información está en la clave y en el texto) */
  function resaltar(g) {
    if (g === null || g === undefined || g === "-1") {
      edificio.removeAttribute("data-hl");
      clave.removeAttribute("data-hl");
      return;
    }
    edificio.setAttribute("data-hl", g);
    clave.setAttribute("data-hl", g);
  }
  function grupoDe(nodo, tope, selector) {
    while (nodo && nodo !== tope) {
      if (nodo.getAttribute && nodo.hasAttribute("data-g") && nodo.matches(selector)) { return nodo.getAttribute("data-g"); }
      nodo = nodo.parentNode;
    }
    return null;
  }
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    edificio.addEventListener("mouseover", function (ev) { resaltar(grupoDe(ev.target, edificio, ".v")); });
    edificio.addEventListener("mouseleave", function () { resaltar(null); });
    clave.addEventListener("mouseover", function (ev) { resaltar(grupoDe(ev.target, clave, ".clave__fila")); });
    clave.addEventListener("mouseleave", function () { resaltar(null); });
  }

  /* ---------- Scroll: qué paso está activo ---------- */

  var rotulo = $("#escena-rotulo");
  var cuenta = $("#escena-cuenta");
  var barra = $(".escena__barra");
  var btnAnt = $("#btn-ant");
  var btnSig = $("#btn-sig");
  var cierre = $("#cierre");
  var TOTAL_CAP = "08";
  var activo = -1;

  /* Alto que tapa la escena cuando va arriba (celular). En dos columnas no tapa nada. */
  function zonaTop() {
    var r = escena.getBoundingClientRect();
    return r.width < window.innerWidth * 0.9 ? 0 : r.height;
  }

  function activar(idx) {
    if (idx === activo) { return; }
    activo = idx;
    pasos.forEach(function (p, i) { p.classList.toggle("es-activo", i === idx); });
    var p = pasos[idx];
    pintar(p.getAttribute("data-estado"));
    var cap = p.getAttribute("data-cap") || "";
    if (rotulo) { rotulo.textContent = "/ " + cap + " / " + (p.getAttribute("data-tit") || ""); }
    if (cuenta) { cuenta.textContent = cap + " / " + TOTAL_CAP; }
    if (barra) { barra.style.setProperty("--prog", String((idx + 1) / pasos.length)); }
    if (btnAnt) {
      /* Si el botón tenía el foco y se desactiva, el foco pasa al otro para no perderse */
      var teniaFoco = document.activeElement === btnAnt;
      btnAnt.disabled = idx === 0;
      if (teniaFoco && btnAnt.disabled && btnSig) { btnSig.focus(); }
    }
  }

  function medir() {
    var zt = zonaTop();
    var linea = zt + (window.innerHeight - zt) * 0.5;
    var idx = 0;
    for (var i = 0; i < pasos.length; i++) {
      if (pasos[i].getBoundingClientRect().top <= linea) { idx = i; } else { break; }
    }
    activar(idx);
  }

  var enCola = false;
  function pedirMedida() {
    if (enCola) { return; }
    enCola = true;
    window.requestAnimationFrame(function () { enCola = false; medir(); });
  }

  function sinMovimiento() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function irA(nodo, descuento) {
    var y = window.pageYOffset + nodo.getBoundingClientRect().top - descuento + 1;
    try {
      window.scrollTo({ top: y, behavior: sinMovimiento() ? "auto" : "smooth" });
    } catch (err) {
      window.scrollTo(0, y);
    }
  }

  /* ¿El paso activo ya llegó a la zona de lectura? Viniendo de la portada, el primero todavía no. */
  function pasoEnLugar() {
    var zt = zonaTop();
    return pasos[activo].getBoundingClientRect().top <= zt + (window.innerHeight - zt) * 0.5;
  }

  if (btnAnt) {
    btnAnt.addEventListener("click", function () {
      if (activo > 0) { irA(pasos[activo - 1], zonaTop()); }
    });
  }
  if (btnSig) {
    btnSig.addEventListener("click", function () {
      if (!pasoEnLugar()) { irA(pasos[activo], zonaTop()); }
      else if (activo < pasos.length - 1) { irA(pasos[activo + 1], zonaTop()); }
      else if (cierre) { irA(cierre, 0); }
    });
  }

  var ajusteEnCola = false;
  function pedirAjuste() {
    pedirMedida();
    if (ajusteEnCola) { return; }
    ajusteEnCola = true;
    window.requestAnimationFrame(function () { ajusteEnCola = false; ajustarClave(); });
  }

  window.addEventListener("scroll", pedirMedida, { passive: true });
  window.addEventListener("resize", pedirAjuste);
  window.addEventListener("load", pedirAjuste);
  /* Con las tipografías cargadas cambia el ancho del texto: se vuelve a medir la clave */
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(pedirAjuste);
  }
  medir();
})();
