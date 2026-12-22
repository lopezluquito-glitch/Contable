/* Construye el Informe Final de Inventario como una lista de bloques (modelo de documento).
 * Estructura: capítulos I–IV del Anexo 01 del Oficio N° 365-2026 (Anexo N° 06 de la Directiva),
 * con la jerarquía del Manual de Documentación Policial: I. > A. > 1. > a. > (1) ...
 * Marcado en el texto: **negrita**  y  [[dato por completar]] (se resalta en amarillo). */
(function (root) {
  'use strict';
  const Inv = root.Inv || (typeof require !== 'undefined' ? require('./analisis.js') : {});
  const { fmt, pct, OCP } = Inv;

  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fechaLarga = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? parseInt(m[3], 10) + ' de ' + MESES[parseInt(m[2], 10) - 1] + ' de ' + m[1] : '[[fecha]]'; };
  const fechaCorta = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'][parseInt(m[2], 10) - 1] + m[1] : ''; };

  const DEFAULTS = {
    nroInforme: '', fecha: '2026-12-18',
    para: 'Jefe de Administración de la U.E. N° 026 – DIREICAJ PNP (Oficina de Control Patrimonial)',
    paraNombre: 'CRNL PNP Wilmer G. CÁRDENAS QUINTANA',
    presidente: '', jefeLog: '', jefeOfad: '',
    resolucion: '', cronograma: '', acciones: '',
    digital: 0, vidaUtil: 10, anioRef: 2026,
    nroOficio: '', folios: '', firmante: 'General PNP Julio Cesar BECERRA CAMARA',
  };

  function buildInforme(A, Pin) {
    const P = Object.assign({}, DEFAULTS, Pin || {});
    const B = [];
    const ph = (v, txt) => (v && String(v).trim() ? String(v).trim() : '[[' + txt + ']]');
    const sob = A.sob.length, pat = A.pat.length;
    const metaFecha = root.INV_META && root.INV_META.fecha ? String(root.INV_META.fecha) : '';
    const c = A.cap;
    const ubic = A.meta && A.meta.ubic ? [A.meta.ubic.dir, A.meta.ubic.dist, A.meta.ubic.prov, A.meta.ubic.dpto].filter(Boolean).join(', ') : '';

    /* ---------- Encabezado ---------- */
    B.push({ k: 'center', text: 'POLICÍA NACIONAL DEL PERÚ', b: true });
    B.push({ k: 'center', text: 'DIRECCIÓN NACIONAL DE INVESTIGACIÓN CRIMINAL', b: true });
    B.push({ k: 'center', text: 'DIRECCIÓN DE INVESTIGACIÓN DEL CIBERCRIMEN PNP', b: true, after: 160 });
    B.push({ k: 'center', text: '“Año de la recuperación y consolidación de la economía peruana”', i: true, size: 10, after: 200 });
    B.push({ k: 'center', text: 'INFORME FINAL DE INVENTARIO N° ' + ph(P.nroInforme, '___') + '-2026-DIRINCIB PNP/SUBCOMITÉ DE INVENTARIO', b: true, u: true, after: 200 });
    B.push({
      k: 'meta', rows: [
        ['A', [ph(P.para, 'Destinatario'), P.paraNombre ? '**' + P.paraNombre + '**' : ''].filter(Boolean).join('\n')],
        ['DE', ph(P.presidente, 'Grado, nombres y apellidos del Presidente del Subcomité de Inventario de la DIRINCIB PNP')],
        ['ASUNTO', 'Informe Final de Inventario de Bienes Muebles Patrimoniales AF 2026 de la DIRINCIB PNP.'],
        ['REF.', [
          'a) ' + OCP.oficio + ', del ' + OCP.oficioFecha + '.',
          'b) ' + OCP.directiva + ' «Directiva para la Gestión de Bienes Muebles Patrimoniales en el marco del Sistema Nacional de Abastecimiento» y su Anexo N° 06.',
          'c) Formato N° 07 (Anexo 07) de la DIRINCIB PNP' + (metaFecha ? ', del ' + metaFecha : '') + '.',
          'd) ' + OCP.informe + '.',
        ].join('\n')],
        ['FECHA', 'Lima, ' + fechaLarga(P.fecha)],
      ],
    });

    /* ---------- I. ANTECEDENTES ---------- */
    B.push({ k: 'h', n: 'I.', text: 'ANTECEDENTES' });
    B.push({ k: 'item', lvl: 1, n: 'A.', text: 'Acciones efectuadas ante las recomendaciones del último inventario', b: true });
    B.push({ k: 'para', lvl: 1, text: ph(P.acciones, 'Consignar las acciones efectuadas ante las recomendaciones del último inventario, según la información que brinde la Oficina de Control Patrimonial (OCP) de la U.E. N° 026 – DIREICAJ PNP') });
    B.push({ k: 'item', lvl: 1, n: 'B.', text: 'Actividades previas al inicio del inventario', b: true });
    B.push({ k: 'item', lvl: 2, n: '1.', text: 'Mediante el ' + OCP.oficio + ', del ' + OCP.oficioFecha + ', la U.E. N° 026 – DIREICAJ PNP solicitó a la DIRINCIB PNP realizar el Inventario de Bienes Muebles Patrimoniales AF 2026, verificando físicamente los ' + fmt(OCP.siga) + ' bienes registrados en el SIGA al ' + OCP.fechaSiga + ' (valor neto S/ ' + OCP.valorNeto.toLocaleString('en-US', { minimumFractionDigits: 2 }) + '), y remitir el Formato N° 07 y el Informe Final de Inventario hasta el ' + fechaCorta(OCP.plazo) + '.' });
    B.push({ k: 'item', lvl: 2, n: '2.', text: 'El Subcomité de Inventario y los equipos de trabajo por inmueble fueron designados mediante ' + ph(P.resolucion, 'consignar el documento de designación, número y fecha') + ', conforme al numeral 1 del procedimiento del Anexo N° 06 de la ' + OCP.directiva + '.' });
    B.push({ k: 'item', lvl: 2, n: '3.', text: 'El cronograma de verificación fue el siguiente: ' + ph(P.cronograma, 'consignar fechas, equipos de trabajo y ambientes verificados') + '.' });
    B.push({ k: 'item', lvl: 2, n: '4.', text: 'Inmuebles a verificar. ' + (c.dir ? 'Según el Formato N° 07, los bienes se ubican en los siguientes inmuebles:' : 'El Formato N° 07 declara en su cabecera la ubicación física de los bienes muebles y no consigna dirección por bien; en consecuencia, los bienes se ubican en:') });
    A.inmuebles.forEach((x, i) => B.push({ k: 'item', lvl: 3, n: String.fromCharCode(97 + i) + '.', text: x.label + (x.ubi !== '—' ? ' – ' + x.ubi : '') + ': ' + fmt(x.n) + ' bienes.' }));
    if (c.dir) B.push({ k: 'para', lvl: 2, text: 'Además, ' + fmt(A.dirPresunta) + ' bienes tienen consignada la dirección de la sede con la marca (*) —dirección no reportada por el área usuaria, que debe confirmarla— y ' + fmt(A.dirSin + A.dirInvalida) + ' bienes no registran la dirección de un inmueble.' });
    else B.push({ k: 'para', lvl: 2, text: 'El SIGA registra los bienes en 3 inmuebles; la ubicación real de cada división debe confirmarse con la OCP.' });

    /* ---------- II. RESULTADOS ---------- */
    B.push({ k: 'h', n: 'II.', text: 'RESULTADOS DEL INVENTARIO' });
    B.push({ k: 'para', lvl: 0, text: 'Se consignan las cantidades de cada resultado, elaboradas a partir del Formato N° 07 (Anexo 07) de la DIRINCIB PNP, con la estructura del Anexo N° 06 de la ' + OCP.directiva + '. Los listados con código patrimonial y denominación se adjuntan como anexos al presente informe.' });
    B.push({ k: 'para', lvl: 0, text: 'El Formato N° 07 consigna **' + fmt(A.total) + '** bienes, de los cuales **' + fmt(A.verificados.length) + '** (' + pct(A.verificados.length, A.total) + ' %) fueron verificados' + (A.pendientes.length ? ' y **' + fmt(A.pendientes.length) + '** (' + pct(A.pendientes.length, A.total) + ' %) figuran como «SIN VERIFICAR»:' : '; el Formato no marca ningún bien como «SIN VERIFICAR»:') });
    B.push({
      k: 'table', lvl: 0, caption: 'Universo registrado en el Formato N° 07',
      cols: [{ h: 'Tipo de registro', w: 6.2, a: 'l' }, { h: 'Registrados', w: 3.2, a: 'r' }, { h: 'Verificados', w: 3.2, a: 'r' }, { h: 'Sin verificar', w: 3.4, a: 'r' }],
      rows: [
        ['Con código patrimonial (bienes del SIGA)', fmt(pat), fmt(A.ubicados.length), fmt(A.patPend.length)],
        ['Sin código patrimonial (sobrantes)', fmt(sob), fmt(A.sobVer.length), fmt(A.sobPend.length)],
        ['Total', fmt(A.total), fmt(A.verificados.length), fmt(A.pendientes.length)],
      ], total: true,
    });

    const estRows = (o, withSin) => {
      const r = Inv.ESTADOS.map((e) => [e, fmt(o[e])]);
      if (withSin && o['Sin dato']) r.push(['Sin dato de estado de conservación', fmt(o['Sin dato'])]);
      return r;
    };
    const sumEst = (o, withSin) => Inv.ESTADOS.reduce((s, e) => s + o[e], 0) + (withSin ? o['Sin dato'] : 0);

    // A. 2.1
    B.push({ k: 'item', lvl: 1, n: 'A.', text: 'Bienes ubicados por tipo de verificación', b: true });
    B.push({ k: 'para', lvl: 1, text: 'Se ubicaron **' + fmt(A.t21.total) + '** bienes con código patrimonial: ' + fmt(A.t21.fisica) + ' mediante verificación física y ' + fmt(A.t21.digital) + ' mediante verificación digital.' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 3.6, a: 'l' }, { h: 'Cantidad (verificación física)', w: 3.9, a: 'r' }, { h: 'Cantidad (verificación digital)', w: 3.9, a: 'r' }, { h: 'Total', w: 2.8, a: 'r' }],
      rows: [['Ubicados', fmt(A.t21.fisica), fmt(A.t21.digital), fmt(A.t21.total)]],
    });
    B.push({ k: 'note', lvl: 1, text: 'Ubicados: bienes con código patrimonial del SIGA verificados en el Formato N° 07. ' + (A.patPend.length ? 'Los ' + fmt(A.patPend.length) + ' bienes con código patrimonial «SIN VERIFICAR» no se cuentan como ubicados ni como faltantes. ' : '') + 'Listado: Anexo 1.' });

    // B. 2.2
    B.push({ k: 'item', lvl: 1, n: 'B.', text: 'Bienes ubicados por estado de conservación', b: true });
    B.push({ k: 'para', lvl: 1, text: 'De los ' + fmt(A.t21.total) + ' bienes ubicados, ' + fmt(A.t22.Bueno) + ' (' + pct(A.t22.Bueno, A.t21.total) + ' %) están en buen estado, ' + fmt(A.t22.Regular) + ' (' + pct(A.t22.Regular, A.t21.total) + ' %) en estado regular y ' + fmt(A.t22.Malo) + ' (' + pct(A.t22.Malo, A.t21.total) + ' %) en mal estado.' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }],
      rows: estRows(A.t22, true).concat([['Total', fmt(sumEst(A.t22, true))]]), total: true,
    });

    // C. 2.3
    B.push({ k: 'item', lvl: 1, n: 'C.', text: 'Bienes por situación de uso', b: true });
    B.push({ k: 'para', lvl: 1, text: 'De los bienes ubicados, ' + fmt(A.t23.U) + ' se encuentran en uso y ' + fmt(A.t23.D) + ' en desuso' + (A.t23.sin ? '; en ' + fmt(A.t23.sin) + ' no se registró la condición de uso' : '') + '.' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }],
      rows: [['Uso', fmt(A.t23.U)], ['Desuso', fmt(A.t23.D)]].concat(A.t23.sin ? [['Sin dato de condición de uso', fmt(A.t23.sin)]] : []).concat([['Total', fmt(A.t21.total)]]), total: true,
    });

    // D. 2.4
    B.push({ k: 'item', lvl: 1, n: 'D.', text: 'Bienes faltantes', b: true });
    B.push({ k: 'para', lvl: 1, text: 'En el Formato N° 07 no se marcó ningún bien como «NO» ubicado; en consecuencia, no se registran bienes faltantes. Sin perjuicio de ello, se detectaron diferencias que deben conciliarse con la información de la OCP (Informe N° 183-2026):' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 3.9, a: 'l' }, { h: 'Cantidad', w: 2.5, a: 'r' }],
      rows: [['Faltantes', '0']],
    });
    B.push({ k: 'para', lvl: 1, text: '' });
    const adqRows = [['Bienes SIGA al ' + OCP.fechaSiga + ' (código patrimonial)', fmt(OCP.siga), fmt(pat), fmt(A.difSiga)]];
    if (c.doc) {
      A.adq.forEach((x) => adqRows.push(['Adquisición 2026: ' + x.doc, fmt(x.ocp), fmt(x.anexo), fmt(x.dif)]));
      adqRows.push(['Con año de adquisición 2026 sin documento en la OCP', '0', fmt(A.adqSinDoc), '(' + fmt(A.adqSinDoc) + ')']);
    } else {
      adqRows.push(['Adquisición 2026: ' + OCP.adq[0].doc + ' (referencia por denominación «TABLETA»)', fmt(A.tabletasOcp), fmt(A.tabletas), fmt(A.tabletasOcp - A.tabletas)]);
      adqRows.push(['Otras adquisiciones 2026 (teclados, muebles de melamina, O/C N° 0299-2026)', fmt(A.adqOcp - A.tabletasOcp), 'no consignado', '—']);
    }
    B.push({
      k: 'table', lvl: 1, caption: 'Conciliación con el Informe N° 183-2026 de la OCP',
      cols: [{ h: 'Concepto', w: 7.4, a: 'l' }, { h: 'OCP', w: 2.2, a: 'r' }, { h: 'Formato N° 07', w: 2.6, a: 'r' }, { h: 'Diferencia', w: 2.0, a: 'r' }],
      rows: adqRows,
    });
    B.push({ k: 'note', lvl: 1, text: 'Las diferencias no se declaran como faltantes: deben contrastarse con el Formato N° 07 prellenado por la OCP (Anexo 02), pues pueden corresponder a bienes no consignados, de otra unidad o registrados con otro código.' + (c.doc ? '' : ' El Formato no consigna orden de compra, NEA, PECOSA ni año de adquisición: la comparación de las adquisiciones 2026 es referencial.') });

    // E. 2.5
    B.push({ k: 'item', lvl: 1, n: 'E.', text: 'Bienes sobrantes por estado de conservación', b: true });
    B.push({ k: 'para', lvl: 1, text: 'Se registraron **' + fmt(sob) + '** bienes sobrantes (sin código patrimonial de 12 dígitos; no figuran en el SIGA según el Formato), equivalentes al ' + pct(sob, A.total) + ' % de los bienes del Formato; ' + fmt(A.sobVer.length) + ' fueron verificados' + (A.sobPend.length ? ' y ' + fmt(A.sobPend.length) + ' están pendientes de verificación.' : '.') });
    const sRows = Inv.ESTADOS.map((e) => [e, fmt(A.t25.total[e]), fmt(A.t25.ver[e]), fmt(A.t25.pend[e])]);
    if (A.t25.total['Sin dato']) sRows.push(['Sin dato de estado de conservación', fmt(A.t25.total['Sin dato']), fmt(A.t25.ver['Sin dato']), fmt(A.t25.pend['Sin dato'])]);
    sRows.push(['Total', fmt(sumEst(A.t25.total, true)), fmt(sumEst(A.t25.ver, true)), fmt(sumEst(A.t25.pend, true))]);
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 5.6, a: 'l' }, { h: 'Cantidad', w: 2.6, a: 'r' }, { h: 'Verificados', w: 3.0, a: 'r' }, { h: 'Sin verificar', w: 3.0, a: 'r' }],
      rows: sRows, total: true,
    });
    B.push({ k: 'note', lvl: 1, text: 'Listado: Anexo 2 (sobrantes) y Anexo 3 (bienes sin verificar).' + (A.codOtro ? ' Incluye ' + fmt(A.codOtro) + ' bienes que traen en «Código patrimonial» un código de catálogo de 8 dígitos, «S/N» o «AF-…»; deben regularizarse con la OCP.' : '') });

    // F. 2.6
    B.push({ k: 'item', lvl: 1, n: 'F.', text: 'Bienes asignados en teletrabajo', b: true });
    B.push({ k: 'para', lvl: 1, text: 'El Formato N° 07 no registra bienes asignados para teletrabajo.' });
    B.push({ k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }], rows: [['Asignado en teletrabajo', '0']] });

    // G. 2.7
    B.push({ k: 'item', lvl: 1, n: 'G.', text: 'Bienes con actos de administración', b: true });
    B.push({ k: 'para', lvl: 1, text: 'No se registran bienes entregados ni recibidos en afectación en uso, ni entregados en cesión en uso (sin afectante ni beneficiario que precisar).' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }],
      rows: [['Entregados en afectación en uso', '0'], ['Recibidos en afectación en uso', '0'], ['Entregados en cesión en uso', '0'], ['Total', '0']], total: true,
    });

    // H. 2.8
    B.push({ k: 'item', lvl: 1, n: 'H.', text: 'Bienes dados de baja sin disposición', b: true });
    B.push({ k: 'para', lvl: 1, text: 'No se registran bienes dados de baja pendientes de disposición final.' });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 4.4, a: 'l' }, { h: 'Cantidad (ubicados)', w: 3.4, a: 'r' }, { h: 'Cantidad (no ubicados)', w: 3.6, a: 'r' }, { h: 'Total', w: 2.8, a: 'r' }],
      rows: [['Dados de baja sin disposición', '0', '0', '0']],
    });

    // I. 2.9
    B.push({ k: 'item', lvl: 1, n: 'I.', text: 'Bienes erróneamente registrados', b: true });
    const dens = new Set(A.rows.map((r) => (r.den || '').replace(/\s+/g, ' ').trim()));
    const ej = ['ROPERO DE MELAMINA', 'ROPERO DE MELAMINE', 'TECLADO - KEYBOARD', 'TELEVISO DE 40 PULGADAS', 'LECTORA DVD', 'LECTOR DE DVD', 'SILLA FIJA', 'SILLON FIJO DE MADERA'].filter((d) => dens.has(d));
    B.push({ k: 'para', lvl: 1, text: 'No se declararon bienes erróneamente registrados.' + (ej.length > 1 ? ' Se observan denominaciones con variantes de escritura (por ejemplo, ' + ej.slice(0, 4).map((d) => '«' + d + '»').join(', ') + '), que deben uniformizarse con la OCP.' : '') });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }],
      rows: [['Denominación incorrecta', '0'], ['Adquiridos para terceros', '0'], ['Otros', '0'], ['Total', '0']], total: true,
    });

    // J. 2.10
    B.push({ k: 'item', lvl: 1, n: 'J.', text: 'Bienes totalmente depreciados', b: true });
    B.push({ k: 'para', lvl: 1, text: 'El Formato N° 07 no consigna valor neto ni depreciación. La OCP informa ' + fmt(OCP.depreciados) + ' bienes de la Dirección totalmente depreciados en el SIGA (valor neto S/ 1.00).' + (c.anio ? ' Por antigüedad de ' + A.P.vidaUtil + ' años o más (adquiridos hasta ' + A.corteAnio + '), el Formato registra ' + fmt(A.vidaUtilRows.length) + ' bienes con código patrimonial.' : ' El Formato tampoco consigna el año de adquisición, por lo que no es posible identificar por antigüedad cuáles son; debe solicitarse el listado a la OCP.') });
    B.push({
      k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }],
      rows: [['Bienes muebles totalmente depreciados (según OCP, SIGA al ' + OCP.fechaSiga + ')', fmt(OCP.depreciados)]].concat(c.anio ? [['Bienes con antigüedad de ' + A.P.vidaUtil + ' años o más identificados en el Formato N° 07', fmt(A.vidaUtilRows.length)]] : [['Bienes con antigüedad de ' + A.P.vidaUtil + ' años o más identificados en el Formato N° 07', 'No determinable']]),
    });
    B.push({ k: 'note', lvl: 1, text: 'La relación de bienes totalmente depreciados con código patrimonial será validada por la OCP con el valor neto del SIGA.' });

    // K. 2.11
    B.push({ k: 'item', lvl: 1, n: 'K.', text: 'Ubicación de los bienes en los inmuebles asignados a la Dirección', b: true });
    B.push({ k: 'para', lvl: 1, text: c.dir
      ? 'El SIGA registra los bienes en 3 inmuebles; el Formato N° 07 consigna ' + fmt(A.inmuebles.length) + ' direcciones de inmuebles para ' + fmt(A.dirRegistrada) + ' bienes, ' + fmt(A.dirPresunta) + ' bienes con la dirección presunta de la sede (*) y ' + fmt(A.dirSin + A.dirInvalida) + ' sin dirección de inmueble válida.'
      : 'El SIGA registra los bienes en 3 inmuebles; el Formato N° 07 declara en su cabecera un único inmueble' + (ubic ? ' (' + ubic + ')' : '') + ' y no consigna la dirección por bien, por lo que los ' + fmt(A.total) + ' bienes se presentan en esa ubicación. La correspondencia con los inmuebles asignados debe verificarse con la OCP.' });
    const kRows = A.t211.map((x) => [x.label, x.ubi, fmt(x.n), fmt(x.Bueno), fmt(x.Regular), fmt(x.Malo), fmt(x.otros)]);
    const tot = (k) => fmt(A.t211.reduce((s, x) => s + x[k], 0));
    kRows.push(['Total', '', tot('n'), tot('Bueno'), tot('Regular'), tot('Malo'), tot('otros')]);
    B.push({
      k: 'table', lvl: 1, size: 9, cols: [{ h: 'Dirección del inmueble', w: 4.6, a: 'l' }, { h: 'Dpto. / Provincia / Distrito', w: 2.4, a: 'l' }, { h: 'N° bienes', w: 1.4, a: 'r' }, { h: 'Bueno', w: 1.4, a: 'r' }, { h: 'Regular', w: 1.5, a: 'r' }, { h: 'Malo', w: 1.2, a: 'r' }, { h: 'Otros*', w: 1.7, a: 'r' }],
      rows: kRows, total: true,
    });
    B.push({ k: 'note', lvl: 1, text: (c.dir ? '(*) Dirección no reportada para el bien: el propio Formato consigna la del inmueble de la sede; el área usuaria debe confirmarla. ' : 'Ubicación según la cabecera del Formato N° 07. ') + 'Otros*: bienes en estado chatarra o sin dato de estado de conservación.' });

    // L. 2.12
    B.push({ k: 'item', lvl: 1, n: 'L.', text: 'Trazabilidad por división / sub-unidad', b: true });
    B.push({ k: 'para', lvl: 1, text: c.user
      ? 'Se identificó al usuario final de **' + fmt(A.conUser) + '** bienes (' + pct(A.conUser, A.total) + ' %); ' + fmt(A.sinUser) + ' bienes (' + pct(A.sinUser, A.total) + ' %) no tienen usuario final identificado.'
      : 'El Formato N° 07 no consigna el usuario final de los bienes; la trazabilidad se presenta por división. Los ' + fmt(A.total) + ' bienes están asignados a ' + fmt(A.t212.length) + ' divisiones / sub-unidades y queda pendiente identificar al usuario final de cada bien.' });
    const uCol = c.user ? 'user' : 'pat';
    const lRows = A.t212.map((x) => [x.label, fmt(x.n), fmt(x.ver), fmt(x[uCol]), fmt(x.falt)]);
    const tl = (k) => fmt(A.t212.reduce((s, x) => s + x[k], 0));
    lRows.push(['Total', tl('n'), tl('ver'), tl(uCol), tl('falt')]);
    B.push({
      k: 'table', lvl: 1, size: 9, cols: [{ h: 'División / sub-unidad', w: 5.6, a: 'l' }, { h: 'N° bienes', w: 1.9, a: 'r' }, { h: 'Verificados', w: 2.2, a: 'r' }, { h: c.user ? 'Con usuario final identificado' : 'Con código patrimonial', w: 2.6, a: 'r' }, { h: 'Faltantes', w: 1.9, a: 'r' }],
      rows: lRows, total: true,
    });

    // M. 2.13
    B.push({ k: 'item', lvl: 1, n: 'M.', text: 'Bienes en estado MALO propuestos para baja', b: true });
    const nElec = A.maloRows.filter((r) => r.elec).length;
    B.push({ k: 'para', lvl: 1, text: 'Se proponen para baja **' + fmt(A.maloRows.length) + '** bienes en estado malo o chatarra (' + fmt(A.maloVer) + ' verificados y ' + fmt(A.maloRows.length - A.maloVer) + ' pendientes de verificación), previo informe técnico, que sustentará la causal definitiva. Los equipos eléctricos y electrónicos (' + fmt(nElec) + ') se tramitan bajo la modalidad RAEE – D.S. N° 009-2019-MINAM.' + (A.software ? ' Se incluyen ' + A.software + ' software (intangibles), cuya baja sigue un trámite distinto.' : '') + ' Listado con código patrimonial: Anexo 4.' });
    const mRows = A.t213.map((x) => [x.den, fmt(x.n), x.causal]);
    mRows.push(['Total', fmt(A.maloRows.length), '']);
    B.push({
      k: 'table', lvl: 1, size: 9, cols: [{ h: 'Denominación', w: 5.4, a: 'l' }, { h: 'Cantidad', w: 1.7, a: 'r' }, { h: 'Causal propuesta', w: 7.1, a: 'l' }],
      rows: mRows, total: true,
    });

    // N. 2.14
    B.push({ k: 'item', lvl: 1, n: 'N.', text: 'Bienes con vida útil cumplida hace más de un año', b: true });
    const nAmp = A.vidaUtilRows.filter((r) => !r.malo).length, nBaja = A.vidaUtilRows.length - nAmp;
    if (!c.anio) {
      B.push({ k: 'para', lvl: 1, text: 'El Formato N° 07 no consigna el año de adquisición ni el valor neto de los bienes, por lo que no es posible identificar los bienes con vida útil cumplida hace más de un año. Se solicitará a la OCP el listado de los ' + fmt(OCP.depreciados) + ' bienes totalmente depreciados del SIGA para determinar la baja o la ampliación de su vida útil.' });
      B.push({ k: 'table', lvl: 1, cols: [{ h: 'Descripción', w: 9, a: 'l' }, { h: 'Cantidad', w: 5.2, a: 'r' }], rows: [['Bienes con vida útil cumplida hace más de un año (no determinable con el Formato N° 07)', 'No determinable']] });
    } else {
    B.push({ k: 'para', lvl: 1, text: 'Con el criterio de antigüedad de ' + A.P.vidaUtil + ' años o más (adquiridos hasta ' + A.corteAnio + '), se identificaron **' + fmt(A.vidaUtilRows.length) + '** bienes con vida útil cumplida hace más de un año: ' + fmt(nBaja) + ' en estado malo (propuesta de baja) y ' + fmt(nAmp) + ' operativos (propuesta de ampliación de vida útil, con sustento técnico). Los ' + fmt(A.sinAnio) + ' bienes con código interno no registran año de adquisición. Listado con código patrimonial: Anexo 5.' });
    const nRows = A.t214.map((x) => [x.den, fmt(x.n), x.baja && x.amp ? 'Baja (' + x.baja + '); ampliación de vida útil (' + x.amp + ')' : x.baja ? 'Baja' : 'Ampliación de vida útil (con sustento técnico)']);
    nRows.push(['Total', fmt(A.vidaUtilRows.length), '']);
    B.push({
      k: 'table', lvl: 1, size: 9, cols: [{ h: 'Denominación', w: 6.4, a: 'l' }, { h: 'Cantidad', w: 1.9, a: 'r' }, { h: 'Propuesta (baja / ampliación de vida útil)', w: 5.9, a: 'l' }],
      rows: nRows, total: true,
    });
    B.push({ k: 'note', lvl: 1, text: 'Los bienes de este cuadro en estado malo también están incluidos en el cuadro M; no deben sumarse dos veces.' });
    }

    /* ---------- III. CONCLUSIONES ---------- */
    B.push({ k: 'h', n: 'III.', text: 'CONCLUSIONES' });
    const C = [];
    C.push('El Formato N° 07 de la DIRINCIB PNP consigna ' + fmt(A.total) + ' bienes: ' + fmt(pat) + ' con código patrimonial (SIGA) y ' + fmt(sob) + ' sin código patrimonial, registrados como sobrantes. Frente a los ' + fmt(OCP.siga) + ' bienes SIGA informados por la OCP al ' + OCP.fechaSiga + ', existe una diferencia de ' + fmt(A.difSiga) + ' bienes por conciliar.');
    C.push(A.pendientes.length
      ? 'Se verificaron ' + fmt(A.verificados.length) + ' bienes (' + pct(A.verificados.length, A.total) + ' %): ' + fmt(A.ubicados.length) + ' ubicados y ' + fmt(A.sobVer.length) + ' sobrantes. Permanecen ' + fmt(A.pendientes.length) + ' bienes (' + pct(A.pendientes.length, A.total) + ' %) sin verificar, por lo que aún no se alcanza la verificación física de la totalidad de los bienes que exige la Directiva.'
      : 'El Formato N° 07 no marca bienes «SIN VERIFICAR»: se consideran verificados los ' + fmt(A.verificados.length) + ' bienes registrados (' + fmt(A.ubicados.length) + ' ubicados y ' + fmt(A.sobVer.length) + ' sobrantes).');
    C.push('De los bienes ubicados, ' + fmt(A.t22.Bueno) + ' (' + pct(A.t22.Bueno, A.t21.total) + ' %) están en buen estado, ' + fmt(A.t22.Regular) + ' (' + pct(A.t22.Regular, A.t21.total) + ' %) en estado regular y ' + fmt(A.t22.Malo) + ' (' + pct(A.t22.Malo, A.t21.total) + ' %) en mal estado; ' + fmt(A.t23.U) + ' están en uso y ' + fmt(A.t23.D) + ' en desuso.');
    C.push('No se marcó ningún bien como faltante. Quedan por conciliar con la OCP ' + fmt(A.difSiga) + ' bienes SIGA no consignados en el Formato' + (c.doc ? ' y ' + fmt(A.adqDif) + ' bienes adquiridos en 2026 que no figuran en el Formato (cuadro D).' : '; las adquisiciones 2026 no pueden contrastarse porque el Formato no consigna documento de adquisición (cuadro D).'));
    C.push('Los sobrantes suman ' + fmt(sob) + ' bienes (' + pct(sob, A.total) + ' % del Formato): ' + fmt(A.t25.total.Bueno) + ' buenos, ' + fmt(A.t25.total.Regular) + ' regulares, ' + fmt(A.t25.total.Malo) + ' malos y ' + fmt(A.t25.total.Chatarra) + ' chatarra' + (A.t25.total['Sin dato'] ? ', y ' + fmt(A.t25.total['Sin dato']) + ' sin dato de estado' : '') + '; requieren regularización patrimonial ante la OCP.');
    C.push('No se registran bienes asignados en teletrabajo, con actos de administración, dados de baja sin disposición ni erróneamente registrados.');
    C.push(c.anio
      ? 'La OCP informa ' + fmt(OCP.depreciados) + ' bienes totalmente depreciados; el Formato permite identificar ' + fmt(A.vidaUtilRows.length) + ' bienes con antigüedad de ' + A.P.vidaUtil + ' años o más.'
      : 'La OCP informa ' + fmt(OCP.depreciados) + ' bienes totalmente depreciados; el Formato no consigna año de adquisición, por lo que no permite identificar los bienes con vida útil cumplida.');
    C.push(c.dir
      ? 'Solo ' + fmt(A.dirRegistrada) + ' bienes tienen dirección de inmueble registrada; ' + fmt(A.dirPresunta) + ' tienen la dirección presunta de la sede y ' + fmt(A.dirSin + A.dirInvalida) + ' no tienen dirección válida. El SIGA registra 3 inmuebles y el Formato consigna ' + fmt(A.inmuebles.length) + ' direcciones, por lo que su correspondencia con los inmuebles asignados debe verificarse.'
      : 'El Formato N° 07 declara un único inmueble en su cabecera' + (ubic ? ' (' + ubic + ')' : '') + ' y no consigna la dirección por bien; el SIGA registra 3 inmuebles, por lo que la ubicación real de cada división debe verificarse.');
    C.push(c.user
      ? 'El usuario final está identificado en ' + fmt(A.conUser) + ' bienes (' + pct(A.conUser, A.total) + ' %); ' + fmt(A.sinUser) + ' bienes no tienen usuario final identificado.'
      : 'El Formato N° 07 no consigna el usuario final de los bienes; la trazabilidad se logró solo por división (' + fmt(A.t212.length) + ' divisiones / sub-unidades).');
    C.push('Se proponen para baja ' + fmt(A.maloRows.length) + ' bienes en estado malo o chatarra' + (c.anio ? ', y ' + fmt(A.vidaUtilRows.length) + ' bienes tienen vida útil cumplida hace más de un año (' + fmt(nBaja) + ' de ellos en estado malo, comprendidos también en la propuesta de baja).' : '.'));
    C.forEach((t, i) => B.push({ k: 'item', lvl: 1, n: String.fromCharCode(65 + i) + '.', text: t }));

    /* ---------- IV. RECOMENDACIONES ---------- */
    B.push({ k: 'h', n: 'IV.', text: 'RECOMENDACIONES' });
    const R = [
      A.pendientes.length
        ? 'Culminar la verificación física de los ' + fmt(A.pendientes.length) + ' bienes sin verificar y actualizar el Formato N° 07 y el presente informe antes del ' + fechaCorta(OCP.plazo) + '.'
        : 'Confirmar con el Subcomité la verificación física de los ' + fmt(A.total) + ' bienes registrados (el Formato N° 07 no marca bienes «SIN VERIFICAR») y actualizar el Formato y el presente informe antes del ' + fechaCorta(OCP.plazo) + ' de ser necesario.',
      'Conciliar con la OCP, sobre el Formato N° 07 prellenado (Anexo 02), los ' + fmt(A.difSiga) + ' bienes SIGA no consignados' + (c.doc ? ' y las diferencias en las adquisiciones 2026' : ', el código patrimonial de los ' + fmt(sob) + ' bienes que no lo tienen y las adquisiciones 2026') + ', y regularizar los sobrantes mediante su incorporación patrimonial.',
      '**Trazabilidad:** mantener actualizada la asignación de cada bien a su usuario final y comunicar todo desplazamiento a la OCP; identificar al usuario final de ' + (c.user ? 'los ' + fmt(A.sinUser) + ' bienes pendientes.' : 'cada uno de los ' + fmt(A.total) + ' bienes, dato que el Formato N° 07 no consigna.'),
      '**Ubicación:** los bienes deben encontrarse en los inmuebles asignados a la Dirección; los que estén en otros inmuebles deben regularizarse con el desplazamiento correspondiente. ' + (c.dir ? 'Confirmar la dirección de los ' + fmt(A.dirPresunta + A.dirSin + A.dirInvalida) + ' bienes sin dirección confirmada.' : 'Consignar en el Formato la dirección del inmueble de cada bien.'),
      '**Baja de bienes en estado malo:** previo informe técnico; los equipos eléctricos y electrónicos, bajo la modalidad RAEE – D.S. N° 009-2019-MINAM.',
      '**Vida útil:** gestionar la baja de los bienes que cumplieron su vida útil hace más de un año o, de encontrarse operativos, el sustento técnico para la ampliación de su vida útil' + (c.anio ? '.' : '; para ello, consignar el año de adquisición en el Formato o solicitar a la OCP el listado de bienes totalmente depreciados.'),
      '**Faltantes:** buscar los bienes faltantes y, de no ser ubicados, efectuar el deslinde de responsabilidades y tramitar la baja por la causal que corresponda.',
      'Completar los datos faltantes del Formato N° 07 (estado de conservación en ' + fmt(A.estTodos['Sin dato']) + ' bienes, condición de uso en ' + fmt(A.uso.sin) + (c.doc ? '' : ', documento y año de adquisición') + (c.user ? '' : ', usuario final') + ', división' + (c.ofi ? ' y oficina' : '') + ') y uniformizar las denominaciones.',
      'Remitir a la OCP, a más tardar el ' + fechaCorta(OCP.plazo) + ', el Formato N° 07 y el presente informe en físico, suscritos por el Jefe de Logística de cada unidad policial y por el Jefe de la OFAD de la DIRINCIB PNP, y en digital al correo ' + OCP.correo + '.',
    ];
    R.forEach((t, i) => B.push({ k: 'item', lvl: 1, n: String.fromCharCode(65 + i) + '.', text: t }));

    B.push({ k: 'para', lvl: 0, text: 'Es todo cuanto se informa a usted para conocimiento y fines que estime pertinentes.', before: 200, keep: true });
    B.push({ k: 'center', text: 'Lima, ' + fechaLarga(P.fecha), after: 200, right: true, keep: true });
    B.push({
      k: 'sig', items: [
        { name: P.presidente, role: 'Presidente del Subcomité de Inventario', ph: 'Grado, nombres y apellidos' },
        { name: P.jefeLog, role: 'Jefe de Logística de la Unidad Policial', ph: 'Grado, nombres y apellidos' },
        { name: P.jefeOfad, role: 'Jefe de la OFAD de la Dirección Policial', ph: 'Grado, nombres y apellidos' },
      ],
    });

    /* ---------- ANEXOS ---------- */
    B.push({ k: 'pb' });
    B.push({ k: 'center', text: 'ANEXOS', b: true, after: 160 });
    const an = [
      ['Anexo 1', 'Listado de bienes ubicados (código patrimonial, verificados)', A.ubicados.length, 'archivo digital (Excel/CSV)'],
      ['Anexo 2', 'Listado de bienes sobrantes (sin código patrimonial)', A.sob.length, 'archivo digital (Excel/CSV)'],
      ['Anexo 3', 'Listado de bienes pendientes de verificación', A.pendientes.length, 'archivo digital (Excel/CSV)'],
      ['Anexo 4', 'Bienes en estado malo / chatarra propuestos para baja', A.maloRows.length, 'impreso a continuación'],
      ['Anexo 5', 'Bienes con vida útil cumplida hace más de un año', A.vidaUtilRows.length, c.anio ? 'impreso a continuación' : 'no determinable (el Formato no consigna año de adquisición)'],
    ];
    B.push({
      k: 'table', lvl: 0, cols: [{ h: 'Anexo', w: 2, a: 'l' }, { h: 'Contenido', w: 8.2, a: 'l' }, { h: 'Bienes', w: 1.8, a: 'r' }, { h: 'Presentación', w: 4, a: 'l' }],
      rows: an.map((r) => [r[0], r[1], fmt(r[2]), r[3]]),
    });
    const annex = (title, list) => {
      B.push({ k: 'pb' });
      B.push({ k: 'center', text: title, b: true, after: 120 });
      B.push({
        k: 'table', lvl: 0, size: 8, cols: [{ h: 'N°', w: 0.9, a: 'r' }, { h: 'Código patrimonial', w: 2.7, a: 'l' }, { h: 'Denominación', w: 5.3, a: 'l' }, { h: 'Marca / modelo / serie', w: 3.6, a: 'l' }, { h: 'Estado', w: 1.5, a: 'l' }, { h: 'Verif.', w: 1.0, a: 'l' }],
        rows: list.map((r, i) => [String(i + 1), r.cod, r.den, [r.marca, r.modelo, r.serie].filter(Boolean).join(' / '), r.estN, r.ver ? 'Sí' : 'No']),
      });
    };
    annex('ANEXO 4 – BIENES EN ESTADO MALO / CHATARRA PROPUESTOS PARA BAJA (' + fmt(A.maloRows.length) + ')', A.maloRows);
    if (c.anio) annex('ANEXO 5 – BIENES CON VIDA ÚTIL CUMPLIDA HACE MÁS DE UN AÑO (' + fmt(A.vidaUtilRows.length) + ')', A.vidaUtilRows);
    return B;
  }


  /* Oficio de respuesta al Oficio N° 365-2026: remite el Formato N° 07 y el Informe Final */
  function buildOficio(A, Pin) {
    const P = Object.assign({}, DEFAULTS, Pin || {});
    const B = [];
    const ph = (v, txt) => (v && String(v).trim() ? String(v).trim() : '[[' + txt + ']]');
    const nInf = ph(P.nroInforme, '___');
    const adq = A.adqDif, c = A.cap;
    B.push({ k: 'center', text: 'POLICÍA NACIONAL DEL PERÚ', b: true });
    B.push({ k: 'center', text: 'DIRECCIÓN NACIONAL DE INVESTIGACIÓN CRIMINAL', b: true });
    B.push({ k: 'center', text: 'DIRECCIÓN DE INVESTIGACIÓN DEL CIBERCRIMEN PNP', b: true, after: 160 });
    B.push({ k: 'center', text: '“Año de la recuperación y consolidación de la economía peruana”', i: true, size: 10, after: 240 });
    B.push({ k: 'center', text: 'Lima, ' + fechaLarga(P.fecha), right: true, after: 200 });
    B.push({ k: 'center', text: 'OFICIO N° ' + ph(P.nroOficio, '___') + '-2026-DIRINCIB PNP', b: true, u: true, after: 240 });
    B.push({
      nohr: true, k: 'meta', rows: [
        ['SEÑOR', ['**' + ph(P.paraNombre, 'Grado, nombres y apellidos') + '**', 'Jefe de Administración de la U.E. N° 026 – DIREICAJ PNP'].join('\n')],
        ['ASUNTO', 'Remite Formato N° 07 e Informe Final de Inventario de Bienes Muebles Patrimoniales AF 2026 de la DIRINCIB PNP.'],
        ['REF.', [
          'a) ' + OCP.oficio + ', del ' + OCP.oficioFecha + '.',
          'b) ' + OCP.directiva + ' y su Anexo N° 06.',
          'c) Informe Final de Inventario N° ' + nInf + '-2026-DIRINCIB PNP/SUBCOMITÉ DE INVENTARIO.',
        ].join('\n')],
      ],
    });
    B.push({ k: 'para', lvl: -1, text: 'Tengo el honor de dirigirme a usted, para saludarlo cordialmente y, en atención al documento de la referencia a), remitirle el Formato N° 07 (Anexo 07) y el Informe Final de Inventario de Bienes Muebles Patrimoniales AF 2026 de la DIRINCIB PNP, elaborados por el Subcomité de Inventario conforme a la ' + OCP.directiva + ' y su Anexo N° 06.' });

    B.push({ k: 'item', lvl: 0, n: 'A.', text: 'Documentos que se remiten', b: true });
    B.push({ k: 'item', lvl: 1, n: '1.', text: 'Informe Final de Inventario N° ' + nInf + '-2026-DIRINCIB PNP/SUBCOMITÉ DE INVENTARIO, en ' + ph(P.folios, 'N°') + ' folios, con los Anexos 1 al ' + (A.cap.anio ? '5' : '4') + ' (los Anexos 1 al 3 en archivo digital).' });
    B.push({ k: 'item', lvl: 1, n: '2.', text: 'Formato N° 07 (Anexo 07) con ' + fmt(A.total) + ' bienes, en físico y en digital (Excel).' });

    B.push({ k: 'item', lvl: 0, n: 'B.', text: 'Resultados principales del inventario', b: true });
    const R = [
      'El Formato N° 07 consigna ' + fmt(A.total) + ' bienes: ' + fmt(A.pat.length) + ' con código patrimonial (SIGA) y ' + fmt(A.sob.length) + ' sobrantes sin código patrimonial.',
      'Se verificaron ' + fmt(A.verificados.length) + ' bienes (' + Inv.pct(A.verificados.length, A.total) + ' %): ' + fmt(A.ubicados.length) + ' ubicados y ' + fmt(A.sobVer.length) + ' sobrantes.',
      'De los ' + fmt(A.ubicados.length) + ' bienes ubicados, ' + fmt(A.t22.Bueno) + ' están en buen estado, ' + fmt(A.t22.Regular) + ' en estado regular y ' + fmt(A.t22.Malo) + ' en mal estado. No se marcó ningún bien como faltante.',
      'Se proponen para baja ' + fmt(A.maloRows.length) + ' bienes en estado malo o chatarra' + (c.anio ? ', y ' + fmt(A.vidaUtilRows.length) + ' bienes tienen vida útil cumplida hace más de un año (listados en los Anexos 4 y 5 del informe).' : ' (listados en el Anexo 4 del informe); el Formato no consigna año de adquisición, por lo que la vida útil cumplida se determinará con el listado de la OCP.'),
      c.user ? 'El usuario final está identificado en ' + fmt(A.conUser) + ' bienes (' + Inv.pct(A.conUser, A.total) + ' %) y ' + fmt(A.dirRegistrada) + ' bienes tienen dirección de inmueble registrada.' : 'Los bienes están distribuidos en ' + fmt(A.t212.length) + ' divisiones / sub-unidades de la DIRINCIB PNP; el Formato no consigna usuario final ni dirección por bien.',
    ];
    R.forEach((t, i) => B.push({ k: 'item', lvl: 1, n: (i + 1) + '.', text: t }));

    const O = [];
    if (A.pendientes.length) O.push('A la fecha ' + fmt(A.pendientes.length) + ' bienes figuran sin verificar (' + fmt(A.patPend.length) + ' con código patrimonial y ' + fmt(A.sobPend.length) + ' sobrantes). El Subcomité continuará su verificación y remitirá a esa Oficina el Formato N° 07 y el informe actualizados dentro del plazo establecido (' + fechaCorta(OCP.plazo) + ').');
    if (A.difSiga) O.push('Frente a los ' + fmt(OCP.siga) + ' bienes SIGA al ' + OCP.fechaSiga + ', el Formato N° 07 consigna ' + fmt(A.pat.length) + ' con código patrimonial: la diferencia de ' + fmt(A.difSiga) + ' bienes' + (c.doc ? ' y las diferencias en las adquisiciones 2026 (' + fmt(adq) + ' bienes)' : '') + ' debe conciliarse con el Formato N° 07 prellenado por esa Oficina.');
    if (A.sob.length) O.push(fmt(A.sob.length) + ' bienes no tienen código patrimonial de 12 dígitos y figuran como sobrantes; se solicita a esa Oficina confirmar cuáles figuran en el SIGA para regularizar su código.');
    if (O.length) {
      B.push({ k: 'item', lvl: 0, n: 'C.', text: 'Observaciones', b: true });
      O.forEach((t, i) => B.push({ k: 'item', lvl: 1, n: (i + 1) + '.', text: t }));
    }
    B.push({ k: 'para', lvl: -1, text: 'La información se remite en físico, suscrita por el Jefe de Logística de la unidad policial y por el Jefe de la OFAD de la DIRINCIB PNP, y en digital al correo ' + OCP.correo + ', dentro del plazo establecido.', before: 120 });
    B.push({ k: 'para', lvl: -1, text: 'Sin otro particular, hago propicia la oportunidad para expresarle los sentimientos de mi especial consideración y deferente estima.' });
    B.push({ k: 'center', text: 'Dios guarde a Ud.', right: true, after: 100, keep: true });
    B.push({ k: 'sig', items: [{ name: ph(P.firmante, 'Grado, nombres y apellidos'), role: 'Director de la DIRINCIB PNP', ph: 'Grado, nombres y apellidos' }] });
    return B;
  }

  const Informe = { buildInforme, buildOficio, DEFAULTS, fechaLarga, fechaCorta };
  if (typeof module !== 'undefined' && module.exports) module.exports = Informe; else root.Informe = Informe;
})(typeof window !== 'undefined' ? window : globalThis);
