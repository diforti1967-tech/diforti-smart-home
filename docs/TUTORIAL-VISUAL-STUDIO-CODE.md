# TUTORIAL VISUAL STUDIO CODE — da zero, su Mac
**Casa Diforti v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

> Pensato per chi **non ha mai usato Visual Studio Code**. Nessun passaggio è dato per scontato.
> Ogni comando si esegue nel **Terminale di macOS** (Applicazioni → Utility → Terminale).

---

## Indice
1. Cosa installare (15 minuti)
2. Aprire il progetto
3. Capire la struttura
4. Installare le estensioni consigliate
5. Avviare l'app per la prima volta
6. Modificare il progetto in sicurezza
7. Usare i task già pronti
8. Debug con punti di interruzione
9. Git e GitHub da VS Code
10. Docker da VS Code
11. Modifiche tipiche (con esempi)
12. Errori e rimedi
13. Scorciatoie da ricordare
14. Esercizio guidato completo

---

## 1. Cosa installare

### 1.1 Visual Studio Code
1. Apri **https://code.visualstudio.com**
2. Scarica **macOS** — versione **Apple Silicon** (M1/M2/M3/M4) o **Intel**
3. Apri il `.zip` scaricato, trascina **Visual Studio Code** in **Applicazioni**
4. Apri VS Code (autorizza se macOS chiede)
5. Menu **Visual Studio Code → Installa comando `code` nel PATH**

Verifica nel Terminale:
```bash
code --version
```

### 1.2 Node.js (serve per far girare il server)
1. **https://nodejs.org** → scarica la versione **LTS**
2. Apri il `.pkg` e installa con tutti i default
3. Verifica:
```bash
node --version     # deve mostrare v20.x o superiore
npm --version
```

### 1.3 Docker Desktop (opzionale ma consigliato)
**https://docker.com/products/docker-desktop** → Mac → installa → apri e attendi l'avvio.

### 1.4 Git (già presente su Mac)
```bash
git --version
```
Se manca, macOS propone di installare gli strumenti da riga di comando: accetta.

---

## 2. Aprire il progetto

### 2.1 Posizione consigliata
Non usare il Desktop. Crea una cartella di lavoro:
```bash
mkdir -p ~/Sviluppo
```

### 2.2 Scompattare lo ZIP
```bash
cd ~/Sviluppo
unzip ~/Downloads/diforti-smart-home.zip -d diforti-smart-home
cd diforti-smart-home
ls
```
Devi vedere: `app  server  docs  tests  Dockerfile  package.json  README.md`.

### 2.3 Aprire in VS Code
```bash
code .
```
La prima volta macOS chiede il permesso di controllare la cartella: concedilo.

In alternativa: VS Code → **File → Apri cartella…** → scegli `diforti-smart-home`.

### 2.4 Se hai scaricato da GitHub
```bash
cd ~/Sviluppo
git clone https://github.com/diforti1967-tech/diforti-smart-home.git
cd diforti-smart-home
code .
```

---

## 3. Capire la struttura (5 minuti)

Barra laterale sinistra di VS Code = **Explorer**. Apri le cartelle:

```
diforti-smart-home
├── app                     ← l'applicazione (quello che vedi nel browser)
│   ├── index.html          ← struttura della pagina
│   ├── manifest.webmanifest← per installarla su iPhone/Android
│   ├── sw.js               ← cache offline
│   └── assets
│       ├── css/styles.css  ← tutti i colori e la grafica
│       └── js
│           ├── core.js     ← dati, PIN, salvataggio
│           ├── integrations.js ← Tuya, Shelly, motore
│           ├── views.js    ← dashboard, dispositivi, allarme
│           ├── views2.js   ← energia, impostazioni, download
│           ├── voice.js    ← assistente vocale
│           └── app.js      ← collega tutto
├── server/index.js         ← server che parla con Tuya e Shelly
├── docs/                   ← manuali
├── tests/                  ← test automatici
├── Dockerfile
├── docker-compose.yml
└── package.json
```

**Regola d'oro:** `app/` = interfaccia, `server/` = rete. Se vuoi cambiare un colore
o un testo, lavori in `app/`. Se vuoi cambiare come si parla con Tuya, lavori in `server/`.

---

## 4. Installare le estensioni consigliate

Apri la vista **Estensioni** (`⌘ ⇧ X`). Il progetto contiene già `.vscode/extensions.json`:
VS Code mostra **"Estensioni consigliate per questo spazio di lavoro"**.

Premi **Installa tutto** oppure cerca e installa:

| Estensione | A cosa serve |
|---|---|
| **Live Server** (Ritwick Dey) | apre l'app nel browser con ricarica automatica |
| **Docker** (Microsoft) | gestire immagini e container dalla barra laterale |
| **Prettier** | formatta il codice automaticamente al salvataggio |
| **GitLens** | vedere chi ha cambiato cosa |
| **Code Spell Checker + Italian** | controllo ortografico |
| **Dev Containers** | sviluppare dentro il container |

