#!/usr/bin/env python3
"""Convierte la hoja «ANEXO 07» del Excel en inventario/js/data.js (window.INV_ROWS).
Uso: python3 -I inventario/tools/build_data.py ruta/al/ANEXO_07.xlsx
"""
import json, sys, pathlib
import openpyxl

src = sys.argv[1]
out = pathlib.Path(__file__).resolve().parent.parent / "js" / "data.js"
wb = openpyxl.load_workbook(src, data_only=True)
ws = wb["ANEXO 07"]

# Cabecera del formato (filas 4-9) y fila de títulos (fila 11)
meta = {
    "entidad": ws["D4"].value, "fecha": ws["Q4"].value,
    "total_declarado": ws["Q8"].value, "subtitulo": ws["A3"].value,
}
hdr_row = next(r for r in range(1, 20) if ws.cell(r, 1).value == "N° DE ORDEN")
keys = ["n", "cod", "den", "marca", "modelo", "tipo", "color", "serie", "dim", "otros",
        "cond", "est", "sit", "obs", "placa", "rod", "oc", "nea", "pecosa", "anio",
        "dpto", "prov", "dist", "dir", "unidad", "div", "dpol", "ofi", "grado", "user"]
rows = []
for r in range(hdr_row + 1, ws.max_row + 1):
    n = ws.cell(r, 1).value
    if not isinstance(n, (int, float)):
        continue
    rec = {}
    for i, k in enumerate(keys):
        v = ws.cell(r, i + 1).value
        if v is None or (isinstance(v, str) and not v.strip()):
            continue
        rec[k] = str(v).strip() if k != "n" else int(v)
    rows.append(rec)

out.write_text(
    "/* Generado por tools/build_data.py desde la hoja ANEXO 07. No editar a mano. */\n"
    "window.INV_META=" + json.dumps(meta, ensure_ascii=False) + ";\n"
    "window.INV_ROWS=" + json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + ";\n",
    encoding="utf-8")
print(len(rows), "filas ->", out)
