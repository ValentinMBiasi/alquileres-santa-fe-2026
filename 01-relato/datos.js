/*
 * 7mo Sondeo de alquileres en la ciudad de Santa Fe — Reporte 2026
 * Observatorio Data Encuentro (Encuentro Santa Fe). Autoría: Franco Fantini y Mercedes Gaggiamo.
 *
 * Fuente única: el PDF del reporte. Los valores son porcentajes sobre los encuestados
 * salvo que se indique otra cosa. NO modificar cifras ni agregar datos que no estén acá.
 *
 * Marcas:
 *   aprox: true      -> valor leído del eje de un gráfico (sin etiqueta numérica). Mostrar como "aprox.".
 *   derivado: true   -> suma hecha por nosotros sobre categorías del reporte. Mostrar como "elaboración propia".
 *   verificar: "..." -> duda a confirmar con los autores. No presentar como certeza.
 */
window.DATOS = {
  ficha: {
    titulo: "7mo Sondeo de alquileres en la ciudad de Santa Fe",
    edicion: "Reporte 2026",
    fuente: "Observatorio Data Encuentro",
    autoria: ["Franco Fantini (Magíster en Evaluación de Políticas Públicas)", "Mercedes Gaggiamo (estudiante de Lic. en Sociología)"],
    casos: 388,
    relevamiento: "febrero a abril de 2026",
    metodo: "Cuestionario autoadministrado en formato virtual. Muestra no probabilística: describe a quienes respondieron y permite comparar tendencias, sin representatividad estadística del total de inquilinos de Santa Fe.",
    serie: "Séptimo sondeo; la serie se documenta desde 2019. Relevamiento anterior: 2023.",
    pdf: "reporte-alquileres-DATA-2026.pdf"
  },

  // Contexto censal citado por el reporte (no es dato del sondeo)
  censo: {
    hogaresInquilinos: { 2001: 12, 2022: 23, nota: "% de hogares inquilinos sobre el total de la ciudad" },
    hogaresPropietarios: { variacionPP: -10, periodo: "2001-2022", nota: "disminuyeron casi 10 puntos porcentuales" },
    departamentos: { 2010: 20.3, 2022: 24.5 },
    casas: { 2010: 78.2, 2022: 72.9 },
    hogaresUnipersonales: { 2010: 20, 2022: 27.5 },
    hogaresParejaConHijos: { 2010: 35, 2022: 27.7 },
    distritoCentroDepartamentos: { 2022: 56.7, nota: "% de departamentos en el distrito Centro, el más alto de la ciudad" }
  },

  perfil: {
    genero: [
      { k: "Femenino", v: 68.3 }, { k: "Masculino", v: 31.4 }, { k: "Trans masculino", v: 0.3 }
    ],
    edad: [
      { k: "18-24", v: 5.7 }, { k: "25-29", v: 9.8 }, { k: "30-34", v: 19.3 }, { k: "35-39", v: 24.7 },
      { k: "40-49", v: 27.3 }, { k: "50-59", v: 8.5 }, { k: "60 o más", v: 4.6 }
    ],
    ocupacion: [
      { k: "Cualquier relación laboral con el Estado", v: 41.5 }, { k: "Empleado/a privado/a", v: 25.3 },
      { k: "Profesional / trabajador independiente", v: 19.6 }, { k: "Jubilado/a", v: 3.6 }, { k: "Estudiante", v: 3.6 },
      { k: "Desempleado/a", v: 2.8 }, { k: "Patrón / empleador/a", v: 1.5 }, { k: "Ama/o de casa", v: 1.5 }
    ],
    distrito: {
      verificar: "El mapa del reporte no rotula los distritos. Solo 'Centro' es seguro (lo dice el texto). Los demás nombres están inferidos por su posición en el mapa.",
      items: [
        { k: "Centro", v: 53.1 }, { k: "Este", v: 20.4, inferido: true }, { k: "Oeste", v: 8.2, inferido: true },
        { k: "Suroeste", v: 7.7, inferido: true }, { k: "Norte", v: 6.2, inferido: true },
        { k: "Noroeste", v: 1.5, inferido: true }, { k: "La Costa", v: 1.5, inferido: true }, { k: "Noreste", v: 1.3, inferido: true }
      ]
    }
  },

  vivienda: {
    tipo: [ { k: "Departamento", v: 65.0 }, { k: "Casa", v: 34.1 }, { k: "Pieza de inquilinato, hotel familiar o pensión", v: 0.8 } ],
    ambientesDepartamento: [ { k: "1", v: 15.8 }, { k: "2", v: 57.1 }, { k: "3", v: 24.2 }, { k: "4", v: 2.9 } ],
    ambientesCasa: [ { k: "1", v: 4.0 }, { k: "2", v: 30.2 }, { k: "3", v: 38.1 }, { k: "4", v: 14.3 }, { k: "5", v: 8.7 }, { k: "6", v: 3.2 }, { k: "7", v: 0.8 }, { k: "8", v: 0.8 } ],
    hogar: [
      { k: "Vivo solo/a", v: 37.4 }, { k: "Con pareja e hijos", v: 22.8 }, { k: "Con mi pareja", v: 17.9 },
      { k: "Con otros familiares", v: 8.9 }, { k: "Con mis hijos", v: 8.4 }, { k: "Con un amigo/a o más", v: 3.8 }, { k: "Otras combinaciones", v: 0.9 }
    ],
    mediacion: [ { k: "Inmobiliaria", v: 60.4 }, { k: "Particular (directo con el propietario)", v: 32.8 }, { k: "Estudio jurídico-contable", v: 6.0 } ]
  },

  contrato: {
    tipo: [ { k: "Contrato escrito", v: 94.3 }, { k: "De palabra", v: 5.7 } ],
    plazo: [
      { k: "Menos de 1 año", v: 3.7 }, { k: "1 año", v: 16.0 }, { k: "1 año y medio", v: 0.6 }, { k: "2 años", v: 63.3 },
      { k: "2 años y medio", v: 0.3 }, { k: "3 años", v: 15.5 }, { k: "Más de 3 años", v: 0.6 }
    ],
    indice: [
      { k: "IPC", v: 51.4 }, { k: "ICL", v: 35.3 }, { k: "IPC + ICL (combinación)", v: 3.8 }, { k: "Criterio del propietario", v: 3.0 },
      { k: "Índice Casa Propia (ICP)", v: 1.9 }, { k: "Otro índice oficial", v: 0.5 }, { k: "Sin actualización", v: 0.3 }, { k: "Ns/Nc", v: 3.8 }
    ],
    frecuenciaActualizacion: [
      { k: "Mensual", v: 4.3 }, { k: "Bimestral", v: 0.5 }, { k: "Trimestral", v: 47.2 }, { k: "Cuatrimestral", v: 27.9 },
      { k: "Semestral", v: 11.9 }, { k: "Anual", v: 6.2 }, { k: "No hay una actualización fija", v: 1.6 }, { k: "Ns/Nc", v: 0.3 }
    ],
    actualizaCada4MesesOMenos: { v: 79.9, derivado: true, nota: "mensual + bimestral + trimestral + cuatrimestral" },
    situacionVsAnioAnterior: [
      { k: "Continúa con el mismo contrato", v: 44.6 }, { k: "Terminó el contrato y renovó en la misma vivienda", v: 28.1 },
      { k: "Terminó el contrato y firmó uno nuevo en otra vivienda", v: 19.1 }, { k: "Dejó de alquilar", v: 4.9 },
      { k: "Comenzó a alquilar", v: 2.1 }, { k: "Terminó el contrato y está buscando vivienda", v: 0.8 },
      { k: "Rescindió y firmó en otra vivienda", v: 0.3 }, { k: "Ns/Nc", v: 0.3 }
    ],
    dejaronDeAlquilar: {
      totalPct: 4.9,
      casosAprox: 19,
      advertencia: "Base muy chica (unas 19 personas). Sirve como señal, no como titular.",
      motivos: [ { k: "Imposibilidad de seguir pagando", v: 68.4 }, { k: "Mudanza a una casa propia o prestada (incluye volver a la casa familiar)", v: 31.6 } ]
    }
  },

  pago: {
    proporcionIngresos: [
      { k: "No me hago cargo del pago del alquiler", v: 3.5, grupo: "no paga" },
      { k: "Menos de un tercio (menos del 30%)", v: 12.5, grupo: "menos de un tercio" },
      { k: "Entre un tercio y la mitad (entre 30 y 50%)", v: 30.4, grupo: "un tercio a la mitad" },
      { k: "La mitad (50%)", v: 25.7, grupo: "mitad o más" },
      { k: "Entre la mitad y tres cuartas partes", v: 17.3, grupo: "mitad o más" },
      { k: "Más de tres cuartas partes (más del 75%)", v: 10.6, grupo: "mitad o más" }
    ],
    mitadOMas: { v: 53.6, derivado: true, nota: "El texto del reporte dice 53%. Suma de las tres categorías: 25,7 + 17,3 + 10,6." },
    masDeLaMitad: { v: 27.9, derivado: true, nota: "17,3 + 10,6" },
    masDeUnTercio: { v: 84.0, derivado: true, nota: "30,4 + 25,7 + 17,3 + 10,6. Un tercio del ingreso es el umbral habitual de asequibilidad." },
    en2023: "En 2023, más de la mitad de los inquilinos destinaba entre un tercio y la mitad de sus ingresos al alquiler. Hoy ese mismo grupo destina la mitad o más. (El reporte no publica el porcentaje exacto de 2023.)",
    ultimoPago: [ { k: "Está al día", v: 95.1 }, { k: "Debe hasta dos meses", v: 4.6 }, { k: "Debe más de dos meses", v: 0.3 } ],
    serieAlDia: [
      { anio: 2020, alDia: 88, debe: 12, nota: "pandemia de COVID-19" },
      { anio: 2023, alDia: 98, debe: 2 },
      { anio: 2026, alDia: 95, debe: 5 }
    ],
    vsFeb2025: [ { k: "Más difícil", v: 73.2 }, { k: "Igual", v: 22.8 }, { k: "Más fácil", v: 4.1 } ],
    recorto: [ { k: "Sí", v: 82.4 }, { k: "No", v: 17.6 } ],
    recortes: {
      unidad: "menciones (respuesta múltiple)",
      aprox: true,
      nota: "Cantidades leídas del eje del gráfico; el reporte no publica el número exacto. Usar para ordenar y dar proporción, no para citar con decimales.",
      items: [
        { k: "Ajustar el consumo en general", v: 272 }, { k: "Tarjeta de crédito", v: 159 }, { k: "Telefonía, internet y cable", v: 80 },
        { k: "Cuotas de créditos o préstamos", v: 48 }, { k: "Otros impuestos, tasas y patentes", v: 27 },
        { k: "Servicios básicos (luz, agua, gas)", v: 22 }, { k: "Ocio y recreación", v: 22 }, { k: "Alimentos", v: 17 },
        { k: "Indumentaria", v: 10 }, { k: "Expensas", v: 9 }, { k: "Salud", v: 7 }, { k: "Transporte", v: 6 }
      ]
    }
  },

  problemas: {
    principal: [
      { k: "Garantías requeridas", v: 31.7 }, { k: "Precios", v: 27.4 }, { k: "Requisitos en general y abusos de inmobiliarias", v: 16.5 },
      { k: "Falta de opciones accesibles", v: 7.9 }, { k: "Ninguna", v: 7.0 }, { k: "Ubicación y comodidades", v: 6.8 },
      { k: "Mudanza", v: 2.2 }, { k: "Otro", v: 0.5 }
    ],
    prioridadAlElegir: [
      { k: "Zona / ubicación", v: 28.5 }, { k: "Cercanía (al trabajo, estudio u otras actividades)", v: 26.6 }, { k: "Precio", v: 16.3 },
      { k: "Comodidad", v: 15.2 }, { k: "Seguridad", v: 5.4 }, { k: "Condición / calidad del inmueble", v: 3.3 },
      { k: "Que acepte mascotas", v: 1.6 }, { k: "Alquiler particular", v: 1.6 }, { k: "Características del alquiler", v: 1.1 }, { k: "No tener que mudarse", v: 0.5 }
    ],
    ubicacionMasCercania: { v: 55.1, derivado: true, nota: "28,5 + 26,6" },
    verificar: "El texto del reporte dice cercanía 25,3% y precio 15%; el gráfico dice 26,6% y 16,3%. Acá van los valores del gráfico."
  },

  // Únicas comparaciones 2023 vs 2026 que publica el reporte. No hay más datos de 2023: no inventar.
  comparacion2023: [
    { tema: "Plazo de contrato más frecuente", y2023: "3 años", y2026: "2 años (63,3%)", cambio: "cambió" },
    { tema: "Poca oferta como principal problema", y2023: 21, y2026: 7.9, unidad: "%", cambio: "cambió", nota: "En 2026 la categoría se llama 'falta de opciones accesibles'." },
    { tema: "Precio como prioridad al elegir vivienda", y2023: 29, y2026: 16.3, unidad: "%", cambio: "cambió" },
    { tema: "Cercanía como prioridad al elegir vivienda", y2023: 7.7, y2026: 26.6, unidad: "%", cambio: "cambió" },
    { tema: "Debe el alquiler", y2023: 2, y2026: 5, unidad: "%", cambio: "cambió", nota: "En 2020, en pandemia, era 12%." },
    { tema: "Esfuerzo sobre el ingreso", y2023: "Más de la mitad destinaba entre un tercio y la mitad", y2026: "53,6% destina la mitad o más", cambio: "cambió" },
    { tema: "Garantías como principal problema", y2023: "Primer problema (el reporte dice 'en línea con 2023')", y2026: "Primer problema: 31,7%", cambio: "no cambió" },
    { tema: "Aumentos, precios y requisitos", y2023: "Siguen a las garantías", y2026: "Precios 27,4%; requisitos y abusos de inmobiliarias 16,5%", cambio: "no cambió" }
  ],

  ley: {
    contexto: "La Ley N° 27.551 (Ley de Alquileres), aprobada en 2020, regulaba plazos mínimos, índices de actualización y condiciones generales. Fue derogada en diciembre de 2023 por el DNU 70/2023. En el sondeo 2023, antes de la derogación, los encuestados cuestionaban aspectos de la norma pero se inclinaban mayoritariamente por sostenerla con modificaciones.",
    percepcion: [ { k: "Es más difícil alquilar", v: 50.9 }, { k: "Nada cambió", v: 24.7 }, { k: "Ns/Nc", v: 14.1 }, { k: "Es más fácil alquilar", v: 10.3 } ],
    razones: {
      nota: "Porcentajes sobre quienes dieron cada respuesta, no sobre el total.",
      masDificil: [
        { k: "Actualizaciones constantes. El alquiler aumenta más rápido que el ingreso", v: 49.5 }, { k: "Costos de ingreso y requisitos", v: 31.4 },
        { k: "La ausencia de regulación desprotege al inquilino", v: 8.5 }, { k: "Los plazos del contrato son más cortos. Mayor incertidumbre", v: 6.4 },
        { k: "Falta de oferta", v: 2.1 }, { k: "Ns/Nc", v: 2.1 }
      ],
      nadaCambio: [
        { k: "Siempre fue difícil alquilar: siempre pierde el inquilino", v: 35.2 }, { k: "Los requisitos y gastos de ingreso siguen siendo los mismos", v: 25.3 },
        { k: "No cambió nada pero los precios son más altos", v: 16.5 }, { k: "No tiene experiencia post derogación (no cambió de alquiler o alquila a particular)", v: 12.1 }, { k: "Ns/Nc", v: 11.0 }
      ],
      masFacil: [
        { k: "Hay más oferta", v: 73.7 }, { k: "Se puede negociar entre partes", v: 10.5 }, { k: "Ns/Nc", v: 10.5 },
        { k: "Hay servicios de garantías / préstamos", v: 2.6 }, { k: "Es más barato", v: 2.6 }
      ]
    }
  },

  futuro: {
    expectativa5Anios: [
      { k: "Seguir alquilando", v: 56.4 }, { k: "Vivir en una vivienda propia", v: 35.8 }, { k: "Volver a alquilar", v: 4.1 },
      { k: "Vivir en una vivienda prestada (sin pagar alquiler)", v: 3.1 }, { k: "Otro", v: 0.5 }
    ],
    comoConseguirla: {
      nota: "Sobre quienes aspiran a vivienda propia.",
      items: [
        { k: "Comprar una vivienda terminada", v: 74.1 }, { k: "Comprar un lote y construir", v: 10.8 }, { k: "Heredar una vivienda terminada", v: 6.5 },
        { k: "Construir en un lote familiar", v: 5.0 }, { k: "Comprar una vivienda a refaccionar", v: 1.4 }, { k: "Ns/Nc", v: 2.2 }
      ]
    },
    medios: {
      unidad: "menciones (respuesta múltiple)",
      aprox: true,
      nota: "Cantidades leídas del eje del gráfico. Usar para ordenar, no para citar con precisión.",
      items: [
        { k: "Préstamo bancario / crédito hipotecario", v: 89 }, { k: "Ahorros propios", v: 68 },
        { k: "Planes de gobierno o empresa para compra de materiales", v: 26 }, { k: "Planes de ahorro (tipo Pilay)", v: 15 },
        { k: "Préstamo familiar o de un amigo", v: 14 }, { k: "Adelanto de herencia", v: 11 }, { k: "Lendar (finanzas colaborativas)", v: 3 }
      ]
    },
    paradoja: "La vía más elegida para salir del alquiler (el crédito hipotecario) es la que hoy presenta mayores restricciones de acceso."
  },

  conclusiones: [
    "El alquiler en Santa Fe es, de modo creciente, la estrategia residencial para acceder a una vivienda. Crecen la inquilinización y los hogares unipersonales que alquilan.",
    "El alquiler pasó de ser un gasto central a ser el gasto dominante del presupuesto familiar: 8 de cada 10 encuestados recortó otros gastos para poder pagar.",
    "Tras la derogación de la ley aumentó la oferta de inmuebles, pero los plazos se acortaron y las actualizaciones se volvieron más frecuentes.",
    "Lo que no cambió son las barreras de ingreso: las garantías siguen siendo el principal obstáculo. Permanecer en el alquiler es difícil y acceder se complejiza.",
    "El sueño de la casa propia persiste en poco más de un tercio de los encuestados, pero hay que allanar el camino."
  ]
};
