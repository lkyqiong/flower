@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "%~dp0runtime\node.exe" (
  "%~dp0runtime\node.exe" "%~dp0server.cjs" --open
) else (
  where node >nul 2>nul
  if errorlevel 1 (
    echo 请下载 Windows 免安装包，或安装 Node.js 24 LTS 后重试。
    echo https://nodejs.org/
    pause
    exit /b 1
  )
  node "%~dp0server.cjs" --open
)
if errorlevel 1 pause
