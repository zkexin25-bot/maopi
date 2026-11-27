@echo off
setlocal
set "TARGET=D:\rough-image-demo"
if not exist "%TARGET%\assets" mkdir "%TARGET%\assets"
robocopy "%~dp0" "%TARGET%" /E /XD node_modules .git
if %ERRORLEVEL% LEQ 7 (
  echo Demo copied to %TARGET%
  echo Run: cd /d %TARGET% ^&^& node server.mjs
) else (
  echo Copy failed with code %ERRORLEVEL%
)
pause
