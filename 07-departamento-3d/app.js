/*
 * El departamento de 2 ambientes
 * 7mo Sondeo de alquileres en la ciudad de Santa Fe (Observatorio Data Encuentro, 2026).
 *
 * Script clásico, sin módulos: funciona con file://. Depende de window.DATOS (datos.js)
 * y, si está, de window.THREE (r128). Sin THREE o sin WebGL monta una planta 2D en SVG.
 * Para forzar la planta 2D: agregar ?plano=1 a la URL. Para forzar el modo sin movimiento: ?quieto=1.
 */
(function () {
  'use strict';

  var D = window.DATOS || null;
  var doc = document;

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function suave(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- Cifras: todo sale de window.DATOS ---------- */

  function dato(ruta) {
    var o = D, partes = ruta.split('.'), i;
    for (i = 0; i < partes.length; i++) {
      if (o == null) return undefined;
      o = o[partes[i]];
    }
    return o;
  }
  function fmt(v, dec) {
    if (typeof v !== 'number') return String(v);
    return v.toFixed(dec == null ? 1 : dec).replace('.', ',');
  }
  function pct(ruta, dec) { return fmt(dato(ruta), dec) + '%'; }

  function enlazarDatos() {
    if (!D) return;
    $$('[data-d]').forEach(function (el) {
      var v = dato(el.getAttribute('data-d'));
      if (typeof v !== 'number') { console.warn('[datos] sin valor numérico:', el.getAttribute('data-d')); return; }
      var dec = el.hasAttribute('data-dec') ? parseInt(el.getAttribute('data-dec'), 10) : 1;
      var t = fmt(v, dec);
      if (el.textContent.trim() !== t) console.warn('[datos] el HTML decía "' + el.textContent + '" y datos.js dice "' + t + '":', el.getAttribute('data-d'));
      el.textContent = t;
    });
    $$('[data-t]').forEach(function (el) {
      var v = dato(el.getAttribute('data-t'));
      if (typeof v !== 'string') { console.warn('[datos] sin texto:', el.getAttribute('data-t')); return; }
      if (el.textContent.trim() !== v) console.warn('[datos] texto distinto en el HTML:', el.getAttribute('data-t'));
      el.textContent = v;
    });
  }

  /* ---------- Modelo compartido por la maqueta 3D y la planta 2D ----------
     Metros. x hacia el este, z hacia el sur, y arriba. */

  var COL = {
    tinta: '#004a52', verde: '#007781', celeste: '#b3e0e3', celesteClaro: '#d9eff0',
    rojo: '#b41c20', rojoVivo: '#d8232a', rojoClaro: '#e58a8c',
    blanco: '#ffffff', piso: '#d3dfdf', pasillo: '#e4ecec', gris: '#c3cece',
    calido: '#ffd98a'
  };

  var X0 = -3.94, X1 = 3.94, Z0 = -2.74, Z1 = 2.74;   // interior del departamento
  var ANCHO = X1 - X0, FONDO = Z1 - Z0;
  var VENTANA = [-3.0, -1.2, 0.9, 1.9];               // x0, x1, y0, y1 sobre el muro norte
  var PUERTA = [-3.2, -2.2];                          // sobre el muro sur
  var LAMPARA = [-3.2, -2.0];
  var CASA = [-2.1, -5.5];
  var ESC_COL = 0.045;                                // metros por punto porcentual

  // x0, x1, z0, z1, alto
  var MUROS = [
    [-4.06, -3.0, -2.86, -2.74, 2.3], [-1.2, 4.06, -2.86, -2.74, 2.3],   // norte (alto), con ventana
    [-4.06, -3.94, -2.74, 2.86, 2.3],                                    // oeste (alto)
    [-3.94, -3.2, 2.74, 2.86, 1.0], [-2.2, 4.06, 2.74, 2.86, 1.0],       // sur (bajo), con puerta
    [3.94, 4.06, -2.74, 2.74, 1.0],                                      // este (bajo)
    [0.74, 0.86, -2.74, -0.2, 1.0], [0.74, 0.86, 0.6, 1.0, 1.0], [0.74, 0.86, 1.8, 2.74, 1.0],
    [0.86, 3.94, 0.64, 0.76, 1.0]                                        // tabique dormitorio / baño
  ];

  // b: x0, x1, y0, y1, z0, z1 · cil: x, z, radio, y0, y1 · g: grupo que se "apaga" en los recortes
  var MUEBLES = [
    // estar
    { b: [-3.9, -3.5, 0, 0.45, -1.0, 0.6], c: 'blanco' },
    { b: [-3.82, -3.7, 0.45, 0.5, -0.5, -0.3], c: 'tinta', g: 'tele' },
    { b: [-3.8, -3.72, 0.5, 1.08, -0.85, 0.05], c: 'tinta', g: 'tele' },
    { b: [-3.84, -3.62, 0.45, 0.53, 0.18, 0.5], c: 'celeste', g: 'tele' },
    { b: [-3.82, -3.8, 0.53, 0.8, 0.22, 0.24], c: 'tinta', g: 'tele' },
    { b: [-3.82, -3.8, 0.53, 0.8, 0.44, 0.46], c: 'tinta', g: 'tele' },
    { b: [-2.2, -1.45, 0, 0.42, -1.2, 0.8], c: 'verde', g: 'consumo' },
    { b: [-1.45, -1.25, 0, 0.85, -1.4, 1.0], c: 'verde', g: 'consumo' },
    { b: [-2.2, -1.45, 0, 0.6, -1.4, -1.2], c: 'verde', g: 'consumo' },
    { b: [-2.2, -1.45, 0, 0.6, 0.8, 1.0], c: 'verde', g: 'consumo' },
    { b: [-2.95, -2.25, 0, 0.42, -2.3, -1.7], c: 'celeste', g: 'consumo' },
    { b: [-2.95, -2.25, 0, 0.85, -2.5, -2.3], c: 'celeste', g: 'consumo' },
    { b: [-3.1, -2.55, 0, 0.36, -0.7, 0.3], c: 'blanco', g: 'consumo' },
    { cil: [-3.6, 1.25, 0.17, 0, 0.32], c: 'blanco', g: 'consumo' },
    { cil: [-3.6, 1.25, 0.3, 0.32, 1.15], c: 'tinta', g: 'consumo', cono: true },
    // comedor: mesa, dos sillas y la tarjeta
    { b: [-0.45, -0.25, 0, 0.7, 1.65, 1.85], c: 'blanco' },
    { b: [-0.9, 0.2, 0.7, 0.76, 1.3, 2.2], c: 'blanco' },
    { b: [-0.64, -0.08, 0.76, 0.79, 1.56, 1.92], c: 'verde', g: 'tarjeta' },
    { b: [-0.64, -0.08, 0.79, 0.796, 1.63, 1.71], c: 'celeste', g: 'tarjeta' },
    { b: [-1.42, -1.02, 0, 0.45, 1.55, 1.95], c: 'celeste' },
    { b: [-1.47, -1.42, 0, 0.9, 1.55, 1.95], c: 'celeste' },
    { b: [-0.55, -0.15, 0, 0.45, 0.78, 1.18], c: 'celeste' },
    { b: [-0.55, -0.15, 0, 0.9, 0.73, 0.78], c: 'celeste' },
    // cocina
    { b: [0.14, 0.74, 0, 1.75, -2.72, -2.12], c: 'blanco' },
    { b: [0.14, 0.74, 0, 0.9, -2.05, -0.45], c: 'blanco' },
    { b: [0.12, 0.74, 0.9, 0.93, -2.05, -0.45], c: 'tinta' },
    { b: [0.28, 0.62, 0.93, 0.94, -1.05, -0.6], c: 'celeste' },
    { cil: [0.44, -1.78, 0.1, 0.93, 0.95], c: 'blanco' },
    { cil: [0.44, -1.48, 0.1, 0.93, 0.95], c: 'blanco' },
    // dormitorio
    { b: [1.6, 3.0, 0, 0.9, -2.74, -2.68], c: 'verde' },
    { b: [1.6, 3.0, 0, 0.35, -2.68, -0.7], c: 'blanco' },
    { b: [1.6, 3.0, 0.35, 0.5, -2.05, -0.7], c: 'celeste' },
    { b: [1.72, 2.24, 0.35, 0.55, -2.6, -2.2], c: 'blanco' },
    { b: [2.36, 2.88, 0.35, 0.55, -2.6, -2.2], c: 'blanco' },
    { b: [3.12, 3.52, 0, 0.5, -2.7, -2.3], c: 'blanco' },
    { b: [3.34, 3.92, 0, 0.9, -0.7, 0.5], c: 'blanco' },
    // baño
    { b: [0.9, 1.8, 0, 0.06, 1.9, 2.7], c: 'celeste' },
    { b: [3.68, 3.92, 0, 0.75, 1.05, 1.55], c: 'blanco' },
    { cil: [3.42, 1.3, 0.2, 0, 0.4], c: 'blanco' },
    { b: [3.45, 3.92, 0, 0.8, 2.0, 2.6], c: 'blanco' },
    { b: [3.52, 3.88, 0.8, 0.82, 2.08, 2.52], c: 'celeste' }
  ];

  // cam: objetivo x, y, z · azimut (0 = desde el sur, positivo hacia el este) · elevación · radio a encuadrar
  var PASOS = [
    { cam: [0, 0.5, 0.5, 40, 32, 5.7], vaiven: 1 },
    { cam: [-2.7, 1.05, 2.8, 14, 14, 1.7], candados: 1 },
    { cam: [-1.7, 1.15, 3.3, 20, 16, 2.5], candados: 1, columnas: 1 },
    { cam: [0, 0.2, 0.3, 34, 50, 5.4], puerta: 1, rojo: 1 },
    { cam: [0, 0.2, 0.3, 26, 58, 5.4], puerta: 1, rojo: 1, tramos: 1 },
    { cam: [-1.85, 0.4, -0.1, 46, 40, 3.3], puerta: 1, apagado: 1, apagadoRojo: 1 },
    { cam: [-3.9, 1.55, -0.5, 74, 15, 2.4], puerta: 1, apagado: 1, calendario: 1 },
    { cam: [-2.7, 0.8, -1.5, 50, 30, 2.7], puerta: 1, apagado: 1, noche: 1 },
    { cam: [-0.2, 0.3, -1.1, 22, 52, 6.5], puerta: 1, apagado: 1, salida: 1 },
    { cam: [0, 0.5, 0.5, 40, 32, 5.7], puerta: 1, vaiven: 1 }
  ];
  var CLAVES = ['candados', 'columnas', 'puerta', 'rojo', 'tramos', 'apagado', 'apagadoRojo', 'calendario', 'noche', 'salida', 'vaiven'];
  var N = PASOS.length;

  function estadoEn(p) {
    var i = clamp(Math.floor(p), 0, N - 1), j = Math.min(N - 1, i + 1);
    var f = suave(0.15, 0.85, p - i), a = PASOS[i], b = PASOS[j], e = { cam: [] }, k;
    for (k = 0; k < 6; k++) e.cam[k] = lerp(a.cam[k], b.cam[k], f);
    CLAVES.forEach(function (c) { e[c] = lerp(a[c] || 0, b[c] || 0, f); });
    return e;
  }

  // Valores de datos.js que dibujan las dos versiones de la escena
  function valores() {
    var pr = D.pago.proporcionIngresos;
    return {
      trabas: D.problemas.principal.slice(0, 3).map(function (o) { return o.v; }),
      zona: D.problemas.prioridadAlElegir[0].v,
      cercania: D.problemas.prioridadAlElegir[1].v,
      precio: D.problemas.prioridadAlElegir[2].v,
      mitad: D.pago.mitadOMas.v,
      // del mayor esfuerzo al menor: los tres primeros suman "la mitad o más"
      tramos: [pr[5].v, pr[4].v, pr[3].v, pr[2].v, pr[1].v, pr[0].v],
      seguir: D.futuro.expectativa5Anios[0].v,
      propia: D.futuro.expectativa5Anios[1].v
    };
  }
  var TRAMO_COL = ['rojo', 'rojoVivo', 'rojoClaro', 'celeste', 'celesteClaro', 'gris'];

  /* ---------- Maqueta 3D ---------- */

  function hayWebGL() {
    try {
      var c = doc.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function montar3D(cont) {
    var T = window.THREE, V = valores(), RAD = Math.PI / 180, FOV = 24;

    var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    cont.appendChild(renderer.domElement);

    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(FOV, 1, 2, 200);

    var cTinta = new T.Color(COL.tinta), cCeleste = new T.Color(COL.celeste), cRojo = new T.Color(COL.rojoVivo);
    var cBlanco = new T.Color('#ffffff'), cLuzNoche = new T.Color('#8fd0d6'), cCalido = new T.Color(COL.calido);

    var amb = new T.AmbientLight(0xffffff, 0.72);
    var sol = new T.DirectionalLight(0xffffff, 0.4);
    sol.position.set(6, 10, 8);
    var foco = new T.PointLight(COL.calido, 0, 5.5, 1.2);
    foco.position.set(LAMPARA[0], 1.35, LAMPARA[1]);
    scene.add(amb, sol, foco);

    // materiales
    var M = {}, MR = {}, REC = [];
    function mat(k) { return M[k] || (M[k] = new T.MeshLambertMaterial({ color: COL[k] })); }
    function matRec(k) {
      if (!MR[k]) { MR[k] = new T.MeshLambertMaterial({ color: COL[k], transparent: true }); REC.push(MR[k]); }
      return MR[k];
    }
    var L = {
      linea: new T.LineBasicMaterial({ color: COL.tinta }),
      lineaRec: new T.LineBasicMaterial({ color: COL.tinta, transparent: true }),
      punteada: new T.LineDashedMaterial({ color: COL.rojoVivo, dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0 })
    };

    function aristas(mesh, material, umbral) {
      var l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, umbral || 1), material || L.linea);
      mesh.add(l);
      return l;
    }
    function bloque(padre, b, m, lin) {
      var mesh = new T.Mesh(new T.BoxGeometry(b[1] - b[0], b[3] - b[2], b[5] - b[4]), m);
      mesh.position.set((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2);
      padre.add(mesh);
      if (lin !== false) aristas(mesh, lin);
      return mesh;
    }
    function cilindro(padre, c, m, cono) {
      var h = c[4] - c[3];
      var mesh = new T.Mesh(new T.CylinderGeometry(cono ? 0.001 : c[2], c[2], h, 20), m);
      mesh.position.set(c[0], c[3] + h / 2, c[1]);
      padre.add(mesh);
      return mesh;
    }
    function candado(padre, x, y, z) {
      var g = new T.Group();
      g.position.set(x, y, z);
      var cuerpo = new T.Mesh(new T.BoxGeometry(0.3, 0.24, 0.09), mat('rojo'));
      cuerpo.position.y = -0.04;
      g.add(cuerpo);
      aristas(cuerpo);
      var arco = new T.Mesh(new T.TorusGeometry(0.085, 0.024, 8, 16, Math.PI), mat('rojo'));
      arco.position.y = 0.08;
      g.add(arco);
      padre.add(g);
      return g;
    }

    var mundo = new T.Group();
    scene.add(mundo);

    // zócalo, piso y pasillo
    bloque(mundo, [-4.06, 4.06, -0.3, -0.02, -2.86, 2.86], mat('tinta'));
    bloque(mundo, [-4.06, 4.06, -0.02, 0, -2.86, 2.86], mat('piso'), false);
    bloque(mundo, [-4.06, 4.06, -0.3, -0.02, 2.86, 4.3], mat('tinta'));
    bloque(mundo, [-4.06, 4.06, -0.02, 0, 2.86, 4.3], mat('pasillo'), false);

    // muros blancos con el canto en tinta
    MUROS.forEach(function (m) {
      bloque(mundo, [m[0], m[1], 0, m[4], m[2], m[3]], mat('blanco'));
      bloque(mundo, [m[0], m[1], m[4], m[4] + 0.03, m[2], m[3]], mat('tinta'), false);
    });
    // ventana norte: antepecho, dintel y vidrio
    bloque(mundo, [VENTANA[0], VENTANA[1], 0, VENTANA[2], -2.86, -2.74], mat('blanco'));
    bloque(mundo, [VENTANA[0], VENTANA[1], VENTANA[3], 2.3, -2.86, -2.74], mat('blanco'));
    bloque(mundo, [VENTANA[0], VENTANA[1], 2.3, 2.33, -2.86, -2.74], mat('tinta'), false);
    bloque(mundo, [VENTANA[0], VENTANA[1], VENTANA[2], VENTANA[3], -2.82, -2.78],
      new T.MeshBasicMaterial({ color: COL.celeste, transparent: true, opacity: 0.4, depthWrite: false }));

    // marco y hoja de la puerta de entrada
    // El marco envuelve la punta del muro y sobresale 2 cm por cada cara y 1 cm hacia el vano:
    // si compartiera caras con el muro, las dos superficies se pelearían la profundidad y la puerta "vibraría".
    bloque(mundo, [PUERTA[0] - 0.07, PUERTA[0] + 0.01, 0, 2.0, 2.72, 2.88], mat('tinta'), false);
    bloque(mundo, [PUERTA[1] - 0.01, PUERTA[1] + 0.07, 0, 2.0, 2.72, 2.88], mat('tinta'), false);
    bloque(mundo, [PUERTA[0] - 0.07, PUERTA[1] + 0.07, 2.0, 2.06, 2.72, 2.88], mat('tinta'), false);
    var pivote = new T.Group();
    pivote.position.set(PUERTA[0], 0, 2.8);
    mundo.add(pivote);
    bloque(pivote, [0.012, 0.988, 0.02, 1.995, -0.03, 0.03], mat('verde'));
    bloque(pivote, [0.8, 0.9, 0.96, 1.04, 0.03, 0.08], mat('tinta'), false);
    var candados = [1.6, 1.05, 0.5].map(function (y, i) {
      var g = candado(pivote, 0.42, y, 0.08);
      g.userData.s = Math.sqrt(V.trabas[i] / V.trabas[0]) * 1.15;   // área proporcional al porcentaje
      return g;
    });

    // muebles
    MUEBLES.forEach(function (o) {
      var rec = !!o.g, m = rec ? matRec(o.c) : mat(o.c);
      var mesh = o.b ? bloque(mundo, o.b, m, false) : cilindro(mundo, o.cil, m, o.cono);
      var eg = new T.EdgesGeometry(mesh.geometry, o.b ? 1 : 30);
      mesh.add(new T.LineSegments(eg, rec ? L.lineaRec : L.linea));
      if (rec) {
        var punt = new T.LineSegments(eg, L.punteada);
        punt.computeLineDistances();
        mesh.add(punt);
      }
    });

    // lámpara de pie: lo único que queda prendido
    aristas(cilindro(mundo, [LAMPARA[0], LAMPARA[1], 0.15, 0, 0.04], mat('tinta')), L.linea, 30);
    cilindro(mundo, [LAMPARA[0], LAMPARA[1], 0.02, 0.04, 1.42], mat('tinta'));
    var mPantalla = new T.MeshLambertMaterial({ color: COL.blanco, emissive: 0x000000 });
    var pantalla = new T.Mesh(new T.CylinderGeometry(0.14, 0.22, 0.3, 20), mPantalla);
    pantalla.position.set(LAMPARA[0], 1.55, LAMPARA[1]);
    mundo.add(pantalla);
    aristas(pantalla, L.linea, 30);
    var mCono = new T.MeshBasicMaterial({ color: COL.calido, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false });
    var conoLuz = new T.Mesh(new T.CylinderGeometry(0.2, 0.7, 1.38, 28, 1, true), mCono);
    conoLuz.position.set(LAMPARA[0], 0.71, LAMPARA[1]);
    mundo.add(conoLuz);
    var mCharco = new T.MeshBasicMaterial({ color: COL.calido, transparent: true, opacity: 0, depthWrite: false });
    var charco = new T.Mesh(new T.CircleGeometry(0.72, 36), mCharco);
    charco.rotation.x = -Math.PI / 2;
    charco.position.set(LAMPARA[0], 0.034, LAMPARA[1]);
    mundo.add(charco);

    // columnas del pasillo: dónde queda (zona + cercanía) contra precio
    var gCol = new T.Group();
    mundo.add(gCol);
    var hz = V.zona * ESC_COL, hc = V.cercania * ESC_COL, hp = V.precio * ESC_COL;
    bloque(gCol, [-1.5, -1.0, 0, hz, 3.3, 3.8], mat('rojo'));
    bloque(gCol, [-1.5, -1.0, hz, hz + hc, 3.3, 3.8], mat('rojoVivo'));
    bloque(gCol, [-0.6, -0.1, 0, hp, 3.3, 3.8], mat('verde'));

    // piso rojo: la mitad o más del ingreso
    var wR = ANCHO * V.mitad / 100;
    var gR = new T.BoxGeometry(wR, 0.012, FONDO);
    gR.translate(wR / 2, 0, 0);
    var mRojo = new T.Mesh(gR, mat('rojoVivo'));
    mRojo.position.set(X0, 0.008, 0);
    mundo.add(mRojo);

    // el mismo piso en seis tramos
    var gTr = new T.Group(), matsTr = [], xt = X0;
    mundo.add(gTr);
    V.tramos.forEach(function (v, i) {
      var w = ANCHO * v / 100;
      var m = new T.MeshLambertMaterial({ color: COL[TRAMO_COL[i]], transparent: true, opacity: 0 });
      matsTr.push(m);
      bloque(gTr, [xt, xt + w, 0.016, 0.028, Z0, Z1], m);
      xt += w;
    });

    // calendario en el muro oeste: 3 años x 12 meses
    var gCal = new T.Group();
    gCal.position.set(-3.9, 1.68, -0.5);
    mundo.add(gCal);
    bloque(gCal, [-0.04, 0, -0.58, 0.58, -1.84, 1.84], mat('blanco'));
    (function () {
      var fila, mes, yc, zc, esMarca, caja;
      var geoHueco = new T.EdgesGeometry(new T.BoxGeometry(0.02, 0.28, 0.24));
      for (fila = 0; fila < 3; fila++) {
        for (mes = 0; mes < 12; mes++) {
          yc = 0.36 * (1 - fila);
          zc = 1.8 - 0.3 * (mes + 0.5);          // enero al sur; se lee de izquierda a derecha desde el este
          if (fila === 2) {                      // tercer año: solo contorno
            caja = new T.LineSegments(geoHueco, L.linea);
            caja.position.set(0.012, yc, zc);
            gCal.add(caja);
          } else {
            esMarca = (mes + 1) % 4 === 0;       // una marca cada cuatro meses
            bloque(gCal, [0, esMarca ? 0.05 : 0.025, yc - 0.14, yc + 0.14, zc - 0.12, zc + 0.12], mat(esMarca ? 'rojoVivo' : 'verde'));
          }
        }
      }
    })();

    // las dos salidas: franjas en el piso, traba en la ventana y la casa afuera
    var dS = FONDO * V.seguir / 100, dP = FONDO * V.propia / 100;
    var gS = new T.BoxGeometry(ANCHO, 0.012, dS);
    gS.translate(0, 0, -dS / 2);
    var mSeguir = new T.Mesh(gS, mat('celeste'));
    mSeguir.position.set(0, 0.008, Z1);
    var gP = new T.BoxGeometry(ANCHO, 0.012, dP);
    gP.translate(0, 0, dP / 2);
    var mPropia = new T.Mesh(gP, mat('rojoVivo'));
    mPropia.position.set(0, 0.008, Z0);
    mundo.add(mSeguir, mPropia);

    var gBarra = new T.Group();
    gBarra.position.set((VENTANA[0] + VENTANA[1]) / 2, 1.4, -2.7);
    mundo.add(gBarra);
    bloque(gBarra, [-1.02, 1.02, -0.07, 0.07, -0.03, 0.03], mat('rojo'));
    candado(gBarra, 0, 0, 0.08).scale.setScalar(1.3);

    var gCasa = new T.Group();
    gCasa.position.set(CASA[0], 0, CASA[1]);
    mundo.add(gCasa);
    bloque(gCasa, [-1.25, 1.25, -0.3, -0.02, -0.95, 0.95], mat('tinta'));
    bloque(gCasa, [-1.25, 1.25, -0.02, 0, -0.95, 0.95], mat('pasillo'), false);
    bloque(gCasa, [-0.7, 0.7, 0, 1.0, -0.5, 0.5], mat('blanco'));
    bloque(gCasa, [-0.13, 0.13, 0, 0.55, 0.5, 0.53], mat('tinta'), false);
    var techo = new T.Mesh(new T.ConeGeometry(1.05, 0.65, 4), mat('verde'));
    techo.rotation.y = Math.PI / 4;
    techo.position.y = 1.325;
    gCasa.add(techo);
    aristas(techo);

    function visibleEscala(obj, k) { obj.visible = k > 0.02; return Math.max(k, 0.001); }

    function aplicar(e, t, reducir) {
      var k, op;
      pivote.rotation.y = e.puerta * 1.5;
      candados.forEach(function (g) { g.scale.setScalar(visibleEscala(g, e.candados) * g.userData.s); });
      gCol.scale.y = visibleEscala(gCol, e.columnas);
      mRojo.scale.x = visibleEscala(mRojo, e.rojo);
      gTr.visible = e.tramos > 0.02;
      matsTr.forEach(function (m) { m.opacity = e.tramos; });

      op = 1 - 0.9 * e.apagado;
      REC.forEach(function (m) { m.opacity = op; m.depthWrite = op > 0.5; });
      L.lineaRec.opacity = 1 - e.apagado;
      L.lineaRec.visible = e.apagado < 0.98;
      L.punteada.opacity = e.apagado;
      L.punteada.visible = e.apagado > 0.02;

      k = visibleEscala(gCal, e.calendario);
      gCal.scale.set(1, k, k);

      // noche: bajan las luces, las aristas pasan a celeste y queda la lámpara
      L.linea.color.copy(cTinta).lerp(cCeleste, e.noche);
      L.lineaRec.color.copy(L.linea.color);
      L.punteada.color.copy(L.linea.color).lerp(cRojo, e.apagadoRojo);
      amb.intensity = lerp(0.72, 0.34, e.noche);
      amb.color.copy(cBlanco).lerp(cLuzNoche, e.noche);
      sol.intensity = lerp(0.4, 0.05, e.noche);
      foco.intensity = 1.6 * e.noche;
      mPantalla.emissive.copy(cCalido).multiplyScalar(e.noche);
      mCono.opacity = 0.2 * e.noche;
      conoLuz.visible = e.noche > 0.02;
      mCharco.opacity = 0.9 * e.noche;
      charco.visible = e.noche > 0.02;

      mSeguir.scale.z = visibleEscala(mSeguir, e.salida);
      mPropia.scale.z = visibleEscala(mPropia, e.salida);
      gBarra.scale.setScalar(visibleEscala(gBarra, e.salida));
      gCasa.scale.setScalar(visibleEscala(gCasa, e.salida));

      // cámara: casi isométrica, encuadra un radio con el menor de los dos campos
      var c = e.cam;
      var az = c[3] * RAD + (reducir ? 0 : e.vaiven * Math.sin(t * 0.00035) * 22 * RAD);
      var el = c[4] * RAD, medio = FOV * RAD / 2;
      var medioH = Math.atan(Math.tan(medio) * cam.aspect);
      var dist = c[5] / Math.sin(Math.min(medio, medioH));
      cam.position.set(
        c[0] + dist * Math.sin(az) * Math.cos(el),
        c[1] + dist * Math.sin(el),
        c[2] + dist * Math.cos(az) * Math.cos(el)
      );
      cam.lookAt(c[0], c[1], c[2]);
    }

    var anchoAct = 0, altoAct = 0;
    function medida() {
      var w = cont.clientWidth || 1, h = cont.clientHeight || 1;
      if (w === anchoAct && h === altoAct) return;   // cambiar el tamaño vacía el lienzo: solo si de verdad cambió
      anchoAct = w; altoAct = h;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
    medida();

    return {
      lienzo: renderer.domElement,
      medida: medida,
      dibujar: function (p, t, reducir) {
        aplicar(estadoEn(p), t, reducir);
        renderer.render(scene, cam);
      },
      soltar: function () {
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
        renderer.dispose();
      }
    };
  }

  /* ---------- Respaldo: planta 2D en SVG con las mismas coordenadas ---------- */

  function montarPlano(cont) {
    var V = valores();
    var caja = doc.createElement('div');
    caja.className = 'plano';
    cont.appendChild(caja);

    function n(v) { return Math.round(v * 1000) / 1000; }
    function rect(x0, z0, x1, z1, at) {
      return '<rect x="' + n(x0) + '" y="' + n(z0) + '" width="' + n(x1 - x0) + '" height="' + n(z1 - z0) + '" ' + (at || '') + '/>';
    }
    function texto(x, z, s, at) {
      return '<text x="' + n(x) + '" y="' + n(z) + '" stroke="none" ' + (at || '') + '>' + s + '</text>';
    }

    function dibujar(i) {
      var e = PASOS[i], noche = !!e.noche, lin = noche ? COL.celeste : COL.tinta;
      var vb = e.salida ? '-4.7 -6.9 9.4 11.5' : '-4.7 -3.4 9.4 8';
      var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">';
      s += '<g stroke="' + lin + '" stroke-width="0.035" stroke-linejoin="round" font-family="Chivo Mono, Consolas, monospace" font-size="0.42" font-weight="500">';

      // pisos
      s += rect(-4.06, -2.86, 4.06, 2.86, 'fill="' + (noche ? '#0a3b42' : COL.blanco) + '"');
      s += rect(-4.06, 2.86, 4.06, 4.3, 'fill="' + (noche ? '#06333a' : COL.pasillo) + '" stroke-dasharray="0.14 0.1"');

      // lo que se pinta sobre el piso
      var x, w, mes, fila, esMarca;
      if (e.rojo && !e.tramos) {
        w = ANCHO * V.mitad / 100;
        s += rect(X0, Z0, X0 + w, Z1, 'fill="' + COL.rojoVivo + '" stroke="none"');
      }
      if (e.tramos) {
        x = X0;
        V.tramos.forEach(function (v, k) {
          w = ANCHO * v / 100;
          s += rect(x, Z0, x + w, Z1, 'fill="' + COL[TRAMO_COL[k]] + '"');
          x += w;
        });
      }
      if (e.salida) {
        s += rect(X0, Z1 - FONDO * V.seguir / 100, X1, Z1, 'fill="' + COL.celeste + '" stroke="none"');
        s += rect(X0, Z0, X1, Z0 + FONDO * V.propia / 100, 'fill="' + COL.rojoVivo + '" stroke="none"');
      }
      if (noche) s += '<circle cx="' + LAMPARA[0] + '" cy="' + LAMPARA[1] + '" r="0.75" fill="' + COL.calido + '" stroke="none"/>';

      // muebles
      MUEBLES.forEach(function (o) {
        var at;
        if (o.g && e.apagado) {
          at = 'fill="none" stroke-dasharray="0.09 0.07"' + (e.apagadoRojo ? ' stroke="' + COL.rojoVivo + '" stroke-width="0.055"' : '');
        } else {
          at = 'fill="' + (noche ? '#12505a' : COL[o.c]) + '"';
        }
        if (o.b) s += rect(o.b[0], o.b[4], o.b[1], o.b[5], at);
        else s += '<circle cx="' + o.cil[0] + '" cy="' + o.cil[1] + '" r="' + o.cil[2] + '" ' + at + '/>';
      });
      s += '<circle cx="' + LAMPARA[0] + '" cy="' + LAMPARA[1] + '" r="0.16" fill="' + (noche ? '#fff6dd' : COL.blanco) + '"/>';

      // muros, ventana y puerta
      MUROS.forEach(function (m) { s += rect(m[0], m[2], m[1], m[3], 'fill="' + lin + '" stroke="none"'); });
      s += rect(VENTANA[0], -2.84, VENTANA[1], -2.76, 'fill="' + COL.celeste + '"');
      if (e.puerta) {
        s += '<path d="M' + PUERTA[1] + ' 2.8 A1 1 0 0 0 ' + PUERTA[0] + ' 1.8" fill="none" stroke-dasharray="0.08 0.08"/>';
        s += '<line x1="' + PUERTA[0] + '" y1="2.8" x2="' + PUERTA[0] + '" y2="1.8" stroke="' + COL.verde + '" stroke-width="0.09"/>';
      } else {
        s += '<line x1="' + PUERTA[0] + '" y1="2.8" x2="' + PUERTA[1] + '" y2="2.8" stroke="' + COL.verde + '" stroke-width="0.12"/>';
      }

      // objetos del dato
      if (e.candados) {
        V.trabas.forEach(function (v, k) {
          var lado = 0.5 * Math.sqrt(v / V.trabas[0]), cx = -3.55 + k * 1.05;
          s += rect(cx - lado / 2, 3.42 - lado / 2, cx + lado / 2, 3.42 + lado / 2, 'fill="' + COL.rojo + '"');
          s += texto(cx, 4.2, fmt(v) + '%', 'text-anchor="middle" fill="' + COL.rojo + '" font-size="0.36"');
        });
      }
      if (e.columnas) {
        s += rect(0.2, 3.02, 0.2 + V.zona * ESC_COL, 3.42, 'fill="' + COL.rojo + '"');
        s += rect(0.2 + V.zona * ESC_COL, 3.02, 0.2 + (V.zona + V.cercania) * ESC_COL, 3.42, 'fill="' + COL.rojoVivo + '"');
        s += rect(0.2, 3.62, 0.2 + V.precio * ESC_COL, 4.02, 'fill="' + COL.verde + '"');
        s += texto(0.32 + (V.zona + V.cercania) * ESC_COL, 3.36, pct('problemas.ubicacionMasCercania.v'), 'fill="' + COL.rojo + '" font-size="0.36"');
        s += texto(0.32 + V.precio * ESC_COL, 3.96, pct('problemas.prioridadAlElegir.2.v'), 'fill="' + COL.tinta + '" font-size="0.36"');
      }
      if (e.rojo && !e.tramos) {
        s += texto(X0 + ANCHO * V.mitad / 200, 0.3, fmt(V.mitad) + '%', 'text-anchor="middle" fill="#ffffff" font-size="0.9" font-weight="700" stroke="' + COL.rojo + '" paint-order="stroke"');
      }
      if (e.calendario) {
        for (fila = 0; fila < 3; fila++) {
          for (mes = 0; mes < 12; mes++) {
            esMarca = fila < 2 && (mes + 1) % 4 === 0;
            s += rect(-1.8 + mes * 0.3 + 0.03, 2.98 + fila * 0.42, -1.8 + mes * 0.3 + 0.27, 2.98 + fila * 0.42 + 0.34,
              'fill="' + (fila === 2 ? 'none' : (esMarca ? COL.rojoVivo : COL.verde)) + '"');
          }
        }
      }
      if (e.salida) {
        s += '<line x1="' + (VENTANA[0] - 0.1) + '" y1="-2.62" x2="' + (VENTANA[1] + 0.1) + '" y2="-2.62" stroke="' + COL.rojo + '" stroke-width="0.14"/>';
        s += rect(CASA[0] - 1.25, CASA[1] - 0.95, CASA[0] + 1.25, CASA[1] + 0.95, 'fill="' + COL.pasillo + '"');
        s += rect(CASA[0] - 0.7, CASA[1] - 0.5, CASA[0] + 0.7, CASA[1] + 0.5, 'fill="' + COL.blanco + '"');
        s += '<path d="M' + (CASA[0] - 0.7) + ' ' + (CASA[1] - 0.5) + ' L' + (CASA[0] + 0.7) + ' ' + (CASA[1] + 0.5) + ' M' + (CASA[0] + 0.7) + ' ' + (CASA[1] - 0.5) + ' L' + (CASA[0] - 0.7) + ' ' + (CASA[1] + 0.5) + '" fill="none"/>';
        s += texto(2.55, 2.05, fmt(V.seguir) + '%', 'text-anchor="middle" fill="' + COL.tinta + '" font-size="0.7" font-weight="700"');
        s += texto(-2.0, -1.5, fmt(V.propia) + '%', 'text-anchor="middle" fill="#ffffff" font-size="0.7" font-weight="700"');
      }
      s += '</g></svg>';
      caja.innerHTML = s;
    }

    return { paso: dibujar };
  }

  /* ---------- Leyenda de la escena (apoyo visual; el contenido completo está en el texto) ---------- */

  function chip(color, txt, clase) {
    return '<span class="chip"><i' + (clase ? ' class="' + clase + '"' : '') + ' style="' + (color ? 'background:' + color : '') + '"></i>' + txt + '</span>';
  }
  var LEYENDAS = [
    function () { return chip(COL.blanco, '2 ambientes: ' + pct('vivienda.ambientesDepartamento.1.v') + ' de los departamentos alquilados'); },
    function () {
      return chip(COL.rojo, 'garantías ' + pct('problemas.principal.0.v')) + chip(COL.rojo, 'precios ' + pct('problemas.principal.1.v')) +
        chip(COL.rojo, 'requisitos y abusos ' + pct('problemas.principal.2.v'));
    },
    function () {
      return chip(COL.rojoVivo, 'zona + cercanía ' + pct('problemas.ubicacionMasCercania.v')) + chip(COL.verde, 'precio ' + pct('problemas.prioridadAlElegir.2.v'));
    },
    function () {
      return chip(COL.rojoVivo, pct('pago.mitadOMas.v') + ' destina la mitad o más del ingreso') + chip(COL.piso, 'piso entero: quienes respondieron');
    },
    function () {
      return chip(COL.rojoVivo, 'la mitad o más ' + pct('pago.mitadOMas.v')) + chip(COL.celeste, 'de un tercio a la mitad ' + pct('pago.proporcionIngresos.2.v')) +
        chip(COL.celesteClaro, 'menos de un tercio ' + pct('pago.proporcionIngresos.1.v')) + chip(COL.gris, 'no paga ' + pct('pago.proporcionIngresos.0.v'));
    },
    function () { return chip('', 'en punteado, lo que se recortó: ' + pct('pago.recorto.0.v') + ' recortó gastos', 'punteado'); },
    function () {
      return chip(COL.verde, 'contrato de 2 años ' + pct('contrato.plazo.3.v')) + chip(COL.rojoVivo, 'actualiza cada 4 meses o menos ' + pct('contrato.actualizaCada4MesesOMenos.v'));
    },
    function () { return chip(COL.calido, 'la luz prendida: ' + pct('pago.ultimoPago.0.v') + ' está al día'); },
    function () {
      return chip(COL.celeste, 'seguir alquilando ' + pct('futuro.expectativa5Anios.0.v')) + chip(COL.rojoVivo, 'vivienda propia ' + pct('futuro.expectativa5Anios.1.v'));
    },
    function () { return chip(COL.blanco, fmt(dato('ficha.casos'), 0) + ' casos · muestra no probabilística · ' + dato('ficha.relevamiento')); }
  ];

  /* ---------- Página: progreso por scroll, etapas, teclado ---------- */

  function iniciar() {
    enlazarDatos();

    var barra = $('.barra'), escena = $('#escena'), lienzo = $('#lienzo');
    var contador = $('#contador'), leyenda = $('#leyenda'), ant = $('#ant'), sig = $('#sig');
    var pasos = $$('.paso'), bloques = pasos.map(function (s) { return $('.paso__in', s) || s; });
    var etapas = $$('.etapas a');
    if (!escena || !lienzo || pasos.length !== N) return;

    var mqMovil = window.matchMedia('(max-width: 899px)');
    var mqReducir = window.matchMedia('(prefers-reduced-motion: reduce)');
    var forzarQuieto = /[?&]quieto=1/.test(window.location.search);   // para probar el modo sin movimiento
    var reducir = mqReducir.matches || forzarQuieto;

    // grilla de 100 cuadros: al día / debe (valores redondeados de la serie)
    var cien = $('#cien');
    if (cien && D) {
      var ult = D.pago.serieAlDia[D.pago.serieAlDia.length - 1], h = '', q;
      for (q = 0; q < 100; q++) h += '<span' + (q >= ult.alDia ? ' class="debe"' : '') + '></span>';
      cien.innerHTML = h;
      cien.setAttribute('aria-label', 'De cada 100 personas que respondieron, ' + ult.alDia + ' están al día y ' + ult.debe + ' deben el alquiler.');
    }

    // escena: 3D si se puede, planta 2D si no
    var escena3d = null, plano = null;
    var forzarPlano = /[?&]plano=1/.test(window.location.search);
    function aPlano() {
      if (escena3d) { try { escena3d.soltar(); } catch (err) { /* nada */ } escena3d = null; }
      if (!plano && D) { plano = montarPlano(lienzo); plano.paso(iAct < 0 ? 0 : iAct); }
    }
    if (D && !forzarPlano && window.THREE && hayWebGL()) {
      try {
        escena3d = montar3D(lienzo);
        escena3d.lienzo.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); aPlano(); });
      } catch (err) {
        console.warn('[escena] no se pudo crear la maqueta 3D; se usa la planta 2D.', err);
        escena3d = null;
      }
    }

    var pObj = 0, pVis = 0, iAct = -1, raf = 0, ultimoT = 0, visible = true, sucio = true, medirPend = false;

    // La leyenda cambia de largo en cada lámina (la de los tramos ocupa más renglones). Si su alto variara,
    // el lienzo 3D cambiaría de tamaño en plena transición y la escena daría un tirón. Se reserva el alto mayor.
    var anchoLeyenda = -1;
    function reservarLeyenda() {
      if (!D || !leyenda) return;
      var w = leyenda.clientWidth;
      if (w === anchoLeyenda) return;
      anchoLeyenda = w;
      var actual = leyenda.innerHTML, max = 0;
      leyenda.style.minHeight = '';
      LEYENDAS.forEach(function (f) {
        leyenda.innerHTML = f();
        max = Math.max(max, leyenda.offsetHeight);
      });
      leyenda.innerHTML = actual;
      leyenda.style.minHeight = max + 'px';
    }
    reservarLeyenda();
    if (doc.fonts && doc.fonts.ready) {
      // con la tipografía definitiva los renglones pueden cortar distinto
      doc.fonts.ready.then(function () { anchoLeyenda = -1; alRedimensionar(); });
    }

    function refY() {
      var vh = window.innerHeight;
      var arriba = (mqMovil.matches ? escena : barra).getBoundingClientRect().bottom;
      arriba = clamp(arriba, 0, vh * 0.7);
      return arriba + (vh - arriba) / 2;
    }
    function centro(i) { var r = bloques[i].getBoundingClientRect(); return r.top + r.height / 2; }
    function medir() {
      var ref = refY(), i, a, b;
      if (ref <= centro(0)) return 0;
      for (i = 0; i < N - 1; i++) {
        a = centro(i); b = centro(i + 1);
        if (ref < b) return i + clamp((ref - a) / Math.max(1, b - a), 0, 1);
      }
      return N - 1;
    }
    function irA(i) {
      i = clamp(i, 0, N - 1);
      var y = i === 0 ? 0 : window.pageYOffset + centro(i) - refY();
      window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: reducir ? 'auto' : 'smooth' });
    }

    function actualizarUI() {
      var p = pObj, i = Math.round(p);
      etapas.forEach(function (a) {
        var d = +a.getAttribute('data-desde'), hasta = +a.getAttribute('data-hasta');
        a.style.setProperty('--av', clamp((p - d) / (hasta - d), 0, 1).toFixed(3));
        if (i >= d && (i < hasta || (hasta === N - 1 && i === hasta))) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
      });
      if (i === iAct) return;
      iAct = i;
      contador.textContent = 'lámina ' + dos(i + 1) + ' de ' + dos(N);
      leyenda.innerHTML = D ? LEYENDAS[i]() : '';
      escena.classList.toggle('noche', !!PASOS[i].noche);
      ant.disabled = i === 0;
      sig.disabled = i === N - 1;
      if (plano) plano.paso(i);
    }

    function cuadro(t) {
      raf = 0;
      if (!escena3d || !visible || doc.hidden) return;
      var dt = clamp((t - ultimoT) / 1000, 0.001, 0.1);
      ultimoT = t;
      var antes = pVis;
      if (reducir) pVis = Math.round(pObj);          // cortes directos, sin recorrido de cámara
      else {
        pVis += (pObj - pVis) * (1 - Math.exp(-dt * 6));
        if (Math.abs(pObj - pVis) < 0.0005) pVis = pObj;
      }
      var hayVaiven = !reducir && estadoEn(pVis).vaiven > 0.001;
      if (sucio || hayVaiven || pVis !== antes) {
        escena3d.dibujar(pVis, t, reducir);
        sucio = false;
      }
      if (hayVaiven || (!reducir && pVis !== pObj)) raf = window.requestAnimationFrame(cuadro);
    }
    function pedir() {
      if (!raf && escena3d && visible && !doc.hidden) raf = window.requestAnimationFrame(cuadro);
    }

    function alMover() {
      if (medirPend) return;
      medirPend = true;
      window.requestAnimationFrame(function () {
        medirPend = false;
        pObj = medir();
        actualizarUI();
        pedir();
      });
    }
    // Titular de portada: "2 ambientes" ocupa justo el ancho de la columna, con cualquier tipografía.
    var titEje = $('.tit__eje');
    function ajustarTitular() {
      if (!titEje) return;
      titEje.style.fontSize = '';
      var caja = titEje.parentNode.clientWidth, ancho = titEje.offsetWidth;
      if (!caja || !ancho) return;
      var base = parseFloat(window.getComputedStyle(titEje).fontSize) || 0;
      if (base) titEje.style.fontSize = (base * caja / ancho * 0.995).toFixed(2) + 'px';
    }
    ajustarTitular();

    function alRedimensionar() {
      ajustarTitular();
      reservarLeyenda();
      if (escena3d) escena3d.medida();
      sucio = true;
      alMover();
    }

    window.addEventListener('scroll', alMover, { passive: true });
    window.addEventListener('resize', alRedimensionar);
    if (window.ResizeObserver) new ResizeObserver(alRedimensionar).observe(lienzo);
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) {
        visible = es[es.length - 1].isIntersecting;      // fuera de pantalla no se dibuja
        if (visible) { sucio = true; pedir(); }
      }).observe(escena);
    }
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { sucio = true; pedir(); } });
    function cambioReducir() { reducir = mqReducir.matches || forzarQuieto; sucio = true; pedir(); }
    if (mqReducir.addEventListener) mqReducir.addEventListener('change', cambioReducir);
    else if (mqReducir.addListener) mqReducir.addListener(cambioReducir);

    ant.addEventListener('click', function () { irA(iAct - 1); });
    sig.addEventListener('click', function () { irA(iAct + 1); });
    etapas.forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var i = +a.getAttribute('data-desde');
        ev.preventDefault();
        irA(i);
        pasos[i].setAttribute('tabindex', '-1');
        pasos[i].focus({ preventScroll: true });
      });
    });
    doc.addEventListener('keydown', function (ev) {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var el = ev.target;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      var sube = ev.key === 'ArrowLeft' || ev.key === 'PageUp';
      var baja = ev.key === 'ArrowRight' || ev.key === 'PageDown';
      if (baja && iAct < N - 1) { ev.preventDefault(); irA(iAct + 1); }
      else if (sube && iAct > 0) {
        ev.preventDefault();
        // desde el pie se vuelve primero a la última lámina
        irA(centro(iAct) < refY() - window.innerHeight * 0.5 ? iAct : iAct - 1);
      }
    });

    if (!escena3d) aPlano();
    pObj = pVis = medir();
    actualizarUI();
    pedir();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
