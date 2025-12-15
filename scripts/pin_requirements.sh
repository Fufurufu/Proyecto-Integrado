#!/usr/bin/env bash
# Script para fijar versiones exactas de las dependencias Python
# Requiere que hayas activado el entorno virtual o que exista `.venv` en la raíz.

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -f "requirements.txt" ]; then
  cp requirements.txt requirements.txt.bak
  echo "Backup creado: requirements.txt.bak"
fi

# Activar entorno virtual si existe
if [ -f ".venv/bin/activate" ]; then
  # shellcheck source=/dev/null
  source .venv/bin/activate
  echo "Entorno virtual .venv activado"
fi

python -m pip install --upgrade pip
pip freeze > requirements.txt
echo "Archivo requirements.txt actualizado con versiones exactas."
