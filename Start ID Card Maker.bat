@echo off
title ID Card Maker - Government of Tripura
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node server.js
) else (
  echo Node.js not found - opening the app directly in your browser.
  start "" "%~dp0index.html"
)
