#!/usr/bin/env python3
"""Elenchi ISTAT dei Comuni esistenti il giorno di ogni elezione politica dal 1948 (SITUAS), uno alla volta, in cache/istat/. Si lancia a mano."""
import json,sys,time,urllib.request
from pathlib import Path
Q=Path(__file__).resolve().parent.parent;C=Q/'cache'/'istat'
DATE='1948-04-18 1953-06-07 1958-05-25 1963-04-28 1968-05-19 1972-05-07 1976-06-20 1979-06-03 1983-06-26 1987-06-14 1992-04-05 1994-03-27 1996-04-21 2001-05-13 2006-04-09 2008-04-13 2013-02-24 2018-03-04 2022-09-25 2022-01-01'.split()
if __name__=='__main__':
    C.mkdir(parents=True,exist_ok=True)
    for d in DATE:
        f=C/f'comuni-{d}.json'
        if f.exists():continue
        a,m,g=d.split('-');t=urllib.request.urlopen(f'https://situas-servizi.istat.it/publish/reportspooljson?pfun=61&pdata={g}/{m}/{a}',timeout=60).read();R=json.loads(t)['resultset']
        if len(R)<7000:raise SystemExit(f'{d}: solo {len(R)} Comuni, mi fermo')
        f.write_text(json.dumps([[r['PRO_COM_T'],r['COMUNE_IT'] or r['COMUNE'],r['DEN_UTS'],r['DEN_REG'],r['COD_CATASTO'],r['COMUNE']] for r in R],ensure_ascii=False),encoding='utf-8');print(d,len(R),flush=True);time.sleep(1)
