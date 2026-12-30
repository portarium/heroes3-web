"""Serve a local VCMI web build with cross-origin isolation for pthreads."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "out/dist/web"
    if not (root / "index.html").is_file():
        raise SystemExit(f"Missing web build in {root}")

    with ThreadingHTTPServer(("127.0.0.1", 8080), partial(Handler, directory=root)) as server:
        print("http://127.0.0.1:8080/", flush=True)
        server.serve_forever()
