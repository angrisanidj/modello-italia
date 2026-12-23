#!/usr/bin/env python3
"""L'aggiornamento di ogni giorno: sondaggi, medie, previsione, dati della pagina. Si ferma al primo passo che non riesce, senza toccare il resto.
«tutto.py media» parte dalla media: i sondaggi li ha gia' scaricati il flusso di GitHub."""
import subprocess,sys
from pathlib import Path
S=Path(__file__).resolve().parent
PASSI=['aggiorna.py','media.py','simula.py','pubblica.py','versioni.py']
for n in PASSI[PASSI.index(sys.argv[1]+'.py') if sys.argv[1:] else 0:]:
    print('==',n,flush=True)
    if subprocess.run([sys.executable,str(S/n)]).returncode:sys.exit(f'{n} non riuscito: mi fermo qui')
