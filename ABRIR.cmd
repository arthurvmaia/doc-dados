@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js 22 ou mais novo: https://nodejs.org & pause & exit /b 1)
rem Usa os certificados do Windows e o proxy da empresa, se houver.
set NODE_USE_SYSTEM_CA=1
set NODE_USE_ENV_PROXY=1
node servidor.js
pause
