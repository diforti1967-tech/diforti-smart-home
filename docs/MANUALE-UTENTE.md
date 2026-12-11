# MANUALE UTENTE — Casa Diforti
**Diforti Smart Home v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551 · diforti@hotmail.it

---

## Indice
1. Primo avvio e codice di sicurezza
2. Dashboard
3. Dispositivi
4. Termostato professionale
5. Videosorveglianza
6. Centrale di allarme (la inserisci tu)
7. Energia
8. Assistente vocale
9. Integrazioni Tuya e Shelly
10. Marche e compatibilità
11. Grafica personalizzabile
12. Registro e cronologia
13. Impostazioni
14. Schermata e screensaver
15. Backup e aggiornamenti
16. Domande frequenti
17. Scene della casa

---

## 1. Primo avvio e codice di sicurezza

Al primo avvio l'app chiede di **impostare il codice di sicurezza**.

- Codice predefinito: **000000**
- Puoi mantenere `000000` (pulsante *Mantieni 000000*) e cambiarlo dopo.
- Il codice non viene memorizzato letteralmente in chiaro nello stato locale; l’hash leggero non è una protezione crittografica forte e non sostituisce l’autenticazione dell’account o del server.
- **Dopo un ripristino delle impostazioni il codice torna sempre a 000000** e l'app
  chiede automaticamente di impostarne uno nuovo.

Dove si cambia: **Impostazioni → Sicurezza → Codice di sicurezza generale**
(serve il codice attuale + nuovo codice ripetuto due volte, 6–12 cifre).

### Codice allarme
Separato dal codice generale, parte anch'esso da `000000`.
Si modifica in **Impostazioni → Sicurezza → Codice allarme** oppure dal pulsante
*Modifica codice allarme* nella vista Allarme.

> Se dimentichi il codice: Impostazioni → Sicurezza → *Ripristino totale*.
> Il codice torna a `000000` e ti viene chiesto di impostarne uno nuovo.

---

## 2. Dashboard

- Saluto con nome proprietario, data completa italiana e ora
- Meteo Orzinuovi (stima locale, nessuna chiamata esterna)
- KPI: dispositivi totali, attivi, potenza W, energia kWh del giorno
- Riquadro sicurezza con stato allarme
- **Termostato ambiente** con quadrante grafico
- Scene rapide
- Dispositivi preferiti
- Stanze
- Anteprima telecamere
- Attività recente

Pulsanti in alto: menu, meteo, assistente vocale, **ingrandisci schermo (⛶)**,
**screensaver (☾)**, profilo.

---

## 3. Dispositivi

**+ Aggiungi dispositivo** apre il modulo completo in 4 schede:

1. **Generale** — nome, categoria (25 disponibili), stanza, **marca** (214 in elenco + testo libero),
   modello, note, preferito in dashboard
2. **Connessione** — integrazione (Tuya, Shelly, Home Assistant, MQTT, Matter, KNX, Modbus…),
   protocollo (Wi-Fi, LAN, Zigbee, Z-Wave, Matter, Thread, KNX, RS485, Modbus, cloud, BLE, 433 MHz),
   IP, MAC, firmware, ID dispositivo
3. **Funzioni** — luminosità, temperatura, setpoint, modo, batteria, potenza nominale,
   elenco azioni disponibili per quella categoria
4. **Grafica** — stile scheda, icona, colore, anteprima live

Ricerca e filtri per categoria. Clic su una scheda = dettaglio completo con:
stato, connessione, temperature, potenza, energia, batteria, segnale, IP, MAC, firmware,
integrazione, protocollo, ultimo contatto, **mappatura Home Assistant / MQTT / Matter / Alexa / Google / HomeKit**.

Azioni: accendi/spegni, +1°/−1°, grafica, verifica, configura, elimina.

---

## 4. Termostato professionale

La vista **Termostati** mostra per ogni termostato:

- **Quadrante SVG** con 50 tacche, arco gradiente e alone luminoso
- Temperatura rilevata in grande, setpoint, modo, umidità
- Pulsanti − / ⏻ / +
- Righe di stato: temperatura, setpoint, modo, ventola, batteria
- Selettore modo: `heat` `cool` `auto` `off`
- Pulsanti: Configura, Grafica, Programmazione

