@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo ========================================
echo   Data Cleanup Script - Device ID System Upgrade
echo ========================================
echo.

cd /d "%~dp0server"

if exist data\devices.json (
    echo [1/2] Deleting old device data...
    del /f /q data\devices.json
    echo       [OK] devices.json deleted
) else (
    echo [1/2] No old device data found (skipped)
)

if exist data\files.json (
    echo.
    echo [2/2] Deleting old file metadata...
    del /f /q data\files.json
    echo       [OK] files.json deleted
) else (
    echo.
    echo [2/2] No old file metadata found (skipped)
)

echo.
echo ========================================
echo   Cleanup Complete!
echo ========================================
echo.
echo Please follow these steps to complete the upgrade:
echo.
echo 1. Clear browser cache:
echo    - Open http://localhost:5173
echo    - Press F12 to open Developer Tools
echo    - Go to Application tab
echo    - Find Local Storage -^> localhost:5173
echo    - Right click -^> Clear
echo    - Refresh page (F5)
echo.
echo 2. Restart server:
echo    cd server
echo    npm run dev
echo.
echo 3. Verify fix:
echo    - Access via localhost and upload a file
echo    - Access via your IP address and check "My Shares"
echo    - You should see the uploaded file! [OK]
echo.

pause
endlocal
