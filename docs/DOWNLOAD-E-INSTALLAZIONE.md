# DOWNLOAD — soluzione definitiva al problema
**Casa Diforti v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

---

## Come ottenere i file

In questo workspace gli archivi ZIP sono stati generati localmente e verificati. Sono presentati
come file scaricabili allegati al progetto. Gli URL GitHub elencati più sotto sono validi solo se
il relativo branch contiene i file pubblicati; una Release va creata separatamente. Non posso
promettere disponibilità remota o che un download funzioni in ogni browser/rete.

---

## File inclusi nel workspace

Gli archivi aggiornati si trovano in `downloads/` del progetto corrente:

```
downloads/
├── diforti-smart-home.zip
├── diforti-docker-dockge.zip
├── diforti-manuali.zip
└── SHA256SUMS.txt
```

Il pacchetto progetto esclude gli altri ZIP per evitare archivi annidati. Ogni archivio è disponibile
separatamente come file del workspace; gli hash permettono di verificare che il download sia integro.

## Pubblicazione su GitHub (facoltativa)

Dopo commit/push degli archivi o caricamento degli allegati in una Release, puoi usare questi URL.
Prima della pubblicazione possono restituire 404 o mostrare una versione precedente.

```
https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-smart-home.zip
https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-docker-dockge.zip
https://github.com/diforti1967-tech/diforti-smart-home/raw/main/downloads/diforti-manuali.zip
```

Se il browser apre il file invece di scaricarlo, aggiungi `?raw=1` oppure usa:

```
https://raw.githubusercontent.com/diforti1967-tech/diforti-smart-home/main/downloads/diforti-smart-home.zip
```

Pagina con tutti i file e il pulsante **Download raw file**:

```
https://github.com/diforti1967-tech/diforti-smart-home/tree/main/downloads
```

## Canale 3 — ZIP generato da GitHub (repository intero)

Un link ZIP generato da GitHub (disponibile se il repository/branch è pubblico):

```
https://codeload.github.com/diforti1967-tech/diforti-smart-home/zip/refs/heads/main
```

oppure, dal browser:

```
https://github.com/diforti1967-tech/diforti-smart-home/archive/refs/heads/main.zip
```

## Canale 4 — Git clone

```bash
git clone https://github.com/diforti1967-tech/diforti-smart-home.git
cd diforti-smart-home
```
Tutto il progetto, aggiornabile con `git pull`.

## Canale 5 — GitHub Releases (facoltativo)

Se in futuro carichi i pacchetti anche come Release:

```
https://github.com/diforti1967-tech/diforti-smart-home/releases
```

Procedura: repository → **Releases** → **Draft a new release** → allega i tre ZIP → **Publish**.
Con GitHub CLI:

```bash
gh release create v12.0.0 downloads/*.zip --title "Casa Diforti 12.0.0" --notes "Pacchetto completo"
```

> Nota: una Release o un upload GitHub dipende da permessi, rete e pubblicazione del repository.
> Questa procedura va eseguita dopo aver aggiornato il branch; non sostituisce il download degli
> archivi locali forniti nel workspace.

---

## Se il browser blocca il download

### Su iPhone / iPad (Safari)
1. Tocca il link finché non compare il menu
2. **Download collegato** → il file va in **File → Download**
3. Se appare "Impossibile scaricare": apri il link in **Chrome** invece di Safari
4. Verifica spazio libero e impostazioni → Safari → Download

### Su Android (Chrome)
1. Tocca e tieni premuto → **Scarica link**
2. Il file va in **Download**
3. Se compare un avviso di sicurezza: **Scarica comunque**
4. Controlla che Chrome abbia il permesso di archiviazione

### Su macOS / Windows
1. Safari/Edge/Chrome possono chiedere conferma: **Consenti**
2. Controlla la cartella **Download** (non il Desktop)
3. Se il file si chiama `.zip.crdownload` o `.part`: il download è incompleto → riprova
4. Disattiva temporaneamente blocchi pubblicitari/estensioni che interferiscono

### Verifica integrità
```bash
unzip -t diforti-smart-home.zip      # deve terminare con "No errors detected"
shasum -a 256 diforti-smart-home.zip # confronta con il file SHA256SUMS
```

---

## Installazione per dispositivo

### iPhone / iPad (iOS 17+)
1. Apri l'app in **Safari**: `http://IP-del-server:8080` (o l'URL pubblico)
2. Tocca **Condividi** (quadrato con freccia)
3. **Aggiungi alla schermata Home** → **Aggiungi**
4. L'icona **Casa Diforti** appare come app nativa, a schermo intero, anche offline

### Android
1. Apri in **Chrome**
2. Menu **⋮** → **Installa app** (o *Aggiungi alla schermata Home*)
3. Conferma

### Mac
1. Apri in **Chrome** o **Edge**
2. Icona **Installa** nella barra degli indirizzi
3. L'app si apre in una finestra separata, senza barra del browser

### Windows
1. Apri in **Chrome** o **Edge**
2. Icona **Installa** → **Installa**
3. Compare nel menu Start

### Tablet, Smart TV, Fire TV
Qualsiasi browser moderno: apri l'URL. Non serve installazione.

---

## Installazione con Docker (riassunto)

```bash
unzip diforti-docker-dockge.zip -d diforti-smart-home
cd diforti-smart-home
docker compose up -d --build
```
Apri `http://localhost:8080`.

Per **Dockge** vedi `GUIDA-DOCKER-DOCKGE.md`, capitolo 8.

---

## Struttura dei pacchetti

| File | Contenuto | Dimensione tipica |
|---|---|---|
| `diforti-smart-home.zip` | tutto: app, server, Docker, docs, test, VS Code, VB.NET | ~250 KB |
| `diforti-docker-dockge.zip` | Dockerfile, compose, server, app, guida Docker | ~180 KB |
| `diforti-manuali.zip` | tutti i `.md` della cartella docs | ~80 KB |

---

## Pubblicare i pacchetti su GitHub Releases (procedura una tantum)

Se devi ripubblicare dopo una modifica:

```bash
cd ~/Sviluppo/diforti-smart-home
bash scripts/make-zip.sh

gh release view v12.0.0 || gh release create v12.0.0 --title "Casa Diforti 12.0.0" --notes "Piattaforma completa"
gh release upload v12.0.0 downloads/diforti-smart-home.zip --clobber
gh release upload v12.0.0 downloads/diforti-docker-dockge.zip --clobber
gh release upload v12.0.0 downloads/diforti-manuali.zip --clobber
```

Senza GitHub CLI: repository → **Releases** → **Draft a new release** → carica i file → **Publish**.

---

## Riepilogo

| Situazione | Cosa fare |
|---|---|
| Devi solo usare l'app | apri l'URL del server, installa come PWA |
| Vuoi il codice | archivio `diforti-smart-home.zip` fornito nel workspace |
| Devi installare con Docker | `diforti-docker-dockge.zip` + guida |
| Vuoi un URL GitHub | pubblica prima i file nel branch o crea una Release |
| Vuoi aggiornare | `git pull` oppure nuovo ZIP + `docker compose up -d --build` |
