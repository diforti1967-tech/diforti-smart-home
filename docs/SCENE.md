# Scene della casa

La voce **Scene** nel menu crea gruppi di azioni manuali per uno o più dispositivi già registrati.
Esempi di nomi: “Esco”, “Lettura”, “Buonanotte”. Le scene non creano automazioni orarie: per quelle
usa il modulo **Automazioni**.

## Creare una scena

1. Apri **Scene → Crea scena**.
2. Inserisci il nome e un’icona.
3. Premi **Aggiungi azione** per ogni dispositivo da comandare.
4. Per ogni riga scegli dispositivo e comando; usa **×** per rimuovere una riga.
5. Premi **Salva scena**. La scena compare nella vista e nella sezione “Scene rapide” della dashboard.
6. Premi **Esegui** per richiamarla, **Modifica** per cambiarla o **Elimina** per rimuoverla.

Le scene vengono salvate nel profilo locale ed esportate nei backup. Un aggiornamento compatibile
migra i campi senza eliminare le scene. L’esecuzione invia i comandi sequenzialmente; se un dispositivo
non è raggiungibile, alcuni comandi potrebbero non riuscire. Verifica lo stato prima di affidarti alla
scena.

## Limiti e sicurezza

Le azioni disponibili dipendono dalla categoria e dall’integrazione del dispositivo. Un dispositivo
inserito manualmente può avere solo stato dimostrativo; la sua presenza non garantisce un controllo
fisico. Le scene non sono sistemi certificati di sicurezza e non vanno usate per comandare centrali
allarme reali. Il supporto di parametri come colore, posizione e setpoint varia per adapter; per ora
la scena standard non offre un editor generico di payload per ogni protocollo.
