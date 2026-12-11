# GUIDA DOCKER E DOCKGE — lezione completa
**Casa Diforti v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

---

## Indice
0. Perché Docker
1. Concetti: immagine, container, volume, rete, compose
2. Installare Docker (Mac, Windows, Linux, Raspberry, NAS)
3. Installare Dockge
4. Creare l'immagine di Casa Diforti
5. Il volume dei dati
6. Avviare il container con `docker run`
7. Avviare con `docker compose`
8. Caricare lo stack su Dockge (passo passo)
9. Configurare Tuya sul server
10. Aggiornare senza perdere dati
11. Backup del volume
12. Accesso da telefono e da fuori casa
13. Comandi di diagnostica
14. Errori frequenti e soluzioni
15. Sicurezza
16. Riepilogo comandi

---

## 0. Perché Docker

Docker impacchetta applicazione + runtime (Node.js) + dipendenze in una **immagine**
che gira identica su Mac, Windows, Linux, NAS e Raspberry.
Non devi installare Node, non devi gestire versioni, non ci sono "sul mio computer funziona".

Per Casa Diforti serve perché:
- il server Node firma le chiamate **Tuya** (evita il blocco CORS del browser);
- fa la **discovery** dei dispositivi **Shelly** nella tua rete locale;
- salva i backup in un **volume** persistente;
- si aggiorna con due comandi senza perdere nulla.

---

## 1. Concetti — la lezione in 6 punti

### 1.1 Immagine
Un archivio immutabile con filesystem + comando di avvio. Si crea con `docker build`
da un `Dockerfile`, oppure si scarica da un registry (`docker pull`).
Nel nostro caso: `diforti-smart-home:12.0.0`.

### 1.2 Container
Un processo in esecuzione basato su un'immagine, isolato dal sistema.
Puoi avviarne, fermarne e cancellarne quanti vuoi: l'immagine resta intatta.
Analogia: **immagine = classe**, **container = oggetto**.

### 1.3 Volume
Lo spazio **persistente**. Il filesystem del container è temporaneo: se lo ricrei, i dati
scritti dentro spariscono. Il volume sopravvive.
Nel nostro caso il volume `diforti-data` è montato su `/data` e contiene
`credentials.json` (Tuya) e i backup dello stato.

### 1.4 Bind mount
Una cartella del tuo computer montata dentro il container.
Noi montiamo `./downloads` in `/app/downloads` (sola lettura): così metti uno ZIP
nella cartella e lo scarichi dal browser.

### 1.5 Rete e porte
`-p 8080:8080` significa **porta_host:porta_container**.
Apri `http://localhost:8080` sul tuo computer, `http://IP-del-server:8080` dagli altri dispositivi.

### 1.6 Compose
Un file YAML che descrive uno **stack** (servizi, volumi, reti, variabili).
`docker compose up -d` crea e avvia tutto. `-d` = in background.
Compose è lo standard che Dockge usa.

---

## 2. Installare Docker

### macOS
1. Vai su **docker.com/products/docker-desktop**
2. Scarica **Docker Desktop per Mac**
3. Scegli il chip: **Apple Silicon** (M1/M2/M3/M4) o **Intel**
4. Apri il `.dmg`, trascina Docker in Applicazioni
5. Apri Docker, attendi "Docker Desktop is running"
6. Verifica nel Terminale:
```bash
docker --version
docker compose version
```

### Windows
1. **docker.com/products/docker-desktop** → Windows
2. Installa WSL2 se richiesto (Docker lo propone)
3. Riavvia, apri Docker Desktop
4. PowerShell: `docker --version`

### Linux (Ubuntu/Debian)
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker
docker --version
```

### Raspberry Pi 4/5 (64 bit)
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo reboot
```
L'immagine è multi-arch: funziona su ARM64 senza modifiche.

### NAS (Synology / QNAP)
Installa **Container Manager** (Synology) o **Container Station** (QNAP) dal pacchetto
ufficiale, poi carica lo ZIP o usa la sezione "Progetti/Compose" con
`docker-compose.dockge.yml`.

---

## 3. Installare Dockge

Dockge è un'interfaccia web per gestire stack Compose (creare, avviare, fermare, vedere i log).

### Installazione su una macchina Linux / Raspberry (consigliata)
```bash
# 1. cartella degli stack
sudo mkdir -p /opt/stacks /opt/dockge

# 2. file compose di Dockge
cd /opt/dockge
sudo curl -fsSL https://raw.githubusercontent.com/louislam/dockge/master/compose.yaml -o compose.yaml

# 3. avvio
sudo docker compose up -d
```
Apri: **http://IP-del-server:5001** → crea utente e password al primo accesso.

