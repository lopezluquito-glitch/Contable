#!/usr/bin/env node
/* Genera el Informe Final de Inventario (.docx) desde la línea de comandos, sin instalar nada.
 * Uso: node tools/generar_docx.js [informe.docx] [oficio.docx]
 * Usa los datos de js/data.js y los valores por defecto de js/informe.js (los campos vacíos salen resaltados). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const base = path.resolve(__dirname, '..');
const ctx = vm.createContext({ console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, Blob: globalThis.Blob });
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
const load = (f) => vm.runInContext(fs.readFileSync(path.join(base, f), 'utf8'), ctx, { filename: f });
load('vendor/docx.iife.js');
vm.runInContext('var docxLib = docx;', ctx);
load('js/data.js');
['js/analisis.js', 'js/informe.js', 'js/render.js'].forEach(load);
const out = process.argv[2] || path.join(base, 'Informe_Final_Inventario_AF2026_DIRINCIB.docx');
const outOf = process.argv[3] || path.join(base, 'Oficio_Respuesta_Inventario_AF2026_DIRINCIB.docx');
const A = ctx.Inv.analizar(ctx.INV_ROWS, {});
const save = (blocks, file, opts) => ctx.docxLib.Packer.toArrayBuffer(ctx.Render.toDocx(blocks, ctx.docxLib, opts)).then((ab) => { fs.writeFileSync(file, Buffer.from(ab)); console.log('Generado', file); });
save(ctx.Informe.buildInforme(A, {}), out)
  .then(() => save(ctx.Informe.buildOficio(A, {}), outOf, { footer: 'Oficio de respuesta – Inventario AF 2026 – DIRINCIB PNP', title: 'Oficio de respuesta – Inventario AF 2026' }));