La **programmazione settimanale** mostra le fasce orarie per ogni giorno (Lun–Dom).
Il motore interno simul/applica le variazioni e, con l'integrazione attiva,
sincronizza il setpoint su Tuya (`temp_set`) o Shelly.

---

## 5. Videosorveglianza

**+ Aggiungi telecamera**:
nome, marca (datalist con tutti i produttori di telecamere/NVR), stanza, protocollo
(RTSP, ONVIF, HTTP, HLS, WebRTC), URL stream, URL snapshot, IP, NVR,
interruttori per attiva, PTZ, visione notturna, rilevamento movimento.

I browser non riproducono RTSP: usa l'URL snapshot per l'anteprima e il server Docker
per convertire RTSP in HLS. In `docs/COMPATIBILITA-MARCHE.md` trovi gli URL tipici
Hikvision, Dahua, Axis, Reolink, Tapo, Imou, Ezviz, UniFi.

---

## 6. Centrale di allarme (la inserisci tu)

> **Questa piattaforma non crea centrali di esempio.** Le centrali le inserisci tu come anagrafica.
> Al momento non è incluso un driver certificato per comandare centrali reali: stato allarme e test sirene
> sono simulazioni locali. Non usare questa app come sistema di sicurezza e non affidarle l’inserimento
> o disinserimento reale del tuo impianto.

### Inserire una centrale
**Allarme → + Centrale**, oppure dal riquadro *Nessuna centrale inserita*:

| Campo | Esempio |
|---|---|
| Nome impianto | Centrale casa Orzinuovi |
| Marca | Inim / Paradox / Tecnoalarm / Ajax / Satel / Risco / Bentel… |
| Modello | SmartLiving 1050, EVO192, KYO 320 |
| Protocollo | IP, RS485, GSM/4G, Wi-Fi, LAN+Cloud, Modbus, KNX |
| Numero zone | 16 |
| Partizioni | 2 |
| IP / Porta | 192.168.1.80 / 8000 |
| Numero di serie | … |
| Note | codici installatore, schede, contatti |

Le centrali inserite compaiono nell’elenco per consultazione/modifica/eliminazione. Il campo stato
è un dato locale e non è un controllo di reachability. Ogni operazione è registrata in cronologia.

### Zone e sensori
**+ Zona**: nome, tipo (movimento, contatto porta/finestra, perimetrale, fumo, acqua,
vibrazione, sirena, tastiera), numero zona, collegamento opzionale a un dispositivo smart.

### Simulazione interfaccia (solo locale)
La schermata consente di provare i flussi di selezione e tastierino. Un’azione modifica soltanto i dati
locali dell’app: non invia comandi a una centrale, sensore o sirena reale. “Simula test” non attiva
hardware. Non usare questi pulsanti per proteggere persone o proprietà.

### Eventi
Gli eventi mostrati sono registrazioni locali dei flussi UI, non eventi verificati dalla centrale reale.

---

## 7. Energia

- Potenza istantanea (W), consumo del giorno (kWh), costo del giorno (€), previsione mese
- Curva di carico 24 ore
- Ripartizione per stanza con barre
- Tabella dispositivi con misura: stato, potenza, corrente, energia, costo

Il prezzo €/kWh si imposta in **Impostazioni → Generale**.

---

## 8. Assistente vocale

### Attivazione
Di’ **“Casa Diforti”**. Varianti accettate:
`casa diforti`, `ok casa diforti`, `ehi casa diforti`, `hey casa diforti`, `casa di forti`.

L’ascolto continuo è subordinato alle API e ai permessi del browser. La pagina deve rimanere aperta
in primo piano; iOS/Android possono sospenderla quando è in background o a schermo bloccato. La soglia
e il guadagno non garantiscono un riconoscimento accurato in ogni stanza o dispositivo. Non è un
assistente always-on autonomo.

### Risponde una sola volta
- Dopo la risposta torna in attesa senza ripetere
- Anti-eco: non ascolta mentre parla
- Anti-ripetizione: la stessa frase non viene detta due volte entro 6 secondi
- Anti-comando doppio: comando identico ignorato entro 2,5 secondi

