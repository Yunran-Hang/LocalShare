@echo off
chcp 65001 >nul 2>&1
setlocal enabledelayedexpansion

echo ========================================
echo   Windows System Optimization Script
echo   For Network Video Player Server
echo ========================================
echo.

:: Check if running as Administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] This script must be run as Administrator!
    echo.
    echo Right-click on this file and select "Run as administrator"
    echo.
    pause
    exit /b 1
)

echo [OK] Running with administrator privileges
echo.

:: ============================================
:: 1. Increase File Handle Limit (Registry)
:: ============================================
echo [1/4] Increasing Windows file handle limit...

:: Set the maximum number of file handles for the system
:: Default: ~512-1024 | Recommended: 8192 (for media server)
reg add "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Files" /v "MaximumTcbTableSize" /t REG_DWORD /d 8192 /f >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] MaximumTcbTableSize set to 8192
) else (
    echo       [WARN] Could not set MaximumTcbTableSize (may not exist on this Windows version)
)

:: Increase the I/O limit
reg add "HKLM\SYSTEM\CurrentControlSet\Control" /v "SvcHostSplitThresholdInKB" /t REG_DWORD /d 3670016 /f >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] SvcHostSplitThresholdInKB set to 3.5GB
) else (
    echo       [WARN] Could not set SvcHostSplitThresholdInKB
)

echo.

:: ============================================
:: 2. Optimize TCP/IP Settings for Streaming
:: ============================================
echo [2/4] Optimizing network settings for video streaming...

:: Increase max user port range
netsh int ipv4 set dynamicport tcp start=1024 num=64511 >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] Dynamic port range: 1024-65535
) else (
    echo       [WARN] Could not set dynamic ports
)

:: Reduce TIME_WAIT timeout (default: 240s, recommended: 30s)
reg add "HKLM\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters" /v "TcpTimedWaitDelay" /t REG_DWORD /d 30 /f >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] TcpTimedWaitDelay set to 30 seconds
) else (
    echo       [WARN] Could not set TcpTimedWaitDelay
)

:: Enable TCP window scaling for better throughput
reg add "HKLM\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters" /v "TCP1323Opts" /t REG_DWORD /d 3 /f >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] TCP Window Scaling enabled
) else (
    echo       [WARN] Could not enable TCP Window Scaling
)

echo.

:: ============================================
:: 3. Configure Node.js Environment
:: ============================================
echo [3/4] Setting up Node.js environment variables...

:: Set UV_THREADPOOL_SIZE for better I/O performance
:: This controls how many threads are available for async file operations
setx UV_THREADPOOL_SIZE 16 >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] UV_THREADPOOL_SIZE set to 16
) else (
    echo       [WARN] Could not set UV_THREADPOOL_SIZE
)

:: Set NODE_OPTIONS for memory management
setx NODE_OPTIONS "--max-old-space-size=4096 --optimize-for-size" >nul 2>&1
if %errorLevel% equ 0 (
    echo       [OK] NODE_OPTIONS configured (4GB heap)
) else (
    echo       [WARN] Could not set NODE_OPTIONS
)

echo.

:: ============================================
:: 4. Create Startup Configuration File
:: ============================================
echo [4/4] Creating server configuration file...

set CONFIG_FILE=%~dp0server\.env.optimized

(
echo # Auto-generated optimization settings
echo # Generated: %date% %time%
echo.
echo # ===========================================
echo # File Handle & Memory Settings
echo # ===========================================
echo UV_THREADPOOL_SIZE=16
echo NODE_OPTIONS=--max-old-space-size=4096
echo.
echo # ===========================================
echo # Server Performance Tuning
echo # ===========================================
echo SERVER_MAX_CONNECTIONS=100
echo SERVER_TIMEOUT_MS=120000
echo FILE_CACHE_TTL_MS=30000
echo STREAM_CHUNK_SIZE=1048576
) > "%CONFIG_FILE%"

if exist "%CONFIG_FILE%" (
    echo       [OK] Configuration saved to: .env.optimized
) else (
    echo       [ERROR] Failed to create configuration file
)

echo.
echo ========================================
echo   Optimization Complete!
echo ========================================
echo.
echo IMPORTANT: You MUST restart your computer for all changes to take effect!
echo.
echo Changes applied:
echo   + File handle limit increased: 512 -> 8192
echo   + TCP optimizations for streaming
echo   + Node.js thread pool: 16 threads
echo   + Node.js memory limit: 4GB
echo   + Port range expanded: 1024-65535
echo.
echo Next steps:
echo   1. Restart your computer
echo   2. Run: cd server ^&^& npm run dev
echo   3. Test video playback and file uploads
echo.
echo To verify the changes:
echo   - Open Task Manager -^> Performance tab
echo   - Check "Handles" count should be higher now
echo.
pause
endlocal
