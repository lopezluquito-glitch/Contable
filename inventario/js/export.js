/* Descarga masiva: Informe (Word), Oficio (Word) y Anexo 7 (Excel) en un solo ZIP.
 * ZIP sin compresión (los .docx y .xlsx ya vienen comprimidos), escrito a mano: no necesita librerías. */
(function (root) {
  'use strict';

  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

  /** files: [{name, data: Uint8Array}] → Blob application/zip */
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], central = [];
    const d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let offset = 0;
    files.forEach((f) => {
      const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, f.data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true);
      c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      offset += 30 + name.length + size;
    });
    const csize = central.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/zip' });
  }

  const KEYS = ['n', 'cod', 'den', 'marca', 'modelo', 'tipo', 'color', 'serie', 'dim', 'otros', 'cond', 'est', 'sit', 'obs', 'placa', 'rod', 'oc', 'nea', 'pecosa', 'anio', 'dpto', 'prov', 'dist', 'dir', 'unidad', 'div', 'dpol', 'ofi', 'grado', 'user'];
  const HEAD = ['N° DE ORDEN', 'CÓDIGO PATRIMONIAL', 'DENOMINACIÓN', 'MARCA', 'MODELO', 'TIPO', 'COLOR', 'SERIE', 'DIMENSIONES', 'OTROS', 'CONDICIÓN DE USO (1)', 'ESTADO DE CONSERVACIÓN (2)(3)', 'SITUACIÓN DEL BIEN EN DESUSO (4)', 'OBSERVACIÓN', 'PLACA INTERNA', 'PLACA DE RODAJE', 'ORDEN DE COMPRA', 'NEA', 'PECOSA', 'AÑO DE ADQUI-SICIÓN', 'DPTO.', 'PROVINCIA', 'DISTRITO', 'DIRECCIÓN DEL INMUEBLE', 'UNIDAD POLICIAL', 'DIVISIÓN POLICIAL', 'DPTO. POLICIAL', 'OFICINA', 'GRADO', 'USUARIO FINAL'];

  /** Anexo N° 07 en Excel con los datos actuales del sistema (se puede volver a importar). */
  function anexo7(XLSX, rows, meta) {
    meta = meta || {};
    const aoa = [];
    for (let i = 0; i < 10; i++) aoa.push([]);
    aoa[0][0] = 'ANEXO N° 07';
    aoa[1][0] = 'FORMATO DE FICHA DE LEVANTAMIENTO DE INFORMACIÓN — INVENTARIO PATRIMONIAL 2026';
    aoa[2][0] = 'Inventario físico 2026 · ' + rows.length + ' bienes';
    aoa[3][0] = 'ENTIDAD:'; aoa[3][3] = meta.entidad || 'DIRINCIB PNP'; aoa[3][12] = 'FECHA:'; aoa[3][16] = meta.fecha || '';
    aoa[7][0] = 'TOTAL DE BIENES:'; aoa[7][3] = rows.length;
    aoa.push(HEAD);
    rows.forEach((r) => aoa.push(KEYS.map((k) => (r[k] == null ? null : r[k]))));
    aoa.push([]);
    aoa.push(['(1) Uso (U), Desuso (D).   (2) El estado es consignado en base a la siguiente escala: Bueno, Regular, Malo, Chatarra y RAEE.']);
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [6, 16, 44, 14, 16, 10, 10, 18, 14, 10, 8, 12, 10, 36, 10, 10, 12, 10, 10, 8, 10, 10, 12, 44, 12, 40, 10, 12, 8, 34].map((w) => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ANEXO 07');
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  }

  const Exp = { makeZip, anexo7, crc32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = Exp; else root.Exp = Exp;
})(typeof window !== 'undefined' ? window : globalThis);
