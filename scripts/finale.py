#!/usr/bin/env python3
"""finale.py mostra|nascondi: accende o spegne nella pagina pubblica «Il risultato che prevediamo» (dati/finale.json). Lo decide solo Daniele, dal pulsante
«Run workflow» di aggiorna.yml. Il pannello riservato elenca le condizioni (controllo.condizioni), ma non accende nulla da solo."""
import json,sys
from pathlib import Path
F=Path(__file__).resolve().parent.parent/'dati'/'finale.json'
if __name__=='__main__':
    if sys.argv[1:] not in(['mostra'],['nascondi']):raise SystemExit('uso: finale.py mostra|nascondi')
    j=json.loads(F.read_text(encoding='utf-8'));j['mostra']=sys.argv[1]=='mostra';F.write_bytes((json.dumps(j,ensure_ascii=False,indent=1)+'\n').encode());print('previsione finale:',sys.argv[1])
