/* Renderiza el modelo de documento (bloques) a HTML (vista previa) y a Word (.docx).
 * Word: Arial 12, texto justificado, títulos y membrete centrados; tablas en Arial 10/9/8.
 * Jerarquía con sangría por nivel (Manual de Documentación Policial). */
(function (root) {
  'use strict';

  const STEP = 0.9;            // cm de sangría por nivel
  const PAGE_W = 16;           // cm de ancho útil (A4, márgenes izq. 3 cm y der. 2 cm)
  const textOff = (lvl) => (lvl + 1) * STEP;      // inicio del texto de un ítem de nivel lvl
  const labelOff = (lvl) => lvl * STEP;           // posición de la etiqueta («A.», «1.»)

  /* ---- micro-marcado: **negrita**, [[por completar]] ---- */
  function spans(str) {
    const out = [];
    String(str == null ? '' : str).split(/(\*\*.+?\*\*|\[\[.+?\]\])/g).forEach((s) => {
      if (!s) return;
      if (s.startsWith('**')) out.push({ t: s.slice(2, -2), b: true });
      else if (s.startsWith('[[')) out.push({ t: '[' + s.slice(2, -2) + ']', ph: true });
      else out.push({ t: s });
    });
    return out;
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const spansHTML = (str) => spans(str).map((s) => {
    let h = esc(s.t);
    if (s.b) h = '<b>' + h + '</b>';
    if (s.ph) h = '<mark class="ph">' + h + '</mark>';
    return h;
  }).join('');

  /* ======================= HTML ======================= */
  function toHTML(blocks) {
    const h = [];
    blocks.forEach((b) => {
      switch (b.k) {
        case 'center':
          h.push('<p class="c' + (b.right ? ' r' : '') + '" style="' + (b.b ? 'font-weight:700;' : '') + (b.i ? 'font-style:italic;' : '') + (b.u ? 'text-decoration:underline;' : '') + (b.size ? 'font-size:' + b.size + 'pt;' : '') + (b.after ? 'margin-bottom:' + b.after / 20 + 'pt;' : '') + '">' + spansHTML(b.text) + '</p>');
          break;
        case 'meta':
          h.push('<table class="meta">' + b.rows.map((r) => '<tr><td class="ml"><b>' + esc(r[0]) + '</b></td><td class="mc">:</td><td>' + r[1].split('\n').map((l) => '<div>' + spansHTML(l) + '</div>').join('') + '</td></tr>').join('') + '</table>' + (b.nohr ? '' : '<hr>'));
          break;
        case 'h':
          h.push('<p class="it h" style="padding-left:' + textOff(0) + 'cm;text-indent:-' + STEP + 'cm"><b><span class="lb" style="width:' + STEP + 'cm">' + esc(b.n) + '</span>' + spansHTML(b.text) + '</b></p>');
          break;
        case 'item':
          h.push('<p class="it" style="padding-left:' + textOff(b.lvl) + 'cm;text-indent:-' + STEP + 'cm">' + (b.b ? '<b>' : '') + '<span class="lb" style="width:' + STEP + 'cm">' + esc(b.n) + '</span>' + spansHTML(b.text) + (b.b ? '</b>' : '') + '</p>');
          break;
        case 'para':
          if (b.text) h.push('<p class="it" style="padding-left:' + textOff(b.lvl) + 'cm' + (b.before ? ';margin-top:' + b.before / 20 + 'pt' : '') + '">' + spansHTML(b.text) + '</p>');
          else h.push('<div style="height:6pt"></div>');
          break;
        case 'note':
          h.push('<p class="note" style="margin-left:' + textOff(b.lvl) + 'cm">' + spansHTML(b.text) + '</p>');
          break;
        case 'table': {
          const ind = b.lvl === 0 ? 0 : textOff(b.lvl);
          const tw = PAGE_W - ind;
          const sum = b.cols.reduce((s, c) => s + c.w, 0);
          const fs = b.size || 10;
          h.push((b.caption ? '<p class="cap" style="margin-left:' + ind + 'cm">' + esc(b.caption) + '</p>' : '') +
            '<table class="dt" style="margin-left:' + ind + 'cm;width:' + tw + 'cm;font-size:' + fs + 'pt"><colgroup>' + b.cols.map((c) => '<col style="width:' + (c.w / sum * 100).toFixed(2) + '%">').join('') + '</colgroup><thead><tr>' +
            b.cols.map((c) => '<th>' + esc(c.h) + '</th>').join('') + '</tr></thead><tbody>' +
            b.rows.map((r, i) => '<tr' + (b.total && i === b.rows.length - 1 ? ' class="tot"' : '') + '>' + r.map((c, j) => '<td class="' + b.cols[j].a + '">' + spansHTML(c) + '</td>').join('') + '</tr>').join('') +
            '</tbody></table><div style="height:8pt"></div>');
          break;
        }
        case 'sig':
          h.push('<div class="sig">' + b.items.map((s) => '<div><div class="sl"></div><div class="sn">' + (s.name ? spansHTML(s.name) : '<mark class="ph">[' + esc(s.ph) + ']</mark>') + '</div><div><b>' + esc(s.role) + '</b></div></div>').join('') + '</div>');
          break;
        case 'pb': h.push('<div class="pb"></div>'); break;
        default: break;
      }
    });
    return h.join('\n');
  }

  /* ======================= DOCX ======================= */
  function toDocx(blocks, docx, opts) {
    opts = opts || {};
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, Header, Footer, PageNumber, TabStopType, TableLayoutType, VerticalAlign } = docx;
    const tw = (cm) => Math.round(cm * 567);
    const FONT = 'Arial';
    const runs = (str, o) => spans(str).map((s) => new TextRun({
      text: s.t, font: FONT, size: (o && o.size ? o.size : 12) * 2, bold: !!(s.b || (o && o.b)), italics: !!(o && o.i), underline: o && o.u ? {} : undefined,
      highlight: s.ph ? 'yellow' : undefined,
    }));
    const kids = [];
    let brk = false;
    const nextIsTable = (i) => { const n = blocks[i + 1]; return n && (n.k === 'table'); };
    const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

    blocks.forEach((b, bi) => {
      switch (b.k) {
        case 'center':
          { const pbb = brk; brk = false; kids.push(new Paragraph({ pageBreakBefore: pbb, keepNext: !!b.keep, alignment: b.right ? AlignmentType.RIGHT : AlignmentType.CENTER, spacing: { after: b.after != null ? b.after : 60 }, children: runs(b.text, b) })); }
          break;
        case 'meta': {
          const rows = b.rows.map((r) => new TableRow({
            cantSplit: true,
            children: [
              new TableCell({ width: { size: tw(2.2), type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: [new Paragraph({ spacing: { after: 100 }, children: runs(r[0], { b: true }) })] }),
              new TableCell({ width: { size: tw(0.5), type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: [new Paragraph({ spacing: { after: 100 }, children: runs(':', { b: true }) })] }),
              new TableCell({ width: { size: tw(PAGE_W - 2.7), type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none }, children: r[1].split('\n').map((l) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 60 }, children: runs(l) })) }),
            ],
          }));
          kids.push(new Table({ width: { size: tw(PAGE_W), type: WidthType.DXA }, columnWidths: [tw(2.2), tw(0.5), tw(PAGE_W - 2.7)], layout: TableLayoutType.FIXED, borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }, rows }));
          if (!b.nohr) kids.push(new Paragraph({ spacing: { after: 120 }, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000', space: 1 } }, children: [] }));
          break;
        }
        case 'h':
          kids.push(new Paragraph({ alignment: AlignmentType.LEFT, keepNext: true, spacing: { before: 200, after: 120 }, indent: { left: tw(textOff(0)), hanging: tw(STEP) }, tabStops: [{ type: TabStopType.LEFT, position: tw(textOff(0)) }], children: [new TextRun({ text: b.n + '\t', font: FONT, size: 24, bold: true }), ...runs(b.text, { b: true })] }));
          break;
        case 'item':
          kids.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, keepNext: !!b.b, spacing: { before: b.b ? 120 : 0, after: 100 }, indent: { left: tw(textOff(b.lvl)), hanging: tw(STEP) }, tabStops: [{ type: TabStopType.LEFT, position: tw(textOff(b.lvl)) }], children: [new TextRun({ text: b.n + '\t', font: FONT, size: 24, bold: !!b.b }), ...runs(b.text, { b: b.b })] }));
          break;
        case 'para':
          if (b.text) kids.push(new Paragraph({ keepNext: nextIsTable(bi) || !!b.keep, alignment: AlignmentType.JUSTIFIED, spacing: { before: b.before || 0, after: 100 }, indent: { left: tw(textOff(b.lvl)) }, children: runs(b.text) }));
          else kids.push(new Paragraph({ spacing: { after: 40 }, children: [] }));
          break;
        case 'note':
          kids.push(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 40, after: 120 }, indent: { left: tw(textOff(b.lvl)) }, children: runs(b.text, { size: 10, i: true }) }));
          break;
        case 'table': {
          const ind = b.lvl === 0 ? 0 : textOff(b.lvl);
          const width = PAGE_W - ind;
          const sum = b.cols.reduce((s, c) => s + c.w, 0);
          const widths = b.cols.map((c) => Math.round(tw(width) * c.w / sum));
          const fs = b.size || 10;
          const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
          const borders = { top: line, bottom: line, left: line, right: line };
          const al = (a) => (a === 'r' ? AlignmentType.RIGHT : a === 'c' ? AlignmentType.CENTER : AlignmentType.LEFT);
          const head = new TableRow({
            tableHeader: true, cantSplit: true,
            children: b.cols.map((c, j) => new TableCell({ width: { size: widths[j], type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill: 'D9D9D9', color: 'auto' }, margins: { top: 50, bottom: 50, left: 80, right: 80 }, children: [new Paragraph({ keepNext: true, alignment: AlignmentType.CENTER, children: runs(c.h, { size: fs, b: true }) })] })),
          });
          const keep = b.rows.length <= 16;
          const body = b.rows.map((r, i) => new TableRow({
            cantSplit: true,
            children: r.map((c, j) => new TableCell({ width: { size: widths[j], type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.CENTER, margins: { top: 40, bottom: 40, left: 80, right: 80 }, shading: b.total && i === b.rows.length - 1 ? { type: ShadingType.CLEAR, fill: 'F2F2F2', color: 'auto' } : undefined, children: [new Paragraph({ keepNext: keep && i < b.rows.length - 1, alignment: al(b.cols[j].a), children: runs(c, { size: fs, b: b.total && i === b.rows.length - 1 }) })] })),
          }));
          if (b.caption) kids.push(new Paragraph({ keepNext: true, spacing: { before: 60, after: 60 }, indent: { left: tw(ind) }, children: runs(b.caption, { size: 10, b: true }) }));
          kids.push(new Table({ width: { size: widths.reduce((s, x) => s + x, 0), type: WidthType.DXA }, columnWidths: widths, indent: { size: tw(ind), type: WidthType.DXA }, layout: TableLayoutType.FIXED, rows: [head, ...body] }));
          kids.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
          break;
        }
        case 'sig': {
          const n = b.items.length;
          const w = tw(PAGE_W / n);
          const cells = b.items.map((s) => new TableCell({
            width: { size: w, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none },
            children: [
              new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 900 }, children: [new TextRun({ text: '_____________________', font: FONT, size: 22 })] }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: s.name ? runs(s.name, { size: 10 }) : runs('[[' + s.ph + ']]', { size: 10 }) }),
              new Paragraph({ alignment: AlignmentType.CENTER, children: runs(s.role, { size: 10, b: true }) }),
            ],
          }));
          kids.push(new Table({ width: { size: w * n, type: WidthType.DXA }, columnWidths: b.items.map(() => w), layout: TableLayoutType.FIXED, borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }, rows: [new TableRow({ cantSplit: true, children: cells })] }));
          if (!(blocks[bi + 1] && blocks[bi + 1].k === 'pb')) kids.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
          break;
        }
        case 'pb':
          brk = true;
          break;
        default: break;
      }
    });

    const doc = new Document({
      creator: 'DIRINCIB PNP', title: opts.title || 'Informe Final de Inventario AF 2026',
      styles: { default: { document: { run: { font: FONT, size: 24 }, paragraph: { spacing: { line: 264 } } } } },
      sections: [{
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: tw(2.5), bottom: tw(2.2), left: tw(3), right: tw(2), header: tw(1.1), footer: tw(1.0) } } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '“Año de la recuperación y consolidación de la economía peruana”', font: FONT, size: 18, italics: true })] })] }) },
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: (opts.footer || 'Informe Final de Inventario AF 2026 – DIRINCIB PNP') + ' · Página ', font: FONT, size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16 }), new TextRun({ text: ' de ', font: FONT, size: 16 }), new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16 })] })] }) },
        children: kids,
      }],
    });
    return doc;
  }

  const Render = { toHTML, toDocx, spans };
  if (typeof module !== 'undefined' && module.exports) module.exports = Render; else root.Render = Render;
})(typeof window !== 'undefined' ? window : globalThis);
