/*
 * Centro de datos · 7mo Sondeo de alquileres (Data Encuentro, Santa Fe, 2026)
 *
 * Todas las cifras salen de window.DATOS (datos.js). Acá no hay números escritos a mano:
 * el catálogo de abajo dice qué serie va en cada figura y una sola función las dibuja.
 * Script clásico, sin dependencias, pensado para abrir con doble clic (file://).
 */
(function () {
  'use strict';

  var D = window.DATOS;
  if (!D) { return; }

  /* =========================================================================
   * 1. Utilidades de datos y formato
   * ========================================================================= */

  function get(path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, D);
  }

  function items(path) {
    var s = get(path);
    if (!s) { throw new Error('Serie inexistente: ' + path); }
    return Array.isArray(s) ? s : s.items;
  }

  function valor(path, k) {
    var it = items(path).filter(function (x) { return x.k === k; })[0];
    if (!it) { throw new Error('Sin dato: ' + path + ' / ' + k); }
    return it.v;
  }

  // Número con coma decimal. dec == null deja los decimales que trae el dato.
  function num(v, dec) {
    var s = (dec == null) ? String(v) : v.toFixed(dec);
    return s.replace('.', ',').replace('-', '−');
  }

  function pct(v) { return num(v) + '%'; }
  // Las series del sondeo se publican con un decimal: la cita lo conserva (65,0%), igual que la barra y la tabla.
  function P(path, k) { return num(valor(path, k), 1) + '%'; }

  function sinPuntoFinal(s) { return String(s).replace(/\.\s*$/, ''); }

  function normalizar(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function techoRedondo(max) {
    var pasos = [10, 20, 40, 50, 100, 200, 300, 400, 500, 1000];
    for (var i = 0; i < pasos.length; i++) { if (pasos[i] >= max) { return pasos[i]; } }
    return Math.ceil(max / 1000) * 1000;
  }

  /* =========================================================================
   * 2. Fuentes para las citas
   * ========================================================================= */

  var F = D.ficha;
  var ANIO = F.edicion.replace(/\D/g, '');
  var OBRA = F.titulo.split(' en ')[0]; // "7mo Sondeo de alquileres"
  var BASE_GENERAL = F.casos + ' encuestados';

  var FUENTES = {
    sondeo: 'Fuente: ' + OBRA + ', ' + F.fuente + ', ' + ANIO + ' (' + F.casos + ' casos, muestra no probabilística).',
    serie: 'Fuente: ' + OBRA + ', ' + F.fuente + ', ' + ANIO + ' (' + F.casos + ' casos en ' + ANIO +
      ', muestra no probabilística; los valores de años anteriores son los que cita el reporte).',
    censo: 'Fuente: datos censales citados en el ' + OBRA + ', ' + F.fuente + ', ' + ANIO + '. No son resultados del sondeo.'
  };

  var FUENTE_CORTA = {
    sondeo: 'Sondeo ' + ANIO,
    serie: 'Sondeo ' + ANIO + ' y años anteriores citados',
    censo: 'Censo, citado por el reporte'
  };

  var MARCAS = {
    pub: { nombre: 'Dato publicado', csv: 'publicado' },
    aprox: { nombre: 'Aproximado', csv: 'aproximado' },
    deriv: { nombre: 'Elaboración propia sobre el reporte', csv: 'elaboracion propia sobre el reporte' }
  };

  var COLA_CITA = {
    deriv: ' Elaboración propia sobre el reporte (suma de categorías).',
    aprox: ' Valores aproximados, leídos del eje del gráfico del reporte.'
  };

  /* =========================================================================
   * 3. Catálogo de figuras
   *    Cada entrada dice de qué parte de DATOS sale la figura. Las cifras de las
   *    citas se piden a DATOS con P() y valor(): si una clave no existe, falla.
   * ========================================================================= */

  var C = D.censo;
  var DEJ = D.contrato.dejaronDeAlquilar;
  var BASE_DEJARON = 'unas ' + DEJ.casosAprox + ' personas';

  var SECCIONES = [
    {
      id: 'perfil', titulo: 'Quiénes respondieron',
      intro: 'Composición de la muestra. Sirve para leer todo lo demás: no es representativa del total de inquilinos de la ciudad.',
      figs: [
        {
          id: 'genero', src: 'perfil.genero', titulo: 'Género de quienes respondieron',
          cita: function () {
            return 'El ' + P('perfil.genero', 'Femenino') + ' de quienes respondieron el sondeo se identificó con género femenino y el ' +
              P('perfil.genero', 'Masculino') + ' con género masculino.';
          }
        },
        {
          id: 'edad', src: 'perfil.edad', forma: 'columnas', ejeX: 'Edad, en años', titulo: 'Edad de quienes respondieron',
          cita: function () {
            return 'El ' + P('perfil.edad', '40-49') + ' de los encuestados tiene entre 40 y 49 años y el ' +
              P('perfil.edad', '35-39') + ' entre 35 y 39.';
          }
        },
        {
          id: 'ocupacion', src: 'perfil.ocupacion', titulo: 'Ocupación',
          cita: function () {
            return 'El ' + P('perfil.ocupacion', 'Cualquier relación laboral con el Estado') +
              ' de los encuestados tiene alguna relación laboral con el Estado y el ' +
              P('perfil.ocupacion', 'Empleado/a privado/a') + ' trabaja como empleado o empleada del sector privado.';
          }
        },
        {
          id: 'distrito', src: 'perfil.distrito', titulo: 'Distrito donde viven',
          cita: function () {
            return 'El ' + P('perfil.distrito', 'Centro') + ' de los encuestados vive en el distrito Centro de la ciudad de Santa Fe.';
          },
          notas: ['La cita lista para copiar usa solo el distrito Centro, que es el único nombre confirmado por el texto del reporte.']
        }
      ]
    },
    {
      id: 'vivienda', titulo: 'Hogar y vivienda',
      intro: 'Qué se alquila, de cuántos ambientes, con quién se vive y con quién se gestiona el alquiler.',
      figs: [
        {
          id: 'tipo-vivienda', src: 'vivienda.tipo', titulo: 'Tipo de vivienda alquilada',
          cita: function () {
            return 'El ' + P('vivienda.tipo', 'Departamento') + ' de los encuestados alquila un departamento y el ' +
              P('vivienda.tipo', 'Casa') + ' una casa.';
          }
        },
        {
          id: 'ambientes-departamento', src: 'vivienda.ambientesDepartamento', forma: 'columnas', ejeX: 'Cantidad de ambientes',
          titulo: 'Ambientes de los departamentos alquilados',
          base: 'Encuestados que alquilan un departamento', sobre: 'de los encuestados que alquilan un departamento',
          cita: function () {
            return 'Entre los encuestados que alquilan un departamento, el ' + P('vivienda.ambientesDepartamento', '2') +
              ' vive en uno de 2 ambientes y el ' + P('vivienda.ambientesDepartamento', '3') + ' en uno de 3.';
          }
        },
        {
          id: 'ambientes-casa', src: 'vivienda.ambientesCasa', forma: 'columnas', ejeX: 'Cantidad de ambientes',
          titulo: 'Ambientes de las casas alquiladas', ancho: true,
          base: 'Encuestados que alquilan una casa', sobre: 'de los encuestados que alquilan una casa',
          cita: function () {
            return 'Entre los encuestados que alquilan una casa, el ' + P('vivienda.ambientesCasa', '3') +
              ' vive en una de 3 ambientes y el ' + P('vivienda.ambientesCasa', '2') + ' en una de 2.';
          }
        },
        {
          id: 'hogar', src: 'vivienda.hogar', titulo: 'Con quién viven',
          cita: function () {
            return 'El ' + P('vivienda.hogar', 'Vivo solo/a') + ' de los encuestados vive solo o sola y el ' +
              P('vivienda.hogar', 'Con pareja e hijos') + ' con pareja e hijos.';
          }
        },
        {
          id: 'mediacion', src: 'vivienda.mediacion', titulo: 'Con quién se gestiona el alquiler',
          cita: function () {
            return 'El ' + P('vivienda.mediacion', 'Inmobiliaria') + ' de los encuestados alquila a través de una inmobiliaria y el ' +
              P('vivienda.mediacion', 'Particular (directo con el propietario)') + ' trata directo con el propietario.';
          }
        }
      ]
    },
    {
      id: 'contrato', titulo: 'Contrato',
      intro: 'Tipo de contrato, plazo, índice y frecuencia de actualización, y qué pasó con el contrato respecto del año anterior.',
      figs: [
        {
          id: 'tipo-contrato', src: 'contrato.tipo', titulo: 'Tipo de contrato',
          cita: function () {
            return 'El ' + P('contrato.tipo', 'Contrato escrito') + ' de los encuestados tiene contrato escrito y el ' +
              P('contrato.tipo', 'De palabra') + ' alquila de palabra.';
          }
        },
        {
          id: 'plazo', src: 'contrato.plazo', titulo: 'Plazo del contrato',
          cita: function () {
            return 'El ' + P('contrato.plazo', '2 años') + ' de los encuestados tiene un contrato de 2 años; el ' +
              P('contrato.plazo', '1 año') + ', de 1 año, y el ' + P('contrato.plazo', '3 años') + ', de 3 años.';
          }
        },
        {
          id: 'indice', src: 'contrato.indice', titulo: 'Índice de actualización del alquiler',
          cita: function () {
            return 'Al ' + P('contrato.indice', 'IPC') + ' de los encuestados le actualizan el alquiler por IPC y al ' +
              P('contrato.indice', 'ICL') + ' por ICL.';
          }
        },
        {
          id: 'frecuencia-actualizacion', src: 'contrato.frecuenciaActualizacion', titulo: 'Cada cuánto se actualiza el alquiler',
          derivados: [{ src: 'contrato.actualizaCada4MesesOMenos', k: 'Cada cuatro meses o menos' }],
          citaMarca: 'deriv',
          cita: function () {
            return 'Al ' + pct(get('contrato.actualizaCada4MesesOMenos').v) +
              ' de los encuestados le actualizan el alquiler cada cuatro meses o menos; la frecuencia más común es la trimestral (' +
              P('contrato.frecuenciaActualizacion', 'Trimestral') + ').';
          }
        },
        {
          id: 'situacion-anio-anterior', src: 'contrato.situacionVsAnioAnterior', titulo: 'Situación respecto del año anterior',
          cita: function () {
            return 'El ' + P('contrato.situacionVsAnioAnterior', 'Continúa con el mismo contrato') +
              ' de los encuestados continúa con el mismo contrato que un año atrás y el ' +
              P('contrato.situacionVsAnioAnterior', 'Terminó el contrato y renovó en la misma vivienda') +
              ' terminó el contrato y renovó en la misma vivienda.';
          },
          notas: ['Sobre quienes dejaron de alquilar (' + pct(DEJ.totalPct) + '), mirá la figura siguiente: la base es muy chica.']
        },
        {
          id: 'dejaron-de-alquilar', src: 'contrato.dejaronDeAlquilar.motivos', titulo: 'Por qué dejaron de alquilar',
          base: 'Quienes dejaron de alquilar: ' + BASE_DEJARON + ' (' + pct(DEJ.totalPct) + ' de los encuestados)',
          sobre: 'de quienes dejaron de alquilar (' + BASE_DEJARON + ')',
          avisos: [DEJ.advertencia],
          cita: function () {
            return 'El ' + pct(DEJ.totalPct) + ' de los encuestados dejó de alquilar (' + BASE_DEJARON + '). De ese grupo, el ' +
              P('contrato.dejaronDeAlquilar.motivos', 'Imposibilidad de seguir pagando') +
              ' lo hizo porque no pudo seguir pagando. La base es muy chica: sirve como señal, no como titular.';
          }
        }
      ]
    },
    {
      id: 'pago', titulo: 'Pago del alquiler',
      intro: 'Cuánto del ingreso se va en el alquiler, si se llega a pagar y a costa de qué.',
      figs: [
        {
          id: 'proporcion-ingresos', src: 'pago.proporcionIngresos', titulo: 'Parte del ingreso que se destina al alquiler', ancho: true,
          derivados: [
            { src: 'pago.masDeUnTercio', k: 'Más de un tercio del ingreso' },
            { src: 'pago.mitadOMas', k: 'La mitad o más del ingreso' },
            { src: 'pago.masDeLaMitad', k: 'Más de la mitad del ingreso' }
          ],
          citaMarca: 'deriv',
          notasSrc: ['pago.en2023'],
          cita: function () {
            return 'El ' + pct(get('pago.mitadOMas').v) + ' de los encuestados destina la mitad o más de sus ingresos al alquiler.';
          }
        },
        {
          id: 'ultimo-pago', src: 'pago.ultimoPago', titulo: 'Estado del último pago',
          cita: function () {
            return 'El ' + P('pago.ultimoPago', 'Está al día') + ' de los encuestados está al día con el pago del alquiler y el ' +
              P('pago.ultimoPago', 'Debe hasta dos meses') + ' debe hasta dos meses.';
          }
        },
        {
          id: 'serie-al-dia', forma: 'apilada', fuente: 'serie', dec: 'natural', titulo: 'Al día o con deuda: 2020, 2023 y 2026',
          base: 'Encuestados de cada año', sobre: 'de los encuestados de ese año',
          filas: function () {
            var out = [];
            get('pago.serieAlDia').forEach(function (a) {
              var k = String(a.anio);
              out.push({ k: k, serie: 'Al día', v: a.alDia, marca: 'pub', nota: a.nota });
              out.push({ k: k, serie: 'Debe', v: a.debe, marca: 'pub', nota: a.nota });
            });
            return out;
          },
          cita: function () {
            var s = get('pago.serieAlDia');
            var por = {};
            s.forEach(function (a) { por[a.anio] = a; });
            return 'El ' + pct(por[2026].alDia) + ' de los encuestados estaba al día con el alquiler en 2026, frente al ' +
              pct(por[2023].alDia) + ' en 2023 y al ' + pct(por[2020].alDia) + ' en 2020 (' + por[2020].nota + ').';
          }
        },
        {
          id: 'pagar-vs-2025', src: 'pago.vsFeb2025', titulo: 'Pagar el alquiler, comparado con febrero de 2025',
          cita: function () {
            return 'Al ' + P('pago.vsFeb2025', 'Más difícil') +
              ' de los encuestados le resulta más difícil pagar el alquiler que en febrero de 2025.';
          }
        },
        {
          id: 'recorto-gastos', src: 'pago.recorto', titulo: 'Recorte de otros gastos para pagar el alquiler',
          cita: function () {
            return 'El ' + P('pago.recorto', 'Sí') + ' de los encuestados recortó otros gastos para poder pagar el alquiler.';
          }
        },
        {
          id: 'recortes', src: 'pago.recortes', titulo: 'Qué gastos recortaron', ancho: true,
          base: 'Respuesta múltiple: cantidad de menciones', sobre: '',
          citaMarca: 'aprox',
          cita: function () {
            return 'Entre los gastos que los encuestados recortaron para pagar el alquiler, el más mencionado fue ajustar el consumo en general (aprox. ' +
              num(valor('pago.recortes', 'Ajustar el consumo en general')) + ' menciones), seguido por la tarjeta de crédito (aprox. ' +
              num(valor('pago.recortes', 'Tarjeta de crédito')) + ') y por telefonía, internet y cable (aprox. ' +
              num(valor('pago.recortes', 'Telefonía, internet y cable')) + '). Respuesta múltiple.';
          }
        }
      ]
    },
    {
      id: 'problemas', titulo: 'Problemáticas',
      intro: 'Qué complica alquilar y qué se prioriza al elegir vivienda.',
      figs: [
        {
          id: 'principal-problema', src: 'problemas.principal', titulo: 'Principal problemática al alquilar',
          cita: function () {
            return 'El ' + P('problemas.principal', 'Garantías requeridas') +
              ' de los encuestados señala las garantías requeridas como la principal problemática al alquilar; el ' +
              P('problemas.principal', 'Precios') + ', los precios.';
          }
        },
        {
          id: 'prioridad-al-elegir', src: 'problemas.prioridadAlElegir', titulo: 'Qué priorizan al elegir vivienda',
          derivados: [{ src: 'problemas.ubicacionMasCercania', k: 'Zona / ubicación + cercanía' }],
          avisosSrc: ['problemas.verificar'],
          cita: function () {
            return 'Al elegir una vivienda, el ' + P('problemas.prioridadAlElegir', 'Zona / ubicación') +
              ' de los encuestados prioriza la zona o ubicación y el ' +
              P('problemas.prioridadAlElegir', 'Cercanía (al trabajo, estudio u otras actividades)') +
              ' la cercanía al trabajo, el estudio u otras actividades (valores del gráfico del reporte; el texto del reporte da cifras algo distintas).';
          }
        }
      ]
    },
    {
      id: 'ley', titulo: 'Ley de Alquileres',
      introSrc: 'ley.contexto',
      notaSeccionSrc: 'ley.razones.nota',
      figs: [
        {
          id: 'percepcion-ley', src: 'ley.percepcion', titulo: 'Alquilar después de la derogación de la ley',
          cita: function () {
            return 'El ' + P('ley.percepcion', 'Es más difícil alquilar') +
              ' de los encuestados dice que es más difícil alquilar desde la derogación de la Ley de Alquileres; el ' +
              P('ley.percepcion', 'Nada cambió') + ', que nada cambió, y el ' + P('ley.percepcion', 'Es más fácil alquilar') +
              ', que es más fácil.';
          }
        },
        {
          id: 'razones-mas-dificil', src: 'ley.razones.masDificil', titulo: 'Por qué dicen que es más difícil',
          base: 'Quienes dicen que es más difícil alquilar (' + P('ley.percepcion', 'Es más difícil alquilar') + ' de los encuestados)',
          sobre: 'de quienes dicen que es más difícil alquilar',
          cita: function () {
            return 'Entre los encuestados que dicen que es más difícil alquilar, el ' +
              P('ley.razones.masDificil', 'Actualizaciones constantes. El alquiler aumenta más rápido que el ingreso') +
              ' lo atribuye a las actualizaciones constantes (el alquiler aumenta más rápido que el ingreso) y el ' +
              P('ley.razones.masDificil', 'Costos de ingreso y requisitos') + ' a los costos de ingreso y los requisitos.';
          }
        },
        {
          id: 'razones-nada-cambio', src: 'ley.razones.nadaCambio', titulo: 'Por qué dicen que nada cambió',
          base: 'Quienes dicen que nada cambió (' + P('ley.percepcion', 'Nada cambió') + ' de los encuestados)',
          sobre: 'de quienes dicen que nada cambió',
          cita: function () {
            return 'Entre los encuestados que dicen que nada cambió tras la derogación de la ley, el ' +
              P('ley.razones.nadaCambio', 'Siempre fue difícil alquilar: siempre pierde el inquilino') +
              ' sostiene que siempre fue difícil alquilar y el ' +
              P('ley.razones.nadaCambio', 'Los requisitos y gastos de ingreso siguen siendo los mismos') +
              ' que los requisitos y gastos de ingreso siguen siendo los mismos.';
          }
        },
        {
          id: 'razones-mas-facil', src: 'ley.razones.masFacil', titulo: 'Por qué dicen que es más fácil',
          base: 'Quienes dicen que es más fácil alquilar (' + P('ley.percepcion', 'Es más fácil alquilar') + ' de los encuestados)',
          sobre: 'de quienes dicen que es más fácil alquilar',
          cita: function () {
            return 'Entre los encuestados que dicen que es más fácil alquilar (' + P('ley.percepcion', 'Es más fácil alquilar') +
              ' del total), el ' + P('ley.razones.masFacil', 'Hay más oferta') + ' lo atribuye a que hay más oferta.';
          }
        }
      ]
    },
    {
      id: 'futuro', titulo: 'Expectativas',
      intro: 'Dónde se imaginan viviendo dentro de cinco años y por qué vía.',
      notaSeccionSrc: 'futuro.paradoja',
      figs: [
        {
          id: 'expectativa-5-anios', src: 'futuro.expectativa5Anios', titulo: 'Expectativa de vivienda a cinco años',
          cita: function () {
            return 'El ' + P('futuro.expectativa5Anios', 'Seguir alquilando') +
              ' de los encuestados proyecta seguir alquilando dentro de cinco años y el ' +
              P('futuro.expectativa5Anios', 'Vivir en una vivienda propia') + ' aspira a vivir en una vivienda propia.';
          }
        },
        {
          id: 'como-conseguirla', src: 'futuro.comoConseguirla', titulo: 'Cómo piensan llegar a la vivienda propia',
          base: 'Quienes aspiran a vivienda propia (' + P('futuro.expectativa5Anios', 'Vivir en una vivienda propia') + ' de los encuestados)',
          sobre: 'de quienes aspiran a vivienda propia',
          cita: function () {
            return 'Entre los encuestados que aspiran a una vivienda propia, el ' +
              P('futuro.comoConseguirla', 'Comprar una vivienda terminada') + ' piensa en comprar una vivienda terminada y el ' +
              P('futuro.comoConseguirla', 'Comprar un lote y construir') + ' en comprar un lote y construir.';
          }
        },
        {
          id: 'medios', src: 'futuro.medios', titulo: 'Con qué medios piensan acceder', ancho: true,
          base: 'Respuesta múltiple: cantidad de menciones', sobre: '',
          citaMarca: 'aprox',
          cita: function () {
            return 'Entre los medios para acceder a una vivienda propia, los encuestados mencionaron sobre todo el préstamo bancario o crédito hipotecario (aprox. ' +
              num(valor('futuro.medios', 'Préstamo bancario / crédito hipotecario')) + ' menciones) y los ahorros propios (aprox. ' +
              num(valor('futuro.medios', 'Ahorros propios')) + '). Respuesta múltiple.';
          }
        }
      ]
    },
    {
      id: 'censo', titulo: 'Contexto censal',
      intro: 'Datos censales que cita el reporte para dar contexto. No son resultados del sondeo.',
      figs: [
        {
          id: 'censo-hogares-inquilinos', forma: 'pares', fuente: 'censo', dec: 'natural', titulo: 'Hogares inquilinos, 2001 y 2022', ancho: true,
          base: 'Total de hogares de la ciudad', sobre: 'del total de hogares de la ciudad',
          filas: function () {
            return [2001, 2022].map(function (a) {
              return { k: 'Hogares inquilinos', serie: String(a), v: C.hogaresInquilinos[a], marca: 'pub' };
            });
          },
          notas: [sinPuntoFinal(C.hogaresInquilinos.nota).replace(/^%/, 'Porcentaje') + '.'],
          cita: function () {
            return 'Los hogares inquilinos de la ciudad de Santa Fe pasaron del ' + pct(C.hogaresInquilinos[2001]) + ' en 2001 al ' +
              pct(C.hogaresInquilinos[2022]) + ' en 2022, sobre el total de hogares de la ciudad.';
          }
        },
        {
          id: 'censo-tipo-vivienda', forma: 'pares', fuente: 'censo', dec: 'natural', titulo: 'Departamentos y casas, 2010 y 2022',
          base: 'Ciudad de Santa Fe', sobre: '',
          filas: function () {
            var out = [];
            [['Departamentos', C.departamentos], ['Casas', C.casas]].forEach(function (p) {
              [2010, 2022].forEach(function (a) { out.push({ k: p[0], serie: String(a), v: p[1][a], marca: 'pub' }); });
            });
            return out;
          },
          cita: function () {
            return 'En la ciudad de Santa Fe, la proporción de departamentos pasó del ' + pct(C.departamentos[2010]) + ' en 2010 al ' +
              pct(C.departamentos[2022]) + ' en 2022; la de casas, del ' + pct(C.casas[2010]) + ' al ' + pct(C.casas[2022]) + '.';
          }
        },
        {
          id: 'censo-tipo-hogar', forma: 'pares', fuente: 'censo', dec: 'natural',
          titulo: 'Hogares unipersonales y de pareja con hijos, 2010 y 2022',
          base: 'Ciudad de Santa Fe', sobre: '',
          filas: function () {
            var out = [];
            [['Hogares unipersonales', C.hogaresUnipersonales], ['Hogares de pareja con hijos', C.hogaresParejaConHijos]].forEach(function (p) {
              [2010, 2022].forEach(function (a) { out.push({ k: p[0], serie: String(a), v: p[1][a], marca: 'pub' }); });
            });
            return out;
          },
          cita: function () {
            return 'En la ciudad de Santa Fe, los hogares unipersonales pasaron del ' + pct(C.hogaresUnipersonales[2010]) + ' en 2010 al ' +
              pct(C.hogaresUnipersonales[2022]) + ' en 2022; los de pareja con hijos, del ' + pct(C.hogaresParejaConHijos[2010]) +
              ' al ' + pct(C.hogaresParejaConHijos[2022]) + '.';
          }
        },
        {
          id: 'censo-otras-cifras', forma: 'cuadro', fuente: 'censo', dec: 'natural', titulo: 'Otras cifras censales citadas', ancho: true,
          base: 'Ciudad de Santa Fe', sobre: '', unidadLarga: 'Porcentaje y puntos porcentuales',
          filas: function () {
            return [
              {
                k: 'Departamentos en el distrito Centro', serie: '2022', v: C.distritoCentroDepartamentos[2022], marca: 'pub',
                nota: sinPuntoFinal(C.distritoCentroDepartamentos.nota).replace(/^%/, 'Porcentaje')
              },
              {
                k: 'Variación de los hogares propietarios', serie: C.hogaresPropietarios.periodo, v: C.hogaresPropietarios.variacionPP,
                unidad: 'pp', marca: 'pub', nota: 'El reporte dice que ' + C.hogaresPropietarios.nota
              }
            ];
          },
          cita: function () {
            return 'En el distrito Centro de la ciudad de Santa Fe, el porcentaje de departamentos es de ' +
              pct(C.distritoCentroDepartamentos[2022]) + ' (2022), el más alto de la ciudad.';
          }
        }
      ]
    },
    {
      id: 'comparacion2023', titulo: 'Comparación con 2023',
      intro: 'Las únicas comparaciones entre 2023 y 2026 que publica el reporte. No hay más datos de 2023.',
      figs: [
        {
          id: 'comparacion-indicadores', forma: 'pares', fuente: 'serie', dec: 'natural', titulo: 'Indicadores con cifra en 2023 y en 2026', ancho: true,
          base: 'Encuestados de cada sondeo', sobre: 'de los encuestados de ese sondeo',
          filas: function () {
            var out = [];
            D.comparacion2023.forEach(function (c) {
              if (typeof c.y2023 !== 'number' || typeof c.y2026 !== 'number') { return; }
              out.push({ k: c.tema, serie: '2023', v: c.y2023, marca: 'pub', nota: c.nota });
              out.push({ k: c.tema, serie: '2026', v: c.y2026, marca: 'pub', nota: c.nota });
            });
            return out;
          },
          cita: function () {
            var c = D.comparacion2023.filter(function (x) { return x.tema === 'Poca oferta como principal problema'; })[0];
            return 'La poca oferta como principal problema para alquilar bajó del ' + pct(c.y2023) + ' de los encuestados en 2023 al ' +
              pct(c.y2026) + ' en 2026 (en 2026 la categoría se llama «falta de opciones accesibles»).';
          }
        },
        {
          id: 'comparacion-completa', forma: 'cuadro', fuente: 'serie', dec: 'natural', ancho: true,
          titulo: 'Todas las comparaciones entre 2023 y 2026',
          base: 'Encuestados de cada sondeo', sobre: '', unidadLarga: 'Porcentaje o texto, según el tema',
          filas: function () {
            var out = [];
            D.comparacion2023.forEach(function (c) {
              ['2023', '2026'].forEach(function (a) {
                out.push({
                  k: c.tema, serie: a, v: c['y' + a], unidad: (typeof c['y' + a] === 'number') ? (c.unidad || '') : 'texto',
                  marca: 'pub', nota: [c.cambio === 'cambió' ? 'Cambió' : 'No cambió', c.nota].filter(Boolean).join('. ')
                });
              });
            });
            return out;
          },
          tabla: function (fig) {
            return {
              cols: ['Tema', '2023', '2026', '¿Cambió?', 'Nota'],
              filas: D.comparacion2023.map(function (c) {
                function celda(v) { return typeof v === 'number' ? num(v) + (c.unidad || '') : v; }
                var a = celda(c.y2023), b = celda(c.y2026);
                return {
                  celdas: [c.tema, a, b, c.cambio === 'cambió' ? 'Cambió' : 'No cambió', c.nota || ''],
                  cita: fig.titulo + '. ' + c.tema + ': en 2023, ' + sinPuntoFinal(a) + '; en 2026, ' + sinPuntoFinal(b) + '.' +
                    (c.nota ? ' ' + c.nota : '') + ' ' + FUENTES.serie
                };
              })
            };
          },
          cita: function () {
            var c = D.comparacion2023.filter(function (x) { return x.tema === 'Plazo de contrato más frecuente'; })[0];
            return 'Entre 2023 y 2026, el plazo de contrato más frecuente entre los encuestados pasó de ' + c.y2023 + ' a ' + c.y2026 + '.';
          }
        }
      ]
    }
  ];

  // Cifras clave de la portada: valor y figura de donde sale.
  var CLAVES = [
    { fig: 'ultimo-pago', v: function () { return valor('pago.ultimoPago', 'Está al día'); },
      texto: 'de los encuestados está al día con el pago del alquiler.', marca: 'pub' },
    { fig: 'proporcion-ingresos', v: function () { return get('pago.mitadOMas').v; },
      texto: 'de los encuestados destina la mitad o más de sus ingresos al alquiler.', marca: 'deriv' },
    { fig: 'recorto-gastos', v: function () { return valor('pago.recorto', 'Sí'); },
      texto: 'de los encuestados recortó otros gastos para poder pagar el alquiler.', marca: 'pub' },
    { fig: 'principal-problema', v: function () { return valor('problemas.principal', 'Garantías requeridas'); },
      texto: 'de los encuestados señala las garantías requeridas como la principal problemática al alquilar.', marca: 'pub' },
    { fig: 'percepcion-ley', v: function () { return valor('ley.percepcion', 'Es más difícil alquilar'); },
      texto: 'de los encuestados dice que es más difícil alquilar desde la derogación de la Ley de Alquileres.', marca: 'pub' },
    { fig: 'expectativa-5-anios', v: function () { return valor('futuro.expectativa5Anios', 'Vivir en una vivienda propia'); },
      texto: 'de los encuestados aspira a vivir en una vivienda propia dentro de cinco años.', marca: 'pub' }
  ];

  /* =========================================================================
   * 4. Normalización: de cada entrada del catálogo a una figura lista para dibujar
   * ========================================================================= */

  function armarFigura(spec, sec, nSec, i) {
    var fig = {
      id: 'fig-' + spec.id,
      numero: nSec + '.' + (i + 1),
      seccion: sec.titulo,
      titulo: spec.titulo,
      forma: spec.forma || 'barras',
      fuente: spec.fuente || 'sondeo',
      base: spec.base || BASE_GENERAL,
      sobre: spec.sobre != null ? spec.sobre : 'de los encuestados',
      ejeX: spec.ejeX || '',
      ancho: !!spec.ancho,
      unidad: '%',
      unidadLarga: spec.unidadLarga || 'Porcentaje',
      avisos: (spec.avisos || []).slice(),
      notas: (spec.notas || []).slice(),
      filas: []
    };

    if (spec.src) {
      var bruto = get(spec.src);
      var lista = items(spec.src);
      var marca = (!Array.isArray(bruto) && bruto.aprox) ? 'aprox' : 'pub';
      if (!Array.isArray(bruto)) {
        if (bruto.unidad) { fig.unidad = 'menciones'; fig.unidadLarga = bruto.unidad.charAt(0).toUpperCase() + bruto.unidad.slice(1); }
        if (bruto.nota) { fig.notas.unshift(bruto.nota); }
        if (bruto.verificar) { fig.avisos.push(bruto.verificar); }
      }
      lista.forEach(function (it) {
        fig.filas.push({ k: it.k, v: it.v, marca: marca, inferido: !!it.inferido, grupo: it.grupo || '' });
      });
    } else {
      fig.filas = spec.filas();
    }

    (spec.derivados || []).forEach(function (d) {
      var o = get(d.src);
      fig.filas.push({ k: d.k, v: o.v, marca: o.derivado ? 'deriv' : 'pub', nota: o.nota || '' });
    });
    (spec.avisosSrc || []).forEach(function (p) { fig.avisos.push(get(p)); });
    (spec.notasSrc || []).forEach(function (p) { fig.notas.push(get(p)); });

    if (fig.forma === 'pares') {
      // Las notas de fila que se repiten en las dos series se muestran una sola vez.
      var vistas = {};
      fig.filas.forEach(function (f) {
        if (f.nota && !vistas[f.k + f.nota]) {
          vistas[f.k + f.nota] = true;
          fig.notas.push(f.k + ': ' + f.nota);
        }
      });
    }

    var numericas = fig.filas.filter(function (f) { return typeof f.v === 'number'; });
    var hayDecimales = numericas.some(function (f) { return f.v % 1 !== 0; });
    fig.dec = (spec.dec === 'natural' || fig.unidad !== '%') ? null : (hayDecimales ? 1 : 0);
    var maximo = numericas.reduce(function (m, f) { return Math.max(m, f.v); }, 0);
    fig.max = fig.unidad === '%' ? 100 : techoRedondo(maximo);

    fig.marcas = ['pub', 'aprox', 'deriv'].filter(function (m) {
      return fig.filas.some(function (f) { return f.marca === m; });
    });
    fig.hayInferidos = fig.filas.some(function (f) { return f.inferido; });
    fig.lectura = spec.cita();
    fig.cita = fig.lectura + ' ' + FUENTES[fig.fuente] + (spec.citaMarca ? COLA_CITA[spec.citaMarca] : '');
    fig.tablaPropia = spec.tabla ? spec.tabla(fig) : null;
    fig.indice = normalizar([fig.numero, fig.titulo, fig.lectura, fig.seccion].concat(fig.filas.map(function (f) { return f.k; })).join(' '));
    return fig;
  }

  var FIGURAS = [];
  SECCIONES.forEach(function (sec, s) {
    sec.n = s + 1;
    sec.figuras = sec.figs.map(function (spec, i) {
      var fig = armarFigura(spec, sec, sec.n, i);
      FIGURAS.push(fig);
      return fig;
    });
  });

  /* ---------- textos de valor ---------- */

  function unidadDe(fig, f) { return f.unidad != null ? f.unidad : fig.unidad; }

  // Valor para la columna del gráfico (corto).
  function valorCorto(fig, f) {
    if (typeof f.v !== 'number') { return String(f.v); }
    var u = unidadDe(fig, f);
    var s = num(f.v, fig.dec);
    if (u === '%') { s += '%'; } else if (u === 'pp') { s += ' pp'; }
    return (f.marca === 'aprox' ? 'aprox. ' : '') + s;
  }

  // Valor para citas y tablas (con unidad escrita).
  function valorLargo(fig, f) {
    if (typeof f.v !== 'number') { return String(f.v); }
    var u = unidadDe(fig, f);
    var s = num(f.v, fig.dec);
    if (u === '%') { s += '%'; }
    else if (u === 'pp') { s += ' puntos porcentuales'; }
    else if (u === 'menciones') { s += ' menciones'; }
    return (f.marca === 'aprox' ? 'aprox. ' : '') + s;
  }

  function categoriaDe(fig, f) {
    return (fig.ejeX ? fig.ejeX + ': ' : '') + f.k + (f.serie ? ' (' + f.serie + ')' : '');
  }

  function citaDeFila(fig, f) {
    var u = unidadDe(fig, f);
    var s = fig.titulo + '. ' + categoriaDe(fig, f) + ': ' + valorLargo(fig, f) +
      (u === '%' && fig.sobre ? ' ' + fig.sobre : '') + '.';
    if (f.marca === 'deriv') {
      s += ' Elaboración propia sobre el reporte' + (f.nota ? ' (' + sinPuntoFinal(f.nota) + ')' : '') + '.';
    } else {
      if (f.nota) { s += ' ' + f.nota.charAt(0).toUpperCase() + sinPuntoFinal(f.nota).slice(1) + '.'; }
      if (f.marca === 'aprox') { s += ' Valor aproximado, leído del gráfico del reporte.'; }
    }
    if (f.inferido) { s += ' Nombre de distrito inferido por su posición en el mapa del reporte, a confirmar.'; }
    return s + ' ' + FUENTES[fig.fuente];
  }

  /* =========================================================================
   * 5. CSV y JSON
   * ========================================================================= */

  var CSV_COLUMNAS = ['figura', 'id', 'seccion', 'titulo', 'serie', 'categoria', 'valor', 'unidad', 'tipo_de_dato', 'base', 'fuente', 'nota', 'advertencia'];

  function celdaCsv(v) {
    var s = (v == null) ? '' : String(v);
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function filasCsv(fig) {
    return fig.filas.map(function (f) {
      var u = unidadDe(fig, f);
      var notas = [];
      if (f.nota) { notas.push(f.nota); }
      if (f.inferido) { notas.push('Nombre de distrito inferido por su posición en el mapa del reporte'); }
      return [
        fig.numero, fig.id, fig.seccion, fig.titulo, f.serie || '',
        (fig.ejeX ? fig.ejeX + ': ' : '') + f.k,
        typeof f.v === 'number' ? String(f.v).replace('.', ',') : f.v,
        u === '%' ? 'porcentaje' : (u === 'pp' ? 'puntos porcentuales' : (u || '')),
        MARCAS[f.marca].csv, fig.base, FUENTE_CORTA[fig.fuente],
        notas.join('. '), fig.avisos.join(' ')
      ].map(celdaCsv).join(';');
    });
  }

  function csvDe(figs) {
    var lineas = [CSV_COLUMNAS.join(';')];
    figs.forEach(function (fig) { lineas = lineas.concat(filasCsv(fig)); });
    return '\uFEFF' + lineas.join('\r\n') + '\r\n';
  }

  function nombreArchivo(fig) {
    return 'sondeo-alquileres-' + ANIO + '_fig-' + fig.numero.replace('.', '-') + '_' + fig.id.replace(/^fig-/, '') + '.csv';
  }

  // Punto de control para revisar el catálogo sin navegador (node).
  window.CENTRO_DE_DATOS = { secciones: SECCIONES, figuras: FIGURAS, csvDe: csvDe, citaDeFila: citaDeFila, claves: CLAVES, fuentes: FUENTES };

  if (typeof document === 'undefined') { return; }

  /* =========================================================================
   * 6. DOM
   * ========================================================================= */

  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (a) {
        var v = attrs[a];
        if (v == null || v === false) { return; }
        if (a === 'text') { e.textContent = v; }
        else if (a === 'class') { e.className = v; }
        else if (a === 'style') { e.style.cssText = v; }
        else if (a.slice(0, 2) === 'on') { e.addEventListener(a.slice(2), v); }
        else { e.setAttribute(a, v === true ? '' : v); }
      });
    }
    (hijos || []).forEach(function (h) {
      if (h == null || h === false) { return; }
      e.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return e;
  }

  function $(sel, raiz) { return (raiz || document).querySelector(sel); }
  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }

  /* ---------- avisos, portapapeles, descargas ---------- */

  var estado = $('#estado');
  var relojEstado = null;

  function avisar(texto) {
    if (!estado) { return; }
    estado.textContent = texto;
    estado.classList.add('estado--visible');
    clearTimeout(relojEstado);
    relojEstado = setTimeout(function () {
      estado.classList.remove('estado--visible');
      estado.textContent = '';
    }, 5000);
  }

  function copiaDeRespaldo(texto) {
    var ta = el('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;top:-999px;left:0;opacity:0' });
    ta.value = texto;
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function destacarBoton(boton, textoOk) {
    if (!boton) { return; }
    if (!boton.dataset.rotulo) { boton.dataset.rotulo = boton.textContent; }
    boton.textContent = textoOk;
    boton.classList.add('es-hecho');
    clearTimeout(boton._reloj);
    boton._reloj = setTimeout(function () {
      boton.textContent = boton.dataset.rotulo;
      boton.classList.remove('es-hecho');
    }, 2200);
  }

  function copiar(texto, boton, queEs) {
    function fin(ok) {
      if (ok) {
        destacarBoton(boton, 'Copiado');
        avisar(queEs + ' en el portapapeles: ' + (texto.length > 150 ? texto.slice(0, 150) + '…' : texto));
      } else {
        avisar('No se pudo copiar. Seleccioná el texto a mano: ' + texto);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { fin(true); }, function () { fin(copiaDeRespaldo(texto)); });
    } else {
      fin(copiaDeRespaldo(texto));
    }
  }

  function descargar(nombre, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: nombre, style: 'display:none' });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    avisar('Descarga lista: ' + nombre);
  }

  function enlaceA(id) {
    return location.href.split('#')[0] + '#' + id;
  }

  /* ---------- piezas del gráfico ---------- */

  function chipMarca(m) {
    return el('li', { class: 'chip' }, [el('span', { class: 'muestra muestra--' + m, 'aria-hidden': 'true' }), MARCAS[m].nombre]);
  }

  function pista(clase, ancho) {
    return el('span', { class: 'pista', 'aria-hidden': 'true' }, [
      el('span', { class: 'barra ' + clase, style: 'width:' + Math.max(0, Math.min(100, ancho)).toFixed(2) + '%' })
    ]);
  }

  function ejeHorizontal(fig, claseExtra) {
    var marcas = [0, 0.25, 0.5, 0.75, 1].map(function (t, i) {
      var v = fig.max * t;
      return el('span', { class: 'eje__marca eje__marca--' + i, style: 'left:' + (t * 100) + '%', text: num(v) + (fig.unidad === '%' && i === 4 ? '%' : '') });
    });
    return el('div', { class: 'eje' + (claseExtra ? ' ' + claseExtra : ''), 'aria-hidden': 'true' }, [
      el('span', { class: 'eje__hueco' }),
      el('span', { class: 'eje__escala' }, marcas),
      el('span', { class: 'eje__hueco' })
    ]);
  }

  function filaBarra(fig, f) {
    var etiqueta = [f.k];
    if (f.inferido) { etiqueta.push(el('span', { class: 'etiqueta-aviso', text: 'nombre inferido' })); }
    if (f.marca === 'deriv' && f.nota) { etiqueta.push(el('span', { class: 'fila__nota', text: f.nota })); }
    return el('li', { class: 'fila fila--' + f.marca }, [
      el('span', { class: 'fila__k' }, etiqueta),
      pista('barra--' + f.marca, f.v / fig.max * 100),
      el('span', { class: 'fila__v', text: valorCorto(fig, f) })
    ]);
  }

  var DIBUJAR = {
    barras: function (fig) {
      var directas = fig.filas.filter(function (f) { return f.marca !== 'deriv'; });
      var derivadas = fig.filas.filter(function (f) { return f.marca === 'deriv'; });
      var caja = el('div', { class: 'graf graf--barras' + (fig.marcas.indexOf('aprox') > -1 ? ' graf--aprox' : '') }, [
        ejeHorizontal(fig),
        el('ul', { class: 'filas' }, directas.map(function (f) { return filaBarra(fig, f); }))
      ]);
      if (derivadas.length) {
        caja.appendChild(el('p', { class: 'subrotulo' }, [
          el('span', { class: 'muestra muestra--deriv', 'aria-hidden': 'true' }),
          'Elaboración propia sobre el reporte'
        ]));
        caja.appendChild(el('ul', { class: 'filas filas--deriv' }, derivadas.map(function (f) { return filaBarra(fig, f); })));
      }
      return caja;
    },

    columnas: function (fig) {
      var ALTO = 132;
      return el('div', { class: 'graf graf--cols' }, [
        el('p', { class: 'cols__unidad', 'aria-hidden': 'true', text: '% ' + fig.sobre }),
        el('div', { class: 'cols__marco' }, [
          el('div', { class: 'cols__grilla', 'aria-hidden': 'true' }, [100, 75, 50, 25].map(function (t) {
            return el('span', { style: 'bottom:calc(var(--col-pie) + ' + (t / fig.max * ALTO) + 'px)', text: String(t) });
          })),
          el('ol', { class: 'cols', style: 'height:calc(var(--col-pie) + ' + (ALTO + 22) + 'px)' }, fig.filas.map(function (f) {
            return el('li', { class: 'col' }, [
              el('span', { class: 'col__k', text: f.k }),
              el('span', { class: 'col__barra barra--' + f.marca, 'aria-hidden': 'true', style: 'height:' + Math.max(1, f.v / fig.max * ALTO).toFixed(1) + 'px' }),
              el('span', { class: 'col__v', text: num(f.v, fig.dec) }),
              el('span', { class: 'vh', text: '%' })
            ]);
          }))
        ]),
        el('p', { class: 'cols__eje', text: fig.ejeX })
      ]);
    },

    pares: function (fig) {
      var series = [];
      var grupos = [];
      var porK = {};
      fig.filas.forEach(function (f) {
        if (series.indexOf(f.serie) < 0) { series.push(f.serie); }
        if (!porK[f.k]) { porK[f.k] = []; grupos.push(f.k); }
        porK[f.k].push(f);
      });
      return el('div', { class: 'graf graf--pares' }, [
        el('ul', { class: 'series' }, series.map(function (s, i) {
          return el('li', null, [el('span', { class: 'muestra muestra--s' + i, 'aria-hidden': 'true' }), s]);
        })),
        ejeHorizontal(fig, 'eje--pares'),
        el('ul', { class: 'grupos' }, grupos.map(function (k) {
          return el('li', { class: 'grupo' }, [
            el('span', { class: 'grupo__k', text: k }),
            el('span', { class: 'grupo__subs' }, porK[k].map(function (f) {
              return el('span', { class: 'sub' }, [
                el('span', { class: 'sub__s', text: f.serie }),
                pista('barra--s' + series.indexOf(f.serie), f.v / fig.max * 100),
                el('span', { class: 'fila__v', text: valorCorto(fig, f) })
              ]);
            }))
          ]);
        }))
      ]);
    },

    apilada: function (fig) {
      var series = [];
      var grupos = [];
      var porK = {};
      fig.filas.forEach(function (f) {
        if (series.indexOf(f.serie) < 0) { series.push(f.serie); }
        if (!porK[f.k]) { porK[f.k] = []; grupos.push(f.k); }
        porK[f.k].push(f);
      });
      return el('div', { class: 'graf graf--apilada' }, [
        el('ul', { class: 'series' }, series.map(function (s, i) {
          return el('li', null, [el('span', { class: 'muestra muestra--a' + i, 'aria-hidden': 'true' }), s]);
        })),
        el('ul', { class: 'apiladas' }, grupos.map(function (k) {
          var nota = porK[k][0].nota;
          return el('li', { class: 'apilada' }, [
            el('span', { class: 'apilada__k' }, [k, nota ? el('span', { class: 'fila__nota', text: nota }) : null]),
            el('span', { class: 'apilada__pista', 'aria-hidden': 'true' }, porK[k].map(function (f) {
              return el('span', { class: 'tramo tramo--a' + series.indexOf(f.serie), style: 'flex-grow:' + f.v });
            })),
            el('span', { class: 'apilada__v' }, porK[k].map(function (f) {
              return el('span', null, [
                el('span', { class: 'muestra muestra--a' + series.indexOf(f.serie), 'aria-hidden': 'true' }),
                el('span', { class: 'vh', text: f.serie + ': ' }),
                valorCorto(fig, f)
              ]);
            }))
          ]);
        }))
      ]);
    },

    cuadro: function () { return null; } // el cuadro es la tabla misma
  };

  /* ---------- tabla equivalente ---------- */

  function botonCopiarFila(texto, etiqueta) {
    return el('button', {
      type: 'button', class: 'copia-fila', 'aria-label': 'Copiar cita de: ' + etiqueta,
      text: 'Copiar',
      onclick: function (ev) { copiar(texto, ev.currentTarget, 'Cita'); }
    });
  }

  // Las tablas se apilan por CSS en láminas angostas (display: grid en cada fila). Los roles ARIA van
  // escritos para que sigan anunciándose como tabla aunque cambie el display.
  function celdaCab(attrs, hijos) {
    attrs.scope = 'col'; attrs.role = 'columnheader';
    return el('th', attrs, hijos);
  }
  function celdaFila(texto) { return el('th', { scope: 'row', role: 'rowheader', text: texto }); }
  function celda(attrs, hijos) { attrs.role = 'cell'; return el('td', attrs, hijos); }
  function filaTabla(clase, celdas) { return el('tr', { role: 'row', class: clase }, celdas); }

  function tablaDe(fig) {
    var titulo = el('caption', { class: 'vh', text: 'Figura ' + fig.numero + '. ' + fig.titulo + '. Base: ' + fig.base + '.' });
    var cabAccion = celdaCab({}, [el('span', { class: 'vh', text: 'Copiar cita' })]);
    var tabla;

    if (fig.tablaPropia) {
      var t = fig.tablaPropia;
      tabla = el('table', { class: 'tabla tabla--propia', role: 'table' }, [
        titulo,
        el('thead', { role: 'rowgroup' }, [filaTabla(null, t.cols.map(function (c) { return celdaCab({ text: c }); }).concat([cabAccion]))]),
        el('tbody', { role: 'rowgroup' }, t.filas.map(function (f) {
          return filaTabla(null, f.celdas.map(function (c, i) {
            return i === 0 ? celdaFila(c) : celda({ text: c, 'data-col': t.cols[i] });
          }).concat([celda({ class: 'tabla__accion' }, [botonCopiarFila(f.cita, f.celdas[0])])]));
        }))
      ]);
    } else {
      var haySerie = fig.filas.some(function (f) { return f.serie; });
      var hayNota = fig.filas.some(function (f) { return f.nota || f.inferido; });
      var cab = [celdaCab({ text: fig.ejeX || 'Categoría' })];
      if (haySerie) { cab.push(celdaCab({ text: 'Serie' })); }
      cab.push(celdaCab({ class: 'num', text: fig.unidad === '%' ? 'Valor' : 'Menciones' }));
      cab.push(celdaCab({ text: 'Tipo de dato' }));
      if (hayNota) { cab.push(celdaCab({ text: 'Nota' })); }
      cab.push(cabAccion);

      var clases = 'tabla' + (haySerie ? ' tabla--serie' : '') + (fig.marcas.indexOf('aprox') > -1 ? ' tabla--aprox' : '');
      tabla = el('table', { class: clases, role: 'table' }, [
        titulo,
        el('thead', { role: 'rowgroup' }, [filaTabla(null, cab)]),
        el('tbody', { role: 'rowgroup' }, fig.filas.map(function (f) {
          var celdas = [celdaFila(f.k)];
          if (haySerie) { celdas.push(celda({ class: 'tabla__serie', text: f.serie || '' })); }
          celdas.push(celda({ class: 'num', text: valorCorto(fig, f) }));
          celdas.push(celda({ class: 'tabla__tipo' }, [el('span', { class: 'muestra muestra--' + f.marca, 'aria-hidden': 'true' }), MARCAS[f.marca].nombre]));
          if (hayNota) {
            celdas.push(celda({ class: 'tabla__nota', text: [f.nota, f.inferido ? 'Nombre inferido, a confirmar' : ''].filter(Boolean).join('. ') }));
          }
          celdas.push(celda({ class: 'tabla__accion' }, [botonCopiarFila(citaDeFila(fig, f), categoriaDe(fig, f))]));
          return filaTabla('tr--' + f.marca, celdas);
        }))
      ]);
    }
    return el('div', { class: 'tabla__caja', tabindex: '0', role: 'group', 'aria-label': 'Tabla de la figura ' + fig.numero }, [tabla]);
  }

  /* ---------- la figura completa ---------- */

  function dibujarFigura(fig) {
    var chips = fig.marcas.map(chipMarca);
    if (fig.avisos.length || fig.hayInferidos) {
      chips.push(el('li', { class: 'chip' }, [el('span', { class: 'muestra muestra--aviso', 'aria-hidden': 'true' }), 'Con advertencia']));
    }

    var cuerpo = [];
    var grafico = DIBUJAR[fig.forma](fig);
    if (grafico) { cuerpo.push(grafico); }

    if (fig.forma === 'cuadro') {
      cuerpo.push(tablaDe(fig));
    }

    fig.avisos.forEach(function (a) {
      cuerpo.push(el('p', { class: 'aviso' }, [el('strong', { text: 'Advertencia' }), ' ', a]));
    });
    if (fig.notas.length) {
      cuerpo.push(el('ul', { class: 'notas' }, fig.notas.map(function (n) { return el('li', { text: n }); })));
    }

    if (fig.forma !== 'cuadro') {
      cuerpo.push(el('details', { class: 'ver-tabla' }, [
        el('summary', null, [el('span', { text: 'Ver tabla' }), el('span', { class: 'ver-tabla__n', text: fig.filas.length + ' filas' })]),
        tablaDe(fig)
      ]));
    }

    var tituloId = fig.id + '-t';
    return el('article', { class: 'fig fig--' + fig.forma + (fig.ancho ? ' fig--ancha' : ''), id: fig.id, 'aria-labelledby': tituloId, tabindex: '-1' }, [
      el('header', { class: 'fig__cab' }, [
        el('p', { class: 'fig__n' }, [el('a', { href: '#' + fig.id, 'aria-label': 'Figura ' + fig.numero + ', enlace directo', text: 'Fig. ' + fig.numero })]),
        el('ul', { class: 'fig__chips', 'aria-label': 'Tipo de dato' }, chips),
        el('h3', { class: 'fig__t', id: tituloId, text: fig.titulo }),
        el('p', { class: 'fig__lectura', text: fig.lectura })
      ]),
      el('div', { class: 'fig__cuerpo' }, cuerpo),
      el('footer', { class: 'fig__pie' }, [
        el('dl', { class: 'cajetin' }, [
          el('div', null, [el('dt', { text: 'Base' }), el('dd', { text: fig.base })]),
          el('div', null, [el('dt', { text: 'Unidad' }), el('dd', { text: fig.unidadLarga })]),
          el('div', null, [el('dt', { text: 'Fuente' }), el('dd', { text: FUENTE_CORTA[fig.fuente] })])
        ]),
        el('div', { class: 'acciones' }, [
          el('button', { type: 'button', text: 'Copiar cita', onclick: function (ev) { copiar(fig.cita, ev.currentTarget, 'Cita'); } }),
          el('button', {
            type: 'button', text: 'Descargar CSV',
            onclick: function () { descargar(nombreArchivo(fig), csvDe([fig]), 'text/csv;charset=utf-8'); }
          }),
          el('button', {
            type: 'button', text: 'Copiar enlace',
            onclick: function (ev) {
              try { history.replaceState(null, '', '#' + fig.id); } catch (e) { /* file:// puede negarlo */ }
              copiar(enlaceA(fig.id), ev.currentTarget, 'Enlace a la figura ' + fig.numero);
            }
          })
        ])
      ])
    ]);
  }

  function dosCifras(n) { return (n < 10 ? '0' : '') + n; }

  function dibujarSeccion(sec) {
    var primero = sec.figuras[0].numero;
    var ultimo = sec.figuras[sec.figuras.length - 1].numero;
    var intro = sec.introSrc ? get(sec.introSrc) : sec.intro;
    var cab = [
      el('h2', { id: sec.id + '-t', text: sec.titulo }),
      el('p', { class: 'seccion__intro', text: intro })
    ];
    if (sec.notaSeccionSrc) { cab.push(el('p', { class: 'seccion__nota', text: get(sec.notaSeccionSrc) })); }
    cab.push(el('p', { class: 'seccion__meta', text: sec.figuras.length + ' figuras · ' + primero + ' a ' + ultimo }));

    return el('section', { class: 'seccion', id: sec.id, 'aria-labelledby': sec.id + '-t' }, [
      el('header', { class: 'seccion__cab' }, [
        el('p', { class: 'seccion__n', 'aria-hidden': 'true', text: dosCifras(sec.n) }),
        el('div', null, cab)
      ]),
      el('div', { class: 'figs' }, sec.figuras.map(dibujarFigura))
    ]);
  }

  /* =========================================================================
   * 7. Armado de la página
   * ========================================================================= */

  // Textos de la ficha que vienen de DATOS
  $$('[data-dato]').forEach(function (n) {
    var v = get(n.getAttribute('data-dato'));
    if (v != null) { n.textContent = v; }
  });
  var totalFiguras = $('#total-figuras');
  if (totalFiguras) { totalFiguras.textContent = FIGURAS.length; }

  // Cifras clave
  var clavesLista = $('#claves-lista');
  CLAVES.forEach(function (c) {
    var fig = FIGURAS.filter(function (f) { return f.id === 'fig-' + c.fig; })[0];
    var v = c.v();
    var frase = 'El ' + pct(v) + ' ' + c.texto;
    var cita = frase + ' ' + FUENTES.sondeo + (c.marca === 'deriv' ? COLA_CITA.deriv : '');
    clavesLista.appendChild(el('li', { class: 'clave clave--' + c.marca }, [
      el('p', { class: 'clave__frase' }, [
        el('span', { class: 'clave__v', text: pct(v) }),
        ' ',
        el('span', { class: 'clave__t', text: c.texto })
      ]),
      pista('barra--' + c.marca, v),
      el('p', { class: 'clave__marca' }, [
        el('span', { class: 'muestra muestra--' + c.marca, 'aria-hidden': 'true' }),
        MARCAS[c.marca].nombre
      ]),
      el('div', { class: 'clave__acciones' }, [
        el('button', { type: 'button', text: 'Copiar cita', onclick: function (ev) { copiar(cita, ev.currentTarget, 'Cita'); } }),
        el('a', { href: '#' + fig.id, text: 'Fig. ' + fig.numero, 'aria-label': 'Ir a la figura ' + fig.numero + ': ' + fig.titulo })
      ])
    ]));
  });

  // Secciones con figuras
  var contSecciones = $('#secciones');
  SECCIONES.forEach(function (sec) { contSecciones.appendChild(dibujarSeccion(sec)); });

  // Conclusiones, autoría, sesgo de la muestra, cita general
  var listaConclusiones = $('#conclusiones-lista');
  D.conclusiones.forEach(function (c) { listaConclusiones.appendChild(el('li', { text: c })); });
  listaConclusiones.parentNode.appendChild(el('div', { class: 'conclusiones__accion' }, [
    el('button', {
      type: 'button', class: 'boton boton--chico', text: 'Copiar las conclusiones',
      onclick: function (ev) {
        copiar(D.conclusiones.map(function (c, i) { return (i + 1) + '. ' + c; }).join('\n') + '\n' + FUENTES.sondeo, ev.currentTarget, 'Conclusiones');
      }
    })
  ]));

  var autoria = $('#autoria');
  F.autoria.forEach(function (a) { autoria.appendChild(el('li', { text: a })); });

  $('#sesgo-muestra').textContent = 'En esta muestra, el ' + P('perfil.genero', 'Femenino') + ' se identificó con género femenino y el ' +
    P('perfil.ocupacion', 'Cualquier relación laboral con el Estado') + ' tiene alguna relación laboral con el Estado.';

  var citaGeneral = F.fuente + ' (' + ANIO + '). ' + F.titulo + '. ' + F.edicion + '. ' + F.autoria.map(function (a) {
    return a.split(' (')[0];
  }).join(' y ') + '. ' + F.casos + ' casos, muestra no probabilística, relevamiento de ' + F.relevamiento + '.';
  $('#cita-general').textContent = citaGeneral;
  $('#copiar-cita-general').addEventListener('click', function (ev) { copiar(citaGeneral, ev.currentTarget, 'Referencia'); });

  // Descargas completas
  $$('[data-descarga]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('data-descarga') === 'json') {
        descargar('sondeo-alquileres-' + ANIO + '_datos.json', JSON.stringify(D, null, 2), 'application/json');
      } else {
        descargar('sondeo-alquileres-' + ANIO + '_todas-las-figuras.csv', csvDe(FIGURAS), 'text/csv;charset=utf-8');
      }
    });
  });

  /* ---------- índice: cantidades, selector compacto, sección activa ---------- */

  var enlacesIndice = $$('#indice-lista a');
  var selector = $('#ir-a');
  selector.appendChild(el('option', { value: '', text: 'Inicio' }));
  enlacesIndice.forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    var sec = SECCIONES.filter(function (s) { return s.id === id; })[0];
    if (sec) {
      a.appendChild(el('span', { class: 'indice__c', text: String(sec.figuras.length), 'aria-label': sec.figuras.length + ' figuras' }));
    }
    var n = $('.indice__n', a).textContent;
    selector.appendChild(el('option', { value: id, text: (n === '—' ? '' : n + ' · ') + $('.indice__t', a).textContent }));
  });

  function irA(id) {
    var destino = id ? document.getElementById(id) : document.body;
    if (!destino) { return; }
    destino.scrollIntoView({ block: 'start' });
    if (id) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* sin historial en file:// */ }
    }
  }
  selector.addEventListener('change', function () { irA(selector.value); });

  function marcarActiva(id) {
    enlacesIndice.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) { a.setAttribute('aria-current', 'true'); }
      else { a.removeAttribute('aria-current'); }
    });
    if (document.activeElement !== selector) { selector.value = id || ''; }
  }

  if ('IntersectionObserver' in window) {
    var visibles = {};
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { visibles[e.target.id] = e.isIntersecting; });
      var actual = $$('main section.seccion').filter(function (s) { return visibles[s.id]; })[0];
      marcarActiva(actual ? actual.id : '');
    }, { rootMargin: '-15% 0px -70% 0px' });
    $$('main section.seccion').forEach(function (s) { observador.observe(s); });
  }

  /* ---------- filtro por texto ---------- */

  var campoFiltro = $('#filtro');
  var estadoFiltro = $('#filtro-estado');
  var limpiar = $('#filtro-limpiar');
  var sinResultados = $('#sin-resultados');

  function filtrar() {
    var q = normalizar(campoFiltro.value.trim());
    var palabras = q ? q.split(/\s+/) : [];
    var visibles = 0;
    SECCIONES.forEach(function (sec) {
      var enSeccion = 0;
      sec.figuras.forEach(function (fig) {
        var ok = palabras.every(function (p) { return fig.indice.indexOf(p) > -1; });
        document.getElementById(fig.id).hidden = !ok;
        if (ok) { enSeccion++; }
      });
      document.getElementById(sec.id).hidden = enSeccion === 0;
      visibles += enSeccion;
    });
    limpiar.hidden = !q;
    sinResultados.hidden = visibles > 0;
    document.body.classList.toggle('con-filtro', !!q);
    estadoFiltro.textContent = q
      ? (visibles === 1 ? '1 figura de ' : visibles + ' figuras de ') + FIGURAS.length
      : FIGURAS.length + ' figuras';
  }

  function limpiarFiltro() {
    campoFiltro.value = '';
    filtrar();
    campoFiltro.focus();
  }

  campoFiltro.addEventListener('input', filtrar);
  campoFiltro.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && campoFiltro.value) { limpiarFiltro(); } });
  limpiar.addEventListener('click', limpiarFiltro);
  $('#sin-resultados-limpiar').addEventListener('click', limpiarFiltro);
  filtrar();

  /* ---------- llegada con ancla (las figuras se arman después de cargar) ---------- */

  function atenderAncla() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) { return; }
    var destino = document.getElementById(id);
    if (!destino) { return; }
    if (destino.hidden) { campoFiltro.value = ''; filtrar(); }
    destino.scrollIntoView({ block: 'start' });
    if (destino.classList.contains('fig')) { destino.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', atenderAncla);
  atenderAncla();
})();
