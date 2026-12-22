/* Análisis del Formato N° 07 (Anexo 07) para el Informe Final de Inventario AF 2026.
 * Funciona en el navegador (window.Inv) y en Node (module.exports) para poder verificar las cifras.
 * Todas las cifras del informe salen de aquí: no hay números escritos a mano en el informe. */
(function (root) {
  'use strict';

  /* Datos del Oficio N° 365-2026 / Informe N° 183-2026 de la OCP (solo para conciliar). */
  const OCP = {
    oficio: 'Oficio N° 365-2026-COMOPPOL-PNP/DIRNIC-U.E.026-DIREICAJ-UNIADM-AA-SAB',
    oficioFecha: '16NOV2026',
    informe: 'Informe N° 183-2026-COMOPPOL-PNP/DIRNIC-U.E.026-DIREICAJ-ADM-AA-SAB-OCP',
    directiva: 'Directiva N° 0006-2021-EF/54.01',
    plazo: '2027-01-10',
    correo: 'direicajbp@gmail.com',
    siga: 718, valorNeto: 1308731.49, fechaSiga: '31OCT2026',
    depreciados: 170,
    adq: [
      { doc: 'NEA N° 07-2026 (tabletas)', ocp: 123, campo: 'nea', val: '07-2026' },
      { doc: 'NEA N° 1-2026 (teclados)', ocp: 9, campo: 'nea', val: '1-2026' },
      { doc: 'O/C N° 0177-2026 (muebles de melamina)', ocp: 4, campo: 'oc', val: '177-2026' },
      { doc: 'O/C N° 0299-2026 (micrófonos, cámaras, filmadora)', ocp: 6, campo: 'oc', val: '299-2026' },
    ],
  };

  const ESTADOS = ['Bueno', 'Regular', 'Malo', 'Chatarra', 'RAEE'];
  const RE_ELEC = /COMPUTADORA|LAPTOP|MONITOR|CPU|UNIDAD CENTRAL|TECLADO|IMPRESORA|ESTABILIZADOR|TABLETA|SERVIDOR|TELEVIS|MULTIFUNCIONAL|CELULAR|PROYEC|SWITCH|CELLEBRITE|DISCO DURO|LECTORA|GRABADOR|VENTILADOR|REFRIGERADOR|DISPENSADOR|SURTIDOR|AMPLIFICADOR|CONTROL REMOTO|CARGADOR|TRITURADORA|PENDRIVER|CONTROLADOR|AIRE ACONDICIONADO/i;

  const fmt = (n) => Number(n).toLocaleString('en-US');
  const pct = (n, d) => (d ? ((n / d) * 100).toFixed(1) : '0.0');
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const up = (s) => (s || '').toString().toUpperCase();

  function sigla(div) {
    if (!div) return '(Sin división)';
    const m = /\(([A-ZÁÉÍÓÚ0-9]+)\)\s*$/.exec(div);
    return m ? m[1] : div;
  }
  function divNombre(div) {
    if (!div) return '(Sin división asignada en el Formato)';
    const m = /^(.*?)\s*\(([A-Z0-9]+)\)\s*$/.exec(div);
    return m ? m[1].replace(/^DIV\.\s*/, 'División ') + ' (' + m[2] + ')' : div;
  }

  /* Qué datos trae realmente el Formato: el inventario por divisiones no consigna año, documentos, dirección ni usuario final por bien. */
  function capacidades(raw) {
    const any = (f) => raw.some((r) => f(r));
    return {
      anio: any((r) => r.anio), user: any((r) => r.user), dir: any((r) => r.dir), ofi: any((r) => r.ofi),
      doc: any((r) => r.oc || r.nea || r.pecosa),
      sinVerificarMarcado: any((r) => /SIN VERIFICAR/i.test(r.obs || '')),
      estr: any((r) => r.estr),
    };
  }

  function enrich(raw, cap, meta) {
    const ub = meta && meta.ubic && meta.ubic.dir ? meta.ubic : null;
    return raw.map((r) => {
      const e = Object.assign({}, r);
      e.pat = /^\d{12}$/.test(e.cod || '');
      e.sinVer = /SIN VERIFICAR/i.test(e.obs || '');
      e.ver = !e.sinVer;
      const est = (e.est || '').trim().toLowerCase();
      e.estN = ({ bueno: 'Bueno', regular: 'Regular', malo: 'Malo', chatarra: 'Chatarra', raee: 'RAEE' })[est] || 'Sin dato';
      e.uso = e.cond === 'U' || e.cond === 'D' ? e.cond : '';
      e.malo = e.estN === 'Malo' || e.estN === 'Chatarra' || e.estN === 'RAEE';
      e.tieneUser = !!e.user;
      e.divN = e.div || '';
      e.codOtro = !!e.cod && !e.pat;
      if (!cap.dir && ub) { e.dir = ub.dir; e.dpto = ub.dpto; e.prov = ub.prov; e.dist = ub.dist; e.dirCab = true; }
      const d = (e.dir || '').trim();
      if (!d) e.dirTipo = 'sin';
      else if (/^(DIRNIC|DIVINDAT)$/i.test(d)) e.dirTipo = 'invalida';
      else if (/\(\*\)\s*$/.test(d)) e.dirTipo = 'presunta';
      else e.dirTipo = 'registrada';
      e.dirBase = d.replace(/\s*\(\*\)\s*$/, '');
      e.anioN = e.anio ? parseInt(e.anio, 10) : null;
      e.elec = RE_ELEC.test(e.den || '');
      return e;
    });
  }

  function causalBaja(r) {
    const d = up(r.den);
    if (/^SOFTWARE/.test(d)) return 'Obsolescencia técnica (intangible)';
    if (/^VEHICULO|^VEHÍCULO/.test(d)) return r.estN === 'Chatarra'
      ? 'Estado de chatarra (vehículo)'
      : 'Mantenimiento o reparación onerosa (vehículo)';
    if (r.elec) return 'RAEE – D.S. N° 009-2019-MINAM';
    return 'Mantenimiento o reparación onerosa';
  }

  function contarEstados(rows) {
    const o = { Bueno: 0, Regular: 0, Malo: 0, Chatarra: 0, RAEE: 0, 'Sin dato': 0 };
    rows.forEach((r) => { o[r.estN]++; });
    return o;
  }

  function analizar(raw, P) {
    P = Object.assign({ digital: 0, vidaUtil: 10, anioRef: 2026 }, P || {});
    const cap = capacidades(raw);
    const meta = P.meta || (typeof root.INV_META !== 'undefined' ? root.INV_META : null);
    const rows = enrich(raw, cap, meta);
    const A = { rows, P, cap, meta };
    A.total = rows.length;
    const pat = rows.filter((r) => r.pat);
    const sob = rows.filter((r) => !r.pat);
    A.pat = pat; A.sob = sob;
    A.ubicados = pat.filter((r) => r.ver);
    A.patPend = pat.filter((r) => !r.ver);
    A.sobVer = sob.filter((r) => r.ver);
    A.sobPend = sob.filter((r) => !r.ver);
    A.verificados = rows.filter((r) => r.ver);
    A.pendientes = rows.filter((r) => !r.ver);

    // 2.1
    A.digital = Math.min(Math.max(parseInt(P.digital, 10) || 0, 0), A.ubicados.length);
    A.t21 = { fisica: A.ubicados.length - A.digital, digital: A.digital, total: A.ubicados.length };
    // 2.2 / 2.3 sobre ubicados
    A.t22 = contarEstados(A.ubicados);
    A.t23 = { U: A.ubicados.filter((r) => r.uso === 'U').length, D: A.ubicados.filter((r) => r.uso === 'D').length, sin: A.ubicados.filter((r) => !r.uso).length };
    // 2.4 faltantes: el Formato no marca ningún bien «NO»; diferencia aritmética con SIGA
    A.faltantes = [];
    A.difSiga = OCP.siga - pat.length;
    // 2.5 sobrantes
    A.t25 = { total: contarEstados(A.sob), ver: contarEstados(A.sobVer), pend: contarEstados(A.sobPend) };

    // 2.10 / 2.14 vida útil
    const corte = P.anioRef - P.vidaUtil - 1; // adquiridos en o antes de este año: vida útil cumplida hace más de un año
    A.corteAnio = corte;
    A.vidaUtilRows = cap.anio ? pat.filter((r) => r.anioN && r.anioN <= corte) : [];
    A.sinAnio = cap.anio ? sob.length : A.total;
    A.t214 = (() => {
      const g = new Map();
      A.vidaUtilRows.forEach((r) => {
        const k = r.den;
        if (!g.has(k)) g.set(k, { den: k, n: 0, baja: 0, amp: 0 });
        const x = g.get(k); x.n++; if (r.malo) x.baja++; else x.amp++;
      });
      return [...g.values()].sort((a, b) => b.n - a.n || a.den.localeCompare(b.den));
    })();
    A.anios = (() => { const o = {}; pat.forEach((r) => { if (r.anioN) o[r.anioN] = (o[r.anioN] || 0) + 1; }); return o; })();

    // 2.13 malo / chatarra
    A.maloRows = rows.filter((r) => r.malo);
    A.maloVer = A.maloRows.filter((r) => r.ver).length;
    A.t213 = (() => {
      const g = new Map();
      A.maloRows.forEach((r) => {
        const c = causalBaja(r), k = r.den + '||' + c;
        if (!g.has(k)) g.set(k, { den: r.den, causal: c, n: 0 });
        g.get(k).n++;
      });
      return [...g.values()].sort((a, b) => b.n - a.n || a.den.localeCompare(b.den));
    })();

    // 2.11 inmuebles
    A.t211 = (() => {
      const g = new Map();
      rows.forEach((r) => {
        let key, label, ubi;
        if (r.dirTipo === 'sin') { key = 'sin'; label = 'Sin dirección de inmueble registrada en el Formato'; ubi = '—'; }
        else if (r.dirTipo === 'invalida') { key = 'inv'; label = 'Dirección consignada no corresponde a un inmueble (nombre de dependencia: DIRNIC / DIVINDAT)'; ubi = '—'; }
        else {
          key = r.dirBase + '|' + r.dirTipo;
          label = r.dirBase + (r.dirTipo === 'presunta' ? ' (*)' : '');
          ubi = [r.dpto, r.prov, r.dist].filter(Boolean).join(' / ') || '—';
        }
        if (!g.has(key)) g.set(key, { key, label, ubi, tipo: r.dirTipo, n: 0, Bueno: 0, Regular: 0, Malo: 0, otros: 0 });
        const x = g.get(key); x.n++;
        if (r.estN === 'Bueno' || r.estN === 'Regular' || r.estN === 'Malo') x[r.estN]++; else x.otros++;
      });
      const order = { registrada: 0, presunta: 1, invalida: 2, sin: 3 };
      return [...g.values()].sort((a, b) => order[a.tipo] - order[b.tipo] || b.n - a.n);
    })();
    A.inmuebles = A.t211.filter((x) => x.tipo === 'registrada');
    A.dirPresunta = rows.filter((r) => r.dirTipo === 'presunta').length;
    A.dirSin = rows.filter((r) => r.dirTipo === 'sin').length;
    A.dirInvalida = rows.filter((r) => r.dirTipo === 'invalida').length;
    A.dirRegistrada = rows.filter((r) => r.dirTipo === 'registrada').length;

    // 2.12 trazabilidad
    A.t212 = (() => {
      const g = new Map();
      rows.forEach((r) => {
        const k = r.divN;
        if (!g.has(k)) g.set(k, { key: k, label: divNombre(k), sigla: sigla(k), n: 0, ver: 0, user: 0, falt: 0, pat: 0 });
        const x = g.get(k); x.n++; if (r.ver) x.ver++; if (r.tieneUser) x.user++; if (r.pat) x.pat++;
      });
      return [...g.values()].sort((a, b) => (a.key === '') - (b.key === '') || b.n - a.n);
    })();
    A.conUser = rows.filter((r) => r.tieneUser).length;

    // Conciliación adquisiciones 2026
    A.adq = OCP.adq.map((d) => {
      if (!cap.doc) return { doc: d.doc, ocp: d.ocp, anexo: null, dif: null };
      const n = rows.filter((r) => (r[d.campo] || '').includes(d.val)).length;
      return { doc: d.doc, ocp: d.ocp, anexo: n, dif: d.ocp - n };
    });
    A.adqDif = cap.doc ? sum(A.adq.map((x) => x.dif)) : null;
    const adqDoc = cap.doc ? sum(A.adq.map((x) => x.anexo)) : 0;
    A.adqAnio = rows.filter((r) => r.anioN === 2026).length;
    A.adqSinDoc = A.adqAnio - adqDoc;
    A.adqOcp = sum(OCP.adq.map((d) => d.ocp));
    A.tabletas = rows.filter((r) => /TABLETA/i.test(r.den)).length;
    A.tabletasOcp = OCP.adq[0].ocp;

    // Códigos
    A.codOtro = rows.filter((r) => r.codOtro).length;
    const cc = new Map(); pat.forEach((r) => cc.set(r.cod, (cc.get(r.cod) || 0) + 1));
    A.dupPat = [...cc.entries()].filter((x) => x[1] > 1).map((x) => ({ cod: x[0], n: x[1] }));
    A.estrSi = rows.filter((r) => r.estr === 'SI').length;
    A.estrNo = rows.filter((r) => r.estr === 'NO').length;

    // Otros indicadores
    A.uso = { U: rows.filter((r) => r.uso === 'U').length, D: rows.filter((r) => r.uso === 'D').length, sin: rows.filter((r) => !r.uso).length };
    A.estTodos = contarEstados(rows);
    A.software = A.maloRows.filter((r) => /^SOFTWARE/i.test(r.den)).length;
    A.sinOficina = cap.ofi ? rows.filter((r) => !r.ofi).length : 0;
    A.sinDivision = rows.filter((r) => !r.div).length;
    A.sinUser = A.total - A.conUser;

    A.pendList = pendientes(A);
    return A;
  }

  function pendientes(A) {
    const L = [], c = A.cap;
    const add = (nivel, titulo, detalle, n) => L.push({ nivel, titulo, detalle, n });
    if (A.pendientes.length) add('critico', 'Bienes sin verificar', 'El Formato N° 07 marca «SIN VERIFICAR» en ' + fmt(A.pendientes.length) + ' bienes (' + fmt(A.patPend.length) + ' con código patrimonial y ' + fmt(A.sobPend.length) + ' sin código patrimonial). El Subcomité debe verificarlos físicamente antes de declarar el inventario concluido.', A.pendientes.length);
    else add('aviso', 'Verificación no marcada en el Formato', 'El Formato N° 07 no marca ningún bien como «SIN VERIFICAR»; el sistema considera verificados los ' + fmt(A.total) + ' bienes registrados. El Subcomité debe confirmarlo, porque el Formato no tiene un campo que acredite la verificación física de cada bien.', A.total);
    add('critico', 'Diferencia con el SIGA', 'El Oficio N° 365-2026 indica ' + fmt(OCP.siga) + ' bienes SIGA al 31OCT2026; el Formato N° 07 consigna ' + fmt(A.pat.length) + ' con código patrimonial de 12 dígitos. Diferencia de ' + fmt(A.difSiga) + ' bienes por conciliar con el Formato N° 07 prellenado por la OCP (Anexo 02): pueden ser faltantes, bienes de otra unidad o bienes SIGA registrados sin su código.', A.difSiga);
    if (A.sob.length > 0) add('critico', 'Bienes sin código patrimonial', fmt(A.sob.length) + ' bienes (' + pct(A.sob.length, A.total) + ' %) no tienen código patrimonial de 12 dígitos y el sistema los cuenta como sobrantes. Confirme con la OCP si realmente no figuran en el SIGA o si son bienes SIGA cuyo código no se transcribió en el Formato' + (A.tabletas ? ' (por ejemplo, las ' + fmt(A.tabletas) + ' tabletas del Formato frente a las ' + fmt(A.tabletasOcp) + ' de la NEA N° 07-2026 que informa la OCP)' : '') + '.', A.sob.length);
    if (A.dupPat.length) add('critico', 'Código patrimonial repetido', 'Hay ' + A.dupPat.length + ' código(s) patrimonial(es) usado(s) en más de un bien: ' + A.dupPat.map((x) => x.cod + ' (' + x.n + ' veces)').join(', ') + '. Corrija el Formato o verifique si es un mismo bien registrado dos veces.', A.dupPat.reduce((s, x) => s + x.n, 0));
    if (A.codOtro) add('aviso', 'Códigos que no son patrimoniales', fmt(A.codOtro) + ' bienes tienen en «Código patrimonial» un valor que no es de 12 dígitos (código de catálogo de 8 dígitos, «S/N», «AF-…»). Se tratan como sin código patrimonial; deben regularizarse con la OCP.', A.codOtro);
    if (c.doc) {
      const dAdq = A.adq.filter((x) => x.dif !== 0);
      if (dAdq.length) add('critico', 'Adquisiciones 2026 sin ubicar', 'Frente al Informe N° 183-2026 de la OCP: ' + dAdq.map((x) => x.doc + ': OCP ' + x.ocp + ', Formato ' + x.anexo).join('; ') + '.', sum(dAdq.map((x) => x.dif)));
    } else {
      add('aviso', 'Adquisiciones 2026 sin conciliar', 'El Formato N° 07 no consigna orden de compra, NEA, PECOSA ni año de adquisición; no se pueden contrastar con el Informe N° 183-2026 de la OCP las adquisiciones 2026 (' + fmt(A.adqOcp) + ' bienes: tabletas, teclados, muebles de melamina y equipos de la O/C N° 0299-2026).', A.adqOcp);
    }
    add('aviso', 'Tipo de verificación no declarado', 'El campo «Física / Digital» del Formato está sin marcar. El informe asume verificación física para todos los ubicados; ajuste la cantidad digital en «Datos del informe».', A.ubicados.length);
    if (c.dir) {
      add('aviso', 'Bienes sin dirección de inmueble', fmt(A.dirSin) + ' bienes no tienen dirección de inmueble y ' + fmt(A.dirPresunta) + ' tienen la dirección presunta de la sede marcada con (*) por el propio Formato; el área usuaria debe confirmarlas.', A.dirSin + A.dirPresunta);
      if (A.dirInvalida) add('aviso', 'Direcciones no válidas', A.dirInvalida + ' bienes tienen como «dirección» el nombre de una dependencia (DIRNIC / DIVINDAT).', A.dirInvalida);
    } else {
      add('aviso', 'Dirección del inmueble por bien no consignada', 'El Formato N° 07 solo declara la ubicación física en su cabecera' + (A.meta && A.meta.ubic ? ' (' + A.meta.ubic.dir + ', ' + A.meta.ubic.dist + ')' : '') + '. El sistema la aplica a todos los bienes; el SIGA registra 3 inmuebles, por lo que las divisiones ubicadas en otro local deben indicarlo.', A.total);
    }
    if (!c.user) add('aviso', 'Usuario final no consignado', 'El Formato N° 07 no tiene la columna de usuario final: no se puede cumplir la trazabilidad por usuario (resultado 2.12 del instructivo) con este archivo. Solicite a cada división el responsable de cada bien.', A.total);
    else add('aviso', 'Sin usuario final', fmt(A.sinUser) + ' bienes (' + pct(A.sinUser, A.total) + ' %) no tienen usuario final identificado.', A.sinUser);
    add('aviso', 'Estado de conservación sin dato', fmt(A.estTodos['Sin dato']) + ' bienes no registran estado de conservación; no pueden clasificarse ni incluirse en la propuesta de baja.', A.estTodos['Sin dato']);
    const eq = A.rows.filter((r) => r.estOrig).length;
    if (eq) add('info', 'Estados equivalentes', fmt(eq) + ' bienes traen el estado escrito de otra forma (B, R, M, N, OPERATIVO, NUEVO, MAL ESTADO, INOPERATIVO, CADUCADO…). El sistema los lleva a Bueno / Regular / Malo así: B, N, nuevo, buen estado y operativo → Bueno; R → Regular; M, mal estado, malogrado, inoperativo y caducado → Malo. Revise la equivalencia de «OPERATIVO» (' + fmt(A.rows.filter((r) => /^OPERATIVO$/i.test(r.estOrig || '')).length) + ' bienes) y «CADUCADO» (software).', eq);
    add('aviso', 'Condición de uso sin dato', fmt(A.uso.sin) + ' bienes no registran condición de uso (U/D).', A.uso.sin);
    add('aviso', 'División y oficina sin asignar', fmt(A.sinDivision) + ' bienes sin división policial' + (c.ofi ? ' y ' + fmt(A.sinOficina) + ' sin oficina' : '') + '.', A.sinDivision);
    add('aviso', 'Situación de los bienes en desuso', 'La columna «Situación del bien en desuso» no existe o está vacía para los ' + A.uso.D + ' bienes en desuso (propuesto para baja, mantenimiento, sobrante o disponible).', A.uso.D);
    if (A.software) add('info', 'Intangibles en estado malo', A.software + ' bienes en estado malo son software (intangibles); su baja sigue un trámite distinto al de los bienes físicos.', A.software);
    if (c.anio) add('info', 'Vida útil estimada por antigüedad', 'El Formato no trae valor neto ni vida útil. El cálculo usa antigüedad ≥ ' + A.P.vidaUtil + ' años (adquiridos hasta ' + A.corteAnio + '); la OCP informa ' + OCP.depreciados + ' bienes totalmente depreciados en el SIGA. Los ' + fmt(A.sinAnio) + ' sobrantes no tienen año de adquisición.', A.vidaUtilRows.length);
    else add('aviso', 'Vida útil no determinable', 'El Formato N° 07 no consigna año de adquisición ni valor neto, por lo que no se pueden identificar los bienes con vida útil cumplida hace más de un año (resultado 2.14). La OCP informa ' + OCP.depreciados + ' bienes totalmente depreciados en el SIGA: solicite ese listado para completar el cuadro.', OCP.depreciados);
    add('info', 'Campos sin información en el Formato', 'No hay datos de: teletrabajo, actos de administración (afectación/cesión), bienes dados de baja sin disposición ni bienes erróneamente registrados. El informe los consigna en 0; confírmelo con el Subcomité.', 0);
    add('info', 'Datos del Subcomité', 'Presidente del Subcomité, número de informe, resolución de designación, cronograma, acciones sobre el último inventario y firmas de los jefes no están en el Formato: complételos en «Datos del informe».', 0);
    return L;
  }

  /* Listados (adjuntos del informe) */
  const COLS = [
    ['n', 'N°'], ['cod', 'Código patrimonial'], ['codint', 'Código interno'], ['den', 'Denominación'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['serie', 'Serie'],
    ['estN', 'Estado'], ['uso', 'Uso'], ['estr', 'Bien estratégico'], ['anio', 'Año adq.'], ['dirBase', 'Dirección del inmueble'], ['div', 'División'], ['ofi', 'Oficina'], ['user', 'Usuario final'], ['obs', 'Observación'],
  ];
  function listados(A) {
    const L = [
      { id: 'ubicados', titulo: 'Bienes ubicados (código patrimonial, verificados)', rows: A.ubicados },
      { id: 'sobrantes', titulo: 'Bienes sobrantes (código interno)', rows: A.sob },
      { id: 'pendientes', titulo: 'Bienes pendientes de verificación', rows: A.pendientes },
      { id: 'faltantes', titulo: 'Bienes faltantes (marcados «NO»)', rows: A.faltantes },
      { id: 'malo', titulo: 'Bienes en estado malo / chatarra propuestos para baja', rows: A.maloRows },
      { id: 'vidautil', titulo: 'Bienes con vida útil cumplida hace más de un año', rows: A.vidaUtilRows },
      { id: 'sinusuario', titulo: 'Bienes sin usuario final identificado', rows: A.rows.filter((r) => !r.tieneUser) },
    ];
    return L;
  }
  function toCSV(rows) {
    const esc = (v) => { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const cols = rows.length ? COLS.filter((c) => ['n', 'cod', 'den', 'estN', 'uso'].includes(c[0]) || rows.some((r) => r[c[0]])) : COLS;
    const head = cols.map((c) => esc(c[1])).join(',');
    const body = rows.map((r) => cols.map((c) => esc(c[0] === 'uso' ? (r.uso === 'U' ? 'Uso' : r.uso === 'D' ? 'Desuso' : '') : r[c[0]])).join(','));
    return '\ufeff' + [head].concat(body).join('\r\n');
  }

  const Inv = { OCP, ESTADOS, analizar, enrich, listados, toCSV, COLS, fmt, pct, sigla, divNombre, causalBaja };
  if (typeof module !== 'undefined' && module.exports) module.exports = Inv; else root.Inv = Object.assign(root.Inv || {}, Inv);
})(typeof window !== 'undefined' ? window : globalThis);
