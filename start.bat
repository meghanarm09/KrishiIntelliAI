@echo off
setlocal
cd /d "%~dp0"
echo =====================================================
echo  KRISHI INTELLI AI - DEVELOPMENT STARTER
echo =====================================================
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js LTS, then run this file again.
  pause
  exit /b 1
)
if not exist "backend\node_modules" (
  echo Installing backend packages...
  call npm --prefix backend install
  if errorlevel 1 goto failed
)
if not exist "frontend\node_modules" (
  echo Installing frontend packages...
  call npm --prefix frontend install
  if errorlevel 1 goto failed
)
echo.
echo Starting backend and frontend in separate windows...
start "Krishi Intelli AI - Backend" cmd /k "cd /d ""%~dp0backend"" && npm run dev"
start "Krishi Intelli AI - Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
echo.
echo Frontend: http://localhost:5173
echo Backend health: http://localhost:5000/api/health
echo.
echo IMPORTANT: Registration/login need a valid MongoDB Atlas URI in backend\.env.
echo Open backend\.env and set MONGODB_URI before registering.
exit /b 0
:failed
echo Package installation failed. Check your internet connection and try again.
pause
exit /b 1
