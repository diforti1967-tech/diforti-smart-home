# Casa Diforti — Diforti Smart Home
### Piattaforma professionale di domotica · Tuya · Shelly · Matter · KNX
**by Diforti Giuseppe — Orzinuovi (BS) — 379 1990551 — diforti@hotmail.it**

![versione](https://img.shields.io/badge/versione-12.0.0-2ee6d6)
![piattaforme](https://img.shields.io/badge/iOS%20·%20iPadOS%20·%20macOS%20·%20Windows%20·%20Android-compatibile-4d9dff)
![docker](https://img.shields.io/badge/Docker%20·%20Dockge-pronto-8a7bff)
![test](https://img.shields.io/badge/test-86%20UI%20%2B%2033%20server-3ddc97)

---

## 1. Che cos'è

Casa Diforti è una piattaforma web installabile (PWA) per registrare e organizzare dispositivi,
stanze, scene e automazioni. Include integrazioni operative con **Tuya OpenAPI** e **Shelly**
(compatibilità dipendente dal modello, firmware, rete e credenziali). Il catalogo di marche è un
riferimento per l’inserimento manuale: la presenza di una marca **non garantisce un driver o un
collegamento automatico**. Matter, KNX, Modbus, MQTT, Home Assistant, Alexa, Google Home e
HomeKit non sono tutti implementati come integrazioni bidirezionali pronte all’uso.

La PWA può essere aperta su iPhone, iPad, Mac, Windows e Android; non è un’app nativa firmata
distribuita su App Store. Docker/Dockge ospita il servizio web su una macchina compatibile.
Le capacità dipendono dal dispositivo e dal browser: non è possibile garantire compatibilità
universale o “zero errori” su hardware non testato.

### Cosa contiene

| Area | Funzioni |
|---|---|
| Dashboard | Panoramica, meteo Orzinuovi, KPI, termostato, scene, stanze, attività |
| Dispositivi | Inserimento manuale di **qualsiasi** marca, 25 categorie, controllo totale, verifica, modifica, eliminazione |
| Termostati | Quadrante grafico professionale SVG, setpoint 5–30 °C, modi heat/cool/auto/off, programmazione settimanale |
| Videosorveglianza | Anagrafica telecamere/NVR e campi URL; riproduzione RTSP/ONVIF non è un driver universale integrato |
| Allarme | **Nessuna centrale predefinita**: inserimento anagrafica e stato locale dimostrativo; nessun comando a centrali reali |
| Energia | Potenza istantanea, curva 24 h, ripartizione per stanza, costi €/kWh |
| Assistente vocale | Wake word “Casa Diforti” e filtro anti-ripetizione best-effort; dipende da permessi e supporto browser, non è sempre attivo in background |
| Integrazioni | Tuya OpenAPI (firma HMAC-SHA256), Shelly Gen1/Gen2 e discovery LAN; altri ecosistemi sono catalogati/estendibili ma non tutti controllabili |
| Scene | Modulo dedicato per creare, modificare, eseguire ed eliminare sequenze di comandi |
| Grafica | 8 stili di scheda per dispositivo, temi, accenti, icone, colori |
| Sicurezza | PIN iniziale **000000**; cambiarlo è necessario prima dell’uso reale. PIN locale non sostituisce autenticazione forte del server |
| Registro | Cronologia completa di ogni modifica/eliminazione, filtro, export CSV, cancellazione |
| Schermata | Screensaver con ora, data completa, nome e stato impianto |
| Download | ZIP completi generati in `downloads/`; endpoint locale verificato su server attivo |
| Documentazione | Manuale utente, guida Docker/Dockge, tutorial Visual Studio Code, video tutorial |

---

## 2. Avvio in 60 secondi

### Opzione A — solo browser (nessuna installazione)

```bash
cd diforti-smart-home
node server/index.js
```
Apri **http://localhost:8080**. Questo avvio senza password è per sviluppo locale; per una rete
condivisa configura `APP_USER` e `APP_PASSWORD` (o usa Docker, che richiede la password).

### Opzione B — Docker

```bash
cp .env.example .env
# Apri .env e sostituisci APP_PASSWORD con una password lunga e unica
docker compose up -d --build
```
Apri **http://localhost:8080**

### Opzione C — Dockge

1. Dockge → **Stacks** → **Compose**
2. Nome: `diforti-smart-home`
3. Incolla il contenuto di `docker-compose.dockge.yml`
4. Nelle variabili dello stack imposta `APP_PASSWORD` (lunga e unica); non lasciare il valore di esempio
5. **Deploy**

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
- Ascolto: possibile finché la pagina resta attiva, il browser supporta l’API e il microfono è autorizzato; background/schermo bloccato non sono garantiti
- Risposta: tentativo singolo con anti-eco/anti-ripetizione best-effort
- Il riconoscimento può essere gestito dal servizio vocale del browser/OS: controlla le impostazioni privacy del dispositivo
- I comandi allarme modificano soltanto lo stato locale dimostrativo; non inseriscono o disinseriscono una centrale fisica
- Cambio codice: `Casa Diforti, imposta il codice 123456`
- Comandi: luci, prese, termostato, scene, telecamere, energia, meteo, ora, schermo

Dettagli completi in `docs/MANUALE-UTENTE.md`.

---

## 5. Sicurezza

| Regola | Comportamento |
|---|---|
| Codice iniziale | `000000` |
| Salvataggio | digest locale; non è un meccanismo crittografico forte |
| Reset impostazioni | il codice torna **sempre** `000000` e viene chiesto un nuovo codice |
| Ripristino totale | nuovo stato + richiesta codice |
| Allarme | codice separato (inizialmente `000000`), modificabile |
| Credenziali Tuya | il secret resta sul server (`/data/credentials.json`), nel browser solo mascherato |
| Accesso web/API | Docker richiede `APP_PASSWORD` e usa HTTP Basic Auth; username `diforti` predefinito o `APP_USER` personalizzato |
| Rete | Non esporre direttamente su Internet: usare HTTPS via reverse proxy/VPN e firewall. Basic Auth su HTTP in LAN non cifra il traffico |

---

## 6. Test

```bash
npm test
```
Esegue 86 controlli automatici sull'app (jsdom): avvio, 15 viste, PIN, reset, dispositivi, scene, skin,
allarme, tastierino, wake word, anti-ripetizione, comandi vocali, firma Tuya HMAC-SHA256,
normalizzazione Shelly, migrazioni, persistenza, cronologia, screensaver, termostato,
performance (200 schede < 1,5 s).

```bash
npm run test:server    # endpoint del server
```

---

## 7. Download

I pacchetti sono stati generati e verificati in `downloads/`:

| File | Contenuto |
|---|---|
| `downloads/diforti-smart-home.zip` | Progetto completo, codice, test e manuali |
| `downloads/diforti-docker-dockge.zip` | Pacchetto Docker/Dockge |
| `downloads/diforti-manuali.zip` | Manuali e tutorial |
| `downloads/SHA256SUMS.txt` | Hash SHA-256 dei tre archivi |

Con il server avviato puoi scaricare direttamente da `http://localhost:8080/downloads/diforti-smart-home.zip`
(o aprire la sezione **Download**). I link GitHub diventano scaricabili solo dopo che la versione è
pubblicata nel repository/release; non sono un mirror indipendente già pronto in questo workspace.
Dettagli: `docs/DOWNLOAD-E-INSTALLAZIONE.md`.

---

## 8. Licenza e proprietà

Progetto realizzato per **Diforti Giuseppe** — Orzinuovi (BS) — 379 1990551 — diforti@hotmail.it.
Uso personale. Le API di terze parti (Tuya, Shelly, Hikvision…) restano soggette alle rispettive condizioni.
