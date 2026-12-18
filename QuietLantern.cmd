@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Quiet Lantern necesita Node.js 24. / Node.js 24 required.
  pause
  exit /b 1
)
echo Quiet Lantern - AlirioAngelDEV
echo Abre la direccion que aparece abajo. Deja esta ventana abierta.
echo Open the address below. Leave this window open.
node.exe web\server.js
if errorlevel 1 pause
