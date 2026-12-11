# CASA DIFORTI — Applicazione Windows (VB.NET / Visual Studio)

**by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551 · diforti@hotmail.it**

Questa cartella contiene l'applicazione desktop **Windows Forms** in **Visual Basic .NET**
che apre e controlla la piattaforma Casa Diforti sul tuo PC Windows.

---

## Cosa fa

- Apre l'interfaccia web Casa Diforti in una **finestra nativa** (WebView)
- Mostra lo stato del server in tempo reale (`/api/health` ogni 5 s)
- **Avvia e arresta** il server Node.js con un pulsante
- Apre la configurazione **Tuya** (Client ID / Secret / regione) e li invia al server
- Log integrato con tutti gli eventi

---

## Requisiti

1. **Windows 10 o 11**
2. **Visual Studio 2022 Community** (gratuito) con carico di lavoro
   *Sviluppo desktop .NET*
   → https://visualstudio.microsoft.com/it/vs/community/
3. **.NET 8 SDK** (Visual Studio lo include; altrimenti https://dotnet.microsoft.com/download)
4. **Node.js LTS** installato (https://nodejs.org) per far girare il server

---

## Aprire il progetto — passo passo

1. Scarica e scompatta lo ZIP del progetto
2. Apri **Visual Studio 2022**
3. **Apri un progetto o una soluzione** → scegli `windows-vbnet/DifortiSmartHome.sln`
4. Attendi il ripristino dei pacchetti (pochi secondi)
5. Premi **F5** (Avvia debug) oppure **Ctrl+F5** (Avvia senza debug)
6. Si apre la finestra **Casa Diforti**

La prima volta Visual Studio chiede di installare il carico di lavoro .NET desktop:
accetta e riavvia.

---

## Primo utilizzo

1. Nella cartella del progetto (quella con `server/` e `app/`) apri un terminale e avvia:
   ```
   npm start
   ```
   oppure premi **▶ Avvia server** dentro l'applicazione: la avvia automaticamente
2. L'app mostra **● Online · v12.0.0**
3. Clicca **☁ Tuya** per inserire le credenziali
4. Clicca **⛶ Browser** per aprire l'interfaccia nel browser predefinito

---

## Compilare una versione distribuibile (.exe)

1. Menu **Compila → Configurazione** → **Release**
2. Menu **Compila → Pubblica DifortiSmartHome**
3. Destinazione: **Cartella**
4. Modalità: **Autonomo (self-contained)** — non richiede .NET sul PC di destinazione
5. Target runtime: `win-x64`
6. **Pubblica**

Ottieni una cartella con `DifortiSmartHome.exe` avviabile con doppio clic.

Da riga di comando:
```powershell
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true
```
Il file `DifortiSmartHome.exe` si trova in `bin/Release/net8.0-windows/win-x64/publish/`.

---

## Struttura dei file

| File | Contenuto |
|---|---|
| `DifortiSmartHome.sln` | soluzione Visual Studio |
| `DifortiSmartHome.vbproj` | progetto .NET 8 Windows Forms |
| `Program.vb` | punto di ingresso, DPI, avvio |
| `MainForm.vb` | finestra principale + finestra Tuya |
| `MainForm.Designer.vb` | parte designer |
| `app.manifest` | DPI awareness, compatibilità Windows |

---

## Modificare l'applicazione

Apri `MainForm.vb`. Le costanti in alto contengono i dati del proprietario:

```vb
Private Const SERVER_BASE As String = "http://localhost:8080"
Private Const OWNER_NAME As String = "Diforti Giuseppe"
Private Const OWNER_CITY As String = "Orzinuovi (BS)"
Private Const OWNER_PHONE As String = "379 1990551"
Private Const OWNER_MAIL As String = "diforti@hotmail.it"
```

I pulsanti sono nel metodo `BuildUi()`. Ogni pulsante ha il suo `Handles Nome.Click`.

---

## Problemi frequenti

| Problema | Soluzione |
|---|---|
| `Server non raggiungibile` | avvia `npm start` nella cartella del progetto |
| `Impossibile avviare Node.js` | installa Node LTS e riavvia Visual Studio |
| Pagina bianca nella finestra | apri con **⛶ Browser**: alcuni PC richiedono WebView2 |
| `Impossibile trovare il file .vbproj` | apri il file `.sln`, non la cartella |
| Errori di compilazione sul Designer | compila prima il progetto (Ctrl+Shift+B) |

---

## Nota tecnica

L'app usa il controllo `WebBrowser` integrato in Windows Forms per la massima
compatibilità senza pacchetti NuGet aggiuntivi. Se preferisci il motore Chromium
(Edge WebView2), aggiungi il pacchetto NuGet `Microsoft.Web.WebView2` e sostituisci
il controllo: la logica (health, avvio server, Tuya) resta identica.
