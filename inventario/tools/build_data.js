#!/usr/bin/env node
/* Convierte el Formato N° 07 (Excel) en inventario/js/data.js (window.INV_ROWS) y guarda el Excel original
 * en inventario/js/anexo7_base.js, para que «Descargar Anexo 7» devuelva el archivo tal cual (misma estructura y formato).
 * Uso: node inventario/tools/build_data.js ruta/al/Anexo7.xlsx
 * Reconoce la hoja ANEXO 07 (formato anterior) y la hoja ANEXO NRO 07 (inventario por divisiones). */
const fs = require('fs'), path = require('path');
const base = path.resolve(__dirname, '..');
const XLSX = require(path.join(base, 'vendor/xlsx.mini.min.js'));
const Leer = require(path.join(base, 'js/leer.js'));

const src = process.argv[2];
if (!src) { console.error('Uso: node tools/build_data.js ruta/al/Anexo7.xlsx'); process.exit(1); }
const buf = fs.readFileSync(src);
const wb = XLSX.read(buf, { type: 'buffer' });
const r = Leer.parse(XLSX, wb);
r.meta.total_declarado = r.rows.length;
r.meta.hoja = r.hoja;

fs.writeFileSync(path.join(base, 'js/data.js'),
  '/* Generado por tools/build_data.js desde la hoja ' + r.hoja + ' del Formato N° 07. No editar a mano. */\n' +
  'window.INV_META=' + JSON.stringify(r.meta) + ';\n' +
  'window.INV_ROWS=' + JSON.stringify(r.rows) + ';\n', 'utf8');
fs.writeFileSync(path.join(base, 'js/anexo7_base.js'),
  '/* Anexo N° 07 original (Excel) tal como lo entregó la unidad; se descarga sin cambios. Generado por tools/build_data.js. */\n' +
  'window.ANEXO7_NAME=' + JSON.stringify(path.basename(src).replace(/^[0-9a-f]{8}-/, '')) + ';\n' +
  'window.ANEXO7_B64="' + buf.toString('base64') + '";\n', 'utf8');
console.log(r.rows.length, 'bienes (' + r.layout + ', hoja ' + r.hoja + ') -> js/data.js y js/anexo7_base.js');
