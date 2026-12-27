from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import os

class Lab(SimpleHTTPRequestHandler):
    def send_head(self):
        root = Path(self.directory).resolve()
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(root) or any(part.startswith('.') for part in path.relative_to(root).parts):
            return self.send_error(404)
        return super().send_head()

    def list_directory(self, path):
        return self.send_error(404)

if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', int(os.environ.get('PORT','3000'))),
        partial(Lab, directory=str(Path(__file__).parent))).serve_forever()
