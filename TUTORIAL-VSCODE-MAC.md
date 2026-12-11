# 🎬 Tutorial — Casa Diforti con Visual Studio Code su Mac
by Diforti Giuseppe · Orzinuovi (Bs) · 3791990551

> Hai detto di non saper usare Visual Studio Code: questa guida è scritta per te, passo passo, senza salti.

## Parte 1 — Installare Visual Studio Code su Mac
1. Vai su **https://code.visualstudio.com** e clicca **Download for Mac** (versione Apple Silicon se hai chip M1/M2/M3, altrimenti Intel).
2. Apri il file scaricato e **trascina Visual Studio Code nella cartella Applicazioni**.
3. Apri Visual Studio Code da Applicazioni. Se Mac chiede conferma, clicca **Apri**.

## Parte 2 — Aprire il progetto Casa Diforti
1. Scarica lo ZIP del progetto (vedi `download/LEGGIMI-DOWNLOAD.md`) e **scompatta** (doppio clic).
2. In Visual Studio Code: menu **File → Open Folder…** → seleziona la cartella `diforti-smart-home` → **Open**.
3. A sinistra vedi tutti i file: `index.html`, `css/style.css`, `js/app.js`, `Dockerfile`, `docker-compose.yml`, i manuali `.md`.

## Parte 3 — Eseguire l'app (vedere l'anteprima)
**Metodo semplice (consigliato):**
1. Installa l'estensione **Live Server**: clicca l'icona Estensioni (quadrati) a sinistra → cerca “Live Server” → **Install**.
2. Tasto destro su `index.html` → **Open with Live Server**. Si apre il browser con l'app 🎉
3. Premi **🎙️ Attiva voce**, consenti il microfono, di': “Casa Diforti”.

**Metodo terminale (alternativo):**
1. Menu **Terminal → New Terminal** (in basso).
2. Scrivi: `python3 -m http.server 8080` → Invio.
3. Apri il browser su `http://localhost:8080`. Per fermare: `Ctrl + C`.

## Parte 4 — Modificare l'app a tuo piacere
- **Testi e schermate**: modifica `index.html`.
- **Colori e grafica**: modifica `css/style.css` (cerca `--accent` per il colore principale).
- **Funzioni, voce, dispositivi**: modifica `js/app.js`.
- Dopo ogni modifica salva con **Cmd + S** e ricarica la pagina (Cmd + R).
- ⚠️ Fai sempre una copia di backup della cartella prima di modificare.

## Parte 5 — Struttura dei file (cosa fa cosa)
| File | A cosa serve |
|---|---|
| `index.html` | Tutte le schermate (Dashboard, Termostato, Dispositivi, Allarme, Voce…) |
| `css/style.css` | Grafica, colori, schede, screensaver |
| `js/app.js` | Logica: voce anti-loop, termostato, dispositivi, allarme, codice, cronologia |
| `Dockerfile` + `docker-compose.yml` | Installazione Docker/Dockge |
| `*.md` | Manuali e lezioni |

## Parte 6 — Video tutorial
Leggi **VIDEO-TUTORIAL-SCRIPT.md**: è il copione parola per parola per registrare (con QuickTime su Mac: File → Nuova registrazione schermo) un video che mostra tutto questo in 5 minuti.

## Parte 7 — Problemi frequenti
- **Pagina bianca**: ricarica (Cmd+R). Se persiste, controlla che il server sia attivo.
- **Microfono non funziona**: usa Chrome, consenti il microfono (icona lucchetto in barra indirizzi → Microfono → Consenti).
- **Ho perso i dati**: i dati sono nel browser (localStorage). Usa **Esporta backup JSON** regolarmente!
