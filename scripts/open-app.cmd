@echo off
rem Opens the local app in the browser. Starts the dev server first if it is not running.
rem Progress lives on localhost:5173, so the port must never change.
setlocal
set "PORT=5173"
set "URL=http://localhost:%PORT%/"
cd /d "%~dp0.."

curl -s -o nul -m 3 %URL% && goto open

start "Kotik - close this window to stop" /min cmd /c "npm run dev -- --port %PORT% --strictPort || pause"
for /l %%i in (1,1,30) do (
  curl -s -o nul -m 3 %URL% && goto open
  ping -n 2 127.0.0.1 >nul
)
echo The app did not start. Look at the minimized window "Kotik" for the reason.
pause
exit /b 1

:open
if "%~1"=="" (start "" %URL%) else start "" "%~1"
