# 🐳 Lezione completa — Docker & Dockge per Casa Diforti
by Diforti Giuseppe · Orzinuovi (Bs) · 3791990551

## Cos'è Docker (in parole semplici)
Docker è come una "scatola" (container) che contiene il programma già pronto, con tutto quello che serve. Non devi installare Python, server, ecc.: la scatola gira ovunque allo stesso modo. Immagina di spedire una casa già arredata: la monti e funziona subito.

## Cos'è Dockge
Dockge è un pannello web (come un telecomando) per gestire i container Docker dal browser: crei, avvii, fermi e aggiorni i container senza scrivere comandi. Si installa UNA volta sul tuo server (PC, Mac, Raspberry, mini-PC, NAS).

## Passo 1 — Installare Docker (una sola volta)
- **Mac**: scarica Docker Desktop da https://www.docker.com → installa → apri Docker Desktop (deve restare aperto).
- **Windows**: Docker Desktop da https://www.docker.com.
- **Linux/Raspberry/NAS**: segui la guida ufficiale Docker per il tuo sistema, poi verifica con `docker --version` nel terminale.

## Passo 2 — Installare Dockge (una sola volta, sul server)
1. Apri il terminale del server e incolla questo comando (crea Dockge e il suo volume):
```bash
mkdir -p /opt/dockge && cd /opt/dockge
docker run -it -d --name dockge --restart unless-stopped -p 5001:5001 -v /var/run/docker.sock:/var/run/docker.sock -v ./data:/app/data -v /opt/stacks:/opt/stacks -v /etc/localtime:/etc/localtime:ro --env DOCKGE_STACKS_DIR=/opt/stacks lscr.io/linuxserver/dockge:latest
```
2. Apri il browser su `http://IP-DEL-SERVER:5001` → crea l'account amministratore.
3. Accedi a Dockge. 🎉

## Passo 3 — Installare Casa Diforti con Dockge (il nostro progetto)
1. Scarica lo ZIP del progetto (vedi `download/LEGGIMI-DOWNLOAD.md`) e scompatta.
2. In Dockge: **Compose → New Stack** → nome: `casa-diforti`.
3. Apri il file `docker-compose.yml` del progetto, copia TUTTO il contenuto e incollalo nell'editor di Dockge.
4. (Opzionale) Se vuoi caricare i file dal PC: Dockge → Stack → **Upload** dello ZIP, oppure copia la cartella del progetto in `/opt/stacks/casa-diforti` sul server.
5. Clicca **Deploy**. Aspetta 30-60 secondi: Dockge crea l'immagine e avvia il container.
6. Apri il browser su **`http://IP-DEL-SERVER:8080`** → Casa Diforti è online! 🏠

## Passo 4 — Usare l'app
- Al primo avvio imposta il codice di sicurezza (o mantieni `000000`).
- Aggiungi i tuoi dispositivi, la tua centrale allarme, le credenziali Tuya/Shelly.
- I dati restano nel **volume Docker** `diforti-data`: anche se riavvii il container, non perdi nulla.

## Passo 5 — Aggiornare l'app senza perdere i dati
1. Sostituisci i file del progetto con la nuova versione.
2. In Dockge: Stack `casa-diforti` → **Redeploy** (o Stop → Deploy).
3. Ricarica la pagina. I tuoi dispositivi e impostazioni sono ancora lì (volume + backup JSON).

## Passo 6 — Comandi utili (se usi il terminale)
```bash
docker compose up -d        # avvia
docker compose down         # ferma
docker compose logs -f      # vedi i log
docker compose ps           # container attivi
```

## Spiegazione del nostro docker-compose.yml
- `build: .` → costruisce l'immagine dal nostro `Dockerfile` (server nginx leggero che serve i file).
- `ports: "8080:80"` → la porta 8080 del server mostra la nostra app (dentro al container è la 80).
- `volumes: diforti-data` → spazio persistente per i dati.
- `restart: unless-stopped` → se il server si riavvia, l'app riparte da sola.

## Problemi frequenti
- **Porta già in uso**: cambia `8080` in `8081` nel compose e apri `:8081`.
- **Pagina non si apre**: controlla in Dockge che lo stack sia “Running”; apri i log.
- **Voce non funziona**: serve HTTPS o `localhost` per il microfono. Su rete locale usa Chrome e consenti il microfono; in alternativa usa il campo “scrivi il comando”.
