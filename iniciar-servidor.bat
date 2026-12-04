@echo off
set "PATH=%PATH%;C:\Program Files\nodejs"
cd /d "%~dp0"
echo Iniciando vista previa de Punta Canada Motors en http://localhost:5173 ...
start "" "http://localhost:5173"
call "C:\Program Files\nodejs\npm.cmd" run dev
pause
