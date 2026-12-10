@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
    echo Node.js was not found. Install Node.js 22.13 or later and reopen this file.
    pause
    exit /b 1
)
node.exe -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>22||major===22&&minor>=13?0:1)"
if errorlevel 1 (
    echo This project requires Node.js 22.13 or later. Installed version:
    node.exe --version
    pause
    exit /b 1
)
if not exist "dist\index.html" (
    echo The built site is missing. Extract the complete ZIP archive before starting.
    pause
    exit /b 1
)
node.exe server.mjs
if errorlevel 1 pause
