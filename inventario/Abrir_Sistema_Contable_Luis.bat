@echo off
rem Abre SISTEMA CONTABLE LUIS como aplicacion (ventana propia, sin pestanas ni barra de direcciones).
set "DIR=%~dp0"
set "URL=file:///%DIR:\=/%index.html"
for %%B in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe") do (
  if exist %%B (
    start "" %%B --app="%URL%" --window-size=1440,900
    exit /b
  )
)
rem Si no hay Edge ni Chrome, se abre en el navegador predeterminado.
start "" "%DIR%index.html"
