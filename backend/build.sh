#!/usr/bin/env bash
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate
# Automatically seed demo users, mechanics, and 500 demo records if DB is empty
python -c "import os, django; os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings'); django.setup(); from core.models import Vehicle; from django.core.management import call_command; call_command('seed_data', bulk=500) if Vehicle.objects.count() < 10 else print('Database already seeded.')"
