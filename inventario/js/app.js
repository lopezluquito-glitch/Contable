/* Interfaz del sistema de inventario: Resumen · Informe · Bienes · Listados · Pendientes */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const { fmt, pct, OCP } = Inv;
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LS_P = 'inv2026_params', LS_D = 'inv2026_data';

  /* ---------------- estado ---------------- */
  let rows = window.INV_ROWS, meta = window.INV_META;
  try { const o = JSON.parse(localStorage.getItem(LS_D) || 'null'); if (o && o.rows && o.rows.length) { rows = o.rows; meta = o.meta; } } catch (e) { /* sin almacenamiento */ }
  let params = Object.assign({}, Informe.DEFAULTS);
  try { Object.assign(params, JSON.parse(localStorage.getItem(LS_P) || '{}')); } catch (e) { /* sin almacenamiento */ }
  /* Anexo 7 en Excel: se conserva el archivo tal cual (estructura y formato originales); si se importa otro, se usa ese. */
  const b64ToU8 = (b) => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const u8ToB64 = (u) => { let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t); };
  let anexoBytes = b64ToU8(window.ANEXO7_B64), anexoName = window.ANEXO7_NAME;
  try { const x = JSON.parse(localStorage.getItem('inv2026_xlsx') || 'null'); if (x && x.b64) { anexoBytes = b64ToU8(x.b64); anexoName = x.name; } } catch (e) { /* sin almacenamiento */ }
  const anexoBlob = () => new Blob([anexoBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  let A, dirty = {}, current = 'resumen';

  function recompute() {
    window.INV_META = meta;
    A = Inv.analizar(rows, { digital: params.digital, vidaUtil: params.vidaUtil, anioRef: params.anioRef });
    A.blocks = Informe.buildInforme(A, params);
    A.oficio = Informe.buildOficio(A, params);
    A.phCount = (Render.toHTML(A.blocks).match(/class="ph"/g) || []).length;
    dirty = { resumen: 1, informe: 1, oficio: 1, bienes: 1, listados: 1, pendientes: 1 };
    $('#badge-pend').textContent = A.pendList.filter((p) => p.nivel === 'critico').length || '';
    const d = Math.ceil((new Date(OCP.plazo + 'T23:59:59') - new Date()) / 864e5);
    $('#deadline').textContent = d >= 0 ? 'Plazo 10/01/2027 · faltan ' + d + ' días' : 'Plazo 10/01/2027 · vencido hace ' + (-d) + ' días';
  }
  const saveParams = () => { try { localStorage.setItem(LS_P, JSON.stringify(params)); } catch (e) { /* ok */ } };
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
  async function download(blob, name) {
    /* En una página publicada (marco restringido) las descargas pasan por la capacidad «downloads». */
    let dl = null;
    try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; }
    if (dl) {
      try { await dl.save({ filename: name, data: blob }); } catch (e) { if (!e || e.code !== 'declined') toast('No se pudo guardar: ' + ((e && (e.message || e.code)) || 'error')); }
      return;
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------------- pestañas ---------------- */
  function show(v) {
    current = v;
    $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
    $$('.view').forEach((s) => { s.hidden = s.id !== 'v-' + v; });
    if (dirty[v]) { VIEWS[v](); dirty[v] = 0; }
    window.scrollTo(0, 0);
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { location.hash = b.dataset.v; show(b.dataset.v); } });

  /* ---------------- RESUMEN ---------------- */
  const EST_COL = { Bueno: 'var(--bueno)', Regular: 'var(--regular)', Malo: 'var(--malo)', Chatarra: 'var(--chat)', RAEE: 'var(--chat)', 'Sin dato': 'var(--sin)' };
  const stack = (segs, total) => '<div class="bar" role="img" aria-label="' + esc(segs.map((s) => s.t + ' ' + s.v).join(', ')) + '">' + segs.filter((s) => s.v > 0).map((s) => '<i style="width:' + (s.v / total * 100) + '%;background:' + s.c + '" title="' + esc(s.t + ': ' + fmt(s.v)) + '"></i>').join('') + '</div>';

  function vResumen() {
    const t = A.total, ver = A.verificados.length, pend = A.pendientes.length;
    const completo = pend === 0 && A.difSiga === 0;
    const d = Math.ceil((new Date(OCP.plazo + 'T23:59:59') - new Date()) / 864e5);
    const maxDiv = Math.max(...A.t212.map((x) => x.n));
    const estOrder = ['Bueno', 'Regular', 'Malo', 'Chatarra', 'RAEE', 'Sin dato'];
    const subt = (o) => estOrder.reduce((s, e) => s + o[e], 0);
    const checks = [
      ['ok', 'Informe con la estructura mínima del Anexo N° 06 (capítulos I a IV)', 'Generado a partir del Formato N° 07; revíselo en la pestaña Informe.'],
      ['ok', 'Cantidad de bienes y estado de conservación', fmt(t) + ' bienes: ' + fmt(A.estTodos.Bueno) + ' buenos, ' + fmt(A.estTodos.Regular) + ' regulares, ' + fmt(A.estTodos.Malo) + ' malos, ' + fmt(A.estTodos.Chatarra) + ' chatarra, ' + fmt(A.estTodos['Sin dato']) + ' sin dato.'],
      [A.cap.dir && A.dirRegistrada === t ? 'ok' : 'warn', 'Inmuebles donde se ubican los bienes', A.cap.dir ? fmt(A.dirRegistrada) + ' con dirección registrada; ' + fmt(A.dirPresunta) + ' con dirección presunta (*) y ' + fmt(A.dirSin + A.dirInvalida) + ' sin dirección válida.' : 'El Formato solo declara la ubicación en su cabecera' + (A.meta && A.meta.ubic ? ' (' + A.meta.ubic.dir + ')' : '') + '; no hay dirección por bien.'],
      [A.cap.user && A.sinUser === 0 ? 'ok' : 'warn', 'Usuario final', A.cap.user ? fmt(A.conUser) + ' bienes con usuario final (' + pct(A.conUser, t) + ' %); ' + fmt(A.sinUser) + ' sin usuario.' : 'El Formato no tiene columna de usuario final; la trazabilidad es solo por división.'],
      [A.cap.anio ? 'ok' : 'warn', 'Relación de bienes en estado malo o con vida útil cumplida (para baja)', fmt(A.maloRows.length) + ' en estado malo/chatarra; ' + (A.cap.anio ? fmt(A.vidaUtilRows.length) + ' con ' + A.P.vidaUtil + '+ años de antigüedad.' : 'vida útil no determinable (el Formato no trae año de adquisición).')],
      [pend === 0 ? 'ok' : 'crit', 'Verificación física de la totalidad de los bienes', pend === 0 ? 'Ningún bien figura «SIN VERIFICAR» (el Formato no tiene campo de verificación por bien).' : fmt(pend) + ' bienes figuran «SIN VERIFICAR».'],
      [A.difSiga === 0 ? 'ok' : 'crit', 'Conciliación con los ' + fmt(OCP.siga) + ' bienes SIGA (Oficio N° 365-2026)', A.difSiga === 0 ? 'Sin diferencias.' : 'El Formato tiene ' + fmt(A.pat.length) + ' con código patrimonial: faltan por conciliar ' + fmt(A.difSiga) + '.'],
      [A.phCount === 0 ? 'ok' : 'warn', 'Datos del Subcomité, número de informe y firmas', A.phCount === 0 ? 'Completos.' : fmt(A.phCount) + ' campos por completar en el informe.'],
      ['info', 'Entrega física (firmada por Jefe de Logística y Jefe de la OFAD) y digital a ' + OCP.correo, d >= 0 ? 'Plazo: 10/01/2027 (' + d + ' días).' : 'El plazo del 10/01/2027 ya venció.'],
    ];
    const lab = { ok: 'Cumple', warn: 'Revisar', crit: 'Pendiente', info: 'Entrega' };
    $('#v-resumen').innerHTML =
      '<div class="banner ' + (completo ? 'ok' : 'crit') + '"><div><b>' + (completo ? 'Inventario completo y conciliado' : 'El inventario todavía no está completo') + '</b><p>' +
      (completo ? 'Todos los bienes están verificados y conciliados con el SIGA.' : (pend ? 'Hay ' + fmt(pend) + ' bienes sin verificar y ' + fmt(A.difSiga) + ' bienes SIGA por conciliar con la OCP.' : 'Ningún bien figura «SIN VERIFICAR», pero hay ' + fmt(A.difSiga) + ' bienes SIGA por conciliar con la OCP y ' + fmt(A.sob.length) + ' bienes sin código patrimonial.') + ' El informe se genera con lo registrado; revise la pestaña Pendientes antes de firmarlo.') + '</p></div></div>' +
      '<div class="kpis">' +
      kpi('Bienes en el Formato N° 07', fmt(t), 'Anexo 07 de la DIRINCIB PNP · ' + fmt(A.t212.length) + ' divisiones') +
      kpi('Con código patrimonial', fmt(A.pat.length), 'de ' + fmt(OCP.siga) + ' bienes SIGA (Oficio)') +
      kpi('Sobrantes (sin código patrimonial)', fmt(A.sob.length), pct(A.sob.length, t) + ' % del Formato') +
      kpi('Verificados', fmt(ver), pct(ver, t) + ' % · ' + fmt(A.ubicados.length) + ' ubicados + ' + fmt(A.sobVer.length) + ' sobrantes') +
      kpi('Sin verificar', fmt(pend), pend ? pct(pend, t) + ' % · ' + fmt(A.patPend.length) + ' SIGA + ' + fmt(A.sobPend.length) + ' sobrantes' : 'Ninguno marcado «SIN VERIFICAR»', pend ? 'crit' : '') +
      kpi('Propuestos para baja', fmt(A.maloRows.length), 'estado malo o chatarra' + (A.cap.anio ? ' · ' + fmt(A.vidaUtilRows.length) + ' con vida útil cumplida' : ' · vida útil no determinable')) +
      '</div>' +
      '<div class="grid2">' +
      '<div class="panel"><h2>Cumplimiento del Oficio N° 365-2026 e instructivo</h2><ul class="checks">' + checks.map((c) => '<li><span class="chip ' + c[0] + '">' + lab[c[0]] + '</span><div>' + esc(c[1]) + '<small>' + esc(c[2]) + '</small></div></li>').join('') + '</ul></div>' +
      '<div class="panel"><h2>Verificación del inventario</h2>' +
      stack([{ v: A.ubicados.length, c: 'var(--ver)', t: 'Ubicados' }, { v: A.sobVer.length, c: '#5f9a7d', t: 'Sobrantes verificados' }, { v: pend, c: 'var(--pend)', t: 'Sin verificar' }], t) +
      '<div class="legend"><span style="--c:var(--ver)">Ubicados ' + fmt(A.ubicados.length) + '</span><span style="--c:#5f9a7d">Sobrantes verificados ' + fmt(A.sobVer.length) + '</span><span style="--c:var(--pend)">Sin verificar ' + fmt(pend) + '</span></div>' +
      '<h3>Estado de conservación</h3>' +
      '<div class="bar-row"><span class="lab">Ubicados</span>' + stack(estOrder.map((e) => ({ v: A.t22[e], c: EST_COL[e], t: e })), subt(A.t22) || 1) + '<span class="num">' + fmt(subt(A.t22)) + '</span></div>' +
      '<div class="bar-row"><span class="lab">Sobrantes</span>' + stack(estOrder.map((e) => ({ v: A.t25.total[e], c: EST_COL[e], t: e })), subt(A.t25.total) || 1) + '<span class="num">' + fmt(subt(A.t25.total)) + '</span></div>' +
      '<div class="legend">' + estOrder.map((e) => '<span style="--c:' + EST_COL[e] + '">' + e + ' ' + fmt(A.t22[e]) + ' / ' + fmt(A.t25.total[e]) + '</span>').join('') + '</div>' +
      '<p class="hint" style="margin-top:6px">Cifras «ubicados / sobrantes» por estado.</p>' +
      '</div>' +
      '<div class="panel"><h2>Bienes por división (verificados y pendientes)</h2>' +
      A.t212.map((x) => '<div class="bar-row"><span class="lab" title="' + esc(x.label) + '">' + esc(x.sigla) + '</span><div style="width:' + (x.n / maxDiv * 100) + '%;min-width:8%">' + stack([{ v: x.ver, c: 'var(--ver)', t: 'Verificados' }, { v: x.n - x.ver, c: 'var(--pend)', t: 'Sin verificar' }], x.n) + '</div><span class="num">' + fmt(x.n) + '</span></div>').join('') +
      '<div class="legend"><span style="--c:var(--ver)">Verificados</span><span style="--c:var(--pend)">Sin verificar</span></div></div>' +
      '<div class="panel"><h2>Ubicación en inmuebles</h2>' +
      A.t211.map((x) => '<div class="bar-row"><span class="lab" title="' + esc(x.label) + '">' + esc(shortLabel(x)) + '</span>' + stack([{ v: x.n, c: x.tipo === 'registrada' ? 'var(--ver)' : x.tipo === 'presunta' ? 'var(--pend)' : 'var(--sin)', t: x.label }], A.total) + '<span class="num">' + fmt(x.n) + '</span></div>').join('') +
      '<div class="legend"><span style="--c:var(--ver)">Dirección registrada</span><span style="--c:var(--pend)">Presunta (*)</span><span style="--c:var(--sin)">Sin dirección válida</span></div></div>' +
      '</div>';
  }
  const shortLabel = (x) => {
    if (x.tipo === 'invalida') return 'Nombre de dependencia';
    if (x.tipo === 'sin') return 'Sin dirección';
    const base = x.label.replace(/\s*\(\*\)$/, '').replace(/\s+-\s+.*$/, '');
    return (base.length > 24 ? base.slice(0, 23) + '…' : base) + (x.tipo === 'presunta' ? ' (*)' : '');
  };
  const kpi = (l, v, s, cls) => '<div class="kpi ' + (cls || '') + '"><div class="l">' + esc(l) + '</div><div class="v">' + v + '</div><div class="s">' + esc(s) + '</div></div>';

  /* ---------------- INFORME ---------------- */
  const FIELDS = [
    { sep: 'Encabezado' },
    { k: 'nroInforme', l: 'N° de informe', ph: 'Ej.: 001' },
    { k: 'fecha', l: 'Fecha', t: 'date' },
    { k: 'para', l: 'A (destinatario)' },
    { k: 'paraNombre', l: 'Nombre del destinatario' },
    { k: 'presidente', l: 'DE: Presidente del Subcomité de Inventario', ph: 'Grado, nombres y apellidos' },
    { sep: 'Firmas' },
    { k: 'jefeLog', l: 'Jefe de Logística de la Unidad Policial', ph: 'Grado, nombres y apellidos' },
    { k: 'jefeOfad', l: 'Jefe de la OFAD de la Dirección Policial', ph: 'Grado, nombres y apellidos' },
    { sep: 'Antecedentes' },
    { k: 'resolucion', l: 'Designación del Subcomité (documento, N° y fecha)', ph: 'Resolución / Disposición N° … del …' },
    { k: 'cronograma', l: 'Cronograma de verificación', t: 'area', ph: 'Fechas, equipos de trabajo y ambientes' },
    { k: 'acciones', l: 'Acciones sobre las recomendaciones del último inventario', t: 'area', ph: 'Según información de la OCP' },
    { sep: 'Criterios de cálculo' },
    { k: 'digital', l: 'Ubicados con verificación digital (cantidad)', t: 'number' },
    { k: 'vidaUtil', l: 'Vida útil referencial (años) para «vida útil cumplida»', t: 'number' },
  ];
  const OF_FIELDS = [
    { k: 'nroOficio', l: 'N° de oficio', ph: 'Ej.: 123' },
    { k: 'fecha', l: 'Fecha', t: 'date' },
    { k: 'paraNombre', l: 'Destinatario (grado, nombres y apellidos)' },
    { k: 'nroInforme', l: 'N° del Informe Final de Inventario', ph: 'Ej.: 001' },
    { k: 'folios', l: 'Folios del informe', ph: 'Cantidad' },
    { k: 'firmante', l: 'Firma: Director de la DIRINCIB PNP', ph: 'Grado, nombres y apellidos' },
  ];
  function renderForm(sel, fields, pre) {
    $(sel).innerHTML = fields.map((f) => {
      if (f.sep) return '<div class="sep">' + f.sep + '</div>';
      const id = pre + '_' + f.k, v = params[f.k] == null ? '' : params[f.k];
      if (f.t === 'area') return '<label for="' + id + '">' + f.l + '</label><textarea id="' + id + '" data-k="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
      return '<label for="' + id + '">' + f.l + '</label><input id="' + id + '" data-k="' + f.k + '" type="' + (f.t || 'text') + '"' + (f.t === 'number' ? ' min="0"' : '') + ' placeholder="' + esc(f.ph || '') + '" value="' + esc(v) + '">';
    }).join('');
  }
  const buildForm = () => renderForm('#form-datos', FIELDS, 'f');
  let tmr;
  function onFormInput(e) {
    const k = e.target.dataset.k; if (!k) return;
    params[k] = e.target.type === 'number' ? (parseInt(e.target.value, 10) || 0) : e.target.value;
    $$('[data-k="' + k + '"]').forEach((el) => { if (el !== e.target) el.value = params[k]; });
    saveParams(); clearTimeout(tmr);
    tmr = setTimeout(() => {
      recompute();
      if ($('#form-datos').children.length) { dirty.informe = 0; renderPaper(); }
      if ($('#form-oficio').children.length) { dirty.oficio = 0; renderOficio(); }
    }, 200);
  }
  $('#form-datos').addEventListener('input', onFormInput);
  $('#form-oficio').addEventListener('input', onFormInput);
  $('#btn-datos-reset').addEventListener('click', () => {
    params = Object.assign({}, Informe.DEFAULTS); saveParams(); recompute(); buildForm(); renderForm('#form-oficio', OF_FIELDS, 'o'); dirty.informe = 0; dirty.oficio = 0; renderPaper(); renderOficio(); toast('Datos restablecidos');
  });
  function renderPaper() {
    $('#paper').innerHTML = Render.toHTML(A.blocks);
    $('#ph-count').textContent = $$('mark.ph', $('#paper')).length;
  }
  function renderOficio() {
    $('#paper-of').innerHTML = Render.toHTML(A.oficio);
    $('#ph-count-of').textContent = $$('mark.ph', $('#paper-of')).length;
  }
  function vInforme() { buildForm(); renderPaper(); }
  function vOficio() { renderForm('#form-oficio', OF_FIELDS, 'o'); renderOficio(); }
  let zoom = 1;
  const setZoom = (z) => { zoom = Math.min(1.4, Math.max(0.5, z)); $('#paper').style.zoom = zoom; };
  $('#zoom-in').addEventListener('click', () => setZoom(zoom + 0.1));
  $('#zoom-out').addEventListener('click', () => setZoom(zoom - 0.1));
  $('#btn-print').addEventListener('click', () => window.print());
  $('#btn-docx-of').addEventListener('click', async () => {
    try {
      const doc = Render.toDocx(A.oficio, window.docx, { footer: 'Oficio de respuesta – Inventario AF 2026 – DIRINCIB PNP', title: 'Oficio de respuesta – Inventario AF 2026' });
      download(await window.docx.Packer.toBlob(doc), 'Oficio_Respuesta_Inventario_AF2026_DIRINCIB.docx');
      toast('Word generado');
    } catch (err) { console.error(err); toast('No se pudo generar el Word: ' + err.message); }
  });
  $('#btn-docx').addEventListener('click', async () => {
    try {
      const doc = Render.toDocx(A.blocks, window.docx);
      const blob = await window.docx.Packer.toBlob(doc);
      download(blob, 'Informe_Final_Inventario_AF2026_DIRINCIB.docx');
      toast('Word generado');
    } catch (err) { console.error(err); toast('No se pudo generar el Word: ' + err.message); }
  });

  /* ---------------- DESCARGA MASIVA ---------------- */
  $('#btn-zip').addEventListener('click', async () => {
    const btn = $('#btn-zip'); btn.disabled = true; const txt = btn.textContent; btn.textContent = 'Preparando…';
    try {
      const u8 = async (blobOrBuf) => new Uint8Array(blobOrBuf instanceof Blob ? await blobOrBuf.arrayBuffer() : blobOrBuf);
      const informe = await window.docx.Packer.toBlob(Render.toDocx(A.blocks, window.docx));
      const oficio = await window.docx.Packer.toBlob(Render.toDocx(A.oficio, window.docx, { footer: 'Oficio de respuesta – Inventario AF 2026 – DIRINCIB PNP', title: 'Oficio de respuesta – Inventario AF 2026' }));
      const zip = Exp.makeZip([
        { name: '1_Oficio_Respuesta_Inventario_AF2026.docx', data: await u8(oficio) },
        { name: '2_Informe_Final_Inventario_AF2026.docx', data: await u8(informe) },
        { name: '3_' + anexoName, data: anexoBytes },
      ]);
      await download(zip, 'Inventario_AF2026_DIRINCIB_oficio_informe_anexo7.zip');
      toast('ZIP con oficio, informe y Anexo 7 generado');
    } catch (err) { console.error(err); toast('No se pudo generar el ZIP: ' + err.message); }
    btn.disabled = false; btn.textContent = txt;
  });

  /* ---------------- BIENES ---------------- */
  const F = { q: '', tipo: '', ver: '', est: '', div: '', dir: '', user: '', baja: '', page: 0 };
  const PAGE = 100;
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return A.rows.filter((r) => {
      if (F.tipo === 'pat' && !r.pat) return false;
      if (F.tipo === 'sob' && r.pat) return false;
      if (F.ver === 'si' && !r.ver) return false;
      if (F.ver === 'no' && r.ver) return false;
      if (F.est && r.estN !== F.est) return false;
      if (F.div !== '' && (r.divN || '(sin)') !== F.div) return false;
      if (F.dir && r.dirTipo !== F.dir) return false;
      if (F.user === 'si' && !r.tieneUser) return false;
      if (F.user === 'no' && r.tieneUser) return false;
      if (F.baja === 'malo' && !r.malo) return false;
      if (F.baja === 'vida' && !A.vidaUtilRows.includes(r)) return false;
      if (q) { const hay = [r.cod, r.den, r.marca, r.modelo, r.serie, r.user, r.ofi, r.dir, r.div].join(' ').toLowerCase(); if (!hay.includes(q)) return false; }
      return true;
    });
  }
  function vBienes() {
    const divs = [...new Set(A.rows.map((r) => r.divN || '(sin)'))];
    const sel = (id, lab, opts) => '<div><label for="' + id + '">' + lab + '</label><select id="' + id + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>').join('') + '</select></div>';
    $('#filters').innerHTML =
      '<div><label for="fq">Buscar</label><input id="fq" type="search" placeholder="Código, denominación, serie, usuario…"></div>' +
      sel('ftipo', 'Tipo de código', [['', 'Todos'], ['pat', 'Patrimonial (SIGA)'], ['sob', 'Sin código patrimonial (sobrante)']]) +
      sel('fver', 'Verificación', [['', 'Todos'], ['si', 'Verificados'], ['no', 'Sin verificar']]) +
      sel('fest', 'Estado', [['', 'Todos']].concat(['Bueno', 'Regular', 'Malo', 'Chatarra', 'RAEE', 'Sin dato'].map((e) => [e, e]))) +
      sel('fdiv', 'División', [['', 'Todas']].concat(divs.map((d) => [d, d === '(sin)' ? '(Sin división)' : Inv.sigla(d)]))) +
      (A.cap.dir ? sel('fdir', 'Dirección', [['', 'Todas'], ['registrada', 'Registrada'], ['presunta', 'Presunta (*)'], ['invalida', 'No válida'], ['sin', 'Sin dirección']]) : '') +
      (A.cap.user ? sel('fuser', 'Usuario final', [['', 'Todos'], ['si', 'Con usuario'], ['no', 'Sin usuario']]) : '') +
      sel('fbaja', 'Propuesta de baja', [['', 'Todos'], ['malo', 'Malo / chatarra']].concat(A.cap.anio ? [['vida', 'Vida útil cumplida']] : []));
    const map = { fq: 'q', ftipo: 'tipo', fver: 'ver', fest: 'est', fdiv: 'div', fdir: 'dir', fuser: 'user', fbaja: 'baja' };
    Object.keys(map).forEach((id) => { const el = $('#' + id); if (!el) return; el.value = F[map[id]]; el.addEventListener('input', () => { F[map[id]] = el.value; F.page = 0; renderGrid(); }); });
    renderGrid();
  }
  function renderGrid() {
    const L = filtered(), pages = Math.max(1, Math.ceil(L.length / PAGE));
    F.page = Math.min(F.page, pages - 1);
    $('#bienes-count').textContent = fmt(L.length) + ' de ' + fmt(A.total) + ' bienes';
    const slice = L.slice(F.page * PAGE, F.page * PAGE + PAGE);
    $('#grid').innerHTML = '<thead><tr><th>N°</th><th>Código</th><th>Denominación</th><th>Marca / modelo</th><th>Serie</th><th>Estado</th><th>Uso</th><th>Verif.</th><th>División</th>' + (A.cap.ofi ? '<th>Oficina</th>' : '') + (A.cap.user ? '<th>Usuario final</th>' : '') + (A.cap.dir ? '<th>Dirección</th>' : '') + '</tr></thead><tbody>' +
      slice.map((r) => '<tr><td>' + r.n + '</td><td>' + esc(r.cod) + '</td><td>' + esc(r.den) + '</td><td>' + esc([r.marca, r.modelo].filter(Boolean).join(' / ')) + '</td><td>' + esc(r.serie || '') + '</td><td><span class="tag ' + (r.estN === 'Sin dato' ? 'SD' : r.estN) + '">' + r.estN + '</span></td><td>' + (r.uso === 'U' ? 'Uso' : r.uso === 'D' ? 'Desuso' : '—') + '</td><td>' + (r.ver ? 'Sí' : '<b>No</b>') + '</td><td>' + esc(Inv.sigla(r.divN)) + '</td>' + (A.cap.ofi ? '<td>' + esc(r.ofi || '') + '</td>' : '') + (A.cap.user ? '<td>' + esc(r.user || '—') + '</td>' : '') + (A.cap.dir ? '<td>' + esc(r.dir || '—') + '</td>' : '') + '</tr>').join('') + '</tbody>';
    $('#pager').innerHTML = pages > 1 ? '<button class="btn ghost small" id="pg-prev"' + (F.page === 0 ? ' disabled' : '') + '>‹ Anterior</button><span>Página ' + (F.page + 1) + ' de ' + pages + '</span><button class="btn ghost small" id="pg-next"' + (F.page >= pages - 1 ? ' disabled' : '') + '>Siguiente ›</button>' : '';
    const p = $('#pg-prev'), n = $('#pg-next');
    if (p) p.onclick = () => { F.page--; renderGrid(); };
    if (n) n.onclick = () => { F.page++; renderGrid(); };
  }
  $('#btn-csv-filtrado').addEventListener('click', () => { download(new Blob([Inv.toCSV(filtered())], { type: 'text/csv;charset=utf-8' }), 'bienes_filtrados.csv'); });

  /* ---------------- LISTADOS ---------------- */
  function vListados() {
    const L = Inv.listados(A);
    const note = { ubicados: 'Anexo 1 del informe.', sobrantes: 'Anexo 2 del informe.', pendientes: 'Anexo 3 del informe.', faltantes: 'Ningún bien marcado «NO» en el Formato.', malo: 'Anexo 4 del informe (también impreso en el Word).', vidaUtil: '', vidautil: 'Anexo 5 del informe (también impreso en el Word).', sinusuario: 'Para identificar al usuario final.' };
    $('#v-listados').innerHTML = '<p class="hint" style="max-width:760px">Listados con código patrimonial y denominación que pide el instructivo. Se descargan en CSV (se abre con Excel).</p><div class="cards">' +
      '<div class="lcard"><h3>Anexo N° 07 en Excel (formato original)</h3><div class="n">' + fmt(A.total) + '</div><p>El mismo archivo del Formato N° 07, con su estructura y formato originales.</p><button class="btn primary small" id="btn-anexo7">Descargar Excel</button></div>' +
      L.concat([{ id: 'todo', titulo: 'Formato N° 07 completo (CSV)', rows: A.rows }]).map((l) => '<div class="lcard"><h3>' + esc(l.titulo) + '</h3><div class="n">' + fmt(l.rows.length) + '</div><p>' + esc(note[l.id] || 'Todos los registros con sus datos.') + '</p><button class="btn primary small" data-l="' + l.id + '"' + (l.rows.length ? '' : ' disabled') + '>Descargar CSV</button></div>').join('') + '</div>';
    $('#btn-anexo7').addEventListener('click', () => download(anexoBlob(), anexoName));
    $$('#v-listados button[data-l]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.l, l = id === 'todo' ? { rows: A.rows } : Inv.listados(A).find((x) => x.id === id);
      download(new Blob([Inv.toCSV(l.rows)], { type: 'text/csv;charset=utf-8' }), 'listado_' + id + '.csv');
    }));
  }

  /* ---------------- PENDIENTES ---------------- */
  function vPendientes() {
    const lab = { critico: 'Crítico', aviso: 'Revisar', info: 'Nota' }, cls = { critico: 'crit', aviso: 'warn', info: 'info' };
    const grp = (n, t) => { const l = A.pendList.filter((p) => p.nivel === n); return l.length ? '<div class="sec-title">' + t + '</div><div class="plist">' + l.map((p) => '<div class="pitem ' + p.nivel + '"><span class="chip ' + cls[p.nivel] + '">' + lab[p.nivel] + '</span><div><h3>' + esc(p.titulo) + '</h3><p>' + esc(p.detalle) + '</p></div><div class="cnt">' + (p.n ? fmt(p.n) : '') + '</div></div>').join('') + '</div>' : ''; };
    $('#v-pendientes').innerHTML = '<p class="hint" style="max-width:820px">Puntos que el Formato N° 07 no resuelve por sí solo. Los críticos impiden declarar el inventario como concluido ante la OCP.</p>' + grp('critico', 'Críticos') + grp('aviso', 'Por revisar') + grp('info', 'Notas');
  }

  /* ---------------- importar / restablecer ---------------- */
  $('#file-xlsx').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const buf0 = await f.arrayBuffer();
      const wb = XLSX.read(buf0, { type: 'array' });
      const lec = Leer.parse(XLSX, wb), out = lec.rows;
      if (!out.length) throw new Error('La hoja no tiene bienes.');
      anexoBytes = new Uint8Array(buf0); anexoName = f.name;
      try { localStorage.setItem('inv2026_xlsx', JSON.stringify({ name: anexoName, b64: u8ToB64(anexoBytes) })); } catch (err) { /* demasiado grande para guardar */ }
      rows = out; meta = Object.assign({ entidad: 'DIRINCIB PNP' }, lec.meta);
      try { localStorage.setItem(LS_D, JSON.stringify({ rows, meta })); } catch (err) { /* muy grande para guardar: se usa en esta sesión */ }
      recompute(); show(current); toast('Formato N° 07 cargado: ' + fmt(out.length) + ' bienes');
    } catch (err) { console.error(err); toast('No se pudo importar: ' + err.message); }
  });
  $('#btn-reset').addEventListener('click', () => {
    try { localStorage.removeItem(LS_D); localStorage.removeItem('inv2026_xlsx'); } catch (e) { /* ok */ }
    anexoBytes = b64ToU8(window.ANEXO7_B64); anexoName = window.ANEXO7_NAME;
    rows = window.INV_ROWS_ORIG; meta = window.INV_META_ORIG; recompute(); show(current); toast('Se restauró el Formato N° 07 original');
  });

  /* ---------------- arranque ---------------- */
  const VIEWS = { resumen: vResumen, informe: vInforme, oficio: vOficio, bienes: vBienes, listados: vListados, pendientes: vPendientes };
  window.INV_ROWS_ORIG = window.INV_ROWS; window.INV_META_ORIG = window.INV_META;
  if (window.claude) { const pb = $('#btn-print'); if (pb) pb.hidden = true; } /* window.print no funciona en el marco de la página publicada */
  /* Instalar como aplicación de escritorio (solo si la app de Claude para escritorio lo ofrece) */
  (async () => {
    try {
      const d = window.claude && window.claude.use ? await window.claude.use('desktop') : null;
      if (!d || !d.install) return;
      const st = await d.install.state(), b = $('#btn-install');
      if (st === 'available') { b.hidden = false; b.textContent = 'Instalar como aplicación'; b.onclick = () => d.install.request(); }
      else if (st === 'installed' && d.install.open) { b.hidden = false; b.textContent = 'Abrir aplicación'; b.onclick = () => d.install.open(); }
    } catch (e) { /* sin app de escritorio */ }
  })();
  recompute();
  const h = (location.hash || '').slice(1);
  show(VIEWS[h] ? h : 'resumen');
})();
