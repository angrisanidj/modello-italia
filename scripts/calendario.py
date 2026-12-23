#!/usr/bin/env python3
"""Le date del voto (dati/calendario.json) e che cosa puo' fare il modello in ogni giorno.

Finche' la data non e' ufficiale si calcolano tutte le ipotesi ancora possibili; quando c'e' il decreto si scrive la data in 'voto', si mette
'ufficiale' a true e resta solo quella. Fasi:
attiva     si aggiorna tutto
silenzio   nei 15 giorni prima del voto la legge 28/2000 (art. 8) vieta di diffondere sondaggi: niente aggiornamenti, e la pagina li nasconde
votato     dalla chiusura dei seggi: la previsione non vale piu', restano la media e i sondaggi
scaduto    nessuna ipotesi e' piu' nel futuro e non c'e' una data ufficiale: bisogna correggere il file"""
import datetime as dt,json
from pathlib import Path
F=Path(__file__).resolve().parent.parent/'dati'/'calendario.json';SILENZIO=15
def leggi():return json.loads(F.read_text(encoding='utf-8'))
def date(c,oggi):
    """{ipotesi: giorni che mancano}, solo quelle ancora possibili; la prima e' quella che la pagina mostra"""
    v={'voto':c['voto']} if c['ufficiale'] else {'voto':c['voto'],**{k:x['data'] for k,x in c['ipotesi'].items()}}
    g={k:(dt.date.fromisoformat(d)-oggi).days for k,d in v.items()};return {k:x for k,x in g.items() if x>0 or c['ufficiale']}
def fase(c,adesso):
    """adesso: data e ora italiane"""
    if not c['ufficiale']:return 'attiva' if date(c,adesso.date()) else 'scaduto'
    v=dt.date.fromisoformat(c['voto']);fine=dt.datetime.fromisoformat(c.get('chiusura') or f'{v}T23:00')
    return 'votato' if adesso>=fine else 'silenzio' if (v-adesso.date()).days<=SILENZIO else 'attiva'
