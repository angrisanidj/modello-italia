#!/usr/bin/env python3
"""Dice al flusso di GitHub, dopo aggiorna.py, che cosa c'e' da fare: stampa serve=si|no e ferma=si|no.

serve   si se la previsione non e' di oggi o se ci sono sondaggi nuovi. Non guarda se un altro giro e' riuscito, ma lo stato vero
        della pagina: cosi' ogni giro fa da riserva a quelli saltati, in ritardo o interrotti.
ferma   si se da piu' di 30 ore non si riesce a leggere doppiacifra: solo allora parte l'avviso, non per un intoppo di un'ora.
L'ora locale deve essere quella italiana: il flusso imposta TZ=Europe/Rome."""
import datetime as dt,json,subprocess
from pathlib import Path
Q=Path(__file__).resolve().parent.parent;D=Q/'dati'
def serve(oggi,nuovi):
    try:return nuovi or json.loads((D/'pubblico.json').read_text(encoding='utf-8'))['oggi']!=str(oggi)
    except(OSError,ValueError,KeyError):return True                             # file mancante o rovinato: meglio un giro in piu'
def ferma(adesso):
    try:return adesso-dt.datetime.fromisoformat(json.loads((D/'fonte.json').read_text(encoding='utf-8'))['letta'])>dt.timedelta(hours=30)
    except(OSError,ValueError,KeyError):return True
if __name__=='__main__':
    nuovi=subprocess.run(['git','diff','--quiet','--','dati/sondaggi.csv'],cwd=Q).returncode!=0;d=lambda x:'si' if x else 'no'
    print('serve='+d(serve(dt.date.today(),nuovi)));print('ferma='+d(ferma(dt.datetime.now(dt.timezone.utc))))
