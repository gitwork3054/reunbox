#!/usr/bin/env bash
set -euo pipefail
python manage.py migrate --noinput
if [ "${CLIENT_PREVIEW:-0}" = "1" ]; then
    python manage.py seed_demo --catalog-only
fi
exec gunicorn reunbox.wsgi:application --bind "0.0.0.0:${PORT:-8000}" --workers 1 --threads 2
