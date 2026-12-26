"""手元で見る: python tools/serve.py を実行して http://localhost:8080 を開く"""
import http.server, re, sys
sys.stdout.reconfigure(encoding='utf-8')
import build


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a):
        super().__init__(*a, directory=str(build.ROOT))

    def do_GET(self):
        if self.path.split('?')[0] == '/cards.json':
            build.build()  # カードを直したら、ページを開き直すだけで反映される
        part, path = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', '')), self.translate_path(self.path)
        if part and path.endswith('.mp4'):
            return self.send_part(path, int(part[1]), part[2])
        super().do_GET()

    def send_part(self, path, start, end):  # 動画の途中から見られるようにする
        try:
            data = open(path, 'rb').read()
        except OSError:
            return self.send_error(404)
        if start >= len(data):
            return self.send_error(416)
        body = data[start:int(end) + 1 if end else None]
        self.send_response(206)
        self.send_header('Content-Type', 'video/mp4')
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {start}-{start + len(body) - 1}/{len(data)}')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except ConnectionError:
            pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        if '/play/' in self.path:
            self.send_header('Access-Control-Allow-Origin', '*')  # 箱の中で動く作品が、自分のファイルを読めるようにする。GitHub Pages と同じ
        super().end_headers()

    def log_message(self, *a):
        pass


Handler.extensions_map.update({'.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.wasm': 'application/wasm'})
print('http://localhost:8080 を開いてください。やめるときは Ctrl+C', flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1', 8080), Handler).serve_forever()
