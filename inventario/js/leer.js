/* Lee el Formato N° 07 (Anexo 07) desde un libro de Excel (SheetJS) y lo convierte en la lista de bienes del sistema.
 * Reconoce dos disposiciones del formato:
 *   - «legado»: hoja ANEXO 07 con «N° DE ORDEN» en la columna A y 30 columnas fijas (incluye año, documentos, dirección y usuario final).
 *   - «inventario por divisiones»: hoja ANEXO NRO 07 con «N° DE ORDEN» en la columna C; las columnas se reconocen por su título.
 * Se usa en el navegador (importar Excel) y en Node (tools/build_data.js), así que hay una sola fuente de verdad. */
(function (root) {
  'use strict';

  const LEGADO = ['n', 'cod', 'den', 'marca', 'modelo', 'tipo', 'color', 'serie', 'dim', 'otros', 'cond', 'est', 'sit', 'obs', 'placa', 'rod', 'oc', 'nea', 'pecosa', 'anio', 'dpto', 'prov', 'dist', 'dir', 'unidad', 'div', 'dpol', 'ofi', 'grado', 'user'];

  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  const limpio = (v) => { if (v == null) return ''; const s = String(v).replace(/\s+/g, ' ').trim(); return s === '-' || s === '–' ? '' : s; };

  /* títulos de columna (ya normalizados) -> campo */
  const TITULOS = [
    [/^N[°º]? DE ORDEN/, 'n'], [/^CODIGO PATRIMONIAL/, 'cod'], [/^CODIGO INTERNO/, 'codint'], [/^DENOMINACION/, 'den'],
    [/^MARCA/, 'marca'], [/^MODELO/, 'modelo'], [/^TIPO/, 'tipo'], [/^COLOR/, 'color'],
    [/^PLACA (DE )?RODAJE/, 'rod'], [/^PLACA INTERNA/, 'placa'], [/^N[°º]? MOTOR/, 'motor'], [/^SERIE/, 'serie'], [/^DIMENSIONES/, 'dim'],
    [/^SITUACION/, 'cond'], [/^BIEN ESTRATEGICO/, 'estr'], [/^ESTADO DE CONSERVACION/, 'est'], [/^OBSERVACION/, 'obs'],
    [/^DIVISION/, 'div'], [/^OFICINA/, 'ofi'], [/^USUARIO/, 'user'],
  ];

  /* estado de conservación tal como lo escriben las divisiones -> Bueno / Regular / Malo / Chatarra / RAEE */
  const ESTADO = {
    B: 'Bueno', BUENO: 'Bueno', 'BUEN ESTADO': 'Bueno', OPERATIVO: 'Bueno', N: 'Bueno', NUEVO: 'Bueno', NUEVA: 'Bueno',
    R: 'Regular', REGULAR: 'Regular',
    M: 'Malo', MALO: 'Malo', 'MAL ESTADO': 'Malo', MALOGRADO: 'Malo', INOPERATIVO: 'Malo', INOPERATICO: 'Malo', CADUCADO: 'Malo',
    CHATARRA: 'Chatarra', RAEE: 'RAEE',
  };
  const USO = { U: 'U', USO: 'U', D: 'D', DESUSO: 'D' };

  const esFilaTitulos = (r) => r.some((c) => /^N[°º]? DE ORDEN$/.test(norm(c)));

  function leerLegado(grid, h, ws, XLSX) {
    const out = [];
    for (let i = h + 1; i < grid.length; i++) {
      const g = grid[i]; if (typeof g[0] !== 'number') continue;
      const rec = {};
      LEGADO.forEach((k, j) => { const v = g[j]; if (v == null || (typeof v === 'string' && !v.trim())) return; rec[k] = k === 'n' ? Math.round(v) : String(v).trim(); });
      out.push(rec);
    }
    const cell = (a) => (ws && ws[a] ? ws[a].v : null);
    let fecha = cell('Q4'); if (typeof fecha === 'number' && XLSX.SSF) fecha = XLSX.SSF.format('dd/mm/yyyy', fecha);
    return { rows: out, meta: { entidad: cell('D4'), fecha: fecha, subtitulo: cell('A3') }, layout: 'legado' };
  }

  function leerDivisiones(grid, h) {
    const hdr = grid[h], col = {};
    hdr.forEach((c, j) => { const t = norm(c); const m = TITULOS.find((x) => x[0].test(t)); if (m && col[m[1]] == null) col[m[1]] = j; });
    if (col.n == null || col.den == null) return null;
    const out = [];
    for (let i = h + 1; i < grid.length; i++) {
      const g = grid[i];
      const n = Number(limpio(g[col.n])); const den = limpio(g[col.den]);
      if (!n || !den) continue;
      const rec = { n: Math.round(n) };
      Object.keys(col).forEach((k) => {
        if (k === 'n') return;
        const v = limpio(g[col[k]]); if (!v) return;
        rec[k] = v;
      });
      const est = ESTADO[norm(rec.est)]; if (rec.est) { if (est) { if (norm(rec.est) !== norm(est)) rec.estOrig = rec.est; rec.est = est; } else { rec.estOrig = rec.est; delete rec.est; } }
      if (rec.cond) { const u = USO[norm(rec.cond)]; if (u) rec.cond = u; else delete rec.cond; }
      if (rec.estr) rec.estr = norm(rec.estr) === 'SI' ? 'SI' : norm(rec.estr) === 'NO' ? 'NO' : '';
      out.push(rec);
    }
    // Cabecera del formato: unidad y ubicación física declarada
    const meta = {}, ubic = {};
    for (let i = 0; i < h; i++) {
      const g = grid[i] || [];
      const lab = g.map(norm).find((t) => /^(\* )?(UNIDAD POLICIAL|DEPARTAMENTO|PROVINCIA|DISTRITO|DIRECCION DEL INMUEBLE)/.test(t.replace(/^[\s*]+/, '')));
      if (!lab) continue;
      const li = g.findIndex((c) => norm(c) === lab);
      const val = g.slice(li + 1).map(limpio).find((v) => v && !/^[:\s]+$/.test(v));
      if (!val) continue;
      const t = lab.replace(/^[\s*]+/, '');
      if (/^UNIDAD POLICIAL/.test(t)) meta.entidad = val;
      else if (/^DEPARTAMENTO/.test(t)) ubic.dpto = val;
      else if (/^PROVINCIA/.test(t)) ubic.prov = val;
      else if (/^DISTRITO/.test(t)) ubic.dist = val;
      else if (/^DIRECCION DEL INMUEBLE/.test(t)) ubic.dir = val;
    }
    if (ubic.dir) meta.ubic = ubic;
    return { rows: out, meta, layout: 'divisiones' };
  }

  /* wb: libro leído con XLSX.read; XLSX: la biblioteca SheetJS. Devuelve { rows, meta, layout, hoja } o lanza un error. */
  function parse(XLSX, wb) {
    let mejor = null;
    wb.SheetNames.forEach((name) => {
      const ws = wb.Sheets[name];
      const grid = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });
      const h = grid.findIndex((r, i) => i < 60 && esFilaTitulos(r));
      if (h < 0) return;
      const legado = norm(grid[h][0]).replace(/[°º]/g, '') === 'N DE ORDEN';
      const r = legado ? leerLegado(grid, h, ws, XLSX) : leerDivisiones(grid, h);
      if (r && r.rows.length && (!mejor || r.rows.length > mejor.rows.length)) { r.hoja = name; mejor = r; }
    });
    if (!mejor) throw new Error('No se encontró la fila de títulos «N° DE ORDEN» con bienes en ninguna hoja del libro.');
    return mejor;
  }

  const Leer = { parse, norm, ESTADO };
  if (typeof module !== 'undefined' && module.exports) module.exports = Leer; else root.Leer = Leer;
})(typeof window !== 'undefined' ? window : globalThis);