### Comandi principali

| Di’ | Fa |
|---|---|
| Casa Diforti, accendi la luce del soggiorno | accende la luce corrispondente |
| Casa Diforti, spegni tutte le luci | spegne tutte le luci e prese |
| Casa Diforti, imposta il termostato a 21 gradi | setpoint 21 °C |
| Casa Diforti, che temperatura c'è in casa? | legge i sensori |
| Casa Diforti, inserisci l'allarme | cambia lo stato dimostrativo locale dopo conferma |
| Casa Diforti, disinserisci l'allarme 000000 | cambia lo stato dimostrativo locale; non comanda centrali fisiche |
| Casa Diforti, imposta il codice 123456 | cambia PIN e codice allarme |
| Casa Diforti, quanta energia ho consumato oggi? | report energia |
| Casa Diforti, che tempo fa? | meteo Orzinuovi |
| Casa Diforti, che ore sono? | ora |
| Casa Diforti, mostra le telecamere | apre la vista |
| Casa Diforti, attiva scena Notte | esegue la scena |
| Casa Diforti, spegni lo schermo | screensaver |
| Casa Diforti, ingrandisci lo schermo | fullscreen |

### Regolazione
**Assistente** o **Impostazioni → Voce**:
parola di attivazione, lingua, sensibilità (20–100%), soglia rumore,
ascolto continuo, risposta parlata, una risposta per comando.

**Test**: pulsante *Test riconoscimento* esegue 6 controlli interni.

> Il riconoscimento usa l’API del browser/sistema. Il browser o il sistema operativo può inoltrare l’audio
> al proprio servizio: verifica privacy e condizioni del produttore. Casa Diforti non salva registrazioni.
> Supporto, wake word e anti-ripetizione sono best effort e dipendono dal browser.

---

## 9. Integrazioni Tuya e Shelly

