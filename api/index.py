"""
Vercel Single-Project Python Serverless Entrypoint for Django DRF Backend.
Routes all /api/* and /admin/* requests on the unified Vercel deployment directly into Django WSGI.
"""
import os
import sys
from pathlib import Path

# Add /backend directory to Python path so `config` and `core` modules resolve cleanly
ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core.wsgi import get_wsgi_application

application = get_wsgi_application()
app = application
