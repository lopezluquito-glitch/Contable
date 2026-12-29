@echo off
rem Abre el gestor de inventario como aplicacion local (ventana propia, sin internet)
set "APP=%~dp0inventario_dircri.html"
set "CH1=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CH2=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "CH3=%LocalAppData%\Google\Chrome\Application\chrome.exe"
set "ED=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%CH1%" ( start "" "%CH1%" --app="file:///%APP:\=/%" & exit /b )
if exist "%CH2%" ( start "" "%CH2%" --app="file:///%APP:\=/%" & exit /b )
if exist "%CH3%" ( start "" "%CH3%" --app="file:///%APP:\=/%" & exit /b )
if exist "%ED%" ( start "" "%ED%" --app="file:///%APP:\=/%" & exit /b )
start "" "%APP%"
