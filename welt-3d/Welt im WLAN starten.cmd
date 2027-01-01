@echo off
chcp 65001 >nul
title callidus Welt im WLAN
cd /d "%~dp0.."
echo Die Welt wird vorbereitet ...
call npm run build || (pause & exit /b 1)
node welt-3d/server.mjs
pause
