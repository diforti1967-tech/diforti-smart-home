# VIDEO TUTORIAL — sceneggiatura completa
**Casa Diforti v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

> Questo documento è la **sceneggiatura pronta** del video tutorial.
> Puoi registrarlo con QuickTime (Mac), con OBS Studio (gratuito, anche Windows) o con lo
> schermo dell'iPhone. Ogni capitolo indica: durata, cosa mostrare, cosa dire, cosa scrivere a schermo.
> Totale: circa 18 minuti.

---

## Impostazione della registrazione

| Voce | Valore |
|---|---|
| Risoluzione | 1920×1080 (o 2560×1440) |
| Frequenza | 30 fps |
| Audio | microfono, 48 kHz |
| Formato | MP4 (H.264) |
| Sfondo | stanza silenziosa, notifiche disattivate |
| Browser | Chrome a schermo intero, zoom 110% |
| Tema app | Diforti Deep, accento ciano |

Consiglio: registra a blocchi da 60–90 secondi, poi monta. Se sbagli una frase, riparti dal blocco.

---

## CAPITOLO 0 — Sigla (0:00 – 0:12)

**Mostra:** la schermata di avvio di Casa Diforti (logo, titolo, barra di caricamento).

**Testo a schermo:**
```
CASA DIFORTI
Diforti Smart Home v12.0.0
by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
```

**Voce fuori campo:**
> «Casa Diforti: la piattaforma professionale che governa tutta la tua casa digitale.»

---

## CAPITOLO 1 — Cos'è e cosa serve (0:12 – 1:20)

**Mostra:** la dashboard che si compone, poi panoramica veloce delle 14 voci del menu.

**Testo a schermo:** `Tuya · Shelly · Matter · KNX · 214 marchi`

**Voce:**
> «Casa Diforti offre un’interfaccia per dispositivi e stanze; Tuya OpenAPI e alcuni dispositivi
> Shelly dispongono di adapter. Il catalogo elenca molte marche, ma non garantisce il controllo di
> ogni modello. La PWA si può installare su browser compatibili di iPhone, iPad, Mac, Windows e Android.»

---

## CAPITOLO 2 — Installazione su Mac con Visual Studio Code (1:20 – 4:00)

**Mostra:** schermata del Mac, si apre Safari, si scarica Node.js, si scompatta lo ZIP.

**Passi visualizzati:**
1. `code.visualstudio.com` → Download per macOS
2. Trascina VS Code in Applicazioni
3. `nodejs.org` → LTS → installa
4. Terminale: `cd ~/Sviluppo/diforti-smart-home`
5. `code .`
6. In VS Code: `⌘ ⇧ X` → Installa estensioni consigliate
7. `⌃ \`` → `npm start`
8. Apri `http://localhost:8080`

**Voce:**
> «Apriamo il progetto in Visual Studio Code. Nella barra laterale vediamo la cartella app,
> che è l'interfaccia, e la cartella server, che parla con Tuya e con Shelly.
> Apriamo il terminale integrato e scriviamo npm start. Il server parte e ci dice l'indirizzo.»

**Testo a schermo:** `npm start` → `http://localhost:8080`

---

## CAPITOLO 3 — Codice di sicurezza (4:00 – 5:00)

**Mostra:** la finestra che chiede il nuovo codice.

**Testo a schermo:** `Codice iniziale 000000 · dopo il reset torna sempre 000000`

**Voce:**
> «Al primo avvio l'app chiede di impostare il codice di sicurezza.
> Il codice predefinito è zero zero zero zero zero zero.
> Puoi cambiarlo subito oppure mantenerlo e modificarlo dopo, da Impostazioni, Sicurezza.
> Se un giorno ripristini le impostazioni, il codice torna sempre a zero zero zero zero zero zero
> e l'app ti chiede automaticamente di impostarne uno nuovo.»

---

## CAPITOLO 4 — Assistente vocale (5:00 – 7:30)

**Mostra:** pulsante microfono, overlay con l'orbita luminosa, onda audio, risposta.

**Testo a schermo:** `Wake word: “Casa Diforti” · richiede microfono e pagina attiva · best effort`

**Da mostrare in sequenza:**
1. «Casa Diforti» → l'orbita si illumina
2. «Casa Diforti, accendi la luce del soggiorno» → la luce si accende nella dashboard
3. «Casa Diforti, imposta il termostato a 21 gradi» → il quadrante si muove
4. «Casa Diforti, disinserisci l'allarme zero zero zero zero zero zero» → allarme disinserito
5. Pausa di 3 secondi senza parlare → **l'assistente non parla**: dimostra che non risponde in continuazione

**Voce:**
> «L’assistente vocale usa le API messe a disposizione dal browser. Concedi il microfono e mantieni
> la pagina attiva: i browser possono sospendere l’ascolto in background. Wake word e anti-ripetizione
> sono best effort; verifica anche le impostazioni privacy del browser.»

---

## CAPITOLO 5 — Tuya e Shelly (7:30 – 9:40)

**Mostra:** vista Integrazioni, inserimento credenziali, verifica, sincronizzazione.
Poi sezione Shelly con IP e scansione rete.

**Testo a schermo:** `iot.tuya.com → Cloud → Development → Access ID / Access Secret`

**Voce:**
> «Per Tuya andiamo su iot.tuya.com, creiamo un progetto Cloud, e prendiamo Access ID e Access Secret.
> Li inseriamo qui e premiamo Verifica connessione. Il server firma la richiesta in HMAC SHA 256,
> scarica l'elenco e noi importiamo tutti i dispositivi con un clic.
> Per Shelly basta l'indirizzo IP: la piattaforma usa le API locali Gen1 e Gen2, senza cloud.»

