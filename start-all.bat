@echo off
REM ClaimDesk - start all three servers (each in its own window)
start "ClaimDesk Backend (8000)" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --port 8000"
start "ClaimDesk Customer (3000)" cmd /k "cd /d %~dp0customer && python -m http.server 3000"
start "ClaimDesk Ops (3001)" cmd /k "cd /d %~dp0ops && python -m http.server 3001"
echo All three servers starting:
echo   Customer app : http://localhost:3000
echo   Ops app      : http://localhost:3001
echo   Backend API  : http://localhost:8000
