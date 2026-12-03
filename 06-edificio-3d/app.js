/*
 * 100 ventanas. Versión 3D del relato de 01-relato: un edificio de 100 ventanas
 * (1 ventana = 1 de cada 100 respuestas) que cambia de estado con el scroll.
 * Todas las cifras salen de window.DATOS (datos.js). Script clásico.
 * Única dependencia: three.js r128 (global THREE). Si no está o no hay WebGL,
 * queda una grilla 2D de 100 ventanas con los mismos estados.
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
  function limitar(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function suave(t) { return t * t * (3 - 2 * t); }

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

  /* Cada [data-d] trae su cifra escrita en el HTML (para leer sin JS); acá se pisa con la de DATOS.
     Si lo escrito a mano no coincide con datos.js queda anotado en window.__desajustes (control). */
  var desajustes = [];
  window.__desajustes = desajustes;
  function pisar(el, texto, origen) {
    if (el.textContent !== texto) { desajustes.push(origen + ": '" + el.textContent + "' -> '" + texto + "'"); }
    el.textContent = texto;
  }
  $$("[data-d]").forEach(function (el) {
    var ruta = el.getAttribute("data-d");
    var v = leer(ruta);
    if (v === undefined) { desajustes.push(ruta + ": no existe en datos.js"); return; }
    pisar(el, fmt(v, el.getAttribute("data-f") || "txt"), ruta);
  });
  $$("[data-w]").forEach(function (el) {
    var v = leer(el.getAttribute("data-w"));
    if (typeof v === "number") { el.style.setProperty("--v", String(v)); }
  });
  var ranking = $("#ranking");
  if (ranking) {
    var maxRecorte = D.pago.recortes.items.reduce(function (m, it) { return Math.max(m, it.v); }, 0);
    ranking.style.setProperty("--max", String(maxRecorte));
  }

  /* ---------- Estados del edificio (mismo criterio que 01-relato) ---------- */

  var COLS = 10, FILAS = 10, N = COLS * FILAS;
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
      return { t: i === 0 ? "apag" : "sueldo", v: P.proporcionIngresos[i].v, n: NIVEL[i], tenue: !!atenuarBajos && i < 2 };
    });
  }
  function claveSueldo(atenuarBajos) {
    return ORDEN_TRAMOS.map(function (i, pos) {
      return {
        g: pos, t: i === 0 ? "apag" : "sueldo", n: NIVEL[i],
        d: "pago.proporcionIngresos." + i + ".v", f: "pct", txt: TRAMO_CORTO[i],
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
    intro: {
      titulo: "100 ventanas, 100 respuestas",
      grupos: [ { t: "luz", v: 100 } ],
      clave: [ { g: 0, t: "luz", txt: "Cada ventana es 1 de cada 100 personas que respondieron" } ]
    },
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
      nota: "Rojo: alquiler. Celeste: lo que queda. Altura ilustrativa por tramo."
    },
    tercio: {
      titulo: "Más de un tercio del ingreso: " + fmt(P.masDeUnTercio.v, "pct"),
      grupos: gruposSueldo(true),
      clave: claveSueldo(true),
      nota: "Elaboración propia sobre el reporte: suma de los cuatro primeros tramos."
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

  /* Cámara por estado: azimut y elevación en grados; zoom < 1 acerca, > 1 aleja. */
  var POSES = {
    intro:     { az: -32, el: 15, zoom: 1.12 },
    aldia:     { az: -14, el: 8,  zoom: 1.0 },
    mitad:     { az: 0,   el: 4,  zoom: 0.96 },
    tramos:    { az: 12,  el: 6,  zoom: 0.93 },
    tercio:    { az: 21,  el: 10, zoom: 0.99 },
    dificil:   { az: 6,   el: 3,  zoom: 0.95 },
    recorte:   { az: -17, el: 10, zoom: 1.0 },
    d2020:     { az: -27, el: 14, zoom: 1.03 },
    d2023:     { az: -12, el: 9,  zoom: 1.0 },
    d2026:     { az: 4,   el: 6,  zoom: 0.95 },
    caida:     { az: 19,  el: 12, zoom: 0.97 },
    plazo:     { az: 27,  el: 8,  zoom: 1.01 },
    actualiza: { az: 10,  el: 5,  zoom: 0.96 },
    garantias: { az: -10, el: 4,  zoom: 0.97 },
    futuro:    { az: -25, el: 17, zoom: 1.08 }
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
    var celdas = new Array(N);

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

  /* Contadores "54 de 100": salen del mismo reparto que pinta las ventanas. data-n="estado:grupo+grupo" */
  $$("[data-n]").forEach(function (el) {
    var partes = el.getAttribute("data-n").split(":");
    if (!ESTADOS[partes[0]]) { return; }
    var n = armar(partes[0]).n;
    var suma = 0;
    partes[1].split("+").forEach(function (g) { suma += n[Number(g)] || 0; });
    pisar(el, String(suma), "data-n " + el.getAttribute("data-n"));
  });

  /* ---------- DOM ---------- */

  var escena = $("#escena");
  var lienzo = $("#lienzo");
  var marco = $("#marco");
  var grilla = $("#grilla");
  var clave = $("#clave");
  var barra = $("#barra");
  var rotulo = $("#escena-rotulo");
  var cuenta = $("#escena-cuenta");
  var btnAnt = $("#btn-ant");
  var btnSig = $("#btn-sig");
  var cierre = $("#cierre");
  var bloques = $$("[data-estado]").filter(function (b) { return !!ESTADOS[b.getAttribute("data-estado")]; });
  if (!escena || !lienzo || !marco || !grilla || !clave || bloques.length < 2) { return; }
  var estadoDe = bloques.map(function (b) { return b.getAttribute("data-estado"); });
  var TOTAL = bloques.length - 1; /* el primero es la portada */

  function mq(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
  var mqAncho = mq("(min-width: 900px)");
  var mqReducido = mq("(prefers-reduced-motion: reduce)");
  var forzarQuieto = /[?&]quieto=1/.test(window.location.search); /* para probar el modo sin movimiento */
  function reducido() { return forzarQuieto || !!mqReducido.matches; }

  function el(tag, cls, txt) {
    var x = document.createElement(tag);
    if (cls) { x.className = cls; }
    if (txt !== undefined) { x.textContent = txt; }
    return x;
  }
  function dos(n) { return (n < 10 ? "0" : "") + n; }

  /* ---------- Respaldo 2D: grilla de 100 ventanas ---------- */

  var celdas2d = [];
  (function () {
    for (var i = 0; i < N; i++) {
      var s = el("span", "g t-luz");
      grilla.appendChild(s);
      celdas2d.push(s);
    }
  })();
  function pintar2D(nombre) {
    var a = armar(nombre);
    for (var i = 0; i < N; i++) {
      var c = a.celdas[i];
      celdas2d[i].className = "g t-" + c.t + (c.tenue ? " es-tenue" : "");
      celdas2d[i].style.setProperty("--n", String(c.t === "sueldo" ? c.n : 0));
    }
  }

  /* ---------- Clave (leyenda) y rótulos de la escena ---------- */

  var mostrado = -1;
  function mostrar(idx) {
    if (idx === mostrado) { return; }
    mostrado = idx;
    var nombre = estadoDe[idx];
    var e = ESTADOS[nombre];

    bloques.forEach(function (b, i) { b.classList.toggle("es-activo", i === idx); });
    pintar2D(nombre);

    while (clave.firstChild) { clave.removeChild(clave.firstChild); }
    clave.appendChild(el("p", "clave__tit", e.titulo));
    var ul = el("ul", "clave__lista");
    var frases = [];
    e.clave.forEach(function (fila) {
      var li = el("li", "clave__fila" + (fila.tenue ? " es-tenue" : ""));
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
    if (e.nota) { clave.appendChild(el("p", "clave__nota", e.nota)); }
    clave.appendChild(el("p", "clave__pie", "1 ventana = 1 de cada 100 respuestas. Los porcentajes se redondean para dibujar."));

    var etiqueta = "Edificio de 100 ventanas; cada ventana es 1 de cada 100 respuestas. " + e.titulo + ". " + frases.join("; ") + ".";
    lienzo.setAttribute("aria-label", etiqueta);
    grilla.setAttribute("aria-label", etiqueta);

    var rot = $(".rotulo", bloques[idx]);
    if (rotulo) { rotulo.textContent = idx === 0 ? "/ 100 ventanas /" : (rot ? rot.textContent : ""); }
    if (cuenta) { cuenta.textContent = dos(idx) + " / " + dos(TOTAL); }
    if (barra) { barra.style.setProperty("--prog", String(idx / TOTAL)); }
    if (btnAnt) { btnAnt.disabled = idx === 0; }
  }

  /* ---------- Objetivo visual: qué color y qué altura de rojo le toca a cada ventana ---------- */

  function rgb(hex) { return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }
  function mezcla(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  var HEX = {
    luz: 0xb3e0e3, rojo: 0xd8232a, apag: 0x2a5f67, casa: 0x2fa3ad, hueco: 0x020d10,
    fachada: 0x114650, cornisa: 0x1d5d68, marco: 0x0a2f36, marcoVacia: 0x8cc5ca,
    vecino: 0x0a2c33, suelo: 0x041c21, vereda: 0x0b333a, niebla: 0x06303a, detalle: 0x062126
  };
  var C_LUZ = rgb(HEX.luz), C_ROJO = rgb(HEX.rojo), C_APAG = rgb(HEX.apag), C_CASA = rgb(HEX.casa);
  var C_HUECO = rgb(HEX.hueco), C_FACHADA = rgb(HEX.fachada), C_MARCO = rgb(HEX.marco), C_MARCO_VACIA = rgb(HEX.marcoVacia);

  /* Por ventana: vidrio rgb (0-2), nivel de rojo (3), rojo rgb (4-6), marco rgb (7-9), techito (10) */
  var S = 11;
  function visual(c) {
    var vidrio = C_APAG, n = 0, rojo = C_ROJO, mar = C_MARCO, techo = 0;
    if (c.t === "luz") { vidrio = C_LUZ; }
    else if (c.t === "rojo") { vidrio = C_ROJO; n = 1; }
    else if (c.t === "sueldo") { vidrio = C_LUZ; n = c.n; }
    else if (c.t === "vacia") { vidrio = C_HUECO; mar = C_MARCO_VACIA; }
    else if (c.t === "casa") { vidrio = C_CASA; techo = 1; }
    if (c.tenue) { vidrio = mezcla(vidrio, C_FACHADA, 0.74); rojo = mezcla(rojo, C_FACHADA, 0.74); }
    return vidrio.concat([n], rojo, mar, [techo]);
  }
  var VIS = {};
  Object.keys(ESTADOS).forEach(function (nombre) {
    var a = armar(nombre);
    var arr = new Float32Array(N * S);
    for (var i = 0; i < N; i++) { arr.set(visual(a.celdas[i]), i * S); }
    VIS[nombre] = arr;
  });

  /* Orden de la ola: de arriba hacia abajo, apenas en diagonal */
  var OLA = new Float32Array(N);
  (function () {
    for (var i = 0; i < N; i++) {
      var f = Math.floor(i / COLS), c = i % COLS;
      OLA[i] = (f + c * 0.35) / ((FILAS - 1) + (COLS - 1) * 0.35);
    }
  })();

  var objetivo = new Float32Array(N * S);
  var actual = new Float32Array(N * S);
  var camObj = { az: 0, el: 0, zoom: 1 };
  var camAct = { az: 0, el: 0, zoom: 1 };
  var primerCuadro = true;

  function fijarObjetivo(a, b, tV, tC) {
    var va = VIS[estadoDe[a]], vb = VIS[estadoDe[b]];
    for (var i = 0; i < N; i++) {
      var loc = a === b ? 0 : limitar((tV - OLA[i] * 0.6) / 0.4, 0, 1);
      var o = i * S;
      for (var j = 0; j < S; j++) { objetivo[o + j] = va[o + j] + (vb[o + j] - va[o + j]) * loc; }
    }
    var pa = POSES[estadoDe[a]], pb = POSES[estadoDe[b]];
    var e = a === b ? 0 : suave(tC);
    camObj.az = pa.az + (pb.az - pa.az) * e;
    camObj.el = pa.el + (pb.el - pa.el) * e;
    camObj.zoom = pa.zoom + (pb.zoom - pa.zoom) * e;
  }

  /* ---------- Escena 3D ---------- */

  var tres = null; /* { pedir, redimensionar } cuando hay 3D */

  function hayWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (err) { return false; }
  }

  function pasarA2D() {
    tres = null;
    raiz.classList.add("sin-3d");
    grilla.removeAttribute("aria-hidden");
    grilla.setAttribute("role", "img");
  }

  function iniciar3D() {
    var T = window.THREE;
    if (!T || !T.InstancedMesh || !hayWebGL()) { return null; }
    if (/[?&]2d=1/.test(window.location.search)) { return null; } /* para probar el respaldo */

    var renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch (err) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    lienzo.appendChild(renderer.domElement);

    var RAD = Math.PI / 180;
    var FOV = 30;
    var ED = { w: 10.8, h: 15.3, d: 6, pb: 1.8, piso: 1.3, alto: 16.4 };

    var scene = new T.Scene();
    scene.fog = new T.Fog(HEX.niebla, 50, 140);
    var camera = new T.PerspectiveCamera(FOV, 1, 2, 500);

    scene.add(new T.AmbientLight(0x9fc7cc, 0.62));
    var luna = new T.DirectionalLight(0xcdeff2, 0.55);
    luna.position.set(-8, 14, 12);
    scene.add(luna);

    function caja(w, h, d, x, y, z, mat) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    }
    function plano(w, h, x, y, z, mat) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    }

    var mFachada = new T.MeshLambertMaterial({ color: HEX.fachada });
    var mCornisa = new T.MeshLambertMaterial({ color: HEX.cornisa });
    var mVecino = new T.MeshLambertMaterial({ color: HEX.vecino });
    var mDetalle = new T.MeshBasicMaterial({ color: HEX.detalle });

    /* suelo y vereda */
    var suelo = new T.Mesh(new T.PlaneGeometry(700, 700), new T.MeshLambertMaterial({ color: HEX.suelo }));
    suelo.rotation.x = -Math.PI / 2;
    scene.add(suelo);
    caja(17, 0.12, 9.6, 0, 0.06, 0.7, new T.MeshLambertMaterial({ color: HEX.vereda }));

    /* cuerpo, losas y azotea */
    caja(ED.w, ED.h, ED.d, 0, ED.h / 2, 0, mFachada);
    for (var k = 0; k <= FILAS; k++) {
      caja(ED.w + 0.24, 0.09, ED.d + 0.24, 0, ED.pb + k * ED.piso, 0, mCornisa);
    }
    caja(ED.w + 0.3, 0.14, ED.d + 0.3, 0, ED.h, 0, mCornisa);
    caja(1.9, 1.0, 1.5, 2.6, ED.h + 0.5, -0.6, mFachada);
    caja(2.1, 0.12, 1.7, 2.6, ED.h + 1.06, -0.6, mCornisa);
    caja(1.6, 0.7, 1.6, -2.6, ED.h + 0.35, -0.8, mFachada);
    caja(0.07, 1.9, 0.07, -3.7, ED.h + 0.95, 0.4, mCornisa);

    /* planta baja */
    var zF = ED.d / 2;
    plano(1.1, 1.36, 0, 0.8, zF + 0.02, mDetalle);
    plano(3.7, 0.86, -3.1, 0.98, zF + 0.02, mDetalle);
    plano(3.7, 0.86, 3.1, 0.98, zF + 0.02, mDetalle);

    /* vecinos bajos: x, z, ancho, alto, fondo */
    [[-13.5, -3, 7, 5, 8], [-21.5, 3.5, 6, 3, 6], [14, -4, 8, 6.5, 7], [22.5, 2.5, 6, 3.5, 6],
     [-6, -14.5, 9, 8, 6], [7.5, -15.5, 10, 5.5, 6], [-25, -13, 8, 6, 8], [26, -14, 7, 9, 7],
     [-36, -4, 9, 4, 9], [38, -6, 10, 5, 9]].forEach(function (v) {
      caja(v[2], v[3], v[4], v[0], v[3] / 2, v[1], mVecino);
    });

    /* las 100 ventanas: marco, vidrio, rojo (alquiler) y techito (vivienda propia) */
    var VW = 0.64, VH = 0.86;
    var gMarco = new T.PlaneGeometry(0.8, 1.02);
    var gVidrio = new T.PlaneGeometry(VW, VH);
    var gRojo = new T.PlaneGeometry(VW, VH);
    gRojo.translate(0, VH / 2, 0);
    var gTecho = new T.BufferGeometry();
    gTecho.setAttribute("position", new T.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0, 0.36, 0]), 3));

    function matVentana() { return new T.MeshBasicMaterial({ color: 0xffffff, fog: false }); }
    var iMarco = new T.InstancedMesh(gMarco, matVentana(), N);
    var iVidrio = new T.InstancedMesh(gVidrio, matVentana(), N);
    var iRojo = new T.InstancedMesh(gRojo, matVentana(), N);
    var iTecho = new T.InstancedMesh(gTecho, new T.MeshBasicMaterial({ color: HEX.casa, fog: false }), N);
    [iMarco, iVidrio, iRojo, iTecho].forEach(function (m) { m.frustumCulled = false; scene.add(m); });

    var px = new Float32Array(N), py = new Float32Array(N);
    var aux = new T.Object3D();
    var col = new T.Color();
    (function () {
      for (var i = 0; i < N; i++) {
        var f = Math.floor(i / COLS), c = i % COLS;
        px[i] = (c - (COLS - 1) / 2) * 1.0;
        py[i] = ED.pb + (FILAS - 1 - f) * ED.piso + 0.62;
        aux.scale.set(1, 1, 1);
        aux.position.set(px[i], py[i], zF + 0.012);
        aux.updateMatrix();
        iMarco.setMatrixAt(i, aux.matrix);
        aux.position.set(px[i], py[i], zF + 0.024);
        aux.updateMatrix();
        iVidrio.setMatrixAt(i, aux.matrix);
        col.setRGB(1, 1, 1);
        iMarco.setColorAt(i, col);
        iVidrio.setColorAt(i, col);
        iRojo.setColorAt(i, col);
      }
    })();

    function volcar() {
      for (var i = 0; i < N; i++) {
        var o = i * S;
        col.setRGB(actual[o], actual[o + 1], actual[o + 2]);
        iVidrio.setColorAt(i, col);
        col.setRGB(actual[o + 4], actual[o + 5], actual[o + 6]);
        iRojo.setColorAt(i, col);
        col.setRGB(actual[o + 7], actual[o + 8], actual[o + 9]);
        iMarco.setColorAt(i, col);

        var n = actual[o + 3];
        aux.position.set(px[i], py[i] - VH / 2, zF + 0.036);
        aux.scale.set(n > 0.004 ? 1 : 0.0001, Math.max(n, 0.0001), 1);
        aux.updateMatrix();
        iRojo.setMatrixAt(i, aux.matrix);

        var t = actual[o + 10];
        aux.position.set(px[i], py[i] + VH / 2 + 0.1, zF + 0.04);
        aux.scale.set(Math.max(t, 0.0001), Math.max(t, 0.0001), 1);
        aux.updateMatrix();
        iTecho.setMatrixAt(i, aux.matrix);
      }
      iVidrio.instanceColor.needsUpdate = true;
      iRojo.instanceColor.needsUpdate = true;
      iMarco.instanceColor.needsUpdate = true;
      iRojo.instanceMatrix.needsUpdate = true;
      iTecho.instanceMatrix.needsUpdate = true;
    }

    /* encuadre: el edificio completo tiene que entrar en .escena__marco */
    var W = 1, H = 1;
    var mr = { cx: 0.5, cy: 0.5, w: 1, h: 1 };
    function redimensionar() {
      var r = lienzo.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) { return; }
      W = Math.round(r.width);
      H = Math.round(r.height);
      renderer.setSize(W, H, false);
      var m = marco.getBoundingClientRect();
      mr.w = Math.max(40, m.width);
      mr.h = Math.max(40, m.height);
      mr.cx = m.left - r.left + m.width / 2;
      mr.cy = m.top - r.top + m.height / 2;
      pedir();
    }

    function encuadrar(azG, elG, zoom) {
      var ancho = mqAncho.matches;
      if (!ancho) { azG *= 0.75; zoom = Math.max(zoom, 1); }
      var az = azG * RAD, elv = elG * RAD;
      var tan = Math.tan(FOV * RAD / 2);
      var anchoEf = ED.w * Math.cos(az) + ED.d * Math.abs(Math.sin(az));
      var altoEf = ED.alto * Math.cos(elv) + ED.d * Math.abs(Math.sin(elv));
      var d = Math.max(altoEf * H / (2 * tan * mr.h), anchoEf * H / (2 * tan * mr.w)) * 1.1 * zoom;
      var ty = ED.alto / 2;
      camera.position.set(Math.sin(az) * Math.cos(elv) * d, ty + Math.sin(elv) * d, Math.cos(az) * Math.cos(elv) * d);
      camera.lookAt(0, ty, 0);
      camera.setViewOffset(W, H, -(mr.cx - W / 2), -(mr.cy - H / 2), W, H);
      scene.fog.near = d + 10;
      scene.fog.far = d + 95;
    }

    var raf = 0, ultimo = 0, enPantalla = true, perdido = false;
    function cuadro(ts) {
      raf = 0;
      if (perdido) { return; }
      var quieto = reducido();
      var real = ultimo ? (ts - ultimo) / 1000 : 0.016;
      var dt = Math.min(0.1, real);
      ultimo = ts;
      /* sin animar: movimiento reducido, primer cuadro, o al volver de una pausa larga */
      var snap = quieto || primerCuadro || real > 0.4;
      var kc = snap ? 1 : 1 - Math.exp(-dt * 5);
      var kv = snap ? 1 : 1 - Math.exp(-dt * 9);
      primerCuadro = false;

      camAct.az += (camObj.az - camAct.az) * kc;
      camAct.el += (camObj.el - camAct.el) * kc;
      camAct.zoom += (camObj.zoom - camAct.zoom) * kc;
      for (var j = 0; j < actual.length; j++) { actual[j] += (objetivo[j] - actual[j]) * kv; }

      /* vaivén leve y continuo; con movimiento reducido la cámara queda fija en cada paso */
      var vaiven = quieto ? 0 : Math.sin(ts * 0.00035) * 1.6;
      var cabeceo = quieto ? 0 : Math.sin(ts * 0.00027 + 1) * 0.5;
      encuadrar(camAct.az + vaiven, camAct.el + cabeceo, camAct.zoom);
      volcar();
      renderer.render(scene, camera);

      if (!quieto && enPantalla && !document.hidden) { raf = window.requestAnimationFrame(cuadro); }
    }
    function pedir() {
      if (!raf && !perdido && enPantalla && !document.hidden) { raf = window.requestAnimationFrame(cuadro); }
    }

    /* pausa fuera de pantalla o con la pestaña oculta */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        enPantalla = entradas[entradas.length - 1].isIntersecting;
        pedir();
      }, { threshold: 0 }).observe(escena);
    }
    document.addEventListener("visibilitychange", pedir);
    if (mqReducido.addEventListener) { mqReducido.addEventListener("change", function () { medir(); pedir(); }); }

    renderer.domElement.addEventListener("webglcontextlost", function (ev) {
      ev.preventDefault();
      perdido = true;
      pasarA2D();
    });

    if ("ResizeObserver" in window) { new ResizeObserver(redimensionar).observe(escena); }
    window.addEventListener("resize", redimensionar);
    if (mqAncho.addEventListener) { mqAncho.addEventListener("change", redimensionar); }

    var api = { pedir: pedir, redimensionar: redimensionar, renderer: renderer };
    return api;
  }

  try {
    tres = iniciar3D();
  } catch (err) {
    tres = null;
    if (window.console && console.warn) { console.warn("100 ventanas: no se pudo armar la escena 3D, queda el respaldo 2D.", err); }
    var sobra = $("canvas", lienzo);
    if (sobra) { lienzo.removeChild(sobra); }
  }
  if (!tres) { pasarA2D(); }

  /* ---------- Scroll: en qué paso estamos y cuánto falta para el siguiente ---------- */

  /* Alto que tapa la escena cuando va arriba (celular). A pantalla completa no tapa nada. */
  function zonaTop() {
    return mqAncho.matches ? 0 : escena.getBoundingClientRect().height;
  }

  var activo = 0;
  function medir() {
    var vh = window.innerHeight;
    var zt = zonaTop();
    var zona = Math.max(120, vh - zt);
    var linea = zt + zona * 0.6;
    var idx = 0;
    var topSig = null;
    for (var i = 0; i < bloques.length; i++) {
      var top = bloques[i].getBoundingClientRect().top;
      if (i === 0 || top <= linea) { idx = i; topSig = null; } else { topSig = top; break; }
    }
    var tV = 0, tC = 0;
    if (topSig !== null) {
      var falta = topSig - linea;
      tV = 1 - limitar(falta / (zona * 0.32), 0, 1);
      tC = 1 - limitar(falta / (zona * 0.7), 0, 1);
    }
    activo = idx;
    var visto = (tV > 0.5 && idx < bloques.length - 1) ? idx + 1 : idx;
    if (reducido()) { fijarObjetivo(visto, visto, 0, 0); }
    else { fijarObjetivo(idx, Math.min(idx + 1, bloques.length - 1), tV, tC); }
    mostrar(visto);
    if (tres) { tres.pedir(); }
  }

  var enCola = false;
  function pedirMedida() {
    if (enCola) { return; }
    enCola = true;
    window.requestAnimationFrame(function () { enCola = false; medir(); });
  }

  /* ---------- Navegación: botones y flechas del teclado ---------- */

  var destino = 0, tNav = 0;
  function irA(idx) {
    idx = limitar(idx, 0, bloques.length);
    destino = idx;
    tNav = Date.now();
    var y;
    if (idx === 0) {
      y = 0;
    } else if (idx >= bloques.length) {
      if (!cierre) { return; }
      y = window.pageYOffset + cierre.getBoundingClientRect().top;
    } else {
      var zt = zonaTop();
      var desc = zt ? zt + 12 : window.innerHeight * 0.18;
      y = window.pageYOffset + bloques[idx].getBoundingClientRect().top - desc;
    }
    try {
      window.scrollTo({ top: y, behavior: reducido() ? "auto" : "smooth" });
    } catch (err) {
      window.scrollTo(0, y);
    }
  }
  function base() { return (Date.now() - tNav < 900) ? destino : mostrado; }
  function siguiente() { irA(Math.min(base(), bloques.length - 1) + 1); }
  function anterior() { irA(Math.min(base(), bloques.length - 1) - 1); }

  if (btnAnt) { btnAnt.addEventListener("click", anterior); }
  if (btnSig) { btnSig.addEventListener("click", siguiente); }

  document.addEventListener("keydown", function (ev) {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) { return; }
    var t = ev.target;
    if (t && t.tagName && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { return; }
    var r = escena.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= window.innerHeight) { return; } /* solo mientras el edificio está a la vista */
    if (ev.key === "ArrowRight") { ev.preventDefault(); siguiente(); }
    else if (ev.key === "ArrowLeft") { ev.preventDefault(); anterior(); }
  });

  window.addEventListener("scroll", pedirMedida, { passive: true });
  window.addEventListener("resize", pedirMedida);
  window.addEventListener("load", function () { if (tres) { tres.redimensionar(); } pedirMedida(); });

  if (tres) { tres.redimensionar(); }
  medir();
})();
