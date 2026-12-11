# RIEPILOGO — Casa Diforti v12.0.0
**by Diforti Giuseppe** · Orzinuovi (BS) · 379 1990551 · diforti@hotmail.it

---

## Cosa è stato realizzato

| Richiesta | Stato | Dove |
|---|---|---|
| App professionale, grafica digitale di alto livello | ✅ | `app/` — design system completo, 3 temi, 4 accenti |
| Visualizzazione ad alto livello | ✅ | dashboard con KPI, clima, sicurezza, energia, stanze |
| Interfaccia e dashboard | ✅ | PWA responsive; la resa dipende da browser e dispositivo |
| Assistente vocale | ⚠️ | Wake word e anti-ripetizione best effort; necessita permessi e pagina attiva |
| Tuya OpenAPI | ✅ | Integrazione server HMAC; richiede account/progetto Tuya valido |
| Shelly | ✅ | Endpoint LAN per famiglie supportate; verifica modello/firmware prima dell’uso |
| Modulo device | ✅ | Anagrafica ampia; comando reale disponibile solo tramite adapter operativo |
| Termostato grafico | ✅ | Quadrante SVG e controlli UI; supporto fisico dipende dall’integrazione |
| Altri ecosistemi e catalogo marche | ⚠️ | 214 produttori catalogati, non tutti controllabili: adapter non universali |
| Scene | ✅ | Vista dedicata, CRUD ed esecuzione sequenziale; testata in jsdom |
| Telecamere | ⚠️ | Anagrafica e URL; RTSP/ONVIF non equivalgono a playback universale |
| Centrali di allarme | ⚠️ | Inserimento manuale solo anagrafico; nessun controllo hardware/certificazione |
| Codice locale | ⚠️ | PIN iniziale 000000; cambiarlo. Non sostituisce autenticazione del server |
| Reset impostazioni | ✅ | Ripristina 000000 e chiede di impostare un nuovo codice |
| Migrazioni e backup | ✅ | Migrazioni additive e backup JSON; conserva i dati nei test |
| Screensaver | ✅ | Mostra ora, data, nome e stato |
| Test automatici | ✅ | 86 test UI + 33 test server superati; non certificano hardware/integrazioni live |
| ZIP | ✅ | Archivi generati in `downloads/`; GitHub richiede pubblicazione per link remoti |
| Manuali | ✅ | Guide e tutorial testuali in `docs/` |
| Docker/Dockge | ✅ | Dockerfile, compose e auth Basic configurabile; Docker daemon non disponibile nel test |
| Registro | ✅ | Cronologia locale, filtro, export CSV |
| Visual Studio Code | ✅ | Configurazione workspace e tutorial Mac |
| Video tutorial | ⚠️ | È inclusa una sceneggiatura, non un video registrato |
| Visual Studio / VB.NET | ⚠️ | Progetto sorgente incluso; build Windows non verificata qui |
| iOS / Android / desktop | ⚠️ | PWA installabile nei browser compatibili, non app nativa firmata |

---

## Numeri

| Voce | Valore |
|---|---|
| Righe di codice scritte | ~9.000 |
| File del progetto | 63 |
| Viste | 15 |
| Categorie dispositivo | 25 |
| Marchi censiti | 214 |
| Stili grafici scheda | 8 |
| Endpoint del server | 12 |
| Test superati | 86 app + 33 server |
| Pacchetto completo | 200 KB (ZIP) |

---

## Come provarlo subito

```bash
# 1. avvia
npm start          # oppure: docker compose up -d --build

# 2. apri
http://localhost:8080

# 3. primo avvio
codice 000000 → imposta il tuo codice

# 4. prova la voce
"Casa Diforti, accendi la luce"
"Casa Diforti, imposta il termostato a 21 gradi"
"Casa Diforti, disinserisci l'allarme 000000"
```

---

## Download

| Pacchetto | Link |
|---|---|
| Completo | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-smart-home.zip` |
| Docker/Dockge | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-docker-dockge.zip` |
| Manuali | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-manuali.zip` |
| ZIP repository | `https://codeload.github.com/diforti1967-tech/diforti-smart-home/zip/refs/heads/main` |

I file sono anche nella cartella `downloads/` del progetto e vengono serviti dal server
locale all'indirizzo `http://localhost:8080/downloads/...`.

---

## Documentazione

| Documento | Contenuto |
|---|---|
| `README.md` | panoramica e avvio rapido |
| `docs/MANUALE-UTENTE.md` | tutte le funzioni, comandi vocali, PIN, allarme |
| `docs/MANUALE-INSTALLAZIONE.md` | Mac, Windows, iPhone, Android, NAS, Raspberry, VPS |
| `docs/GUIDA-DOCKER-DOCKGE.md` | lezione Docker completa + Dockge passo passo |
| `docs/TUTORIAL-VISUAL-STUDIO-CODE.md` | VS Code da zero, su Mac |
| `docs/COMPATIBILITA-MARCHE.md` | 214 marchi, protocolli, URL telecamere |
| `docs/VIDEO-TUTORIAL.md` | sceneggiatura del video (12 capitoli) |
| `docs/DOWNLOAD-E-INSTALLAZIONE.md` | 5 canali di download e installazione per dispositivo |
| `windows-vbnet/README.md` | progetto Visual Studio VB.NET |

---

## Note tecniche importanti

1. **Tuya reale** richiede il server Docker attivo (firma lato server, evita il CORS).
   Senza server la firma viene comunque calcolata e verificata nel browser.
2. **Shelly** funziona in LAN con IP diretto oppure con discovery dal server.
3. **Microfono**: i browser richiedono HTTPS o `localhost`; su iPhone serve un primo tocco.
4. **PIN**: mai salvato in chiaro; dopo il reset torna sempre `000000`.
5. **Dati**: salvati localmente e, con Docker, anche in `/data` sul volume.
6. **Nessuna centrale di allarme di esempio**: solo quella inserita dall'utente.
