import http.server,os,base64,re
D=os.path.dirname(os.path.abspath(__file__));os.chdir(D)
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
    def do_POST(s):
        n=re.sub(r'[^a-z0-9-]','',s.path); b=s.rfile.read(int(s.headers['Content-Length'])).split(b',',1)[1]
        open(os.path.join('out',n+'.png'),'wb').write(base64.b64decode(b)); s.send_response(200);s.end_headers();s.wfile.write(b'ok')
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',5602),H).serve_forever()
