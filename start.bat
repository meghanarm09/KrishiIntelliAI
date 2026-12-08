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
echo Checking backend...
curl.exe --fail --silent --output NUL http://localhost:5000/api/health >nul 2>nul
if errorlevel 1 (
  start "Krishi Intelli AI - Backend" cmd /k "cd /d ""%~dp0backend"" && npm run dev"
) else (
  echo Backend is already running.
)
echo Checking frontend...
set "FRONTEND_URL=http://localhost:5175/"
curl.exe --fail --silent --output NUL "%FRONTEND_URL%" >nul 2>nul
if errorlevel 1 (
  start "Krishi Intelli AI - Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
) else (
  echo Frontend is already running.
)
echo.
echo Waiting for the frontend to start...
for /L %%i in (1,1,60) do (
  curl.exe --fail --silent --output NUL "%FRONTEND_URL%" >nul 2>nul
  if not errorlevel 1 (
    start "" "%FRONTEND_URL%"
    echo Opened %FRONTEND_URL% in your default browser.
    echo Backend health: http://localhost:5000/api/health
    exit /b 0
  )
  timeout /t 1 /nobreak >nul
)
echo The frontend did not respond at %FRONTEND_URL%.
echo Check the frontend window for startup errors.
echo Backend health: http://localhost:5000/api/health
echo.
echo IMPORTANT: Registration/login need a valid MongoDB Atlas URI in backend\.env.
echo Open backend\.env and set MONGODB_URI before registering.
pause
exit /b 1
:failed
echo Package installation failed. Check your internet connection and try again.
pause
exit /b 1
