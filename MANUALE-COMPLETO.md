# 📖 Manuale Completo — Casa Diforti Smart Home
by Diforti Giuseppe · Orzinuovi (Bs) · 3791990551 · diforti@hotmail.it

## 1. Primo avvio
1. Apri l'app. Ti verrà chiesto il **codice di sicurezza**: impostane uno nuovo (6 cifre) oppure mantieni `000000`.
2. Vai in **Dispositivi → ➕ Aggiungi dispositivo** e inserisci i TUOI dispositivi (nessun esempio precaricato).
3. In **Centrale Allarme → ➕ Inserisci la tua centrale** inserisci la TUA centrale (marca, modello, zone). Nessuna centrale di esempio è stata creata.
4. In **Tuya & Shelly** inserisci le credenziali.
5. In **Assistente Vocale** premi **Attiva voce**, consenti il microfono, di': **“Casa Diforti”**.

## 2. Assistente vocale (anti-loop)
- Parola di attivazione: **“Casa Diforti”** (modificabile in Assistente Vocale).
- Dopo la parola: “Sono qui, dimmi pure.” → poi di' il comando.
- **Non risponde in continuazione**: dopo ogni risposta attende 4 secondi e ignora comandi identici ripetuti; mentre parla il microfono è in pausa.
- Sensibilità: slider in Assistente Vocale (più alta = più sensibile; le frasi con bassa confidenza vengono ignorate per evitare falsi trigger).
- Comandi: accendi/spegni [dispositivo], imposta la temperatura a 22 gradi, che temperatura c'è, che ore sono, attiva/disattiva l'allarme codice 000000.
- Browser consigliati: Chrome/Edge (miglior riconoscimento), Safari recente. Senza microfono puoi scrivere il comando nel campo dedicato.

## 3. Termostato
Dial grafico: tocchi − / + per il target, modalità Auto/Caldo/Freddo/Off, umidità, programma orario. Tutto salvato automaticamente.

## 4. Dispositivi — controllo totale
Per ogni dispositivo: accendi/spegni, livello (slider), modifica completa (nome, tipo, marca, stanza, IP/ID, note), grafica scheda (colore, icona, stile vetro/pieno/minimale, dimensione), elimina. Cerca e filtra per tipo (luce, presa, tapparella, sensore, telecamera, serratura, clima, altro).

## 5. Allarme e codice di sicurezza
- Codice predefinito: **000000**. Modificalo in Impostazioni → Codice di Sicurezza.
- **Reset impostazioni**: elimina dispositivi e configurazioni, ma il codice torna sempre a **000000** e l'app ti chiede di impostarne uno nuovo.
- Con la voce: “Casa Diforti, disattiva l'allarme codice 000000”.

## 6. Marche & Guide
28+ marche mondiali (Tuya, Shelly, Hue, Aqara, Fibaro, KNX, Ajax, Matter, HomeKit, Alexa, Google, ecc.): cerca la marca e leggi la guida per configurazione e aggiornamento firmware.

## 7. Grafica
Impostazioni → Grafica: tema scuro/chiaro, colore accento, densità schede, timeout screensaver. Per singolo device: colore/icona/stile/dimensione scheda.

## 8. Screensaver
Dopo il timeout (default 60s) mostra ora, data e “Casa Diforti”. Tocca per svegliarlo. Pulsante 🖥️ per attivarlo subito.

## 9. Cronologia, backup, aggiornamenti
- Cronologia: ogni modifica è registrata (data/ora, azione, dettaglio), esportabile in JSON.
- Backup: Impostazioni → Esporta backup JSON / Importa backup. Aggiornando l'app i dati non si perdono.
- Reset: vedi §5.

## 10. Installazione su tutti i device
- **iPhone/iPad**: Safari → Condividi → Aggiungi a schermata Home.
- **Android**: Chrome → ⋮ → Aggiungi a schermata Home.
- **Mac/PC**: apri index.html oppure server locale o Docker (vedi LEZIONE-DOCKER-DOCKGE.md).
