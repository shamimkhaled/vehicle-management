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

            if not needs_migrate:
                # Existing DBs (admin present) must still pick up new
                # migrations on deploy, e.g. the pg_trgm search indexes.
                try:
                    from django.db import connection
                    from django.db.migrations.loader import MigrationLoader
                    from django.db.migrations.recorder import MigrationRecorder

                    recorder = MigrationRecorder(connection)
                    applied = recorder.applied_migrations() if recorder.has_table() else set()
                    disk = MigrationLoader(connection).disk_migrations
                    if any(key not in applied for key in disk):
                        needs_migrate = True
                except Exception:
                    needs_migrate = True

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

    # Next.js/Vercel strips the trailing slash (308 /api/auth/login/ ->
    # /api/auth/login); Django routes are registered with a slash, so
    # restore it here (NormalizeTrailingSlashMiddleware does the same
    # for non-Vercel deployments).
    path_info = environ.get("PATH_INFO", "")
    if (
        path_info.startswith(("/api/", "/admin/"))
        and not path_info.endswith("/")
        and "." not in path_info.rsplit("/", 1)[-1]
    ):
        environ["PATH_INFO"] = path_info + "/"

    _ensure_database_initialized()
    return _django_wsgi(environ, start_response)


app = application
