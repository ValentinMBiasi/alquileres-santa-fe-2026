/*
 * Entrar, quedarse, salir · 7mo Sondeo de alquileres (Data Encuentro, Santa Fe 2026)
 * Todas las cifras salen de window.DATOS (datos.js). Este archivo no contiene números del reporte:
 * solo rutas hacia DATOS, formato y dibujo.
 */
(function () {
  'use strict';

  var D = window.DATOS;

  /* ------------------------------------------------------------------
   * Acceso a DATOS por ruta. "a.b.c" baja por propiedades; un tramo "@Texto"
   * busca en una lista el ítem cuyo k / tema / anio es (o empieza con) "Texto".
   * Si el resultado es un ítem { k, v } o { v }, devuelve su valor.
   * ------------------------------------------------------------------ */
  function buscar(lista, clave) {
    var campos = ['k', 'tema', 'anio'], exactos = [], prefijos = [], i, j, val;
    for (i = 0; i < lista.length; i++) {
      for (j = 0; j < campos.length; j++) {
        val = lista[i][campos[j]];
        if (val === undefined) continue;
        val = String(val);
        if (val === clave) exactos.push(lista[i]);
        else if (val.indexOf(clave) === 0) prefijos.push(lista[i]);
      }
    }
    if (exactos.length === 1) return exactos[0];
    if (!exactos.length && prefijos.length === 1) return prefijos[0];
    return undefined;
  }

  function resolver(ruta, crudo) {
    var partes = ruta.split('.'), o = D, i, p;
    for (i = 0; i < partes.length; i++) {
      if (o === undefined || o === null) return undefined;
      p = partes[i];
      if (p.charAt(0) === '@') o = Array.isArray(o) ? buscar(o, p.slice(1)) : undefined;
      else o = o[p];
    }
    if (!crudo && o && typeof o === 'object' && !Array.isArray(o) && typeof o.v === 'number') return o.v;
    return o;
  }

  /* Formato rioplatense: coma decimal.
   *   pct  -> siempre un decimal (los porcentajes del sondeo): 65 -> "65,0%"
   *   pctn -> decimal solo si lo tiene (censos y comparaciones): 12 -> "12%", 27.5 -> "27,5%"
   *   n    -> cantidad entera: 388 -> "388"                                              */
  function coma(v, dec) { return v.toFixed(dec).replace('.', ','); }
  function fmt(v, f) {
    if (f === 'n') return String(v);
    if (f === 'pctn') return coma(v, Math.round(v) === v ? 0 : 1) + '%';
    return coma(v, 1) + '%';
  }

  window.EQS = { resolver: resolver, fmt: fmt };
  if (typeof document === 'undefined' || !D) return;

  /* ------------------------------------------------------------------ DOM */
  function h(tag, attrs, hijos) {
    var el = document.createElement(tag), k, i, c;
    if (attrs) for (k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
    if (hijos) for (i = 0; i < hijos.length; i++) {
      c = hijos[i];
      if (c === undefined || c === null) continue;
      el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }
  function suma(items) { return items.reduce(function (a, d) { return a + d.v; }, 0); }
  function maximo(items) { return Math.max.apply(null, items.map(function (d) { return d.v; })); }
  function tituloDe(el) {
    var fig = el.closest ? el.closest('figure, .fig') : null;
    var n = fig ? fig.querySelector('.fig-n > span') : null;
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : 'Gráfico';
  }
  function numero(v, f) {
    if (f === 'aprox') return h('span', { 'class': 'num' }, [h('small', null, ['aprox.']), ' ' + fmt(v, 'n')]);
    return h('span', { 'class': 'num' }, [fmt(v, f)]);
  }

  /* ------------------------------------------------------------------
   * Enlace de cifras y textos del HTML con DATOS.
   * El HTML trae el mismo valor escrito como respaldo (por si no corre JS);
   * acá se pisa con lo que diga datos.js, que es la fuente.
   * ------------------------------------------------------------------ */
  function enlazar() {
    var nodos = document.querySelectorAll('[data-d]'), i, n, v;
    for (i = 0; i < nodos.length; i++) {
      n = nodos[i];
      v = resolver(n.getAttribute('data-d'));
      if (typeof v === 'number') n.textContent = fmt(v, n.getAttribute('data-f') || 'pct');
      else if (window.console) console.warn('Sin dato para', n.getAttribute('data-d'));
    }
    nodos = document.querySelectorAll('[data-t]');
    for (i = 0; i < nodos.length; i++) {
      n = nodos[i];
      v = resolver(n.getAttribute('data-t'));
      if (typeof v === 'string') n.textContent = v;
      else if (window.console) console.warn('Sin texto para', n.getAttribute('data-t'));
    }
    nodos = document.querySelectorAll('[data-m]');
    for (i = 0; i < nodos.length; i++) {
      v = resolver(nodos[i].getAttribute('data-m'));
      if (typeof v === 'number') nodos[i].style.setProperty('--p', (v / 100).toFixed(4));
    }
  }

  /* ------------------------------------------------------------------
   * Gráfico: barras. Es una tabla (roles ARIA) donde cada fila lleva su barra
   * y su valor escrito, así el dato nunca depende solo del dibujo.
   *   o.tono(d, i)  -> 'rojo' | 'teal' | 'tinta' | 'ctx'
   *   o.dest(d, i)  -> fila destacada
   *   o.f           -> 'pct' | 'pctn' | 'aprox'
   *   o.grupo       -> { hasta: n, total: valor, rotulo: 'Suman' } suma las primeras n filas
   * ------------------------------------------------------------------ */
  function barras(el, items, o) {
    o = o || {};
    var max = o.max || maximo(items);
    var clases = 'barras' + (o.f === 'aprox' ? ' aprox' : '') + (o.apilada ? ' apilada' : '') + (o.marca ? ' marca-' + o.marca : '');
    var tabla = h('div', { 'class': clases, role: 'table', 'aria-label': tituloDe(el), style: o.kw ? '--kw:' + o.kw : undefined });
    tabla.appendChild(h('div', { role: 'rowgroup', 'class': 'vh' }, [
      h('div', { role: 'row' }, [
        h('span', { role: 'columnheader' }, [o.colK || 'Categoría']),
        h('span', { role: 'columnheader' }, [o.colV || 'Porcentaje'])
      ])
    ]));
    var cuerpo = h('div', { role: 'rowgroup' });
    items.forEach(function (d, i) {
      var tono = o.tono ? o.tono(d, i) : 'teal';
      var cl = 'fila t-' + tono;
      if (o.dest && o.dest(d, i)) cl += ' dest';
      if (o.grupo && i < o.grupo.hasta) cl += ' en-grupo' + (i === 0 ? ' g-ini' : '');
      cuerpo.appendChild(h('div', { role: 'row', 'class': cl }, [
        h('span', { role: 'rowheader', 'class': 'fila-k' }, [o.rotulo ? o.rotulo(d) : String(d.k)]),
        h('span', { role: 'cell', 'class': 'fila-v' }, [
          h('span', { 'class': 'barra', 'aria-hidden': 'true', style: '--p:' + (d.v / max).toFixed(4) }),
          numero(d.v, o.f)
        ])
      ]));
      if (o.grupo && i === o.grupo.hasta - 1) {
        cuerpo.appendChild(h('div', { role: 'row', 'class': 'fila suma' }, [
          h('span', { role: 'rowheader', 'class': 'fila-k' }, [o.grupo.rotulo]),
          h('span', { role: 'cell', 'class': 'fila-v' }, [
            numero(o.grupo.total, o.f),
            h('span', { 'class': 'ep' }, ['elaboración propia sobre el reporte'])
          ])
        ]));
      }
    });
    tabla.appendChild(cuerpo);
    el.appendChild(tabla);
  }

  /* ------------------------------------------------------------------
   * Gráfico: barra segmentada (un todo partido en partes) con leyenda que
   * repite nombre y valor de cada parte.
   *   o.colores -> clase de color por posición
   *   o.cota    -> { desde, hasta, total, texto } corchete sobre un grupo de partes
   * ------------------------------------------------------------------ */
  function segmentos(el, items, o) {
    var total = suma(items), acum = 0, izq = 0, ancho = 0;
    var desc = tituloDe(el) + ': ' + items.map(function (d) { return d.k + ', ' + fmt(d.v); }).join('; ') + '.';
    var caja = h('div', { 'class': 'segmentos' });
    if (o.cota) {
      items.forEach(function (d, i) {
        if (i < o.cota.desde) izq += d.v;
        else if (i <= o.cota.hasta) ancho += d.v;
      });
      caja.appendChild(h('div', {
        'class': 'seg-cota', 'aria-hidden': 'true',
        style: 'margin-left:' + (izq / total * 100).toFixed(2) + '%;width:' + (ancho / total * 100).toFixed(2) + '%'
      }, [o.cota.texto + ' ', h('b', null, [fmt(o.cota.total)])]));
    }
    var barra = h('div', { 'class': 'seg-bar', role: 'img', 'aria-label': desc });
    var ley = h('ul', { 'class': 'seg-ley' });
    items.forEach(function (d, i) {
      var c = 's-' + o.colores[i];
      barra.appendChild(h('span', { 'class': 'seg ' + c, style: 'flex-grow:' + d.v, title: d.k + ': ' + fmt(d.v) }, [h('b', null, [fmt(d.v)])]));
      ley.appendChild(h('li', null, [h('i', { 'class': c, 'aria-hidden': 'true' }), h('span', null, [d.k]), h('b', null, [fmt(d.v)])]));
      acum += d.v;
    });
    caja.appendChild(barra);
    caja.appendChild(ley);
    el.appendChild(caja);
  }

  /* Una etiqueta dentro de un segmento solo se muestra si entra con aire. */
  function ajustarEtiquetas() {
    var segs = document.querySelectorAll('.seg'), i, b;
    for (i = 0; i < segs.length; i++) {
      b = segs[i].firstChild;
      if (!b || !b.classList) continue;
      b.classList.remove('sin');
      if (b.offsetWidth + 14 > segs[i].clientWidth) b.classList.add('sin');
    }
  }

  /* ------------------------------------------------------------------
   * Gráfico: baldosas. n unidades marcadas sobre un total.
   * ------------------------------------------------------------------ */
  function baldosas(n, total, etiqueta, clase) {
    var g = h('div', { 'class': 'baldosas' + (clase ? ' ' + clase : ''), role: 'img', 'aria-label': etiqueta }), i;
    for (i = 0; i < total; i++) g.appendChild(h('span', i < n ? { 'class': 'on' } : null));
    return g;
  }

  /* ------------------------------------------------------------------ gráficos de la página */
  var G = {
    inquilinos: function (el) {
      var c = D.censo.hogaresInquilinos, caja = h('div', { 'class': 'pisos' });
      ['2001', '2022'].forEach(function (anio) {
        caja.appendChild(h('div', { 'class': 'piso' }, [
          h('p', { 'class': 'piso-cab' }, [
            h('span', { 'class': 'piso-anio' }, [anio]),
            h('span', { 'class': 'piso-n' }, [fmt(c[anio], 'n')]),
            h('span', { 'class': 'piso-u' }, ['de cada 100 hogares'])
          ]),
          baldosas(c[anio], 100, 'Censo ' + anio + ': ' + fmt(c[anio], 'n') + ' de cada 100 hogares de la ciudad alquilaban.')
        ]));
      });
      el.appendChild(caja);
    },

    unipersonales: function (el) {
      var c = D.censo.hogaresUnipersonales;
      barras(el, [{ k: '2010', v: c[2010] }, { k: '2022', v: c[2022] }], {
        f: 'pctn', kw: '3.5rem', colK: 'Censo',
        tono: function (d, i) { return i === 1 ? 'teal' : 'ctx'; },
        dest: function (d, i) { return i === 1; }
      });
    },

    problemas: function (el) {
      barras(el, D.problemas.principal, {
        tono: function (d, i) { return i < 3 ? 'rojo' : 'ctx'; },
        dest: function (d, i) { return i < 3; }
      });
    },

    mediacion: function (el) {
      segmentos(el, D.vivienda.mediacion, { colores: ['tinta', 'celeste', 'gris'] });
    },

    prioridad: function (el) {
      barras(el, D.problemas.prioridadAlElegir, {
        marca: 'teal',
        tono: function (d, i) { return i < 2 ? 'teal' : (d.k === 'Precio' ? 'tinta' : 'ctx'); },
        dest: function (d, i) { return i < 2 || d.k === 'Precio'; },
        grupo: { hasta: 2, total: D.problemas.ubicacionMasCercania.v, rotulo: 'Zona y cercanía suman' }
      });
    },

    oferta: function (el) {
      var c = resolver('comparacion2023.@Poca oferta', true);
      barras(el, [{ k: '2023', v: c.y2023 }, { k: '2026', v: c.y2026 }], {
        f: 'pctn', kw: '3.5rem', colK: 'Sondeo',
        tono: function (d, i) { return i === 1 ? 'teal' : 'ctx'; },
        dest: function (d, i) { return i === 1; }
      });
    },

    plazo: function (el) {
      barras(el, D.contrato.plazo, {
        kw: '7.5rem', colK: 'Plazo',
        tono: function (d) { return d.k === '2 años' ? 'teal' : 'ctx'; },
        dest: function (d) { return d.k === '2 años'; }
      });
    },

    frecuencia: function (el) {
      barras(el, D.contrato.frecuenciaActualizacion, {
        kw: '7.5rem', colK: 'Frecuencia',
        tono: function (d, i) { return i < 4 ? 'rojo' : 'ctx'; },
        grupo: { hasta: 4, total: D.contrato.actualizaCada4MesesOMenos.v, rotulo: 'Cada 4 meses o menos' }
      });
    },

    indice: function (el) {
      barras(el, D.contrato.indice, {
        kw: '7.5rem', colK: 'Índice',
        tono: function (d, i) { return i < 2 ? 'teal' : 'ctx'; },
        dest: function (d, i) { return i < 2; }
      });
    },

    esfuerzo: function (el) {
      var items = D.pago.proporcionIngresos, desde = -1, hasta = -1;
      items.forEach(function (d, i) {
        if (d.grupo === 'mitad o más') { if (desde < 0) desde = i; hasta = i; }
      });
      segmentos(el, items, {
        colores: ['gris', 'teal', 'celeste', 'rojo-c', 'rojo', 'rojo-o'],
        cota: { desde: desde, hasta: hasta, total: D.pago.mitadOMas.v, texto: 'La mitad o más' }
      });
    },

    recortes: function (el) {
      barras(el, D.pago.recortes.items, { f: 'aprox', colK: 'Gasto recortado', colV: 'Menciones (aproximado)' });
    },

    vsfeb: function (el) {
      segmentos(el, D.pago.vsFeb2025, { colores: ['rojo', 'gris', 'teal'] });
    },

    debe: function (el) {
      var serie = D.pago.serieAlDia, ultimo = serie.length - 1;
      barras(el, serie.map(function (s) { return { k: s.anio + (s.nota ? ' (' + s.nota + ')' : ''), v: s.debe }; }), {
        f: 'pctn', kw: '8.5rem', colK: 'Sondeo', colV: 'Debe el alquiler',
        tono: function (d, i) { return i === ultimo ? 'rojo' : 'ctx'; },
        dest: function (d, i) { return i === ultimo; }
      });
    },

    expectativa: function (el) {
      segmentos(el, D.futuro.expectativa5Anios, { colores: ['tinta', 'celeste', 'teal', 'gris', 'trama'] });
    },

    como: function (el) {
      barras(el, D.futuro.comoConseguirla.items, {
        colV: 'Porcentaje de quienes aspiran a vivienda propia',
        tono: function (d, i) { return i === 0 ? 'teal' : 'ctx'; },
        dest: function (d, i) { return i === 0; }
      });
    },

    medios: function (el) {
      barras(el, D.futuro.medios.items, {
        f: 'aprox', colK: 'Medio', colV: 'Menciones (aproximado)',
        tono: function (d, i) { return i === 0 ? 'rojo' : 'ctx'; },
        dest: function (d, i) { return i === 0; }
      });
    },

    base: function (el) {
      var x = D.contrato.dejaronDeAlquilar, total = D.ficha.casos;
      el.appendChild(baldosas(x.casosAprox, total,
        'Cada cuadro es una persona encuestada: ' + total + ' en total. En rojo, quienes dejaron de alquilar: unas ' + x.casosAprox + ' personas.', 'b-base'));
      el.appendChild(h('p', { 'class': 'nota' }, ['Cada cuadro es una persona encuestada (' + total + '). En rojo, quienes dejaron de alquilar: unas ' + x.casosAprox + ' personas.']));
    },

    motivos: function (el) {
      barras(el, D.contrato.dejaronDeAlquilar.motivos, {
        apilada: true, colK: 'Motivo', colV: 'Porcentaje de quienes dejaron de alquilar',
        tono: function (d, i) { return i === 0 ? 'rojo' : 'ctx'; },
        dest: function (d, i) { return i === 0; }
      });
    },

    ley: function (el) {
      segmentos(el, D.ley.percepcion, { colores: ['rojo', 'gris', 'trama', 'teal'] });
    }
  };

  function dibujar() {
    var cajas = document.querySelectorAll('[data-g]'), i, f;
    for (i = 0; i < cajas.length; i++) {
      f = G[cajas[i].getAttribute('data-g')];
      if (f) f(cajas[i]);
    }
    ajustarEtiquetas();
  }

  /* ------------------------------------------------------------------
   * Mapa de la página: marca en la tira de arriba la etapa que se está leyendo.
   * ------------------------------------------------------------------ */
  function mapa() {
    var enlaces = [].slice.call(document.querySelectorAll('.tira a'));
    var secciones = enlaces.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var pendiente = false;
    function marcar() {
      pendiente = false;
      var corte = window.innerHeight * 0.4, actual = -1, i;
      for (i = 0; i < secciones.length; i++) {
        if (secciones[i] && secciones[i].getBoundingClientRect().top <= corte) actual = i;
      }
      enlaces.forEach(function (a, j) {
        if (j === actual) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }
    function pedir() {
      if (pendiente) return;
      pendiente = true;
      (window.requestAnimationFrame || window.setTimeout)(marcar);
    }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    marcar();
  }

  /* Planta general: al pasar por una columna se ilumina su zona del plano. */
  function planta() {
    var plano = document.getElementById('plano-general');
    if (!plano) return;
    [].forEach.call(document.querySelectorAll('.etapa-col'), function (col) {
      var v = '--z' + col.getAttribute('data-z');
      function on() { plano.style.setProperty(v, 'rgba(179, 224, 227, .3)'); }
      function off() { plano.style.removeProperty(v); }
      col.addEventListener('mouseenter', on);
      col.addEventListener('mouseleave', off);
      col.addEventListener('focusin', on);
      col.addEventListener('focusout', off);
    });
  }

  /* Entrada de los gráficos al llegar con el scroll. Sin IntersectionObserver o con
   * "reducir movimiento", los gráficos quedan dibujados completos desde el inicio. */
  function entradas() {
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calmo || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.remove('espera'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    [].forEach.call(document.querySelectorAll('.g'), function (g) {
      if (g.getBoundingClientRect().top > window.innerHeight) { g.classList.add('espera'); io.observe(g); }
    });
  }

  function iniciar() {
    enlazar();
    dibujar();
    mapa();
    planta();
    entradas();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(ajustarEtiquetas, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarEtiquetas);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