### Tuya / Smart Life
1. Vai su **iot.tuya.com** → crea un account sviluppatore
2. **Cloud → Development → Create Cloud Project**
3. Regione: *Europe* (per l'Italia)
4. Ottieni **Access ID** e **Access Secret**
5. Nel progetto: **Devices → Link Tuya App Account** → scansiona il QR con l'app Smart Life
6. In Casa Diforti: **Integrazioni → Client ID / Client Secret / Regione → Salva → Verifica**
7. **Sincronizza** e poi **Importa dispositivi**

La firma è **HMAC-SHA256** ufficiale Tuya:
`sign = HMAC_SHA256(clientId + accessToken + t + nonce + stringToSign, secret)`
con `stringToSign = METHOD + "\n" + SHA256(body) + "\n\n" + path`.

Senza server Docker la firma viene calcolata e verificata nel browser, ma la chiamata
cloud può essere bloccata dal CORS: il server Docker risolve il problema firmando lato server.

### Shelly (Allterco)
- Modalità **Locale (LAN)** consigliata
- Inserisci IP del dispositivo: `192.168.1.50`
- Gen2/Gen3 usano RPC (`/rpc/Switch.Set`), Gen1 usa `/relay/0?turn=on`
- **Scansiona rete locale** (con Docker) trova tutti i Shelly della rete
- + Inserisci IP per aggiunta manuale immediata

### Altri ecosistemi
Home Assistant, MQTT, Matter/Thread, Alexa, Google Home, HomeKit, KNX, Modbus TCP:
interruttori nella vista Integrazioni, con i parametri di connessione.

---

## 10. Marche e compatibilità

La vista **Marche** elenca **214 produttori** divisi per categoria:

Ecosistemi · Domotica pro · Allarme · Videosorveglianza · Clima · Illuminazione ·
Energia · Accessi · Tende · Elettrodomestici · Robot · Sensori · Audio · Rete · Design IT.

Ricerca istantanea per nome. Ogni campo marca dei moduli accetta **testo libero**:
puoi inserire qualsiasi produttore non presente.

Elenco dettagliato con protocolli e API: `docs/COMPATIBILITA-MARCHE.md`.

---

## 11. Grafica personalizzabile

### Globale
**Impostazioni → Grafica**: tema (Diforti Deep, Midnight OLED, Daylight),
accento (ciano, viola, ambra, ghiaccio), stile schede globale.

### Per dispositivo
Pulsante **Grafica** sulla scheda o nel dettaglio:
`card` · `glass` · `neon` · `minimal` · `solid` · `wide` · `compact` · `luxury`
+ icona personalizzata + colore accento, con anteprima live.

### Anteprima
La scheda Impostazioni → Grafica mostra tutte le 8 varianti in tempo reale.

---

## 12. Registro e cronologia

**Registro** contiene ogni evento con: data e ora, azione, oggetto, dettaglio, livello.

Azioni registrate: aggiunta, modifica, eliminazione, comandi, scene, automazioni,
allarme, integrazioni, sicurezza, backup, reset.

- **Filtro** di ricerca istantaneo
- **Elimina** singola voce (l'eliminazione stessa viene registrata)
- **Esporta CSV** (compatibile Excel, separatore `;`)
- **Elimina cronologia** (con conferma)

Limite: 500 voci, le più vecchie vengono rimosse automaticamente.

---

## 13. Impostazioni

| Scheda | Contenuto |
|---|---|
| Generale | proprietario, indirizzo, telefono, email, nome app, unità, prezzo energia, valuta, densità |
| Sicurezza | codice generale, codice allarme, sessioni, doppia conferma, ripristino totale |
| Grafica | tema, accento, stile schede, anteprima |
| Voce | wake word, lingua, sensibilità, soglia rumore, interruttori |
| Schermata | inattività, stile, meteo, stato, anteprima |
| Backup e dati | export JSON, import JSON, allineamento schema, backup automatico, dati tecnici |
| Manutenzione | tabella firmware/ultimo contatto/verifica per ogni dispositivo |
| Informazioni | versione, compatibilità, contatti, link download |

---

## 14. Schermata e screensaver

Il pulsante **☾** in alto (o `Casa Diforti, spegni lo schermo`) mostra:

- **Ora** gigante (formato 24 h)
- **Data completa** in italiano (es. *Giovedì 11 Dicembre 2026*)
- Nome **Casa Diforti**
- Proprietario e città: *Diforti Giuseppe · Orzinuovi (BS)*
- Stato impianto: dispositivi attivi e stato allarme
- Sfondo aurora animato, cursore nascosto
- *Tocca per riattivare* oppure `Esc`

Si attiva anche automaticamente dopo il tempo impostato (default 120 s).

---

## 15. Backup e aggiornamenti

### Backup
**Impostazioni → Backup e dati → Scarica backup JSON**.
Contiene tutto: dispositivi, stanze, telecamere, scene, automazioni, impostazioni, cronologia.

### Ripristino
**Importa backup** → seleziona il file → *Importa*.
I dati vengono **integrati** (nessun dispositivo perso).

### Aggiornamenti senza perdita dati
Lo stato ha un numero di versione (`SCHEMA_VERSION`). All'avvio i dati vengono
**migrati** aggiungendo solo i campi nuovi: nessuna cancellazione.
Pulsante *Allinea schema dati* per forzare la migrazione.

### Backup sul server (Docker)
L'app salva automaticamente lo stato in `/data/state-backup.json`
e mantiene gli ultimi 10 backup versionati.

---

## 16. Domande frequenti

**L'assistente non sente.**
Controlla i permessi microfono nel browser, alza la sensibilità a 95,
riduci la soglia rumore. Su iPhone il microfono richiede un tocco iniziale.

**L'assistente risponde più volte.**
Verifica che *Una risposta per comando* sia attivo (default).
L'anti-ripetizione blocca frasi identiche entro 6 secondi.

**Tuya non si connette.**
Oltre alla firma serve il server Docker attivo, perché il browser blocca le chiamate
cross-origin verso `openapi.tuyaeu.com`. Avvia `docker compose up -d`.

**Ho perso il codice.**
Ripristino totale: torna `000000` e l'app chiede un nuovo codice.

**I dati restano se aggiorno l'app?**
Sì. Le migrazioni sono additive. Fai comunque un backup prima di ogni aggiornamento.

**Funziona senza internet?**
Sì, l'app è offline-first (PWA con service worker). Solo Tuya/Shelly reali richiedono la rete.