### Su Mac/Windows
Dockge va installato dentro Docker Desktop:
```bash
mkdir -p ~/dockge && cd ~/dockge
curl -fsSL https://raw.githubusercontent.com/louislam/dockge/master/compose.yaml -o compose.yaml
docker compose up -d
```
Apri **http://localhost:5001**.

> Gli stack creati da Dockge vivono in `/opt/stacks` (Linux) o nella cartella
> che hai indicato. Ogni stack è una **cartella** con un `compose.yaml`.

---

## 4. Creare l'immagine di Casa Diforti

Dalla cartella del progetto (dove c'è il `Dockerfile`):

```bash
cd diforti-smart-home
docker build -t diforti-smart-home:12.0.0 .
```

Cosa fa il nostro Dockerfile:
1. parte da `node:22-alpine` (leggero, ~50 MB)
2. installa `tini` (gestione corretta dei segnali), `curl` (healthcheck), `tzdata`
3. imposta il fuso **Europe/Rome**
4. copia `server/`, `app/`, `downloads/`, `docs/`
5. crea utente non-root `diforti`
6. espone la porta 8080
7. healthcheck ogni 30 s su `/api/health`
8. avvia `node server/index.js`

Verifica:
```bash
docker images | grep diforti
```
Output atteso: `diforti-smart-home   12.0.0   ...   ~120MB`

### Multi-architettura (opzionale, per distribuire)
```bash
docker buildx create --use
docker buildx build --platform linux/amd64,linux/arm64 -t diforti-smart-home:12.0.0 --load .
```

---

## 5. Il volume dei dati

Il container scrive in `/data`. Va reso persistente.

### Con volume nominato (consigliato)
```bash
docker volume create diforti-data
```
Contenuto:
```
/data/credentials.json      credenziali Tuya (permessi 600)
/data/state-backup.json     ultimo stato completo
/data/state-<timestamp>.json  ultimi 10 backup versionati
```

### Con bind mount (se preferisci vedere i file)
```bash
mkdir -p ~/diforti/data
# poi usa: -v ~/diforti/data:/data
```

### Ispezionare il volume
```bash
docker volume ls
docker volume inspect diforti-data
docker run --rm -v diforti-data:/data alpine ls -la /data
```

---

## 6. Avviare con `docker run`

```bash
docker run -d \
  --name diforti-smart-home \
  --restart unless-stopped \
  -p 8080:8080 \
  -e TZ=Europe/Rome \
  -e DATA_DIR=/data \
  -v diforti-data:/data \
  -v "$PWD/downloads:/app/downloads:ro" \
  diforti-smart-home:12.0.0
```

- `-d` background
- `--name` nome del container
- `--restart unless-stopped` riparte dopo riavvio del server
- `-p 8080:8080` porta
- `-e` variabile d'ambiente
- `-v` volume / bind mount

Verifica:
```bash
docker ps
docker logs -f diforti-smart-home
curl http://localhost:8080/api/health
```

---

## 7. Avviare con `docker compose`

```bash
cp .env.example .env
# obbligatorio: imposta APP_PASSWORD con una password lunga e unica in .env
docker compose up -d --build
docker compose ps
docker compose logs -f
```

L’interfaccia e gli endpoint richiedono HTTP Basic Auth (`APP_USER` / `APP_PASSWORD`); il controllo
salute Docker `/api/health` resta pubblico. Basic Auth su HTTP **non cifra** credenziali e traffico:
per accesso da reti non fidate usa HTTPS tramite reverse proxy/VPN e firewall; non inoltrare la porta
8080 direttamente su Internet.

File `docker-compose.yml` (estratto):
```yaml
services:
  diforti-smart-home:
    image: diforti-smart-home:12.0.0
    build: .
    container_name: diforti-smart-home
    restart: unless-stopped
    ports:
      - "${APP_PORT:-8080}:8080"
    volumes:
      - diforti-data:/data
      - ./downloads:/app/downloads:ro
    environment:
      TZ: Europe/Rome
      APP_USER: "${APP_USER:-diforti}"
      APP_PASSWORD: "${APP_PASSWORD:?Imposta APP_PASSWORD nel file .env}"
      DATA_DIR: /data
      TUYA_CLIENT_ID: "${TUYA_CLIENT_ID:-}"
      TUYA_CLIENT_SECRET: "${TUYA_CLIENT_SECRET:-}"
      TUYA_REGION: "${TUYA_REGION:-eu}"
    healthcheck:
      test: ["CMD", "curl", "-fsS", "http://127.0.0.1:8080/api/health"]
volumes:
  diforti-data:
```

Comandi utili:
```bash
docker compose stop      # ferma
docker compose start     # riavvia
docker compose restart   # riavvio
docker compose down      # rimuove container e rete (il volume RESTA)
docker compose down -v   # rimuove anche il volume (PERDI I DATI)
```

---

## 8. Caricare lo stack su Dockge — passo passo

### Metodo A — incollare il compose (2 minuti)
1. Apri Dockge: `http://IP-server:5001`
2. Clicca **+ Compose** (in alto a destra)
3. Nome stack: `diforti-smart-home`
4. Cancella il contenuto di esempio
5. Incolla il contenuto di **`docker-compose.dockge.yml`** (incluso nello ZIP)
6. Se il progetto NON è nella cartella dello stack, sostituisci `build: .`
   con l'immagine già costruita: `image: diforti-smart-home:12.0.0`
7. Imposta `APP_PASSWORD` nelle variabili d’ambiente dello stack (una password lunga e unica; `APP_USER` è opzionale)
8. Clicca **Deploy**
9. Dockge mostra i log; attendi `CASA DIFORTI — Diforti Smart Home v12.0.0`
10. Apri `http://IP-server:8080`; il browser chiede username/password (predefinito `diforti` + la password scelta)

### Metodo B — caricare lo ZIP
1. Scompatta `diforti-docker-dockge.zip` in `/opt/stacks/diforti-smart-home`
2. Assicurati che esista `compose.yaml` (rinomina `docker-compose.dockge.yml`)
3. In Dockge clicca **Scan / Aggiorna**: lo stack appare
4. Premi **Start**
   - Se l'immagine non esiste ancora, Dockge la costruisce dal `Dockerfile`

### Metodo C — build da terminale, gestione da Dockge
```bash
cd /opt/stacks/diforti-smart-home
sudo docker build -t diforti-smart-home:12.0.0 .
```
Poi in Dockge crea lo stack usando solo `image:` (senza `build:`).

### Nel pannello Dockge puoi
- **Start / Stop / Restart** dello stack
- **Log** in tempo reale
- **Terminale** dentro il container
- **Edit compose** e **Update** (applica le modifiche)
- **Delete** stack (chiede conferma)
- **Web UI** come link rapido (imposta `http://IP:8080`)

---

## 9. Configurare Tuya sul server

Due possibilità.

### A — dall'interfaccia (più semplice)
1. Apri `http://IP:8080` → **Tuya / Shelly**
2. Inserisci Client ID, Client Secret, regione
3. **Salva credenziali** → il browser le invia al server con `POST /api/tuya/config`
4. **Verifica connessione** → il server chiama `/v1.0/token` e `/v1.0/devices`
5. **Sincronizza** → **Importa dispositivi**

### B — da variabili d'ambiente (più sicuro)
Nel `.env`:
```env
TUYA_CLIENT_ID=xxxxxxxxxxxxxxxx
TUYA_CLIENT_SECRET=xxxxxxxxxxxxxxxx
TUYA_REGION=eu
```
Poi:
```bash
docker compose up -d
```
Le variabili hanno **priorità** sul file `credentials.json`.

Verifica:
```bash
curl -X POST http://localhost:8080/api/tuya/test
```
Risposta attesa:
```json
{"ok":true,"latencyMs":180,"devices":12,"message":"Connessione Tuya OK"}
```

### Endpoint disponibili
| Metodo | Percorso | Funzione |
|---|---|---|
| GET | `/api/health` | stato, versione, subnet |
| POST | `/api/tuya/config` | salva credenziali |
| POST | `/api/tuya/test` | verifica token + dispositivi |
| POST | `/api/tuya/call` | chiamata generica firmata |
| GET | `/api/tuya/devices` | elenco dispositivi |
| GET | `/api/tuya/devices/:id` | dettaglio |
| POST | `/api/tuya/devices/:id/commands` | invio comandi |
| POST | `/api/shelly/discover` | scansione LAN |
| POST | `/api/shelly/status` | stato Shelly |
| POST | `/api/shelly/command` | comando Shelly |
| POST | `/api/state` | backup stato sul server |
| GET | `/api/downloads` | elenco file scaricabili |

---

## 10. Aggiornare senza perdere dati

```bash
cd diforti-smart-home
git pull                                  # oppure scompatta il nuovo ZIP
docker compose build --no-cache
docker compose up -d
```
- Il **volume** `diforti-data` non viene toccato
- Lo **schema dati** viene migrato all'avvio (aggiunge solo campi nuovi)
- I dati nel browser (localStorage) restano

Prima di ogni aggiornamento:
```bash
# backup del volume
docker run --rm -v diforti-data:/data -v "$PWD:/backup" alpine \
  tar czf /backup/diforti-data-$(date +%F).tar.gz -C /data .
```
Ripristino:
```bash
docker run --rm -v diforti-data:/data -v "$PWD:/restore" alpine \
  tar xzf /restore/diforti-data-2026-12-11.tar.gz -C /data
```

---

## 11. Backup completo

| Cosa | Dove | Comando |
|---|---|---|
| Stato app | browser | Impostazioni → Backup → Scarica JSON |
| Stato server | volume `/data` | tar come sopra |
| File scaricabili | `./downloads` | copia cartella |
| Configurazione | `.env`, `compose.yaml` | copia in un posto sicuro |

Automatizza (cron giornaliero alle 3:00):
```bash
0 3 * * * docker run --rm -v diforti-data:/data -v /home/user/backup:/backup alpine tar czf /backup/diforti-$(date +\%F).tar.gz -C /data .
```

---

## 12. Accesso da telefono e da fuori casa

### Stessa rete (LAN)
`http://192.168.1.x:8080` — trova l'IP con `ipconfig` (Windows), `ifconfig | grep inet` (Mac/Linux),
o nel log del server alla voce *Rete*.

### Fuori casa — opzione sicura: Tailscale
```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
```
Apri `http://IP-tailscale:8080` da qualsiasi dispositivo della tua rete privata.
Nessuna porta esposta su internet.

### Fuori casa — opzione Cloudflare Tunnel
```bash
docker run -d --name cf-tunnel --restart unless-stopped \
  cloudflare/cloudflared:latest tunnel --no-autoupdate run --token TUO_TOKEN
```
Configura il servizio pubblico verso `http://diforti-smart-home:8080`.

> Non esporre mai la porta 8080 direttamente su internet senza HTTPS e autenticazione.

---

## 13. Diagnostica

```bash
docker ps -a                                  # container e stato
docker logs --tail 200 diforti-smart-home     # log
docker stats diforti-smart-home               # CPU / RAM
docker exec -it diforti-smart-home sh         # shell nel container
docker inspect diforti-smart-home             # JSON completo
docker exec diforti-smart-home curl -s localhost:8080/api/health
```

Health check:
```bash
docker inspect --format '{{.State.Health.Status}}' diforti-smart-home
```

---

## 14. Errori frequenti

| Errore | Causa | Soluzione |
|---|---|---|
| `port is already allocated` | 8080 occupata | `-p 8090:8080` oppure cambia `APP_PORT` |
| `permission denied ... docker.sock` | utente non nel gruppo | `sudo usermod -aG docker $USER && newgrp docker` |
| `Cannot connect to the Docker daemon` | Docker non avviato | apri Docker Desktop / `sudo systemctl start docker` |
| Container "unhealthy" | server non risponde | `docker logs diforti-smart-home`, verifica porta |
| Pagina bianca | cache del browser | Ctrl/Cmd+Shift+R, svuota cache PWA |
| Tuya 401 / 1004 | credenziali o regione errate | ricontrolla Access ID/Secret e regione progetto |
| Tuya CORS nel browser | manca il proxy | usa il container Docker |
| Shelly non trovato | rete Docker isolata | usa IP diretto oppure `network_mode: host` su Linux |
| Dati persi dopo `down -v` | volume eliminato | ripristina il backup tar |

---

## 15. Sicurezza

1. Utente **non-root** nel container (`diforti`)
2. `credentials.json` con permessi `600`
3. Secret Tuya **non** salvato in chiaro nel browser (solo mascherato)
4. PIN salvato come hash
5. Non esporre le porte su internet: VPN (Tailscale) o tunnel con autenticazione
6. Cambia il PIN predefinito `000000` subito dopo il primo avvio
7. Backup regolari del volume

---

## 16. Riepilogo comandi

```bash
# costruzione
docker build -t diforti-smart-home:12.0.0 .

# avvio
docker run -d --name diforti-smart-home --restart unless-stopped \
  -p 8080:8080 -v diforti-data:/data diforti-smart-home:12.0.0

# oppure
docker compose up -d --build

# stato
docker ps
docker compose logs -f

# aggiornamento
docker compose build --no-cache && docker compose up -d

# backup
docker run --rm -v diforti-data:/data -v "$PWD:/backup" alpine \
  tar czf /backup/diforti-$(date +%F).tar.gz -C /data .

# arresto
docker compose down          # conserva i dati
docker compose down -v       # elimina anche i dati
```

Con questo hai la piattaforma online, persistente e aggiornabile.
Per l'installazione su telefono e per la PWA vedi `MANUALE-INSTALLAZIONE.md`.
