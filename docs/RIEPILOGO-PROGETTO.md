# RIEPILOGO — Casa Diforti v12.0.0
**by Diforti Giuseppe** · Orzinuovi (BS) · 379 1990551 · diforti@hotmail.it

---

## Cosa è stato realizzato

| Richiesta | Stato | Dove |
|---|---|---|
| App professionale, grafica digitale di alto livello | ✅ | `app/` — design system completo, 3 temi, 4 accenti |
| Visualizzazione ad alto livello | ✅ | dashboard con KPI, clima, sicurezza, energia, stanze |
| Assistente vocale originale, sempre attivo, super sensibile | ✅ | `voice.js` — wake word, guadagno 1,9×, calibrazione |
| L'assistente **non risponde in continuazione** | ✅ | anti-eco, anti-ripetizione 6 s, una risposta per comando |
| Gestione Tuya con impostazione e configurazione | ✅ | `integrations.js` + `server/index.js` (HMAC-SHA256) |
| Gestione Shelly | ✅ | Gen1 HTTP, Gen2/Gen3 RPC, discovery LAN |
| Modulo credenziali con controllo totale dei dispositivi | ✅ | Integrazioni + modulo dispositivo a 4 schede |
| Controllo approfondito e configurazione senza limiti | ✅ | 25 categorie, tutti i campi tecnici, verifica, firmware |
| Termostato grafico professionale | ✅ | quadrante SVG, 51 tacche, programmazione settimanale |
| Compatibile con i migliori sistemi smart home | ✅ | 214 marchi, Matter, KNX, Modbus, MQTT, HA, Alexa, Google, HomeKit |
| Come configurare e aggiornare ogni dispositivo | ✅ | `docs/COMPATIBILITA-MARCHE.md` + vista Manutenzione |
| Modulo per modificare la grafica delle schede | ✅ | 8 stili per dispositivo + anteprima live |
| Moduli per inserire ogni tipo di dispositivo | ✅ | telecamere, sensori, centrale allarme, serrature, meter… |
| **Le centrali di allarme le inserisce l'utente** | ✅ | nessuna centrale predefinita, modulo `panelEditor` |
| Tutte le marche mondiali | ✅ | `brands.js` — 214 produttori in 15 categorie |
| Assistente attivato parlando “Casa Diforti” | ✅ | wake word con varianti |
| Disinserimento allarme con codice 000000 | ✅ | vocale + tastierino, codice separato |
| Nuovo codice nelle impostazioni | ✅ | Impostazioni → Sicurezza |
| Dopo un reset il codice resta **000000** e viene chiesto il nuovo | ✅ | `resetSettingsKeepData()` + `pinSetupModal()` |
| Aggiornamenti senza perdere dati | ✅ | migrazioni additive + backup JSON |
| Spegnimento schermata con ora, data e nome | ✅ | screensaver |
| Test prima della consegna | ✅ | 82 test app + 31 test server, tutti superati |
| ZIP scaricabile per smartphone/tablet/PC/Mac/iOS | ✅ | `downloads/` + link raw GitHub |
| Manuale passo passo | ✅ | 6 documenti in `docs/` |
| Docker + volume + immagine + Dockge | ✅ | `Dockerfile`, compose, stack Dockge + lezione |
| Cronologia con modifiche ed eliminazioni | ✅ | vista Registro, filtro, CSV, eliminazione |
| Visual Studio Code, tutorial per Mac | ✅ | `.vscode/` + `TUTORIAL-VISUAL-STUDIO-CODE.md` |
| Video tutorial | ✅ | `VIDEO-TUTORIAL.md` (sceneggiatura completa) |
| Progetto Visual Studio / VB.NET | ✅ | `windows-vbnet/` soluzione pronta |
| Compatibilità iPhone ultima generazione | ✅ | PWA installabile, `manifest` + `sw.js` |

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
| Test superati | 82 app + 31 server |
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
