# tiny static server for local preview: python3 serve.py [port]
import http.server, functools, os, sys
class S(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    def handle_error(self, *a): # a browser that stops loading half way is no fault
        if not isinstance(sys.exc_info()[1], ConnectionError): super().handle_error(*a)
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
S(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 4190), functools.partial(H, directory=os.path.dirname(os.path.abspath(__file__)))).serve_forever()
