@echo off
chcp 65001 > nul
cd /d "%~dp0"
title Kokki Quiz Server
echo Building...
call npm run build
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
node server.js
pause
