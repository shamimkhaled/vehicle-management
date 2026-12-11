"""
Vercel Single-Project Python Serverless Entrypoint for Django DRF Backend.
Routes all /api/* and /admin/* requests on the unified Vercel deployment directly into Django WSGI,
and automatically migrates + seeds demo accounts & workshop data if the database is uninitialized.
"""
import os
import sys
import threading
from pathlib import Path

# 1. Add /backend directory to Python path so `config` and `core` modules resolve cleanly
ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core.wsgi import get_wsgi_application

_django_wsgi = get_wsgi_application()
_bootstrap_lock = threading.Lock()
_bootstrapped = False


def _ensure_database_initialized() -> None:
    """
    Automatically runs `migrate` and `seed_data` once if the database tables
    (`auth_user` / demo accounts) do not exist yet on Vercel.
    """
    global _bootstrapped
    if _bootstrapped:
        return

    with _bootstrap_lock:
        if _bootstrapped:
            return
        try:
            from django.contrib.auth.models import User
            from django.core.management import call_command
            from django.db.utils import OperationalError, ProgrammingError

            needs_migrate = False
            needs_seed = False
            try:
                if not User.objects.filter(username="admin").exists():
                    needs_seed = True
            except (OperationalError, ProgrammingError):
                needs_migrate = True
                needs_seed = True

            if needs_migrate:
                call_command("migrate", interactive=False, verbosity=0)

            if needs_seed:
                call_command("seed_data", bulk=250, verbosity=0)

            _bootstrapped = True
        except Exception as exc:
            # Log to Vercel function logs without crashing module import
            print(f"[GarageHub Bootstrap Warning] {exc}", file=sys.stderr)


def application(environ, start_response):
    # Ensure Vercel rewrite path preserves leading `/api/...` if stripped
    path_info = environ.get("PATH_INFO", "")
    if path_info and not path_info.startswith(("/api/", "/admin/", "/static/")):
        if path_info.startswith("/index.py"):
            raw_uri = environ.get("RAW_URI") or environ.get("REQUEST_URI") or ""
            if raw_uri:
                environ["PATH_INFO"] = raw_uri.split("?", 1)[0]
        else:
            environ["PATH_INFO"] = f"/api/{path_info.lstrip('/')}"

    _ensure_database_initialized()
    return _django_wsgi(environ, start_response)


app = application
