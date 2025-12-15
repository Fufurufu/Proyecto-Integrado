@echo off
:: Script para fijar versiones exactas de dependencias en Windows
:: Ejecutar desde la raíz del proyecto. Si existe .venv, activarlo primero.

setlocal enabledelayedexpansion

if exist requirements.txt (
  copy /Y requirements.txt requirements.txt.bak >nul
  echo Backup creado: requirements.txt.bak
)

if exist .venv\Scripts\activate (
  call .venv\Scripts\activate
  echo Entorno virtual .venv activado
)

python -m pip install --upgrade pip
pip freeze > requirements.txt

echo requirements.txt actualizado con versiones exactas.

endlocal