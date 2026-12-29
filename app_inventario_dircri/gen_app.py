import openpyxl, json
wb=openpyxl.load_workbook("/home/user/Contable/INVENTARIO_DIRCRI_con_codigos_SOB.xlsx"); ws=wb["Hoja1"]
cols=["N","codigo","interno","denominacion","marca","modelo","material","color","placa_rodaje","placa_interna","serie","dimensiones","situacion","estrategico","estado","division","departamento","ubicacion","observaciones","grado","responsable","validacion","detalle"]
data=[]
for r in range(4,479):
    v=[ws.cell(r,c).value for c in range(2,25)]
    v[0]=r-3
    d=dict(zip(cols,[("" if x is None else (x if isinstance(x,(int,float)) else str(x))) for x in v]))
    d["codigo"]=str(d["codigo"]); 
    for k in ("serie","placa_interna"): d[k]=str(d[k])
    data.append(d)
sheetjs=open("sjs/package/dist/xlsx.full.min.js",encoding="utf8").read().replace("</script>","<\\/script>")
tpl=open("app_tpl.html",encoding="utf8").read()
html=tpl.replace("/*SHEETJS*/",sheetjs).replace("/*DATA*/",json.dumps(data,ensure_ascii=False))
open("/home/user/Contable/app_inventario_dircri/inventario_dircri.html","w",encoding="utf8").write(html)
print(len(data),len(html)//1024,"KB")