---

## CAPITOLO 6 — Dispositivi e grafica (9:40 – 11:40)

**Mostra:** aggiunta di un dispositivo, tutte e quattro le schede del modulo,
poi il cambio di stile scheda con anteprima live.

**Testo a schermo:** `8 stili: card · glass · neon · minimal · solid · wide · compact · luxury`

**Voce:**
> «Ogni dispositivo ha un modulo completo: nome, categoria, stanza, marca tra duecentoquattordici
> oppure scritta a mano, modello, protocollo, IP, MAC, firmware, funzioni e grafica.
> La grafica si può cambiare per singolo dispositivo: otto stili, icona personalizzata,
> colore di accento, con anteprima immediata.»

---

## CAPITOLO 7 — Allarme: la centrale la inserisci tu (11:40 – 13:20)

**Mostra:** vista Allarme vuota, clic su **+ Centrale**, compilazione con marca Inim,
modello SmartLiving 1050, 16 zone, protocollo IP, indirizzo. Poi inserimento zona.
Poi tastierino: codice, inserimento, disinserimento.

**Testo a schermo:** `Nessuna centrale di esempio · i dati li inserisci tu`

**Voce:**
> «Qui c'è un punto importante: la piattaforma non crea centrali di esempio.
> La centrale la inserisci tu, con marca, modello, zone, partizioni, protocollo e indirizzo.
> Poi aggiungi le zone e usi il tastierino o la voce per inserire e disinserire.»

---

## CAPITOLO 8 — Schermata di riposo (13:20 – 14:00)

**Mostra:** pulsante luna, schermata con ora gigante, data completa, nome, stato.

**Testo a schermo:** `Ora · Data · Casa Diforti · Diforti Giuseppe · Orzinuovi (BS)`

**Voce:**
> «Con un tocco lo schermo va in riposo: ora, data completa, nome della casa e stato dell'impianto.
> Si riattiva toccando, e parte anche da sola dopo due minuti di inattività.»

---

## CAPITOLO 9 — Registro (14:00 – 14:40)

**Mostra:** vista Registro con tutte le voci, filtro, eliminazione di una voce, export CSV.

**Voce:**
> «Ogni azione è registrata: aggiunte, modifiche, comandi, eliminazioni, con data e ora.
> Puoi filtrare, eliminare singole voci ed esportare tutto in CSV per Excel.»

---

## CAPITOLO 10 — Docker e Dockge (14:40 – 17:00)

**Mostra:** terminale con `docker build`, poi Dockge nel browser, creazione stack, deploy, log.

**Testo a schermo:** `docker build -t diforti-smart-home:12.0.0 .` → `docker compose up -d`

**Voce:**
> «Con Docker la piattaforma gira su qualsiasi computer o NAS.
> Costruiamo l'immagine, avviamo lo stack e i dati restano nel volume.
> Su Dockge creiamo un nuovo stack, incolliamo il file compose, premiamo Deploy
> e la piattaforma è online con i log in tempo reale.»

---

## CAPITOLO 11 — Installazione sul telefono (17:00 – 17:40)

**Mostra:** iPhone, Safari, URL del server, Condividi, Aggiungi alla schermata Home, icona che appare.

**Voce:**
> «Sull'iPhone apriamo l'indirizzo del server in Safari, condividi, aggiungi alla schermata Home.
> Da adesso è un'app vera, a schermo intero, che funziona anche senza connessione.»

---

## CAPITOLO 12 — Chiusura (17:40 – 18:00)

**Mostra:** dashboard, poi la sigla.

**Testo a schermo:**
```
CASA DIFORTI · Diforti Smart Home
by Diforti Giuseppe
Orzinuovi (BS) · 379 1990551 · diforti@hotmail.it
Test: 77/77 superati
```

**Voce:**
> «Casa Diforti. Tutta la casa, sotto controllo. Diforti Giuseppe, Orzinuovi.»

---

## Materiale di supporto per la registrazione

### Elenco delle inquadrature
1. Sigla (schermata splash)
2. Dashboard completa
3. Menu laterale in scorrimento
4. Modale codice sicurezza
5. Overlay vocale che si illumina
6. Luce che si accende nella scheda
7. Quadrante termostato che si muove
8. Integrazioni Tuya (campi compilati)
9. Integrazioni Shelly (IP + scansione)
10. Modulo dispositivo, scheda Grafica
11. Anteprima degli 8 stili
12. Allarme con centrale appena inserita
13. Tastierino allarme
14. Screensaver con orologio
15. Registro con cronologia
16. Terminale Docker
17. Dockge: nuovo stack + deploy + log
18. iPhone: aggiunta alla Home

### Frasi brevi da usare come sottotitoli
- «214 marchi catalogati; la compatibilità reale dipende dai driver e dal modello»
- «Ascolto vocale best effort quando la pagina è attiva»
- «Filtro anti-ripetizione»
- «Puoi inserire l’anagrafica della tua centrale; non è un driver hardware»
- «Dopo il reset il PIN torna a 000000»
- «Archivio ZIP locale in downloads/»
- «86 test UI e 33 test server superati; non sono test su hardware reale»

### Musica
Base strumentale soft, volume al 15% sotto la voce, dissolvenza finale.

### Esportazione
- H.264, 1080p, 30 fps, bitrate 8–10 Mbps
- Audio AAC 192 kbps
- Nome file: `casa-diforti-tutorial-v12.mp4`
- Carica su YouTube (non elencato) e metti il link in `app/assets/js/env.js` →
  aggiungi al volo una voce nella vista Download.