---

## 5. Avviare l'app per la prima volta

Apri il **Terminale integrato**: menu **Terminale → Nuovo terminale** (oppure `⌃ \``).

### Metodo 1 — server Node (consigliato: hai Tuya e Shelly)
```bash
npm start
```
Vedrai:
```
=================================================================
 CASA DIFORTI — Diforti Smart Home v12.0.0
 by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
-----------------------------------------------------------------
 App:        http://localhost:8080
=================================================================
```
Apri **http://localhost:8080** nel browser.

Per fermarlo: `Ctrl + C` nel terminale.

### Metodo 2 — Live Server (solo interfaccia, senza server)
1. Tasto destro su `app/index.html`
2. **Open with Live Server**
3. Si apre `http://127.0.0.1:5500/app/index.html`

Funziona tutto tranne le chiamate reali a Tuya e la discovery Shelly (servono al server).

### Metodo 3 — doppio clic
Puoi anche aprire `app/index.html` direttamente nel browser: l'app è autonoma.
Alcune funzioni (service worker, PWA, API) richiedono http://, non file://.

---

## 6. Modificare il progetto in sicurezza

1. **Fai sempre una copia** prima di modifiche importanti:
   ```bash
   cp -R ~/Sviluppo/diforti-smart-home ~/Sviluppo/diforti-backup
   ```
2. Modifica un file, salva (`⌘ S`) — Prettier formatta automaticamente
3. Ricarica il browser (`⌘ R`); con Live Server si ricarica da solo
4. Se qualcosa si rompe, annulla con `⌘ Z` oppure ripristina dal backup

### Dove si trova cosa

| Voglio cambiare… | File |
|---|---|
| Colori, spazi, font | `app/assets/css/styles.css` (variabili in `:root`) |
| Nome e contatti | `app/assets/js/env.js` + `core.js` → `defaultSettings()` |
| Testi della dashboard | `app/assets/js/views.js` → `Views.dashboard` |
| Testi delle impostazioni | `app/assets/js/views2.js` → `Views.settings` |
| Comandi vocali | `app/assets/js/voice.js` → `Voice.execute` |
| Parola di attivazione | `app/assets/js/core.js` → `settings.voice.wakeWord` |
| Marche produttrici | `app/assets/js/brands.js` |
| Link di download | `app/assets/js/env.js` |
| Endpoint del server | `server/index.js` |

---

## 7. Usare i task già pronti

`⌘ ⇧ B` (Esegui build task) mostra i task del progetto:

1. **Avvia server Casa Diforti**
2. **Test automatici**
3. **Docker: build immagine**
4. **Docker: avvia stack**
5. **Crea ZIP del progetto**

Sono definiti in `.vscode/tasks.json`. Per aggiungerne uno: apri il file e copia un blocco.

Esecuzione test da terminale:
```bash
npm test
```
Output atteso: `Totale: 77  Superati: 77  Falliti: 0`.

---

## 8. Debug con punti di interruzione

1. Apri `server/index.js`
2. Clicca a sinistra del numero di riga 200 (compare un pallino rosso) → **breakpoint**
3. `F5` oppure menu **Esegui → Avvia debug**
4. Scegli **Debug server Node (Casa Diforti)**
5. Apri `http://localhost:8080`, l'esecuzione si ferma sul breakpoint
6. Usa il pannello **VARIABILI** per ispezionare, `F10` per passo-passo, `F5` per continuare

Per il browser: configurazione **Debug Chrome sull'app** (richiede Chrome installato).

Debug dell'interfaccia senza breakpoint: premi `F12` nel browser → **Console** e **Network**.

---

## 9. Git e GitHub da VS Code

### Primo collegamento
```bash
git config --global user.name "Diforti Giuseppe"
git config --global user.email "diforti@hotmail.it"
```

### Icona Source Control (`⌃ ⇧ G`)
- I file modificati appaiono con **M**
- Clicca **+** per mettere in stage
- Scrivi il messaggio (es. `Aggiunto nuovo termostato`) → **Commit**
- **Sync Changes** per inviare a GitHub

### Da terminale
```bash
git status
git add .
git commit -m "Modifica grafica schede"
git push
```

### Tornare indietro
```bash
git checkout -- app/assets/js/views.js    # annulla modifiche a un file
git log --oneline                          # elenco commit
git reset --hard HEAD                      # torna all'ultimo commit (ATTENZIONE)
```

---

## 10. Docker da VS Code

Dopo aver installato l'estensione Docker vedrai l'icona della balena nella barra laterale.

- **Containers** → tasto destro → Start / Stop / Logs / Inspect
- **Images** → tasto destro su `diforti-smart-home` → Run
- `⌘ ⇧ P` → **Docker: Build Image** → seleziona il Dockerfile

Da terminale integrato:
```bash
docker build -t diforti-smart-home:12.0.0 .
docker compose up -d
docker compose logs -f
```

