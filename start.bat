@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8000
  py -m http.server 8000 --bind 127.0.0.1
  exit /b
)
where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://127.0.0.1:8000
  python -m http.server 8000 --bind 127.0.0.1
  exit /b
)
echo Khong tim thay Python. Cai Python hoac mo thu muc nay bang mot local server.
pause
