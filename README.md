# Modello Italia

Sondaggi, seggi e probabilità per le prossime elezioni politiche italiane, i programmi dei partiti e tutte le mappe del voto dal 1948.

- `index.html`: la previsione, con le alleanze, la legge elettorale e la data da cambiare; l'andamento, gli ultimi sondaggi, le date da ricordare, «Metti alla prova la previsione»; la prova sulle elezioni passate; «Come sarebbe andata».
- `programmi.html`: le posizioni di undici partiti su 27 temi, con la frase originale e la fonte.
- `test.html`: «Con chi sei più d'accordo?», le stesse domande con le risposte di chi legge: 21 e poi, per chi vuole approfondire, altre 6. Non salva e non invia nulla.
- `risultati.html`: politiche 1948-2022, Camera e Senato, per Comune, provincia, regione e circoscrizione.
- `quiz.html`: «Quanto ne sai di politica italiana?», dieci domande diverse a ogni partita, ognuna con la sua fonte.

Per vederlo sul proprio computer: `python -m http.server 8031` in questa cartella, poi `http://localhost:8031`.

Online: https://angrisanidj.github.io/modello-italia/. Si aggiorna da solo più volte al giorno; a mano, `python scripts/tutto.py`. Come è fatto e che cosa non toccare: `CLAUDE.md`.

## Fonti e licenze

- Sondaggi: [doppiacifra](https://www.doppiacifra.it), Lorenzo Ruffino, **CC BY-NC 4.0**: citare la fonte, uso non commerciale. Vale anche per le medie e le previsioni ricavate da questi dati.
- Risultati elettorali: [Eligendo Archivio](https://elezionistorico.interno.gov.it), Ministero dell'Interno.
- Confini ed elenchi dei Comuni: Istat, CC BY 4.0.
