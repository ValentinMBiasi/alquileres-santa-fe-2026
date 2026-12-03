/*
 * ¿Y vos cómo alquilás? — espejo interactivo del 7mo Sondeo de alquileres (Data Encuentro).
 *
 * Todas las cifras del sondeo salen de window.DATOS (datos.js). Lo que la persona responde
 * vive solo en la variable `estado`, en memoria: no hay fetch, cookies, localStorage ni envío.
 */
(function () {
  'use strict';

  var D = window.DATOS;
  var doc = document;

  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  if (!D) {
    var falla = doc.createElement('p');
    falla.className = 'aviso-nojs';
    falla.textContent = 'No se pudieron cargar los datos del sondeo (datos.js). Revisá que el archivo esté en la misma carpeta que esta página.';
    $('#contenido').insertBefore(falla, $('#contenido').firstChild);
    return;
  }

  /* ---------------------------------------------------------------- utilidades */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function coma(n) { return n.toFixed(1).replace('.', ','); }
  function pct(n) { return coma(n) + '%'; }
  function miles(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function buscar(lista, k) {
    for (var i = 0; i < lista.length; i++) if (lista[i].k === k) return lista[i];
    if (window.console) console.warn('Categoría no encontrada en datos.js:', k);
    return null;
  }
  /* Respuesta más frecuente de una lista (sin contar "Ns/Nc"). */
  function moda(lista) {
    var m = null;
    lista.forEach(function (it) { if (it.k !== 'Ns/Nc' && (!m || it.v > m.v)) m = it; });
    return m;
  }
  function maximo(lista) {
    return lista.reduce(function (a, it) { return Math.max(a, it.v); }, 0);
  }
  function nombre(k) { return k === 'Ns/Nc' ? 'No sabe / no contesta' : k; }

  /* Lee una ruta de DATOS; en listas {k, v} busca por k y devuelve v. */
  function leer(ruta) {
    var cur = D;
    ruta.split('.').forEach(function (seg) {
      if (cur == null) return;
      cur = Array.isArray(cur) ? cur.filter(function (x) { return x && x.k === seg; })[0] : cur[seg];
    });
    if (cur && typeof cur === 'object' && !Array.isArray(cur) && 'v' in cur) cur = cur.v;
    return cur;
  }

  var N = D.ficha.casos;
  var P = D.pago.proporcionIngresos;      // tramos de ingreso, ordenados de menor a mayor esfuerzo
  var MITAD = D.pago.mitadOMas;            // derivado
  var TOTAL = 6;

  /* Rótulos cortos propios (no son cifras). Siguen el orden de pago.proporcionIngresos. */
  var TRAMO_CORTO = ['No pago yo el alquiler', 'Menos de un tercio', 'Entre un tercio y la mitad',
    'La mitad', 'Entre la mitad y tres cuartos', 'Más de tres cuartos'];
  var TRAMO_FRASE = ['no pago yo el alquiler', 'menos de un tercio de mi ingreso', 'entre un tercio y la mitad de mi ingreso',
    'la mitad de mi ingreso', 'entre la mitad y tres cuartos de mi ingreso', 'más de tres cuartos de mi ingreso'];

  var FREC = {
    'Mensual': { op: 'Cada mes', sub: 'Mensual', frase: 'recibe, como vos, la actualización todos los meses.' },
    'Bimestral': { op: 'Cada 2 meses', sub: 'Bimestral', frase: 'recibe, como vos, la actualización cada dos meses.' },
    'Trimestral': { op: 'Cada 3 meses', sub: 'Trimestral', frase: 'recibe, como vos, la actualización cada tres meses.' },
    'Cuatrimestral': { op: 'Cada 4 meses', sub: 'Cuatrimestral', frase: 'recibe, como vos, la actualización cada cuatro meses.' },
    'Semestral': { op: 'Cada 6 meses', sub: 'Semestral', frase: 'recibe, como vos, la actualización cada seis meses.' },
    'Anual': { op: 'Una vez al año', sub: 'Anual', frase: 'recibe, como vos, la actualización una vez al año.' },
    'No hay una actualización fija': { op: 'Sin fecha fija', corto: 'Sin fecha fija', frase: 'tampoco tiene una actualización fija.' },
    'Ns/Nc': { op: 'No sé', corto: 'No sé', frase: 'respondió «no sabe o no contesta» sobre la frecuencia de actualización.' }
  };
  /* Categorías que el reporte suma en "cada cuatro meses o menos" (ver contrato.actualizaCada4MesesOMenos.nota). */
  var FREC_4_O_MENOS = ['Mensual', 'Bimestral', 'Trimestral', 'Cuatrimestral'];

  var INDICE = {
    'IPC': { frase: 'actualiza, como vos, por IPC.' },
    'ICL': { frase: 'actualiza, como vos, por ICL.' },
    'IPC + ICL (combinación)': { op: 'IPC + ICL', corto: 'IPC + ICL', frase: 'actualiza, como vos, con una combinación de IPC e ICL.' },
    'Criterio del propietario': { frase: 'actualiza, como vos, según el criterio del propietario.' },
    'Índice Casa Propia (ICP)': { corto: 'ICP', frase: 'actualiza, como vos, por el Índice Casa Propia (ICP).' },
    'Otro índice oficial': { frase: 'actualiza, como vos, por otro índice oficial.' },
    'Sin actualización': { frase: 'tampoco tiene actualización.' },
    'Ns/Nc': { op: 'No sé', corto: 'No sé', frase: 'respondió «no sabe o no contesta» sobre el índice.' }
  };

  var MEDIACION = {
    'Inmobiliaria': { op: 'A una inmobiliaria', frase: 'alquila, como vos, a través de una inmobiliaria.' },
    'Particular (directo con el propietario)': { op: 'Directo al propietario', sub: 'Particular', corto: 'Particular', frase: 'alquila, como vos, directo con el propietario.' },
    'Estudio jurídico-contable': { op: 'A un estudio jurídico-contable', frase: 'alquila, como vos, a través de un estudio jurídico-contable.' }
  };

  var FUTURO = {
    'Seguir alquilando': { frase: 'espera, como vos, seguir alquilando dentro de cinco años.' },
    'Vivir en una vivienda propia': { corto: 'Vivienda propia', frase: 'espera, como vos, vivir en una vivienda propia dentro de cinco años.' },
    'Volver a alquilar': { frase: 'espera, como vos, volver a alquilar dentro de cinco años.' },
    'Vivir en una vivienda prestada (sin pagar alquiler)': { corto: 'Vivienda prestada', frase: 'espera, como vos, vivir en una vivienda prestada, sin pagar alquiler, dentro de cinco años.' },
    'Otro': { frase: 'eligió, como vos, «otro» al pensar en los próximos cinco años.' }
  };

  var RECORTO = {
    'Sí': { op: 'Sí, recorté', fila: 'Sí recortó', frase: 'recortó, como vos, otros gastos para poder pagar el alquiler.' },
    'No': { op: 'No recorté', fila: 'No recortó', frase: 'tampoco recortó otros gastos para pagar el alquiler.' }
  };

  function meta(mapa, k) { return mapa[k] || {}; }
  function etiquetaOp(mapa, k) { return meta(mapa, k).op || nombre(k); }
  function corto(mapa, k) { return meta(mapa, k).corto || nombre(k); }

  /* ---------------------------------------------------------------- estado (solo en memoria) */

  function estadoInicial() {
    return {
      paso: 0,
      modo: 'montos', alquiler: null, ingreso: null, tramo: null,
      plazo: null, frecuencia: null, indice: null, mediacion: null,
      recorto: null, recortes: [], futuro: null
    };
  }
  var estado = estadoInicial();

  var conPuntero = false;
  doc.addEventListener('pointerdown', function () { conPuntero = true; }, true);
  doc.addEventListener('keydown', function () { conPuntero = false; }, true);

  var reduceMov = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- piezas de HTML */

  function opcion(tipo, name, valor, texto, sub) {
    return '<label class="op"><input type="' + tipo + '" name="' + name + '" value="' + esc(valor) + '">' +
      '<span class="op-caja"><span class="op-marca" aria-hidden="true"></span>' +
      '<span class="op-txt">' + esc(texto) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></span></label>';
  }

  function radios(name, lista, mapa, clase, rotuloId) {
    var h = '<div class="ops ' + (clase || '') + '" role="radiogroup" aria-labelledby="' + rotuloId + '">';
    lista.forEach(function (it) { h += opcion('radio', name, it.k, etiquetaOp(mapa, it.k), meta(mapa, it.k).sub); });
    return h + '</div>';
  }

  function vacio(texto) { return '<div class="vacio"><p>' + esc(texto) + '</p></div>'; }

  function cifraHTML(num, frase, pre) {
    return '<p class="res-cifra"><span class="num">' + (pre ? '<span class="sr">' + esc(pre) + ' </span>' : '') + esc(num) + '</span>' +
      '<span class="txt">' + esc(frase) + '</span></p>';
  }

  function filasTit(texto) { return '<p class="filas-tit">' + esc(texto) + '</p>'; }

  /* Lista de barras: una fila por categoría; la de la persona va en rojo y con la marca "Vos". */
  function filasHTML(lista, sel, o) {
    o = o || {};
    var max = o.max || 100;
    var fmt = o.fmt || pct;
    var h = '<ul class="filas">';
    lista.forEach(function (it, i) {
      var vos = sel.indexOf(it.k) !== -1;
      var etiqueta = o.nombres && o.nombres[it.k] ? o.nombres[it.k] : nombre(it.k);
      h += '<li class="fila' + (vos ? ' es-vos' : '') + (o.barras === false ? ' sin-barra' : '') + '">' +
        '<span class="fila-nombre">' + (o.muestras ? '<span class="muestra ' + o.muestras(it, i) + '" aria-hidden="true"></span>' : '') +
        esc(etiqueta) + (vos ? ' <span class="chip">Vos</span>' : '') + '</span>' +
        '<span class="fila-valor">' + esc(fmt(it.v)) + '</span>' +
        (o.barras === false ? '' : '<span class="fila-barra" aria-hidden="true"><i style="width:' + (it.v / max * 100).toFixed(2) + '%"></i></span>') +
        '</li>';
    });
    return h + '</ul>';
  }

  function aprox(v) { return 'aprox. ' + v; }

  function bloque(o) {
    return '<div class="espejo" id="e-' + o.id + '"' + (o.oculto ? ' hidden' : '') + '>' +
      '<div class="lado vos"><div class="lado-in">' + o.vos +
      '<button type="button" class="borrar" data-borrar="' + o.id + '" hidden>Borrar mi respuesta</button>' +
      '</div></div>' +
      '<div class="lado reflejo"><div class="lado-in">' +
      '<p class="rot">/ Reflejo / Los ' + N + ' que respondieron /</p>' +
      '<div class="res" id="r-' + o.id + '" tabindex="-1">' + vacio(VACIOS[o.id]) + '</div>' +
      '</div></div></div>';
  }

  function cabecera(n, titulo) {
    return '<p class="rot">/ Vos / Pregunta 0' + n + ' de 0' + TOTAL + ' /</p>' +
      '<h2 id="t-' + n + '" tabindex="-1">' + esc(titulo) + '</h2>';
  }

  function seccion(n, cuerpo) {
    return '<section class="paso pregunta" id="paso-' + n + '" data-paso="' + n + '" aria-labelledby="t-' + n + '" hidden>' + cuerpo + '</section>';
  }

  var VACIOS = {
    ingreso: 'Cargá los dos montos o elegí un tramo y acá aparece dónde caés entre quienes respondieron.',
    plazo: 'Elegí tu plazo y acá aparece cuántos encuestados tienen el mismo.',
    frecuencia: 'Elegí cada cuánto te actualizan y acá aparece cuántos encuestados están igual.',
    indice: 'Elegí el índice y acá aparece cuántos encuestados usan el mismo.',
    mediacion: 'Elegí a quién le alquilás y acá aparece cuántos encuestados alquilan igual.',
    recorto: 'Respondé sí o no y acá aparece qué contestaron los encuestados.',
    recortes: 'Marcá en qué recortaste y acá aparece qué tan mencionado fue cada rubro.',
    futuro: 'Elegí qué esperás y acá aparece cuántos encuestados esperan lo mismo.'
  };

  /* ---------------------------------------------------------------- armado de las seis preguntas */

  function armarPreguntas() {
    var h = '';

    // 1. Alquiler e ingreso
    var tramos = '<div class="ops" id="f-tramo" role="radiogroup" aria-labelledby="t-1" hidden>';
    P.forEach(function (it, i) { tramos += opcion('radio', 'tramo', String(i), it.k); });
    tramos += '</div>';

    h += seccion(1, bloque({
      id: 'ingreso',
      vos: cabecera(1, '¿Cuánto de tu ingreso se va en el alquiler?') +
        '<p class="ayuda">Escribí los dos montos y la cuenta se hace acá mismo. No se guardan ni salen de esta pantalla. Si preferís no escribir montos, elegí un tramo.</p>' +
        '<div class="modo" role="radiogroup" aria-label="Cómo querés responder">' +
        '<label class="op"><input type="radio" name="modo" value="montos" checked><span class="op-caja"><span class="op-txt">Escribir montos</span></span></label>' +
        '<label class="op"><input type="radio" name="modo" value="tramo"><span class="op-caja"><span class="op-txt">Elegir un tramo</span></span></label>' +
        '</div>' +
        '<form class="montos" id="f-montos" novalidate>' +
        '<div class="campo"><label for="i-alquiler">Alquiler mensual</label>' +
        '<div class="campo-caja"><span aria-hidden="true">$</span><input id="i-alquiler" type="text" inputmode="numeric" autocomplete="off" aria-describedby="montos-aviso"></div></div>' +
        '<div class="campo"><label for="i-ingreso">Ingreso mensual del hogar</label>' +
        '<div class="campo-caja"><span aria-hidden="true">$</span><input id="i-ingreso" type="text" inputmode="numeric" autocomplete="off" aria-describedby="montos-aviso"></div></div>' +
        '<p class="aviso" id="montos-aviso" role="status" hidden></p>' +
        '<button type="submit" class="btn btn-claro">Ver mi reflejo</button>' +
        '</form>' +
        tramos +
        '<div id="vos-ingreso"></div>'
    }));

    // 2. Plazo
    h += seccion(2, bloque({
      id: 'plazo',
      vos: cabecera(2, '¿Por cuánto tiempo es tu contrato?') + radios('plazo', D.contrato.plazo, {}, 'c2', 't-2')
    }));

    // 3. Actualización: frecuencia e índice
    h += seccion(3,
      bloque({
        id: 'frecuencia',
        vos: cabecera(3, '¿Cada cuánto te actualizan el alquiler?') + radios('frecuencia', D.contrato.frecuenciaActualizacion, FREC, 'c2', 't-3')
      }) +
      bloque({
        id: 'indice',
        vos: '<h3 id="t-3b">¿Y con qué índice?</h3>' + radios('indice', D.contrato.indice, INDICE, 'c2', 't-3b')
      })
    );

    // 4. Mediación
    h += seccion(4, bloque({
      id: 'mediacion',
      vos: cabecera(4, '¿A quién le alquilás?') + radios('mediacion', D.vivienda.mediacion, MEDIACION, '', 't-4')
    }));

    // 5. Recortes
    var casillas = '<div class="ops fluido" role="group" aria-labelledby="t-5b">';
    D.pago.recortes.items.forEach(function (it) { casillas += opcion('checkbox', 'recortes', it.k, it.k); });
    casillas += '</div>';

    h += seccion(5,
      bloque({
        id: 'recorto',
        vos: cabecera(5, '¿Recortaste otros gastos para poder pagar el alquiler?') + radios('recorto', D.pago.recorto, RECORTO, 'c2', 't-5')
      }) +
      bloque({
        id: 'recortes',
        oculto: true,
        vos: '<h3 id="t-5b">¿En qué recortaste?</h3><p class="ayuda">Podés marcar más de uno.</p>' + casillas
      })
    );

    // 6. Futuro
    h += seccion(6, bloque({
      id: 'futuro',
      vos: cabecera(6, '¿Qué esperás para dentro de cinco años?') + radios('futuro', D.futuro.expectativa5Anios, FUTURO, '', 't-6')
    }));

    $('#preguntas').innerHTML = h;
  }

  /* ---------------------------------------------------------------- pintar resultados */

  function poner(cont, html, animar) {
    cont.classList.remove('animar');
    cont.innerHTML = html;
    if (animar && !reduceMov) {
      void cont.offsetWidth; // reinicia la animación
      cont.classList.add('animar');
    }
  }

  function anunciar(texto) {
    var a = $('#anuncio');
    a.textContent = '';
    window.setTimeout(function () { a.textContent = texto; }, 60);
  }

  function mostrarBorrar(id, visible) {
    var b = $('[data-borrar="' + id + '"]');
    if (b) b.hidden = !visible;
  }

  /* En celular, si el resultado quedó debajo de la pantalla, lo asoma (solo si se respondió con el dedo o el mouse). */
  function asomar(id) {
    if (!conPuntero) return;
    var el = $('#r-' + id);
    if (!el) return;
    var r = el.getBoundingClientRect();
    var limite = window.innerHeight - 68 - 12;
    var falta = (r.top + 230) - limite;
    if (falta <= 0) return;
    var tope = Math.max(0, r.top - 70);
    window.scrollBy({ top: Math.min(falta, tope), behavior: reduceMov ? 'auto' : 'smooth' });
  }

  /* ----- 1. Ingreso ----- */

  function parseMonto(s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return null;
    s = s.split(',')[0];                       // descarta centavos escritos con coma
    var d = s.replace(/\D/g, '').slice(0, 13); // los puntos se leen como separador de miles
    if (!d) return null;
    var n = parseInt(d, 10);
    return isFinite(n) ? n : null;
  }

  function calcIngreso() {
    if (estado.modo === 'tramo') {
      if (estado.tramo === null) return { ok: false, aviso: '' };
      return { ok: true, origen: 'tramo', idx: estado.tramo, tramo: P[estado.tramo] };
    }
    var a = estado.alquiler, i = estado.ingreso;
    if (a === null && i === null) return { ok: false, aviso: '' };
    if (a === null) return { ok: false, aviso: 'Falta el alquiler mensual para hacer la cuenta.' };
    if (i === null) return { ok: false, aviso: 'Falta el ingreso mensual del hogar para hacer la cuenta.' };
    if (i === 0) return { ok: false, aviso: 'Con ingreso en cero no se puede calcular un porcentaje. Si querés, elegí un tramo.' };
    if (a === 0) return { ok: false, aviso: 'Con alquiler en cero no hay porcentaje para comparar. Si no pagás vos el alquiler, podés marcarlo en «Elegir un tramo».' };
    var p = a / i * 100;
    var r = Math.round(p);
    // Cortes según las etiquetas del reporte: menos del 30%, entre 30 y 50%, la mitad (50%), hasta 75%, más del 75%.
    var idx = r < 30 ? 1 : r < 50 ? 2 : r === 50 ? 3 : r <= 75 ? 4 : 5;
    return { ok: true, origen: 'montos', pct: p, red: r, idx: idx, tramo: P[idx], exceso: a > i };
  }

  function etiquetaPct(r) {
    if (r.red > 100) return 'Más del 100%';
    if (r.red < 1) return 'Menos del 1%';
    return r.red + '%';
  }

  function pintarVosIngreso(r) {
    var aviso = $('#montos-aviso');
    var caja = $('#vos-ingreso');
    var hayAviso = estado.modo === 'montos' && !r.ok && r.aviso;
    aviso.hidden = !hayAviso;
    aviso.textContent = hayAviso ? r.aviso : '';

    if (!r.ok || r.origen !== 'montos') { caja.innerHTML = ''; return; }

    var ancho = Math.max(0, Math.min(100, r.pct));
    var grande = r.red > 100 ? '+100%' : r.red < 1 ? '<1%' : r.red + '%';
    var h = '<div class="vos-res">' +
      '<p class="vos-cifra"><span class="num" aria-hidden="true">' + esc(grande) + '</span>' +
      '<span class="txt"><span class="sr">' + esc(etiquetaPct(r)) + ' </span>de tu ingreso va al alquiler</span></p>' +
      '<div class="medidor" aria-hidden="true"><div class="pista"><i style="width:' + ancho.toFixed(1) + '%"></i><b></b></div>' +
      '<div class="escala"><span>0</span><span>la mitad</span><span>todo el ingreso</span></div></div>';
    if (r.exceso) {
      h += '<p class="aviso">El alquiler que escribiste es mayor que el ingreso. Lo ubicamos en el tramo más alto; si fue un error de tipeo, corregí los montos.</p>';
    } else if (r.red >= 1) {
      h += '<p class="vos-nota">De cada $100 que entran al hogar, $' + r.red + ' van al alquiler.</p>';
    }
    caja.innerHTML = h + '</div>';
  }

  function claseGrupo(it) {
    return it.grupo === 'no paga' ? 'g-np' : it.grupo === 'mitad o más' ? 'g-mitad' : '';
  }

  function tiraHTML(idxVos) {
    var grupos = [];
    P.forEach(function (it, i) {
      var u = grupos[grupos.length - 1];
      if (u && u.g === it.grupo) u.items.push({ it: it, i: i });
      else grupos.push({ g: it.grupo, items: [{ it: it, i: i }] });
    });
    var alt = 'Los encuestados, ordenados de menor a mayor parte del ingreso destinada al alquiler: ' +
      P.map(function (it) { return it.k + ', ' + pct(it.v); }).join('; ') + '.' +
      (idxVos !== null ? ' Tu tramo: ' + P[idxVos].k + '.' : '');
    var h = '<div class="tira" role="img" aria-label="' + esc(alt) + '">';
    grupos.forEach(function (gr) {
      var total = gr.items.reduce(function (a, o) { return a + o.it.v; }, 0);
      var esMitad = gr.g === 'mitad o más';
      h += '<div class="tira-grupo' + (esMitad ? ' con-llave' : '') + '" style="flex-grow:' + total.toFixed(1) + '"><div class="tira-segs">';
      gr.items.forEach(function (o) {
        h += '<div class="seg ' + claseGrupo(o.it) + '" style="flex-grow:' + o.it.v + '">' +
          (o.i === idxVos ? '<span class="pin">Vos</span>' : '') + '</div>';
      });
      h += '</div><p class="tira-llave">' + (esMitad ? 'La mitad o más: ' + pct(MITAD.v) : '&nbsp;') + '</p></div>';
    });
    return h + '</div>';
  }

  var ingresoPintado = null;

  function pintarIngreso(forzarAnim) {
    var r = calcIngreso();
    pintarVosIngreso(r);
    var cont = $('#r-ingreso');
    var tocado = estado.modo === 'tramo' ? estado.tramo !== null : (estado.alquiler !== null || estado.ingreso !== null);
    mostrarBorrar('ingreso', tocado);

    if (!r.ok) {
      poner(cont, vacio(VACIOS.ingreso), false);
      ingresoPintado = null;
      actualizarNav();
      return;
    }

    var t = r.tramo, g = t.grupo;
    var esMitad = g === 'mitad o más';
    var notaMitad = '<p class="nota">' + pct(MITAD.v) + ': elaboración propia sobre el reporte. ' + esc(MITAD.nota) + '</p>';
    var frase, h;

    if (esMitad) {
      frase = 'de los encuestados destina, como vos, la mitad o más de su ingreso al alquiler.';
      h = cifraHTML(pct(MITAD.v), frase) +
        '<p class="res-sub">Tu tramo, «' + esc(t.k) + '», reúne al ' + pct(t.v) + ' de los encuestados.</p>' + notaMitad;
    } else if (g === 'un tercio a la mitad') {
      frase = 'de los encuestados destina, como vos, entre un tercio y la mitad de su ingreso al alquiler.';
      h = cifraHTML(pct(t.v), frase) +
        '<p class="res-sub">Otro ' + pct(MITAD.v) + ' de los encuestados destina la mitad o más.</p>' + notaMitad;
    } else if (g === 'menos de un tercio') {
      var U = D.pago.masDeUnTercio;
      var suma = P.filter(function (it) { return it.grupo === 'un tercio a la mitad' || it.grupo === 'mitad o más'; })
        .map(function (it) { return coma(it.v); }).join(' + ');
      frase = 'de los encuestados destina, como vos, menos de un tercio de su ingreso al alquiler.';
      h = cifraHTML(pct(t.v), frase) +
        '<p class="res-sub">El ' + pct(U.v) + ' de los encuestados destina un tercio o más.</p>' +
        '<p class="nota">' + pct(U.v) + ': elaboración propia sobre el reporte (' + suma + ').</p>';
    } else {
      frase = 'de los encuestados tampoco se hace cargo del pago del alquiler.';
      h = cifraHTML(pct(t.v), frase) +
        '<p class="res-sub">El ' + pct(MITAD.v) + ' de los encuestados destina la mitad o más de su ingreso.</p>' + notaMitad;
    }

    h += filasTit('Los ' + N + ', de menor a mayor esfuerzo · % de encuestados') +
      tiraHTML(r.idx) +
      filasHTML(P, [t.k], { barras: false, muestras: claseGrupo }) +
      '<p class="nota">' + esc(D.pago.en2023.replace('los inquilinos', 'los encuestados')) + '</p>';

    var clave = r.idx + '/' + r.origen;
    poner(cont, h, forzarAnim || ingresoPintado === null || ingresoPintado.split('/')[0] !== String(r.idx));
    if (ingresoPintado !== clave) anunciar(pct(esMitad ? MITAD.v : t.v) + ' ' + frase);
    ingresoPintado = clave;
    actualizarNav();
  }

  /* ----- preguntas de una sola opción ----- */

  function pintarSimple(id, lista, mapa, o) {
    o = o || {};
    var cont = $('#r-' + id);
    var sel = estado[id];
    mostrarBorrar(id, sel !== null);
    if (sel === null) {
      poner(cont, vacio(VACIOS[id]), false);
      actualizarNav();
      return;
    }
    var it = buscar(lista, sel);
    var m = moda(lista);
    var frase = 'de los encuestados ' + (o.frase ? o.frase(it) : meta(mapa, it.k).frase);
    var h = cifraHTML(pct(it.v), frase);
    if (it.k === m.k) {
      h += '<p class="res-sub">Es la respuesta más frecuente del sondeo.</p>';
    } else {
      h += '<p class="res-sub">La respuesta más frecuente fue «' + esc(o.nombres && o.nombres[m.k] ? o.nombres[m.k] : nombre(m.k)) +
        '»: ' + pct(m.v) + ' de los encuestados.</p>';
    }
    if (o.antes) h += o.antes(it);
    h += filasTit(o.titulo || ('Cómo respondieron los ' + N + ' · % de encuestados')) + filasHTML(lista, [sel], { nombres: o.nombres });
    if (o.despues) h += o.despues(it);
    poner(cont, h, true);
    anunciar(pct(it.v) + ' ' + frase);
    actualizarNav();
    asomar(id);
  }

  function pintarPlazo() {
    var c = buscarTema('Plazo de contrato más frecuente');
    pintarSimple('plazo', D.contrato.plazo, {}, {
      frase: function (it) { return 'tiene, como vos, un contrato de ' + minus(it.k) + '.'; },
      antes: function () {
        return c ? '<p class="res-sub">En el sondeo de 2023, el plazo más frecuente era de ' + esc(c.y2023) + '.</p>' : '';
      }
    });
  }

  function buscarTema(tema) {
    return D.comparacion2023.filter(function (x) { return x.tema === tema; })[0] || null;
  }

  function pintarFrecuencia() {
    var A = D.contrato.actualizaCada4MesesOMenos;
    pintarSimple('frecuencia', D.contrato.frecuenciaActualizacion, FREC, {
      antes: function (it) {
        var dentro = FREC_4_O_MENOS.indexOf(it.k) !== -1;
        return '<p class="res-sub">' + (dentro
          ? 'Sos parte del ' + pct(A.v) + ' de los encuestados al que le actualizan cada cuatro meses o menos.'
          : 'Al ' + pct(A.v) + ' de los encuestados le actualizan cada cuatro meses o menos.') + '</p>' +
          '<p class="nota">' + pct(A.v) + ': elaboración propia sobre el reporte (' + esc(A.nota) + ').</p>';
      }
    });
  }

  function pintarIndice() { pintarSimple('indice', D.contrato.indice, INDICE); }

  function pintarMediacion() { pintarSimple('mediacion', D.vivienda.mediacion, MEDIACION); }

  /* ----- 5. Recortes ----- */

  function pintarRecorto() {
    var R = D.pago.recortes;
    var top = R.items.reduce(function (a, it) { return !a || it.v > a.v ? it : a; }, null);
    var nombres = { 'Sí': RECORTO['Sí'].fila, 'No': RECORTO['No'].fila };
    pintarSimple('recorto', D.pago.recorto, RECORTO, {
      nombres: nombres,
      antes: function (it) {
        if (it.k === 'Sí') return '';
        return '<p class="res-sub">Entre quienes sí recortaron, lo más nombrado fue «' + esc(minus(top.k)) + '»: ' +
          aprox(top.v) + ' menciones (respuesta múltiple; cantidad leída del eje del gráfico del reporte).</p>';
      }
    });
  }

  var recortesPintado = false;

  function pintarRecortes() {
    var R = D.pago.recortes;
    var cont = $('#r-recortes');
    var sel = estado.recortes;
    mostrarBorrar('recortes', sel.length > 0);
    if (!sel.length) {
      poner(cont, vacio(VACIOS.recortes), false);
      recortesPintado = false;
      return;
    }
    var top = null;
    R.items.forEach(function (it) { if (sel.indexOf(it.k) !== -1 && (!top || it.v > top.v)) top = it; });
    var frase = 'menciones tuvo «' + minus(top.k) + '» entre los encuestados' +
      (sel.length > 1 ? ': de lo que marcaste, es lo más nombrado.' : '.');
    var h = '<p class="res-cifra"><span class="num-pre">aprox.</span>' +
      '<span class="num">' + top.v + '</span><span class="txt">' + esc(frase) + '</span></p>' +
      '<p class="res-sub">Marcaste ' + sel.length + ' de los ' + R.items.length + ' rubros que releva el sondeo.</p>' +
      filasTit('En qué recortaron · menciones, respuesta múltiple') +
      filasHTML(R.items, sel, { max: maximo(R.items), fmt: aprox }) +
      '<p class="nota">Cantidades aproximadas, leídas del eje del gráfico: el reporte no publica el número exacto. Sirven para ordenar y dar proporción.</p>';
    poner(cont, h, !recortesPintado);
    if (!recortesPintado) asomar('recortes');
    recortesPintado = true;
    anunciar('Aproximadamente ' + top.v + ' ' + frase);
  }

  /* ----- 6. Futuro ----- */

  function paradojaHTML() {
    var F = D.futuro;
    var como = moda(F.comoConseguirla.items);
    return '<div class="paradoja"><p class="rot">/ La paradoja del crédito /</p>' +
      '<p class="paradoja-frase">' + esc(F.paradoja) + '</p>' +
      '<p class="res-sub">Entre los encuestados que aspiran a una vivienda propia, el ' + pct(como.v) + ' piensa en ' + esc(minus(como.k)) + '.</p>' +
      filasTit('Con qué medios piensan conseguirla · menciones, respuesta múltiple') +
      filasHTML(F.medios.items, [], { max: maximo(F.medios.items), fmt: aprox }) +
      '<p class="nota">Cantidades aproximadas, leídas del eje del gráfico del reporte: sirven para ordenar, no para citar con precisión.</p></div>';
  }

  function pintarFuturo() {
    var propia = 'Vivir en una vivienda propia';
    var itPropia = buscar(D.futuro.expectativa5Anios, propia);
    pintarSimple('futuro', D.futuro.expectativa5Anios, FUTURO, {
      despues: function (it) {
        if (it.k === propia) return paradojaHTML();
        return itPropia ? '<p class="res-sub" style="margin-top:22px">El ' + pct(itPropia.v) + ' de los encuestados espera vivir en una vivienda propia. ' + esc(D.futuro.paradoja) + '</p>' : '';
      }
    });
  }

  var PINTAR = {
    plazo: pintarPlazo, frecuencia: pintarFrecuencia, indice: pintarIndice,
    mediacion: pintarMediacion, recorto: pintarRecorto, futuro: pintarFuturo
  };

  /* ---------------------------------------------------------------- cierre: ficha, texto y hallazgos */

  function paresFicha() {
    var r = calcIngreso();
    var mPlazo = moda(D.contrato.plazo);
    var mFrec = moda(D.contrato.frecuenciaActualizacion);
    var mInd = moda(D.contrato.indice);
    var mMed = moda(D.vivienda.mediacion);
    var mRec = moda(D.pago.recorto);
    var mFut = moda(D.futuro.expectativa5Anios);

    function par(sel, m, vos, et, vosEt) {
      return { vos: sel === null ? null : vos, vosEt: vosEt || '', num: pct(m.v), et: et, igual: sel === null ? null : sel === m.k };
    }

    var nRub = estado.recortes.length;
    return [
      { rot: 'Ingreso', pares: [{
        vos: r.ok ? (r.origen === 'montos' ? etiquetaPct(r) : TRAMO_CORTO[r.idx]) : null,
        vosEt: r.ok && r.origen === 'montos' ? 'de mi ingreso' : '',
        num: pct(MITAD.v) + '*', et: 'La mitad o más',
        igual: r.ok ? r.tramo.grupo === 'mitad o más' : null
      }] },
      { rot: 'Plazo', pares: [par(estado.plazo, mPlazo, estado.plazo, mPlazo.k)] },
      { rot: 'Ajustes', pares: [
        par(estado.frecuencia, mFrec, estado.frecuencia === null ? '' : corto(FREC, estado.frecuencia), corto(FREC, mFrec.k)),
        par(estado.indice, mInd, estado.indice === null ? '' : corto(INDICE, estado.indice), corto(INDICE, mInd.k))
      ] },
      { rot: 'A quién', pares: [par(estado.mediacion, mMed, estado.mediacion === null ? '' : corto(MEDIACION, estado.mediacion), corto(MEDIACION, mMed.k))] },
      { rot: 'Recortes', pares: [par(estado.recorto, mRec,
        estado.recorto === 'Sí' ? 'Sí, recorté' : 'No recorté',
        meta(RECORTO, mRec.k).fila || mRec.k,
        estado.recorto === 'Sí' && nRub ? (nRub === 1 ? 'en 1 rubro' : 'en ' + nRub + ' rubros') : '')] },
      { rot: 'Futuro', pares: [par(estado.futuro, mFut, estado.futuro === null ? '' : corto(FUTURO, estado.futuro), corto(FUTURO, mFut.k))] }
    ];
  }

  function pintarFicha() {
    var filas = paresFicha();
    var resp = 0, igual = 0;
    var h = '<figure class="ficha" id="ficha-captura">' +
      '<div class="ficha-cab"><p class="rot">/ Data Encuentro / Alquileres /</p><p class="ficha-tit">¿Y vos cómo alquilás?</p></div>' +
      '<table><caption class="sr">Tus respuestas al lado de la respuesta más frecuente del sondeo</caption>' +
      '<colgroup><col class="c1"><col class="c2"><col class="c3"></colgroup>' +
      '<thead><tr><th scope="col"><span class="sr">Pregunta</span></th><th scope="col" class="c-vos">Vos</th>' +
      '<th scope="col" class="c-son">Los ' + N + ': lo más frecuente</th></tr></thead><tbody>';

    filas.forEach(function (f) {
      var vos = '', son = '';
      f.pares.forEach(function (p) {
        if (p.igual !== null) { resp++; if (p.igual) igual++; }
        vos += '<div class="f-linea">' + (p.vos === null
          ? '<span class="f-vos" aria-hidden="true">—</span><span class="f-marca">sin responder</span>'
          : '<span class="f-vos">' + esc(p.vos) + '</span>' + (p.vosEt ? '<span class="f-et">' + esc(p.vosEt) + '</span>' : '') + '<span class="f-marca">' + (p.igual ? '= igual' : '≠ distinto') + '</span>') + '</div>';
        son += '<div class="f-linea"><span class="f-num">' + esc(p.num) + '</span><span class="f-et">' + esc(p.et) + '</span></div>';
      });
      h += '<tr><th scope="row">' + esc(f.rot) + '</th><td class="c-vos">' + vos + '</td><td class="c-son">' + son + '</td></tr>';
    });

    var coin = resp === 0
      ? 'Todavía no respondiste ninguna pregunta'
      : 'Coincidís con lo más frecuente en ' + igual + ' de ' + resp + (resp === 1 ? ' respuesta' : ' respuestas');

    h += '</tbody></table><figcaption class="ficha-pie"><p class="ficha-coin">' + coin + '</p>' +
      '<p class="ficha-fuente">' + esc(D.ficha.titulo) + '. ' + esc(D.ficha.fuente) + '. ' + N + ' casos, muestra no probabilística, ' +
      esc(D.ficha.relevamiento) + '. * Elaboración propia sobre el reporte. Prototipo de divulgación no oficial.</p>' +
      '</figcaption></figure>';
    $('#ficha').innerHTML = h;
  }

  function textoCompartir() {
    var L = [];
    var r = calcIngreso();
    var cab = '¿Y vos cómo alquilás? Me comparé con los ' + N + ' inquilinos que respondieron el ' + D.ficha.titulo +
      ' (' + D.ficha.fuente + ', ' + D.ficha.edicion + ')';

    if (r.ok) {
      if (r.idx === 0) L.push('Ingreso: no pago yo el alquiler, igual que el ' + pct(r.tramo.v) + ' de los encuestados.');
      else L.push('Ingreso: destino ' + (r.origen === 'montos' ? (r.red > 100 || r.red < 1 ? minus(etiquetaPct(r)) : 'el ' + r.red + '%') + ' de mi ingreso' : TRAMO_FRASE[r.idx]) +
        ' al alquiler. El ' + pct(MITAD.v) + ' de los encuestados destina la mitad o más.');
    }
    function linea(rot, sel, lista, txt) {
      if (sel === null) return;
      var it = buscar(lista, sel);
      if (it) L.push(rot + ': ' + txt + ', igual que el ' + pct(it.v) + ' de los encuestados.');
    }
    linea('Contrato', estado.plazo, D.contrato.plazo, estado.plazo === null ? '' : minus(estado.plazo));
    linea('Actualización', estado.frecuencia, D.contrato.frecuenciaActualizacion, estado.frecuencia === null ? '' : minus(corto(FREC, estado.frecuencia)));
    linea('Índice', estado.indice, D.contrato.indice, estado.indice === null ? '' : corto(INDICE, estado.indice));
    linea('Alquilo a', estado.mediacion, D.vivienda.mediacion, estado.mediacion === null ? '' : minus(corto(MEDIACION, estado.mediacion)));
    linea('Recorté otros gastos para pagar', estado.recorto, D.pago.recorto, estado.recorto === null ? '' : minus(estado.recorto));
    linea('En cinco años espero', estado.futuro, D.futuro.expectativa5Anios, estado.futuro === null ? '' : minus(corto(FUTURO, estado.futuro)));

    var t = L.length ? cab + ':\n' + L.map(function (x) { return '· ' + x; }).join('\n') + '\nLos porcentajes hablan de quienes respondieron el sondeo (muestra no probabilística).'
      : '¿Y vos cómo alquilás? Seis preguntas para compararte con los ' + N + ' inquilinos que respondieron el ' + D.ficha.titulo +
        ' (' + D.ficha.fuente + ', ' + D.ficha.edicion + '). No se guarda ni se envía nada.';
    if (/^https?:$/.test(window.location.protocol)) t += '\n' + window.location.href.split('#')[0];
    return t;
  }

  var hallazgosListos = false;

  function pintarHallazgos() {
    if (hallazgosListos) return;
    hallazgosListos = true;

    function hz(num, txt, mas) {
      return '<article class="hz"><p><span class="num">' + esc(num) + '</span><span class="txt">' + esc(txt) + '</span></p>' + (mas || '') + '</article>';
    }

    var prob = D.problemas.principal;
    var gar = buscar(prob, 'Garantías requeridas');
    var pre = buscar(prob, 'Precios');
    var req = buscar(prob, 'Requisitos en general y abusos de inmobiliarias');
    var ley = D.ley.percepcion;
    var dificil = buscar(ley, 'Es más difícil alquilar');
    var alDia = buscar(D.pago.ultimoPago, 'Está al día');
    var masDificil = buscar(D.pago.vsFeb2025, 'Más difícil');
    var dej = D.contrato.dejaronDeAlquilar;
    var motivo = moda(dej.motivos);

    var h = '';
    h += hz(pct(gar.v), 'de los encuestados señala las garantías requeridas como el principal problema al alquilar.',
      '<p class="hz-mas">Después vienen los precios (' + pct(pre.v) + ') y los requisitos en general y abusos de inmobiliarias (' + pct(req.v) +
      '). Según el reporte, las garantías ya eran el primer problema en 2023.</p>');

    h += hz(pct(dificil.v), 'de los encuestados dice que es más difícil alquilar desde que se derogó la Ley de Alquileres, en diciembre de 2023.',
      filasTit('Qué cambió tras la derogación · % de encuestados') + filasHTML(ley, []));

    h += hz(pct(alDia.v), 'de los encuestados está al día con el pago del alquiler.',
      '<p class="hz-mas">Pero al ' + pct(masDificil.v) + ' de los encuestados le resulta más difícil pagarlo que en febrero de 2025.</p>');

    h += hz(pct(dej.totalPct), 'de los encuestados dejó de alquilar respecto del año anterior.',
      '<p class="hz-mas">De ese grupo, el ' + pct(motivo.v) + ' lo atribuye a la ' + esc(minus(motivo.k)) + '.</p>' +
      '<p class="aviso">' + esc(dej.advertencia) + '</p>');

    $('#hallazgos').innerHTML = h;
  }

  function pintarCierre() {
    pintarFicha();
    pintarHallazgos();
    $('#compartir-texto').textContent = textoCompartir();
    $('#compartir-estado').textContent = '';
  }

  function copiarViejo(texto) {
    return new Promise(function (ok, mal) {
      var ta = doc.createElement('textarea');
      ta.value = texto;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      doc.body.appendChild(ta);
      ta.select();
      var hecho = false;
      try { hecho = doc.execCommand('copy'); } catch (e) { hecho = false; }
      doc.body.removeChild(ta);
      if (hecho) ok(); else mal();
    });
  }

  function copiar(texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(texto).catch(function () { return copiarViejo(texto); });
    }
    return copiarViejo(texto);
  }

  function copiarYAvisar() {
    var estadoEl = $('#compartir-estado');
    copiar(textoCompartir()).then(function () {
      estadoEl.textContent = 'Texto copiado. Pegalo donde quieras compartirlo.';
    }, function () {
      estadoEl.textContent = 'No se pudo copiar solo. Seleccioná el texto de abajo y copialo a mano.';
    });
  }

  /* ---------------------------------------------------------------- navegación */

  function respondido(n) {
    switch (n) {
      case 1: return calcIngreso().ok;
      case 2: return estado.plazo !== null;
      case 3: return estado.frecuencia !== null || estado.indice !== null;
      case 4: return estado.mediacion !== null;
      case 5: return estado.recorto !== null;
      case 6: return estado.futuro !== null;
      default: return false;
    }
  }

  function actualizarNav() {
    var n = estado.paso;
    var sig = $('#btn-sig');
    if (n >= 1 && n <= TOTAL) {
      sig.textContent = n === TOTAL ? 'Ver mi ficha' : (respondido(n) ? 'Siguiente' : 'Saltear');
      $('#prog-txt').innerHTML = '<span class="sr">Pregunta </span>' + n + '<span aria-hidden="true"> / </span><span class="sr"> de </span>' + TOTAL;
    } else if (n === TOTAL + 1) {
      sig.textContent = 'Reiniciar';
      $('#prog-txt').textContent = 'Tu ficha';
    }
    $$('.prog-marcas i').forEach(function (m, i) {
      m.className = i + 1 === n ? 'actual' : (respondido(i + 1) ? 'hecho' : '');
    });
  }

  function irA(n) {
    estado.paso = n;
    $$('.paso').forEach(function (s) { s.hidden = Number(s.getAttribute('data-paso')) !== n; });
    $('#nav').hidden = n === 0;
    doc.body.classList.toggle('con-nav', n !== 0);
    if (n === TOTAL + 1) pintarCierre();
    actualizarNav();
    window.scrollTo(0, 0);
    var h = n === 0 ? $('#titulo') : $('#t-' + n);
    if (h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
  }

  function desmarcar(name) {
    $$('input[name="' + name + '"]').forEach(function (i) { i.checked = false; });
  }

  function borrar(id) {
    if (id === 'ingreso') {
      estado.alquiler = null; estado.ingreso = null; estado.tramo = null;
      $('#i-alquiler').value = ''; $('#i-ingreso').value = '';
      desmarcar('tramo');
      pintarIngreso();
    } else if (id === 'recortes') {
      estado.recortes = [];
      desmarcar('recortes');
      pintarRecortes();
    } else {
      estado[id] = null;
      desmarcar(id);
      if (id === 'recorto') {
        estado.recortes = [];
        desmarcar('recortes');
        $('#e-recortes').hidden = true;
        pintarRecortes();
      }
      PINTAR[id]();
    }
    var primero = $('#e-' + id + ' input:not([name="modo"])') || $('#e-' + id + ' input');
    if (id === 'ingreso' && estado.modo === 'tramo') primero = $('#f-tramo input');
    if (primero) primero.focus();
    anunciar('Respuesta borrada.');
  }

  function reiniciar() {
    estado = estadoInicial();
    $$('#preguntas input').forEach(function (i) {
      if (i.type === 'text') i.value = '';
      else i.checked = i.name === 'modo' && i.value === 'montos';
    });
    $('#f-montos').hidden = false;
    $('#f-tramo').hidden = true;
    $('#e-recortes').hidden = true;
    pintarIngreso();
    Object.keys(PINTAR).forEach(function (k) { PINTAR[k](); });
    pintarRecortes();
    irA(0);
  }

  /* ---------------------------------------------------------------- eventos */

  function alCambiar(e) {
    var el = e.target;
    if (!el || el.tagName !== 'INPUT') return;
    var name = el.name;

    if (name === 'modo') {
      estado.modo = el.value;
      $('#f-montos').hidden = estado.modo !== 'montos';
      $('#f-tramo').hidden = estado.modo !== 'tramo';
      pintarIngreso(true);
    } else if (name === 'tramo') {
      estado.tramo = Number(el.value);
      pintarIngreso(true);
      asomar('ingreso');
    } else if (name === 'recortes') {
      estado.recortes = $$('input[name="recortes"]:checked').map(function (i) { return i.value; });
      pintarRecortes();
    } else if (name === 'recorto') {
      estado.recorto = el.value;
      var si = estado.recorto === 'Sí';
      if (!si) { estado.recortes = []; desmarcar('recortes'); }
      $('#e-recortes').hidden = !si;
      pintarRecortes();
      pintarRecorto();
    } else if (PINTAR[name]) {
      estado[name] = el.value;
      PINTAR[name]();
    }
  }

  function alEscribir(e) {
    var el = e.target;
    if (el.id !== 'i-alquiler' && el.id !== 'i-ingreso') return;
    var limpio = el.value.replace(/[^\d.,\s]/g, '');
    if (limpio !== el.value) el.value = limpio;
    estado[el.id === 'i-alquiler' ? 'alquiler' : 'ingreso'] = parseMonto(el.value);
    pintarIngreso();
  }

  function alSalir(e) {
    var el = e.target;
    if (el.id !== 'i-alquiler' && el.id !== 'i-ingreso') return;
    var n = parseMonto(el.value);
    el.value = n === null ? '' : miles(n);
  }

  function iniciar() {
    // Cifras del HTML estático, leídas de datos.js
    $$('[data-cifra]').forEach(function (el) {
      var v = leer(el.getAttribute('data-cifra'));
      if (v == null) return;
      var f = el.getAttribute('data-fmt');
      if (f === 'pct') v = pct(v);
      else if (f === 'lista') v = v.join(' y ');
      else if (f === 'frase') v = v.charAt(0).toUpperCase() + v.slice(1) + '.';
      el.textContent = v;
    });

    armarPreguntas();

    var preguntas = $('#preguntas');
    preguntas.addEventListener('change', alCambiar);
    preguntas.addEventListener('input', alEscribir);
    preguntas.addEventListener('focusout', alSalir);
    preguntas.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-borrar]') : null;
      if (b) borrar(b.getAttribute('data-borrar'));
    });
    $('#f-montos').addEventListener('submit', function (e) {
      e.preventDefault();
      estado.alquiler = parseMonto($('#i-alquiler').value);
      estado.ingreso = parseMonto($('#i-ingreso').value);
      pintarIngreso(true);
      if (calcIngreso().ok) {
        // El foco pasa al resultado: cierra el teclado en celular y deja a quien usa teclado o lector donde aparece la comparación.
        conPuntero = true;
        try { $('#r-ingreso').focus({ preventScroll: true }); } catch (err) { $('#r-ingreso').focus(); }
        asomar('ingreso');
      } else if (!$('#montos-aviso').textContent) {
        var av = $('#montos-aviso');
        av.hidden = false;
        av.textContent = 'Escribí el alquiler y el ingreso para hacer la cuenta, o elegí un tramo. También podés saltear la pregunta.';
      }
    });

    $('#btn-empezar').addEventListener('click', function () { irA(1); });
    $('#btn-ant').addEventListener('click', function () { irA(Math.max(0, estado.paso - 1)); });
    $('#btn-sig').addEventListener('click', function () {
      if (estado.paso === TOTAL + 1) reiniciar(); else irA(estado.paso + 1);
    });

    if (navigator.share) {
      var bc = $('#btn-compartir');
      bc.hidden = false;
      bc.addEventListener('click', function () {
        navigator.share({ title: '¿Y vos cómo alquilás?', text: textoCompartir() }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copiarYAvisar();
        });
      });
    }
    $('#btn-copiar').addEventListener('click', copiarYAvisar);
  }

  iniciar();
})();
