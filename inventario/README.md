# Inventario patrimonial AF 2026 – DIRINCIB PNP

Sistema web (sin servidor, sin instalación) que arma el **Informe Final de Inventario** a partir del
Formato N° 07 (Anexo 07), con la estructura del Anexo 01 del Oficio N° 365-2026 (Anexo N° 06 de la
Directiva N° 0006-2021-EF/54.01).

## Uso
1. Abra `index.html` en Chrome o Edge (doble clic).
2. **Resumen**: cumplimiento del oficio, avance de verificación, estado, divisiones e inmuebles.
3. **Informe**: vista previa del informe. Complete a la izquierda los datos que el Formato no trae
   (N° de informe, Presidente del Subcomité, firmas, designación, cronograma). Botón **Descargar Word (.docx)**.
4. **Oficio**: oficio de respuesta al Oficio N° 365-2026 (remite el Formato N° 07 y el Informe) con las cifras del inventario.
   **Descargar todo (ZIP)** (arriba) baja oficio + informe en Word y el Anexo 7 en Excel de una vez.
5. **Bienes** / **Listados**: consulta y CSV con código patrimonial y denominación.
6. **Pendientes**: lo que el Formato no resuelve (bienes sin verificar, conciliación con el SIGA, etc.).
7. **Importar Excel**: cargue una versión actualizada del Formato N° 07 (hoja `ANEXO 07` o `ANEXO NRO 07`, inventario por divisiones) y todo se recalcula. El sistema reconoce las columnas por su título; lo que el archivo no trae (año, documentos, dirección, usuario final) se declara como no consignado.

## Reglas de cálculo
- Código patrimonial = 12 dígitos (bien del SIGA). Código interno (`INT_`, `SOB-`) = sobrante.
- Verificado = la observación no contiene «SIN VERIFICAR». Ubicados = código patrimonial verificado.
- Vida útil cumplida hace más de un año = adquirido hasta (año de referencia − vida útil − 1); por defecto 10 años → hasta 2015.
- Causales de baja (cuadro M) son una propuesta: dependen del informe técnico.

## Archivos
- `js/leer.js` – lector del Excel (compartido por el navegador y `tools/build_data.js`).
- `js/data.js` – datos del Formato N° 07 (generado con `node tools/build_data.js ruta/al/Anexo7.xlsx`, que también guarda el Excel original en `js/anexo7_base.js`).
- `js/analisis.js` – cálculo de todas las cifras. `js/informe.js` – contenido del informe. `js/render.js` – HTML y Word.
- `js/export.js` – ZIP y Anexo 7 en Excel para la descarga masiva.
- `tools/generar_docx.js` – `node tools/generar_docx.js` genera el informe y el oficio en Word sin abrir el navegador.
- `vendor/` – docx (MIT) y SheetJS (Apache-2.0), incluidos para que funcione sin internet.
