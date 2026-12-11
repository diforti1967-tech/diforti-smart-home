# 🏠 Casa Diforti — Smart Home Professionale

**by Diforti Giuseppe · Orzinuovi (Bs) · 3791990551 · diforti@hotmail.it**

Piattaforma smart home professionale, grafica digitale, per **Mac, PC, iPhone, Android, tablet** — senza installazioni complicate.

## ✨ Cosa fa
- 🎙️ **Assistente vocale “Casa Diforti”** sempre in ascolto (come Alexa), super sensibile, **anti-loop**: risponde una sola volta per comando, non in continuazione.
- 🌡️ **Termostato ambiente** grafico professionale (dial SVG, modalità, programma, umidità).
- 💡 **Controllo totale dispositivi**: luci, prese, tapparelle, sensori, telecamere, serrature, clima — aggiungi, modifica, elimina, configura senza limiti.
- 🚨 **Centrale allarme**: nessun esempio precaricato — **la inserisci tu** (marca, modello, zone). Attivazione/disattivazione con PIN e con voce + codice.
- 🔐 **Codice di sicurezza** predefinito `000000`, modificabile in Impostazioni. Dopo un reset torna sempre `000000` e l'app chiede di impostarne uno nuovo.
- 🔌 **Moduli Tuya & Shelly** con credenziali, test connessione e guide.
- 🏷️ **28+ marche mondiali** con guida passo passo per configurazione e aggiornamento firmware.
- 🎨 **Grafica schede modificabile** per ogni device (colore, icona, stile, dimensione) + tema scuro/chiaro e colore accento.
- 🖥️ **Screensaver** con ora, data e nome “Casa Diforti”.
- 🕘 **Cronologia** completa di tutte le modifiche, esportabile.
- 💾 **Backup JSON** export/import: aggiorni l'app senza perdere i dati.

## 🚀 Avvio rapido (senza Docker)
1. Scarica lo ZIP (vedi `download/LEGGIMI-DOWNLOAD.md` — link GitHub Releases, soluzione al download Arena).
2. Scompatta la cartella.
3. Apri `index.html` nel browser **oppure** avvia un server locale:
   ```bash
   python3 -m http.server 8080
   ```
   poi apri `http://localhost:8080`
4. Al primo avvio imposta il codice di sicurezza (o mantieni `000000`).
5. Premi **🎙️ Attiva voce**, consenti il microfono e di': **“Casa Diforti”**.

> 📱 Su iPhone/Android: apri la pagina in Safari/Chrome → *Condividi → Aggiungi a schermata Home*.

## 🐳 Docker / Dockge
Vedi **LEZIONE-DOCKER-DOCKGE.md** (lezione completa passo passo). In breve: in Dockge crea uno Stack con `docker-compose.yml` → Deploy → apri `http://IP-SERVER:8080`.

## 📚 Manuali nel progetto
- **MANUALE-COMPLETO.md** — manuale d'uso completo
- **TUTORIAL-VSCODE-MAC.md** — come aprire/modificare con Visual Studio Code su Mac (anche se non sai usarlo)
- **LEZIONE-DOCKER-DOCKGE.md** — lezione Docker + Dockge passo passo
- **VIDEO-TUTORIAL-SCRIPT.md** — copione per registrare il video tutorial

## ⚠️ Nota onesta su Tuya/Shelly e voce
L'assistente vocale usa le API native del browser (Web Speech). Per il controllo **reale** di Tuya/Shelly servono le tue credenziali e la rete locale (le guide sono integrate nell'app). Nessun dato viene inviato a server esterni: tutto resta sul tuo dispositivo.
