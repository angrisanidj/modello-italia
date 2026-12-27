#!/usr/bin/env python3
"""Immagini che i social mostrano accanto al link: immagini/anteprima.png, anteprima-programmi.png, anteprima-test.png, anteprima-risultati.png e anteprima-quiz.png (modello e testi in anteprime.html).
Si lancia a mano, solo se cambiano i testi, i colori o le mappe; poi versioni.py. Con uno o piu' nomi rifa' solo quelle: anteprime.py quiz. Serve Chrome o Edge, senza finestra e con un profilo vuoto."""
import functools,http.server,shutil,struct,subprocess,sys,tempfile,threading,time
from pathlib import Path
RAD=Path(__file__).resolve().parent.parent;IMG=RAD/'immagini'
BROWSER=[shutil.which('google-chrome'),shutil.which('chromium'),r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
class Muto(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
class Server(http.server.ThreadingHTTPServer):
    def handle_error(self,*a):pass                                              # il browser chiude le connessioni appena ha la foto
def main():
    b=next((x for x in BROWSER if x and Path(x).exists()),None)
    if not b:sys.exit('serve Chrome o Edge')
    s=Server(('127.0.0.1',0),functools.partial(Muto,directory=str(RAD)));threading.Thread(target=s.serve_forever,daemon=True).start()
    base=[b,'--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=1','--window-size=1200,630','--virtual-time-budget=30000']
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        for p,n in(('previsione','anteprima.png'),('programmi','anteprima-programmi.png'),('test','anteprima-test.png'),('risultati','anteprima-risultati.png'),('quiz','anteprima-quiz.png')):
            if sys.argv[1:] and p not in sys.argv[1:]:continue
            u=f'http://127.0.0.1:{s.server_port}/scripts/anteprime.html?p={p}';f=Path(d)/n
            subprocess.run(base+[f'--user-data-dir={d}/{p}',f'--screenshot={f}',u],check=True,capture_output=True,timeout=100)
            for _ in range(40):                                                 # su Windows il browser puo' tornare prima di aver scritto il file
                if f.exists() and f.stat().st_size:break
                time.sleep(.5)
            time.sleep(1);x=f.read_bytes()
            if x[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',x[16:24])!=(1200,630) or len(x)<40000:raise RuntimeError(f'{p}: immagine non valida ({len(x)} byte)')
            if len(x)>300*1024:raise RuntimeError(f'{p}: {len(x)//1024} KB, troppi: sopra i 300 WhatsApp puo\' non mostrarla')
            print(n,len(x)//1024,'KB',flush=True)
        IMG.mkdir(exist_ok=True)
        for f in Path(d).glob('*.png'):shutil.copyfile(f,IMG/f.name)
if __name__=='__main__':main()
