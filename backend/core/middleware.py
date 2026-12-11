class NormalizeTrailingSlashMiddleware:
    """
    Accept API URLs with or without a trailing slash.

    On Vercel, Next.js (trailingSlash: false, the default) answers
    ``/api/auth/login/`` with a 308 redirect to ``/api/auth/login``.
    Django only registers the slashed routes, so without this the
    request 404s and CommonMiddleware/APPEND_SLASH either redirects
    (losing the POST body) or, in DEBUG, raises RuntimeError -> 500.
    GET requests additionally loop forever (308 strip <-> 301 append).

    Rewriting PATH_INFO here, before URL resolution, makes the
    slashed route match directly with no redirect at all.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info
        if (
            path.startswith(("/api/", "/admin/"))
            and not path.endswith("/")
            and "." not in path.rsplit("/", 1)[-1]
        ):
            request.path_info = path + "/"
            request.META["PATH_INFO"] = request.path_info
        return self.get_response(request)
