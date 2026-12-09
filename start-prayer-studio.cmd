@echo off
setlocal DisableDelayedExpansion
chcp 65001 >nul
pushd "%~dp0" || exit /b 1
"runtime\python\python.exe" -X utf8 -B "local-launch.py"
if errorlevel 1 pause
popd