Guida completa: `docs/GUIDA-DOCKER-DOCKGE.md`.

---

## 11. Modifiche tipiche, con esempi

### 11.1 Cambiare il colore principale
`app/assets/css/styles.css`, cerca `--accent` in `:root`:
```css
--accent:#2ee6d6;      /* cambia questo valore */
```
Salva e ricarica. Tutta l'app cambia accento.

### 11.2 Aggiungere una stanza di default
`app/assets/js/core.js` → `function defaultRooms()`:
```js
{ id: 'room_studio', name: 'Studio', icon: '💻', color: '#4d9dff', devices: 0 }
```

### 11.3 Aggiungere un comando vocale
`app/assets/js/voice.js` → dentro `execute(t, raw)`, prima di `return 'Non ho capito…'`:
```js
if (/(buona notte)/.test(t)) {
  Store.set('settings.alarm.mode', 'night');
  return 'Allarme inserito in modalità notte. Buonanotte.';
}
```

### 11.4 Aggiungere una marca
`app/assets/js/brands.js`, nel gruppo desiderato:
```js
{ n:"Nuova Marca", c:"Domotica pro", p:85, s:["Illuminazione"], note:"protocollo" },
```

### 11.5 Cambiare i link di download
`app/assets/js/env.js`:
```js
repoUrl: 'https://github.com/TUO-ACCOUNT/TUO-REPO',
releasesUrl: 'https://github.com/TUO-ACCOUNT/TUO-REPO/releases/latest',
```

### 11.6 Cambiare la porta del server
`server/index.js`: `const PORT = Number(process.env.PORT || 8080);`
oppure avvia con `PORT=8090 npm start`.

---

## 12. Errori e rimedi

| Messaggio | Significato | Rimedio |
|---|---|---|
| `command not found: code` | comando non installato | VS Code → Installa comando `code` nel PATH |
| `command not found: node` | Node assente | reinstalla Node LTS e riapri il terminale |
| `EADDRINUSE :8080` | porta occupata | `lsof -i :8080` poi `kill -9 PID`, oppure `PORT=8090 npm start` |
| `Cannot find module` | dipendenze mancanti | `npm install` |
| Pagina bianca | errore JS | `F12` → Console, leggi il messaggio |
| Live Server non ricarica | file non salvato | `⌘ S`, controllo "Auto Save" in File |
| Test falliti | modifica rotta | `git diff` per vedere cosa hai cambiato |

---

## 13. Scorciatoie da ricordare

| Tasto | Azione |
|---|---|
| `⌘ P` | apri file per nome |
| `⌘ ⇧ F` | cerca in tutto il progetto |
| `⌘ ⇧ B` | esegui task (build) |
| `F5` | avvia debug |
| `⌃ \`` | terminale |
| `⌘ S` | salva |
| `⌘ Z` / `⌘ ⇧ Z` | annulla / ripristina |
| `⌥ ↑` / `⌥ ↓` | sposta la riga |
| `⌘ D` | seleziona la parola successiva |
| `⌘ /` | commenta la riga |

---

## 14. Esercizio guidato completo (20 minuti)

1. **Apri** il progetto (`code ~/Sviluppo/diforti-smart-home`)
2. **Installa** le estensioni consigliate
3. **Avvia** `npm start`, apri `http://localhost:8080`
4. Dall'app: imposta un **codice di sicurezza**, poi **cambia il colore accento** in Impostazioni → Grafica
5. Apri `app/assets/css/styles.css`, cambia `--accent`, salva, ricarica: verifica il risultato
6. In `brands.js` **aggiungi una marca** inventata, ricarica, cercala in *Marche*
7. In `voice.js` **aggiungi** il comando `buona notte`
8. Esegui `npm test`: deve restare **77/77**
9. `git add . && git commit -m "Personalizzazione Diforti"`
10. `docker build -t diforti-smart-home:12.0.0 .` e `docker compose up -d`
11. Apri `http://localhost:8080`, verifica che i dati siano ancora presenti
12. Annulla la modifica del colore con `git checkout -- app/assets/css/styles.css`

Se hai completato i 12 punti, sai usare Visual Studio Code su questo progetto.

---

## Appendice — Visual Studio (Windows) e Visual Basic .NET

Nello ZIP trovi `windows-vbnet/`: soluzione **Visual Studio** con un'applicazione
VB.NET (Windows Forms) che:

- apre l'interfaccia web Casa Diforti in una finestra nativa
- mostra lo stato del server (`/api/health`)
- permette di avviare/fermare il server Node
- include la finestra di configurazione Tuya

### Aprire in Visual Studio (Windows)
1. Installa **Visual Studio 2022 Community** → carico di lavoro **Sviluppo desktop .NET**
2. Apri `windows-vbnet/DifortiSmartHome.sln`
3. `F5` per eseguire

Il file `README.md` dentro la cartella spiega ogni passaggio.
