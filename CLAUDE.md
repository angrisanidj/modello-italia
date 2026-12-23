# Modello Italia: regole per chi ci lavora

Testi, commenti e nomi in italiano. Stile e struttura vengono da `modello-francia`, che non va mai modificato da qui.

## Come gira
- A mano: `python scripts/tutto.py` = `aggiorna` (sondaggi da doppiacifra) → `media` → `simula` → `pubblica` → `versioni`.
- Su GitHub (`.github/workflows/aggiorna.yml`): un giro ogni tre ore, che lavora solo se la previsione non è di oggi o se ci sono sondaggi nuovi (`scripts/serve.py`). I giri a orario di GitHub partono anche con molte ore di ritardo: così ognuno fa da riserva agli altri. Se doppiacifra non risponde la pagina usa gli ultimi sondaggi buoni; dopo 30 ore si apre un avviso `sondaggi`, che si chiude da solo.
- Posizioni dei partiti (`posizioni.yml`, `scripts/posizioni.py`): il lunedì, con riserva il martedì, Claude cerca nuove dichiarazioni e le novità su legge, data, alleanze e programmi. Propone soltanto, in un avviso `posizioni`: Daniele risponde «ok», «ok 1 3» o «no». Le novità non cambiano mai la pagina da sole. Serve il segreto `CLAUDE_CODE_OAUTH_TOKEN`, che inserisce Daniele; senza, la ricerca non parte.
- Immagini per i social: `python scripts/anteprime.py`, a mano, solo se cambiano testi, colori o mappe. Niente numeri: i social le conservano per giorni.
- Dopo ogni modifica a js, css o html: `python scripts/versioni.py`.
- A mano, solo se cambiano dati o metodo: `taratura.py` (errori dei sondaggi dal 2001 e memoria degli errori), `confronto.py --regole` (le regole provate, tabella in pagina; senza opzioni confronta tutte le stime), `simula.py --andamento 2026-07-01` (ricostruisce l'andamento: serve se cambiano alleanze di base, legge, date o metodo), `regioni.py`, `risultati.py` e `ricostruisci.py` (politiche 2006-2022 con la legge di oggi), `posizioni.py verifica` (ricontrolla le citazioni; `--rete` riscarica le pagine), `comuni_istat.py`, `confini.py`, `storia.py` (accetta gli anni: `storia.py 1948 1953`).
- Domande, documenti e posizioni stanno tutti in `dati/posizioni.json`; le fonti scartate in `dati/posizioni_scartate.json`.
- Simboli dei partiti: `python scripts/loghi.py`, a mano. La tabella in cima dice quale file vale per quale lista e per quali anni; autori e licenze finiscono in `dati/loghi.json` e in fondo alle pagine. Prima i file liberi di Wikimedia Commons; se mancano, quelli di Wikipedia, che sono marchi non liberi: Daniele ha scelto di usarli in piccolo, solo per identificare le liste (23 dicembre 2026). Se un partito chiede di togliere il suo, si toglie. Solo simboli dell'epoca giusta: nel dubbio resta il cerchio colorato.
- `cache/` contiene i file scaricati e resta fuori dal repository.

## Che cosa cambiare quando cambia la realtà
- Legge elettorale: `dati/legge.json` (soglie, premio, tetti, seggi). Il calcolo è in `scripts/legge.py`. `senza-premio` è l'ipotesi di una bocciatura del premio da parte della Corte costituzionale.
- Data del voto: `dati/calendario.json`. `voto` è la data di partenza, oggi il 30 maggio 2027, l'altra ipotesi è la scadenza naturale. `ufficiale: true` solo dopo il decreto: da lì resta una sola data, la previsione si ferma 15 giorni prima (divieto di diffondere sondaggi) e finisce alla chiusura dei seggi (`chiusura`, ora italiana, se non è alle 23 del giorno del voto). Le regole sono in `scripts/calendario.py` e, uguali, in `faseVoto` di `comune.js`: vanno cambiate insieme. `tappe` sono le date da ricordare, ognuna con la fonte. Alleanze: `dati/scenari.json`.
- In `index.html` ci sono frasi legate all'attualità (Corte costituzionale, ipotesi sulla data): rileggerle a ogni cambiamento.

## Regole
- Il fondo delle pagine è verde molto scuro (colori in cima a `comune.css`, più `GRIGIO` e `FONDO` in `risultati.js` per le mappe): il blu è quello del modello Francia e qui non va usato.
- La prova sulle elezioni passate (`taratura.py`) controlla i voti e viene prima. «Come sarebbe andata» è solo un'illustrazione: mai presentarla come prova del modello.
- Una modifica ai calcoli deve prima superare la prova sul passato. La stima di partenza (`media.partenza`) è metà curva e metà media degli ultimi cinque sondaggi, più un quarto del movimento di 90 giorni; `media.con_memoria` aggiunge una parte degli errori passati sulla stessa lista nello stesso tipo di elezione; `media.nelle_aree` riporta poi centrodestra e centrosinistra (con il M5S) al totale di prima, perché alzare un'area non riduceva l'errore sul distacco (scelta di Daniele, 23 dicembre 2026). Le aree sono fisse e non seguono gli scenari: se cambiano gli schieramenti si aggiornano `AREA` in `simula.py` e `area` in `media.py`. Nella prova sbaglia 2,35 punti per lista contro 2,50 della media semplice: il guadagno è piccolo, scelto dopo molte prove e quasi nullo sul premio. La pagina lo dice e deve continuare a dirlo finché è vero.
- Partiti in ascesa: premiare chi cresce è stato provato e scartato (`confronto.json`), perché nel 2022 avrebbe gonfiato FdI. Il M5S è sottostimato alle politiche e sovrastimato alle europee: per questo la memoria separa i due tipi di voto.
- Ogni posizione dei partiti ha una fonte aperta, una data dal 2026 e una citazione breve di al massimo 14 parole che `posizioni.py` ritrova nella pagina. Se non c'è, il segno è il trattino, non un no.
- Ipotesi dichiarate nella pagina: eletti all'estero divisi a metà, voto regionale di Futuro Nazionale stimato dalle preferenze del 2024, elettori che non reagiscono alle alleanze.
- Mappe: i confini sono i comuni del 2022 per tutte le elezioni. I comuni nati dopo mostrano il risultato di quello d'origine e non si contano due volte nei totali.
- Dati di doppiacifra: CC BY-NC 4.0, sempre citati, niente uso commerciale senza accordo.
- Nessuna chiave o password nei file.
