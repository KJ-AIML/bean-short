@echo off
setlocal DisableDelayedExpansion
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js or add node.exe to PATH to start Bean Short.
  pause
  exit /b 1
)
node.exe "%~dp0scripts\launch.cjs" "%~1" "%~2"
set "beanExit=%errorlevel%"
if not "%beanExit%"=="0" if "%~1"=="" pause
exit /b %beanExit%
