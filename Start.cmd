@echo off

cd /d "%~dp0frontend"

if not exist dist\index.html (
    echo Installing frontend dependencies...
    call npm ci
    if errorlevel 1 goto fail

    echo Building React frontend...
    call npm run build
    if errorlevel 1 goto fail
)

cd /d "%~dp0backend"
if not exist .venv\Scripts\python.exe (
 py -3.12 -m venv .venv || py -3.11 -m venv .venv || goto fail
)
if not exist .venv\installed.txt (
 .venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
 echo ready>.venv\installed.txt
)
if not exist .env .venv\Scripts\python.exe -c "import secrets; print('JWT_SECRET_KEY='+secrets.token_hex(32))" > .env
echo Open http://127.0.0.1:8000 after startup completes
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
:fail
pause
