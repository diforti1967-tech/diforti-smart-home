# Casa Diforti — Diforti Smart Home
### Piattaforma professionale di domotica · Tuya · Shelly · Matter · KNX
**by Diforti Giuseppe — Orzinuovi (BS) — 379 1990551 — diforti@hotmail.it**

![versione](https://img.shields.io/badge/versione-12.0.0-2ee6d6)
![piattaforme](https://img.shields.io/badge/iOS%20·%20iPadOS%20·%20macOS%20·%20Windows%20·%20Android-compatibile-4d9dff)
![docker](https://img.shields.io/badge/Docker%20·%20Dockge-pronto-8a7bff)
![test](https://img.shields.io/badge/test-77%2F77%20superati-3ddc97)

---

## 1. Che cos'è

Casa Diforti è una piattaforma completa, **funzionante e senza dipendenze esterne**, per gestire
impianti domotici di qualsiasi marca: Tuya/Smart Life, Shelly, Matter/Thread, KNX, Modbus,
Home Assistant, MQTT, Alexa, Google Home, HomeKit, più 214 marchi censiti (Hikvision, Dahua,
Inim, Paradox, Ajax, BTicino, Somfy, Vimar, Tecnoalarm, Satel, Risco…).

Funziona come **app web installabile (PWA)** su iPhone, iPad, Mac, Windows e Android, oppure
come **container Docker** con server integrato che firma le chiamate Tuya e scopre i dispositivi
Shelly in rete locale.

### Cosa contiene

| Area | Funzioni |
|---|---|
| Dashboard | Panoramica, meteo Orzinuovi, KPI, termostato, scene, stanze, attività |
| Dispositivi | Inserimento manuale di **qualsiasi** marca, 25 categorie, controllo totale, verifica, modifica, eliminazione |
| Termostati | Quadrante grafico professionale SVG, setpoint 5–30 °C, modi heat/cool/auto/off, programmazione settimanale |
| Videosorveglianza | Telecamere IP RTSP/ONVIF/HLS, snapshot, PTZ, visione notturna, NVR |
| Allarme | **Nessuna centrale predefinita**: le inserisci tu. Zone, ritardi, codici, tastierino, eventi, voce |
| Energia | Potenza istantanea, curva 24 h, ripartizione per stanza, costi €/kWh |
| Assistente vocale | Wake word **“Casa Diforti”**, sempre in ascolto, super sensibile, **risponde una sola volta** |
| Integrazioni | Tuya OpenAPI (HMAC-SHA256), Shelly Gen1/Gen2, discovery LAN, MQTT, Matter, KNX, Modbus |
| Grafica | 8 stili di scheda per dispositivo, temi, accenti, icone, colori |
| Sicurezza | PIN **000000** iniziale, modifica, ritorno a 000000 dopo reset con richiesta nuovo codice |
| Registro | Cronologia completa di ogni modifica/eliminazione, filtro, export CSV, cancellazione |
| Schermata | Screensaver con ora, data completa, nome e stato impianto |
| Download | Cartella download + GitHub Releases: **il download funziona sempre** |
| Documentazione | Manuale utente, guida Docker/Dockge, tutorial Visual Studio Code, video tutorial |

---

## 2. Avvio in 60 secondi

### Opzione A — solo browser (nessuna installazione)

```bash
cd diforti-smart-home
node server/index.js
```
Apri **http://localhost:8080**

### Opzione B — Docker

```bash
docker compose up -d --build
```
Apri **http://localhost:8080**

### Opzione C — Dockge

1. Dockge → **Stacks** → **Compose**
2. Nome: `diforti-smart-home`
3. Incolla il contenuto di `docker-compose.dockge.yml`
4. **Deploy**

### Opzione D — iPhone / iPad / Android

Apri l'app in Safari/Chrome → **Aggiungi a Home** / **Installa app**. Funziona anche offline.

---

## 3. Struttura del progetto

```
diforti-smart-home/
├── app/                          Applicazione (funziona anche da sola, offline)
│   ├── index.html                Struttura, viste, overlay voce, screensaver
│   ├── manifest.webmanifest      Installazione PWA su iOS/Android/desktop
│   ├── sw.js                     Service worker (cache offline)
│   └── assets/
│       ├── css/styles.css        Design system completo (temi, skin, responsive)
│       ├── img/icon.svg          Icona applicazione
│       └── js/
│           ├── env.js            Configurazione runtime (link, API, download)
│           ├── vendor.js         Compatibilità browser
│           ├── brands.js         214 marchi + 25 categorie
│           ├── core.js           Store, stato, PIN, migrazioni, cronologia
│           ├── integrations.js   SHA-256/HMAC, Tuya, Shelly, motore, scene, meteo
│           ├── views.js          Dashboard, stanze, dispositivi, termostati, telecamere, allarme
│           ├── views2.js         Energia, assistente, integrazioni, marche, registro, impostazioni, download, guida
│           ├── voice.js          Assistente vocale (wake word, comandi, anti-loop)
│           └── app.js            Controller: routing, modali, azioni, backup
├── server/index.js               Server Node: proxy Tuya, Shelly LAN, backup, download
├── Dockerfile                    Immagine multi-arch (amd64 + arm64)
├── docker-compose.yml            Stack Docker
├── docker-compose.dockge.yml     Stack pronto per Dockge
├── .vscode/                      Configurazione Visual Studio Code (Mac/Windows)
├── docs/                         Manuali e tutorial completi
├── windows-vbnet/                Progetto Visual Studio VB.NET
├── tests/                        Test automatici (77 controlli)
├── scripts/make-zip.sh           Creazione pacchetti ZIP
└── downloads/                    Cartella dei download
```

---

## 4. Assistente vocale

- Wake word: **“Casa Diforti”** (varianti accettate: “ok casa diforti”, “ehi casa diforti”, “casa di forti”)
- Ascolto: continuo, con guadagno automatico e soglia rumore calibrata (super sensibile)
- Risposta: **una sola volta per comando**, con anti-eco e anti-ripetizione (6 s)
- Allarme: `Casa Diforti, disinserisci l'allarme 000000`
- Cambio codice: `Casa Diforti, imposta il codice 123456`
- Comandi: luci, prese, termostato, scene, telecamere, energia, meteo, ora, schermo

Dettagli completi in `docs/MANUALE-UTENTE.md`.

---

## 5. Sicurezza

| Regola | Comportamento |
|---|---|
| Codice iniziale | `000000` |
| Salvataggio | hash, **mai in chiaro** |
| Reset impostazioni | il codice torna **sempre** `000000` e viene chiesto un nuovo codice |
| Ripristino totale | nuovo stato + richiesta codice |
| Allarme | codice separato (inizialmente `000000`), modificabile |
| Credenziali Tuya | il secret resta sul server (`/data/credentials.json`), nel browser solo mascherato |

---

## 6. Test

```bash
npm test
```
Esegue 77 controlli reali sull'app (jsdom): avvio, 14 viste, PIN, reset, dispositivi, skin,
allarme, tastierino, wake word, anti-ripetizione, comandi vocali, firma Tuya HMAC-SHA256,
normalizzazione Shelly, migrazioni, persistenza, cronologia, screensaver, termostato,
performance (200 schede < 1,5 s).

```bash
npm run test:server    # endpoint del server
```

---

## 7. Download

I pacchetti **non dipendono dalla chat**: sono dentro il repository, quindi scaricabili con un
semplice link HTTP in qualunque momento e da qualunque dispositivo.

| Pacchetto | Link diretto |
|---|---|
| Progetto completo | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-smart-home.zip` |
| Docker / Dockge | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-docker-dockge.zip` |
| Manuali | `https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-manuali.zip` |
| ZIP dell'intero repository | `https://codeload.github.com/diforti1967-tech/diforti-smart-home/zip/refs/heads/main` |

Cartella con tutti i file e il pulsante *Download raw file*:
`https://github.com/diforti1967-tech/diforti-smart-home/tree/main/downloads`

Se un collegamento viene bloccato dal browser, gli altri funzionano: i pacchetti esistono in
**due posti indipendenti** (server locale `downloads/` e repository GitHub).
Dettagli completi: `docs/DOWNLOAD-E-INSTALLAZIONE.md`.

---

## 8. Licenza e proprietà

Progetto realizzato per **Diforti Giuseppe** — Orzinuovi (BS) — 379 1990551 — diforti@hotmail.it.
Uso personale. Le API di terze parti (Tuya, Shelly, Hikvision…) restano soggette alle rispettive condizioni.
