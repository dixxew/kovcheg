"""Локальный запуск собранной браузерной игры «Ковчег»."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description="Ковчег — игра об аркологии")
    parser.add_argument("--serve", action="store_true", help="открыть локальный сервер")
    args = parser.parse_args()
    if not args.serve:
        parser.print_help()
        return
    directory = Path(__file__).with_name("dist")
    if not (directory / "index.html").is_file():
        parser.error("Сначала выполните npm ci и npm run build")
    handler = partial(SimpleHTTPRequestHandler, directory=directory)
    with ThreadingHTTPServer(("127.0.0.1", 4173), handler) as server:
        print("Ковчег — http://127.0.0.1:4173")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
