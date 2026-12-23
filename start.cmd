@echo off
rem Double-click to start Margaret and open her in the browser.
cd /d "%~dp0"
if not exist node_modules call npm ci
if not exist dist call npm run build
start "" http://localhost:8790
npm start
