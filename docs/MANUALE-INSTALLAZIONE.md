# MANUALE DI INSTALLAZIONE — tutti i dispositivi
**Casa Diforti v12.0.0** · by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551

---

## Indice
1. Requisiti
2. Installazione su Mac
3. Installazione su Windows
4. Installazione su iPhone / iPad
5. Installazione su Android
6. Installazione su tablet e Smart TV
7. Installazione su NAS e Raspberry Pi
8. Installazione su hosting / VPS
9. Prima configurazione dell'app
10. Verifica finale (checklist)

---

## 1. Requisiti

| Componente | Minimo | Consigliato |
|---|---|---|
| Node.js | 18 | 22 LTS |
| RAM server | 256 MB | 1 GB |
| Spazio | 60 MB | 200 MB (con backup) |
| Browser | Chrome 90, Safari 15, Edge 90, Firefox 90 | ultima versione |
| iOS / iPadOS | 15 | 17+ |
| Android | 9 | 13+ |
| macOS | 12 | 14+ |
| Windows | 10 | 11 |

Nessun account cloud obbligatorio. Le credenziali Tuya servono solo se vuoi importare
dispositivi Tuya reali.

---

## 2. Installazione su Mac

### 2.1 Con Node.js (uso personale)
```bash
# 1. installa Node LTS da nodejs.org, poi:
cd ~/Sviluppo/diforti-smart-home
npm start
```
Apri **http://localhost:8080**

Per aprirla come app: Chrome → icona **Installa**.

### 2.2 Con Docker Desktop
```bash
cd ~/Sviluppo/diforti-smart-home
docker compose up -d --build
```
Apri **http://localhost:8080**

### 2.3 Avvio automatico al login (Mac)
Crea `~/Library/LaunchAgents/it.diforti.smarthome.plist`:
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>it.diforti.smarthome</string>
  <key>ProgramArguments</key>
  <array><string>/usr/local/bin/node</string><string>/Users/TUONOME/Sviluppo/diforti-smart-home/server/index.js</string></array>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>/tmp/diforti.log</string>
  <key>StandardErrorPath</key><string>/tmp/diforti.err</string>
</dict></plist>
```
```bash
launchctl load ~/Library/LaunchAgents/it.diforti.smarthome.plist
```

---

## 3. Installazione su Windows

### 3.1 Con Node.js
1. Installa **Node.js LTS** da nodejs.org (file `.msi`, next-next-finish)
2. Apri **PowerShell** nella cartella del progetto
3. `npm start`
4. Apri `http://localhost:8080`

### 3.2 Con Docker Desktop
```powershell
docker compose up -d --build
```

### 3.3 Applicazione nativa VB.NET
Apri `windows-vbnet/DifortiSmartHome.sln` in **Visual Studio 2022** e premi `F5`.
L'app apre Casa Diforti in una finestra Windows nativa con stato del server.

### 3.4 Avvio automatico
`Win + R` → `shell:startup` → crea un collegamento a:
```
"C:\Program Files\nodejs\node.exe" "C:\diforti-smart-home\server\index.js"
```

---

## 4. Installazione su iPhone / iPad

L'app è una **PWA**: si installa dal browser, senza App Store.

1. Assicurati che iPhone e server siano sulla **stessa rete Wi-Fi**
2. Trova l'IP del server (nel log del server, voce *Rete*)
3. Apri **Safari** → `http://192.168.1.x:8080`
4. Tocca **Condividi** (riquadro con freccia verso l'alto)
5. Scorri → **Aggiungi alla schermata Home**
6. Nome: *Casa Diforti* → **Aggiungi**
7. L'icona appare nella schermata Home

Da quel momento si apre a schermo intero, senza barra del browser, e funziona offline.

> **Nota microfono**: iOS richiede un tocco sullo schermo prima di attivare il microfono.
> Tocca una volta *Assistente* e poi di’ “Casa Diforti”.

---

## 5. Installazione su Android

1. Apri **Chrome** → `http://192.168.1.x:8080`
2. Menu **⋮** → **Installa app** (o *Aggiungi alla schermata Home*)
3. Conferma

Su Android il microfono funziona senza tocco iniziale con Chrome.

---

## 6. Tablet e Smart TV

Qualsiasi browser moderno: apri l'URL. L'interfaccia è responsive
(telefono, tablet, desktop, 4K).

---

## 7. NAS e Raspberry Pi

### Synology (Container Manager)
1. **File Station** → crea `/docker/diforti-smart-home`
2. Carica lo ZIP e scompattalo
3. **Container Manager → Progetto → Crea** → percorso `/docker/diforti-smart-home`
4. Sorgente: `docker-compose.dockge.yml` → **Avanti → Fine**
5. Apri `http://IP-NAS:8080`

### QNAP (Container Station)
**Applicazioni → Container Station → Crea → Importa** → seleziona il compose.

### Raspberry Pi 4/5
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
sudo reboot

git clone https://github.com/diforti1967-tech/diforti-smart-home.git
cd diforti-smart-home
docker compose up -d --build
```
Consuma circa 60 MB di RAM. Per la discovery Shelly in LAN su Linux puoi usare
`network_mode: host` nel compose.

---

## 8. Hosting / VPS

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
git clone https://github.com/diforti1967-tech/diforti-smart-home.git
cd diforti-smart-home
docker compose up -d --build
```
Metti un reverse proxy con HTTPS (Caddy è il più semplice):
```
casa.diforti.it {
    reverse_proxy 127.0.0.1:8080
}
```
> Senza HTTPS il microfono viene bloccato dai browser. Con `localhost` è permesso.

---

## 9. Prima configurazione dell'app

1. **Codice di sicurezza** — l'app chiede il nuovo codice (o mantieni `000000`)
2. **Proprietario** — Impostazioni → Generale (già compilato: Diforti Giuseppe, Orzinuovi, 3791990551)
3. **Stanze** — Stanze → personalizza o aggiungi
4. **Tuya** — Integrazioni → Client ID / Secret / regione → Salva → Verifica → Sincronizza → Importa
5. **Shelly** — Integrazioni → IP dispositivi → *Scansiona rete locale*
6. **Centrale allarme** — Allarme → **+ Centrale** (dati della tua centrale reale)
7. **Termostato** — Dispositivi → + Aggiungi → categoria *Termostato*
8. **Telecamere** — Videosorveglianza → + Aggiungi (URL RTSP/snapshot)
9. **Voce** — Assistente → sensibilità 90, ascolto continuo attivo
10. **Backup** — Impostazioni → Backup → Scarica JSON

---

## 10. Checklist finale

- [ ] L'app si apre e mostra la dashboard
- [ ] Il codice `000000` funziona e hai impostato il tuo codice
- [ ] I dispositivi Tuya importati rispondono ai comandi
- [ ] I dispositivi Shelly mostrano IP e stato
- [ ] La centrale di allarme è quella che hai inserito tu
- [ ] Il tastierino allarme inserisce e disinserisce
- [ ] Il termostato mostra il quadrante e accetta +/−
- [ ] L'assistente risponde a “Casa Diforti, accendi la luce” **una sola volta**
- [ ] Il disinserimento vocale funziona con `000000`
- [ ] La schermata di riposo mostra ora, data e nome
- [ ] Il registro contiene le operazioni fatte
- [ ] Il backup JSON si scarica
- [ ] L'app è installata sulla schermata Home del telefono
- [ ] `npm test` restituisce 77/77

Se tutte le caselle sono spunte, l'installazione è completa e corretta.
