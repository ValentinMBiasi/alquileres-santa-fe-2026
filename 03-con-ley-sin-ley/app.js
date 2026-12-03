/*
 * Con ley / sin ley — comparador 2023 vs 2026.
 * Todas las cifras salen de window.DATOS (datos.js). Acá no se escribe ningún número del reporte a mano:
 * solo se formatean, se ordenan y se dibujan.
 */
(function () {
  'use strict';

  var D = window.DATOS;
  var doc = document;

  if (!D) {
    var aviso = doc.createElement('p');
    aviso.className = 'sin-js';
    aviso.textContent = 'No se pudo cargar datos.js. Revisá que el archivo esté en la misma carpeta que index.html.';
    doc.body.insertBefore(aviso, doc.body.firstChild);
    return;
  }

  /* ---------- utilidades ---------- */

  function el(tag, attrs, hijos) {
    var n = doc.createElement(tag);
    var k;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null) continue;
        if (k === 'class') n.className = attrs[k];
        else if (k === 'text') n.textContent = attrs[k];
        else if (k === 'html') n.innerHTML = attrs[k];
        else n.setAttribute(k, attrs[k]);
      }
    }
    if (hijos != null) agregar(n, hijos);
    return n;
  }

  function agregar(n, hijos) {
    if (hijos == null || hijos === false) return n;
    if (Array.isArray(hijos)) { hijos.forEach(function (h) { agregar(n, h); }); return n; }
    if (typeof hijos === 'string' || typeof hijos === 'number') { n.appendChild(doc.createTextNode(String(hijos))); return n; }
    n.appendChild(hijos);
    return n;
  }

  function svg(tag, attrs) {
    var n = doc.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    return n;
  }

  function id(x) { return doc.getElementById(x); }

  /* Decimales con coma. nat: 21 -> "21", 7.9 -> "7,9". dec: siempre un decimal. */
  function nat(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function dec(v) { return v.toFixed(1).replace('.', ','); }
  function pct(v) { return nat(v) + '%'; }
  function pct1(v) { return dec(v) + '%'; }
  function conSigno(v) { return (v > 0 ? '+' : '−') + nat(Math.abs(v)); }

  function leer(ruta) {
    return ruta.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, D);
  }

  function buscar(lista, clave) {
    for (var i = 0; i < lista.length; i++) if (lista[i].k === clave) return lista[i];
    return null;
  }

  function mayus(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* Para meter una nota entre paréntesis en medio de una oración: minúscula inicial y sin punto final. */
  function comoInciso(s) { s = s.replace(/\.\s*$/, ''); return s.charAt(0).toLowerCase() + s.slice(1); }

  /* "2 años (63,3%)" -> { principal: "2 años", sub: "63,3%" } */
  function partir(s) {
    var m = /^(.*?)\s*\((.*)\)\s*$/.exec(s);
    return m ? { principal: m[1], sub: m[2] } : { principal: s, sub: null };
  }

  var ROTULO_DERIVADO = 'elaboración propia sobre el reporte';

  /* ---------- enlaces de texto con datos ---------- */

  Array.prototype.forEach.call(doc.querySelectorAll('[data-dato]'), function (n) {
    var v = leer(n.getAttribute('data-dato'));
    if (v != null) n.textContent = String(v);
  });

  Array.prototype.forEach.call(doc.querySelectorAll('[data-cuenta]'), function (n) {
    var v = leer(n.getAttribute('data-cuenta'));
    if (v && v.length != null) n.textContent = String(v.length);
  });

  Array.prototype.forEach.call(doc.querySelectorAll('[data-cuenta-cambio]'), function (n) {
    var clave = n.getAttribute('data-cuenta-cambio');
    n.textContent = String(D.comparacion2023.filter(function (c) { return c.cambio === clave; }).length);
  });

  /* ---------- apertura: contexto de la ley ---------- */

  (function () {
    var c23 = id('contexto-23');
    var c26 = id('contexto-26');
    // El contexto son tres oraciones: la ley, la derogación y el sondeo 2023.
    var oraciones = D.ley.contexto.replace(/\.\s+(?=[A-ZÁÉÍÓÚ])/g, '.\n').split('\n');
    if (oraciones.length === 3) {
      agregar(c23, [el('p', { text: oraciones[0] }), el('p', { text: oraciones[2] })]);
      agregar(c26, el('p', { text: oraciones[1] }));
    } else {
      agregar(c23, el('p', { text: D.ley.contexto }));
    }
  })();

  /* ---------- piezas de gráfico ---------- */

  function signo(tipo) {
    var s = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    s.appendChild(svg('path', { d: tipo === 'igual' ? 'M5 9h14M5 15h14' : 'M4 12h15M13 6l6 6-6 6' }));
    return el('span', { class: 'signo signo--' + tipo, 'aria-hidden': 'true' }, s);
  }

  /* Barras horizontales: nombre, barra y cifra por fila. */
  function barras(items, op) {
    op = op || {};
    var max = op.max;
    var ul = el('ul', { class: 'barras' });
    items.forEach(function (it) {
      var tenue = op.resaltar ? !op.resaltar(it) : false;
      var ancho = Math.max(0, Math.min(100, (it.v / max) * 100));
      var pista = el('span', { class: 'barra-pista' }, [
        el('span', { class: 'barra-relleno', style: 'width:' + ancho.toFixed(2) + '%' }),
        el('span', { class: 'barra-v', text: pct1(it.v) })
      ]);
      var marca = op.marca ? op.marca(it) : null;
      ul.appendChild(el('li', { class: 'barra' + (tenue ? ' barra--tenue' : '') }, [
        el('span', { class: 'barra-k' }, [it.k, marca ? el('span', { class: 'barra-marca', text: marca }) : null]),
        pista
      ]));
    });
    return ul;
  }

  /* ---------- extras por fila del comparador ---------- */

  var NOTA_VERIFICAR = 'A confirmar con los autores. ' + D.problemas.verificar;

  var EXTRAS = {};

  EXTRAS['Plazo de contrato más frecuente'] = {
    viz: 'anios',
    n26: function () {
      var dos = buscar(D.contrato.plazo, '2 años');
      var tres = buscar(D.contrato.plazo, '3 años');
      return [pct1(dos.v) + ' de los encuestados de 2026 tiene un contrato de 2 años; ' + pct1(tres.v) + ' tiene uno de 3 años.'];
    }
  };

  EXTRAS['Poca oferta como principal problema'] = {
    ladoNota: 'n26',
    n26: function () {
      return ['Según el reporte, esta caída «podría estar relacionada» con la derogación de la ley. El reporte lo plantea como posibilidad, no como causa comprobada.'];
    }
  };

  EXTRAS['Precio como prioridad al elegir vivienda'] = { n26: function () { return [NOTA_VERIFICAR]; } };
  EXTRAS['Cercanía como prioridad al elegir vivienda'] = { n26: function () { return [NOTA_VERIFICAR]; } };

  EXTRAS['Debe el alquiler'] = {
    ladoNota: 'n23',
    n26: function () {
      var u = D.pago.ultimoPago;
      return ['Detalle del sondeo 2026: ' + u.map(function (x) { return pct1(x.v) + ' ' + x.k.toLowerCase(); }).join('; ') + '.'];
    }
  };

  EXTRAS['Esfuerzo sobre el ingreso'] = {
    viz: 'franja',
    // Franjas del ingreso que nombra el propio texto: "entre un tercio y la mitad" y "la mitad o más".
    franja23: { desde: 1 / 3, hasta: 1 / 2, pie: 'Franja que nombra el reporte para 2023: entre un tercio y la mitad del ingreso.' },
    franja26: { desde: 1 / 2, hasta: 1, pie: 'Franja de 2026: la mitad del ingreso o más.' },
    n23: function () { return ['El reporte no publica el porcentaje exacto de 2023.']; },
    n26: function () {
      var m = D.pago.mitadOMas;
      return [pct1(m.v) + ': ' + ROTULO_DERIVADO + '. ' + m.nota];
    }
  };

  function notasDe(c) {
    var ex = EXTRAS[c.tema] || {};
    var n23 = ex.n23 ? ex.n23() : [];
    var n26 = ex.n26 ? ex.n26() : [];
    if (c.nota) {
      if (ex.ladoNota === 'n23') n23 = [c.nota].concat(n23);
      else n26 = [c.nota].concat(n26);
    }
    return { n23: n23, n26: n26 };
  }

  function esNumerica(c) { return typeof c.y2023 === 'number' && typeof c.y2026 === 'number'; }

  function mostrar(v, c) { return typeof v === 'number' ? nat(v) + (c.unidad || '') : v; }

  function diferencia(c) { return Math.round((c.y2026 - c.y2023) * 10) / 10; }

  /* ---------- comparador ---------- */

  var numericas = D.comparacion2023.filter(esNumerica);
  var maxNum = Math.max.apply(null, numericas.map(function (c) { return Math.max(c.y2023, c.y2026); }));
  var ESCALA = Math.ceil(maxNum / 10) * 10;

  /* Rótulo bajo cada cifra. En dos tramos para que en celular parta siempre igual: "2023 · de los" / "encuestados". */
  function rotuloValor(anio) {
    return el('span', { class: 'valor-r' }, [
      el('span', { class: 'valor-r1', text: anio + ' · de los' }),
      ' ',
      el('span', { class: 'valor-r2', text: 'encuestados' })
    ]);
  }

  function cuerpoNumerico(c) {
    var y23 = 100 - (c.y2023 / ESCALA) * 100;
    var y26 = 100 - (c.y2026 / ESCALA) * 100;

    var g = svg('svg', { class: 'salto-svg', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
    var marcas = [];
    for (var t = 0; t <= ESCALA; t += 10) {
      var y = 100 - (t / ESCALA) * 100;
      g.appendChild(svg('line', { class: 'salto-guia', x1: 0, x2: 100, y1: y, y2: y, 'vector-effect': 'non-scaling-stroke' }));
      // Solo se rotulan los extremos de la escala: las guías intermedias quedan sin etiqueta para que la pendiente no las cruce.
      if (t !== 0 && t !== ESCALA) continue;
      marcas.push(el('span', { class: 'salto-marca', style: 'top:calc(var(--pad) + ' + (y / 100).toFixed(4) + ' * var(--alto))', 'aria-hidden': 'true', text: t + '%' }));
    }
    g.appendChild(svg('line', { class: 'salto-linea', x1: 0, x2: 100, y1: y23.toFixed(2), y2: y26.toFixed(2), 'vector-effect': 'non-scaling-stroke' }));

    var salto = el('div', { class: 'salto', style: '--y23:' + (y23 / 100).toFixed(4) + ';--y26:' + (y26 / 100).toFixed(4) }, [
      g,
      marcas,
      el('span', { class: 'punto p23 salto-p23', 'aria-hidden': 'true' }),
      el('span', { class: 'punto p26 salto-p26', 'aria-hidden': 'true' }),
      el('p', { class: 'valor v23' }, [
        el('span', { class: 'solo-lector', text: 'Sondeo 2023: ' }),
        el('b', { text: mostrar(c.y2023, c) }),
        rotuloValor('2023')
      ]),
      el('p', { class: 'valor v26' }, [
        el('span', { class: 'solo-lector', text: 'Sondeo 2026: ' }),
        el('b', { text: mostrar(c.y2026, c) }),
        rotuloValor('2026')
      ])
    ]);

    return el('div', { class: 'par par--fijo fila-cuerpo' }, el('div', { class: 'par-caja' }, salto));
  }

  function vizAnios(n, total, lado) {
    var cont = el('div', { class: 'anios anios--' + lado, role: 'img', 'aria-label': n + ' de ' + total + ' casilleros: ' + n + ' años de contrato' });
    for (var i = 0; i < total; i++) cont.appendChild(el('span', { class: 'anio' + (i < n ? '' : ' anio--falta') }, i < n ? 'año ' + (i + 1) : ''));
    return cont;
  }

  function vizFranja(f, lado) {
    var izq = (f.desde * 100).toFixed(2);
    var ancho = ((f.hasta - f.desde) * 100).toFixed(2);
    return el('div', { class: 'franja franja--' + lado }, [
      el('div', { class: 'franja-dibujo', 'aria-hidden': 'true' }, [
        el('div', { class: 'franja-pista' }, el('span', { class: 'franja-zona', style: 'left:' + izq + '%;width:' + ancho + '%' })),
        el('div', { class: 'franja-marcas' }, [
          el('span', { style: 'left:0', text: '0' }),
          el('span', { style: 'left:33.33%', text: '1/3' }),
          el('span', { style: 'left:50%', text: '1/2' }),
          el('span', { class: 'franja-fin', style: 'left:100%', text: 'todo el ingreso' })
        ])
      ]),
      el('p', { class: 'franja-pie', text: f.pie + ' El dibujo ubica la franja, no cuenta personas.' })
    ]);
  }

  function celdaTexto(valor, lado, anio, rotulo, igual, extra) {
    var p = partir(valor);
    var corta = p.principal.length <= 12;
    return el('div', { class: 'lado ' + lado }, [
      lado === 'l26' ? signo(igual ? 'igual' : 'flecha') : null,
      el('p', { class: 'rot rot--anio', text: anio + ' · ' + rotulo }),
      el('p', { class: 'dicho' + (corta ? ' dicho--xl' : '') , text: p.principal }),
      p.sub ? el('p', { class: 'dicho-sub', text: '(' + p.sub + ')' }) : null,
      extra || null
    ]);
  }

  function cuerpoTexto(c, igual) {
    var ex = EXTRAS[c.tema] || {};
    var p23 = partir(c.y2023), p26 = partir(c.y2026);
    var corta = p23.principal.length <= 12 && p26.principal.length <= 12;
    var extra23 = null, extra26 = null;

    if (ex.viz === 'anios') {
      var n23 = parseInt(p23.principal, 10), n26 = parseInt(p26.principal, 10);
      if (n23 > 0 && n26 > 0 && /años/.test(p23.principal) && /años/.test(p26.principal)) {
        var total = Math.max(n23, n26);
        extra23 = vizAnios(n23, total, 'l23');
        extra26 = vizAnios(n26, total, 'l26');
      }
    } else if (ex.viz === 'franja') {
      extra23 = vizFranja(ex.franja23, 'l23');
      extra26 = vizFranja(ex.franja26, 'l26');
    }

    return el('div', { class: 'par fila-cuerpo fila-cuerpo--txt' + (corta ? ' par--fijo' : '') }, el('div', { class: 'par-caja' }, [
      celdaTexto(c.y2023, 'l23', '2023', 'con ley', igual, extra23),
      celdaTexto(c.y2026, 'l26', '2026', 'sin ley', igual, extra26)
    ]));
  }

  function fila(c, pos, total) {
    var num = esNumerica(c);
    var igual = c.cambio !== 'cambió';
    var notas = notasDe(c);

    var estado;
    if (num) {
      var d = diferencia(c);
      estado = el('p', { class: 'fila-dif' }, [
        el('b', { text: conSigno(d) }),
        ' puntos porcentuales ',
        el('span', { text: 'diferencia 2026 menos 2023, ' + ROTULO_DERIVADO })
      ]);
    } else {
      estado = el('p', { class: 'fila-dif fila-dif--txt' }, [
        el('b', { text: igual ? 'Sin cambio' : 'Cambió' }),
        el('span', { text: igual ? ' el reporte lo describe igual que en 2023' : ' el reporte lo describe con palabras, sin par de números' })
      ]);
    }

    var cab = el('div', { class: 'par par--plano fila-cab' }, el('div', { class: 'par-caja' }, [
      el('div', { class: 'lado l23' }, el('h4', { class: 'fila-tema' }, [
        el('span', { class: 'fila-n', text: pos + '/' + total }), ' ', c.tema
      ])),
      el('div', { class: 'lado l26' }, estado)
    ]));

    var art = el('article', { class: 'fila ' + (num ? 'fila--num' : 'fila--txt') + (igual ? ' fila--igual' : '') }, [
      cab,
      num ? cuerpoNumerico(c) : cuerpoTexto(c, igual)
    ]);

    if (notas.n23.length || notas.n26.length) {
      art.appendChild(el('div', { class: 'par par--plano fila-notas' }, el('div', { class: 'par-caja' }, [
        el('div', { class: 'lado l23' }, notas.n23.map(function (t) { return el('p', { class: 'nota', text: t }); })),
        el('div', { class: 'lado l26' }, notas.n26.map(function (t) { return el('p', { class: 'nota', text: t }); }))
      ])));
    }
    return art;
  }

  (function () {
    var cambio = D.comparacion2023.filter(function (c) { return c.cambio === 'cambió'; });
    var igual = D.comparacion2023.filter(function (c) { return c.cambio !== 'cambió'; });
    var total = D.comparacion2023.length;
    var destinoA = id('filas-cambio'), destinoB = id('filas-igual');
    cambio.forEach(function (c, i) { destinoA.appendChild(fila(c, i + 1, total)); });
    igual.forEach(function (c, i) { destinoB.appendChild(fila(c, cambio.length + i + 1, total)); });
  })();

  /* tabla equivalente del comparador */
  (function () {
    var t = id('tabla-comparador');
    t.appendChild(el('caption', { text: 'Comparaciones 2023 y 2026 publicadas en el ' + D.ficha.titulo + ' (' + D.ficha.edicion + ')' }));
    t.appendChild(el('thead', null, el('tr', null, [
      el('th', { scope: 'col', text: 'Tema' }),
      el('th', { scope: 'col', text: '2023, con ley' }),
      el('th', { scope: 'col', text: '2026, sin ley' }),
      el('th', { scope: 'col', text: 'Estado' }),
      el('th', { scope: 'col', text: 'Notas' })
    ])));
    var cuerpo = el('tbody');
    D.comparacion2023.forEach(function (c) {
      var n = notasDe(c);
      var notas = n.n23.concat(n.n26);
      if (esNumerica(c)) notas.unshift('Diferencia: ' + conSigno(diferencia(c)) + ' puntos porcentuales (' + ROTULO_DERIVADO + ').');
      cuerpo.appendChild(el('tr', null, [
        el('th', { scope: 'row', text: c.tema }),
        el('td', { text: mostrar(c.y2023, c) }),
        el('td', { text: mostrar(c.y2026, c) }),
        el('td', { text: mayus(c.cambio) }),
        el('td', { text: notas.join(' ') })
      ]));
    });
    t.appendChild(cuerpo);
  })();

  /* ranking de problemas 2026 (bloque "lo que no cambió") */
  (function () {
    var items = D.problemas.principal;
    var oferta = D.comparacion2023.filter(function (c) { return /oferta/i.test(c.tema); })[0];
    var max = Math.ceil(Math.max.apply(null, items.map(function (x) { return x.v; })) / 10) * 10;
    var primeros = items.slice(0, 3).map(function (x) { return x.k; });
    id('graf-problemas').appendChild(barras(items, {
      max: max,
      resaltar: function (it) { return primeros.indexOf(it.k) !== -1; },
      marca: function (it) {
        return (oferta && it.v === oferta.y2026) ? 'en 2023, «poca oferta»: ' + mostrar(oferta.y2023, oferta) : null;
      }
    }));
    if (oferta) id('ranking-oferta-23').textContent = mostrar(oferta.y2023, oferta);
  })();

  /* ---------- 2026 en detalle ---------- */

  (function () {
    var frec = D.contrato.frecuenciaActualizacion;
    var indice = D.contrato.indice;
    var plazo = D.contrato.plazo;
    var deriv = D.contrato.actualizaCada4MesesOMenos;

    var maximo = Math.max.apply(null, frec.concat(indice, plazo).map(function (x) { return x.v; }));
    var escala = Math.ceil(maximo / 10) * 10;
    id('escala-detalle').textContent = escala + '%';

    // Frecuencia: el grupo "cada cuatro meses o menos" sale de la nota del dato derivado.
    var claves = deriv.nota.split('+').map(function (s) { return s.trim().toLowerCase(); });
    var enGrupo = function (it) { return claves.indexOf(it.k.toLowerCase()) !== -1; };
    var grupo = frec.filter(enGrupo);
    var resto = frec.filter(function (it) { return !enGrupo(it); });

    var decena = Math.round(deriv.v / 10);
    var matiz = deriv.v < decena * 10 ? 'casi ' : (deriv.v > decena * 10 ? 'algo más de ' : '');
    var diez = el('div', { class: 'diez', 'aria-hidden': 'true' });
    for (var i = 0; i < 10; i++) diez.appendChild(el('span', { class: 'diez-p' + (i < decena ? ' diez-p--si' : '') }));

    agregar(id('graf-frecuencia-heroe'), el('div', { class: 'heroe' }, [
      el('p', { class: 'heroe-n', text: pct1(deriv.v) }),
      el('div', { class: 'heroe-lado' }, [
        el('p', { class: 'heroe-t', text: 'de los encuestados de 2026 actualiza el alquiler cada cuatro meses o menos. Son ' + matiz + decena + ' de cada 10.' }),
        diez,
        el('p', { class: 'nota', text: mayus(ROTULO_DERIVADO) + ': ' + deriv.nota + '.' })
      ])
    ]));

    agregar(id('graf-frecuencia'), [
      el('div', { class: 'grupo grupo--si' }, [
        el('p', { class: 'grupo-h' }, ['Cada cuatro meses o menos ', el('b', { text: pct1(deriv.v) })]),
        barras(grupo, { max: escala })
      ]),
      el('div', { class: 'grupo' }, [
        el('p', { class: 'grupo-h', text: 'Con menos frecuencia, sin regla fija o sin respuesta' }),
        barras(resto, { max: escala, resaltar: function () { return false; } })
      ])
    ]);

    id('graf-indice').appendChild(barras(indice, { max: escala }));

    var plazo23 = D.comparacion2023.filter(function (c) { return /plazo/i.test(c.tema); })[0];
    var mayor = plazo.reduce(function (a, b) { return b.v > a.v ? b : a; });
    id('graf-plazo').appendChild(barras(plazo, {
      max: escala,
      resaltar: function (it) { return it === mayor; },
      marca: function (it) {
        return (plazo23 && it.k === plazo23.y2023) ? 'el plazo más frecuente en 2023' : null;
      }
    }));
  })();

  /* ---------- las tres voces ---------- */

  (function () {
    var VOCES = [
      { k: 'Es más difícil alquilar', razones: 'masDificil', clase: 'dificil', corto: 'Más difícil' },
      { k: 'Nada cambió', razones: 'nadaCambio', clase: 'igual', corto: 'Nada cambió' },
      { k: 'Es más fácil alquilar', razones: 'masFacil', clase: 'facil', corto: 'Más fácil' },
      { k: 'Ns/Nc', razones: null, clase: 'nsnc', corto: 'No sabe o no contesta' }
    ];
    var voces = VOCES.map(function (v) {
      var dato = buscar(D.ley.percepcion, v.k);
      return dato ? { k: v.k, v: dato.v, razones: v.razones ? D.ley.razones[v.razones] : null, clase: v.clase, corto: v.corto } : null;
    }).filter(Boolean);

    var conRazones = voces.filter(function (v) { return v.razones; });
    var menor = conRazones.reduce(function (a, b) { return b.v < a.v ? b : a; });

    /* barra segmentada: un todo partido en cuatro */
    var descripcion = voces.map(function (v) { return v.corto + ': ' + pct1(v.v); }).join('; ');
    var barra = el('div', { class: 'seg', role: 'img', 'aria-label': 'De cada 100 encuestados de 2026. ' + descripcion + '.' });
    voces.forEach(function (v) {
      barra.appendChild(el('span', { class: 'seg-p seg-p--' + v.clase, style: 'flex-grow:' + v.v, title: v.corto + ': ' + pct1(v.v) + ' de los encuestados' },
        el('span', { class: 'seg-t', text: pct1(v.v) })));
    });
    var leyenda = el('ul', { class: 'seg-leyenda' });
    voces.forEach(function (v) {
      leyenda.appendChild(el('li', null, [
        el('span', { class: 'seg-muestra seg-p--' + v.clase, 'aria-hidden': 'true' }),
        el('span', { text: v.corto + ' ' }), el('b', { text: pct1(v.v) })
      ]));
    });
    agregar(id('voces-barra'), [
      el('p', { class: 'graf-sub', text: 'Cómo es alquilar después de la derogación de la ley. Porcentaje de los encuestados, sondeo 2026.' }),
      barra, leyenda
    ]);

    id('voces-nota').textContent = 'Debajo de cada voz están sus razones. ' + D.ley.razones.nota;

    function ajustarEtiquetas() {
      Array.prototype.forEach.call(barra.children, function (p) {
        var t = p.firstChild;
        t.style.visibility = 'visible';
        if (t.scrollWidth + 12 > p.clientWidth) t.style.visibility = 'hidden';
      });
    }
    ajustarEtiquetas();
    window.addEventListener('resize', ajustarEtiquetas);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(ajustarEtiquetas);

    /* una voz por bloque */
    var lista = id('voces-lista');
    conRazones.forEach(function (v) {
      var base = 'de quienes respondieron «' + v.k.toLowerCase() + '»';
      var ol = el('ol', { class: 'razones' });
      v.razones.forEach(function (r, i) {
        var nsnc = /^ns\/nc$/i.test(r.k);
        var destacada = /siempre pierde el inquilino/i.test(r.k);
        ol.appendChild(el('li', { class: 'razon' + (i === 0 ? ' razon--primera' : '') + (destacada ? ' razon--destacada' : '') + (nsnc ? ' razon--nsnc' : '') }, [
          el('p', { class: 'razon-t', text: nsnc ? 'No sabe o no contesta (Ns/Nc)' : r.k }),
          el('p', { class: 'razon-v' }, [el('b', { text: pct1(r.v) }), ' ' + base]),
          el('span', { class: 'razon-b', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.min(100, r.v).toFixed(1) + '%' }))
        ]));
      });

      lista.appendChild(el('article', { class: 'voz voz--' + v.clase }, el('div', { class: 'caja voz-caja' }, [
        el('header', { class: 'voz-cab' }, [
          el('p', { class: 'voz-num', text: pct1(v.v) }),
          el('h3', { class: 'voz-nom' }, [el('span', { class: 'voz-de', text: 'de los encuestados dice: ' }), v.k]),
          el('div', { class: 'voz-medida', 'aria-hidden': 'true' }, el('i', { style: 'width:' + v.v.toFixed(1) + '%' })),
          v === menor ? el('p', { class: 'nota', text: 'Es el grupo más chico de los tres: los porcentajes de sus razones se apoyan en pocas respuestas.' }) : null
        ]),
        el('div', { class: 'voz-razones' }, [
          el('p', { class: 'rot', text: 'Por qué · porcentajes sobre quienes dieron esta respuesta, no sobre el total' }),
          ol
        ])
      ])));
    });

    var ns = voces.filter(function (v) { return !v.razones; })[0];
    if (ns) {
      lista.appendChild(el('div', { class: 'voz voz--nsnc' }, el('div', { class: 'caja' },
        el('p', { class: 'voz-resto' }, [el('b', { text: pct1(ns.v) }), ' de los encuestados no sabe o no contesta (Ns/Nc). El reporte no publica razones para este grupo.'])
      )));
    }
  })();

  /* ---------- balance ---------- */

  (function () {
    var ol = id('conclusiones');
    D.conclusiones.forEach(function (t, i) {
      var deLaLey = /derogaci[oó]n|no cambi[oó]/i.test(t);
      ol.appendChild(el('li', { class: 'conclusion' + (deLaLey ? ' conclusion--ley' : '') }, [
        el('span', { class: 'conclusion-n', 'aria-hidden': 'true', text: (i + 1) + '/' + D.conclusiones.length }),
        el('p', { text: t })
      ]));
    });
  })();

  /* ---------- ficha y límites ---------- */

  (function () {
    var f = D.ficha;
    var genero = buscar(D.perfil.genero, 'Femenino');
    var estado = D.perfil.ocupacion[0];
    var total = D.comparacion2023.length;

    var limites = [
      ['Comparaciones disponibles', 'El reporte 2026 solo publica algunas comparaciones con 2023: las ' + total + ' filas del comparador. La serie completa está en el Anuario 2023 de Data Encuentro y no está incluida acá.'],
      ['Diferencia entre el texto y el gráfico', D.problemas.verificar + ' Es una diferencia a confirmar con los autores.'],
      ['A quiénes describe', 'La muestra no es probabilística. Los resultados describen a quienes respondieron (' + pct1(genero.v) + ' de género femenino; ' + pct1(estado.v) + ' con alguna relación laboral con el Estado) y no al total de inquilinos de la ciudad.'],
      ['Elaboración propia sobre el reporte', 'Tres tipos de cifra no figuran así en el reporte y se calcularon a partir de sus datos: el ' + pct1(D.contrato.actualizaCada4MesesOMenos.v) + ' que actualiza cada cuatro meses o menos (' + comoInciso(D.contrato.actualizaCada4MesesOMenos.nota) + '), el ' + pct1(D.pago.mitadOMas.v) + ' que destina la mitad o más del ingreso (' + comoInciso(D.pago.mitadOMas.nota) + ') y las diferencias en puntos porcentuales del comparador.'],
      ['Antes y después no es causa y efecto', 'El sondeo 2023 se hizo con la ley vigente y el de 2026 con la ley derogada. La página muestra qué cambió entre uno y otro; no prueba que cada cambio se deba a la derogación.']
    ];
    var ul = id('limites-lista');
    limites.forEach(function (l) {
      ul.appendChild(el('li', null, [el('b', { text: l[0] + '. ' }), l[1]]));
    });

    var dl = id('ficha-dl');
    [
      ['Estudio', f.titulo + '. ' + f.edicion],
      ['Fuente', f.fuente + ' (Encuentro Santa Fe)'],
      ['Autoría', f.autoria.join('; ')],
      ['Casos', f.casos + ' encuestados'],
      ['Relevamiento', mayus(f.relevamiento)],
      ['Método', f.metodo],
      ['Serie', f.serie]
    ].forEach(function (par) {
      dl.appendChild(el('div', { class: 'ficha-par' }, [el('dt', { text: par[0] }), el('dd', { text: par[1] })]));
    });
  })();

  /* ---------- entrada suave del salto (solo si el usuario no pidió menos movimiento) ---------- */

  (function () {
    var filas = doc.querySelectorAll('.fila--num');
    var sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sinMovimiento || !('IntersectionObserver' in window) || !filas.length) return;

    doc.documentElement.classList.add('con-entrada');
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visto'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    Array.prototype.forEach.call(filas, function (f) { obs.observe(f); });
    // Red de seguridad: si algo impide observar, todo queda visible.
    window.setTimeout(function () {
      Array.prototype.forEach.call(filas, function (f) {
        var r = f.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) f.classList.add('visto');
      });
    }, 1200);
  })();
})();
