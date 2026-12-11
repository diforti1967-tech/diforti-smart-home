# CATALOGO MARCHE E MATRICE DI COMPATIBILITÀ
**Casa Diforti v12.0.0** · marchi catalogati (non equivalgono a driver) · by Diforti Giuseppe · Orzinuovi (BS)

> **Importante:** il catalogo aiuta a compilare le schede e a identificare protocolli. Non certifica
> ogni modello e non significa che ogni marca sia già controllabile dall’app. I collegamenti effettivamente
> implementati sono Tuya OpenAPI e Shelly, con limiti specifici per firmware e rete. Per gli altri sistemi
> occorre sviluppare e collaudare un adapter specifico; non inserire credenziali reali finché non esiste.

---

## 1. Come la piattaforma parla con i dispositivi

| Modalità | Come funziona | Quando usarla |
|---|---|---|
| **Tuya OpenAPI** | firma HMAC-SHA256 lato server e token; richiede un progetto Tuya valido e configurato | dispositivi associati all’account/progetto Tuya supportato |
| **Shelly LAN** | richieste HTTP locali per endpoint Gen1/Gen2; reachability e autenticazione dipendono dal modello | dispositivi Shelly compatibili sulla stessa rete |
| **IP diretto / snapshot** | campi anagrafici URL; non equivale a supporto streaming universale | registrazione di telecamere, NVR e gateway |
| **MQTT / Matter / KNX / Modbus / HA / Alexa / HomeKit** | identificativi e schermate di configurazione/ponte in parte dimostrativi; non sono driver bidirezionali completi | richiedono sviluppo e verifica di adapter specifici |
| **Manuale** | inserimento metadati; i comandi sono locali/dimostrativi salvo adapter operativo | inventario di dispositivi senza integrazione disponibile |

La piattaforma può mostrare identificativi/mappature informative per alcuni bridge; la generazione
di un identificativo non crea da sola una connessione, una pubblicazione MQTT o un’associazione
con Home Assistant, Matter, Alexa, Google Home o HomeKit.

---

## 2. Ecosistemi e standard

| Marca / standard | Categorie | Protocolli |
|---|---|---|
| Tuya Smart | illuminazione, prese, clima, sensori, telecamere, serrature | Cloud OpenAPI, Zigbee, Wi-Fi, BLE |
| Shelly (Allterco) | illuminazione, prese, meter, tapparelle, sensori | HTTP locale, MQTT, Cloud |
| Home Assistant | hub, bridge | MQTT, REST, Webhook |
| Amazon Alexa | voce, hub | Smart Home Skill |
| Google Home | voce, hub | Home Graph |
| Apple HomeKit | hub, bridge | HAP, Matter |
| Matter / Thread | tutto | standard CSA 1.3+ |
| Zigbee / Z-Wave | sensori, luci, hub | mesh via bridge |
| KNX | illuminazione, clima, tapparelle | KNX/IP, gruppi |

---

## 3. Domotica professionale

| Marca | Categorie | Note |
|---|---|---|
| BTicino (Legrand) | illuminazione, clima, TVCC, allarme, tapparelle | MyHOME, Living Now, Netatmo |
| Legrand | illuminazione, clima, allarme | Elios |
| Schneider Electric | illuminazione, clima, energia | Wiser, KNX |
| ABB (Busch-Jaeger) | illuminazione, clima | free@home, KNX |
| Vimar | illuminazione, clima, TVCC, allarme | By-me, By-alarm, View |
| Gewiss | illuminazione, allarme, energia | Chorus |
| Hager | illuminazione, energia | Domovea |
| Siemens / Gira / Jung | illuminazione, clima | KNX |

---

## 4. Centrali di allarme (le inserisci tu)

> La piattaforma **non crea centrali di esempio**. Il modulo consente di registrare marca e dettagli
> della centrale, ma non contiene driver certificati per le centrali elencate. Lo stato Inserito/Disinserito
> e il test sirene sono locali/dimostrativi: non comandano hardware reale. Non usarlo come sistema di
> sicurezza e non sostituire mai la centrale approvata dell’impianto.

| Marca | Modelli tipici | Canale |
|---|---|---|
| Paradox | EVO192, Magellan, SP series | IP, seriale, cloud |
| Inim Electronics | SmartLiving 1050, Prime | IP, LAN |
| Tecnoalarm | TP8-16, TP8-32 | IP, GSM |
| Bentel | KYO 320, ABS | IP, seriale |
| Risco | LightSYS, ProSYS | IP, cloud |
| Elkron (Came) | H24, SP | IP, GSM |
| Satel | INTEGRA, VERSA | IP, seriale |
| DSC (Johnson Controls) | PowerSeries Neo | IP, cloud |
| Honeywell / Resideo | Galaxy, Evohome | IP |
| Bosch Security | Solution, FLEXIDOME | IP |
| Ajax Systems | Hub 2, MotionProtect | IP, API aperta |
| Pyronix (Hikvision) | Enforcer | IP |
| Texecom | Premier Elite | IP |
| Jablotron | 100 / 80 series | IP, cloud |
| Eaton (Menvier) | i-on, Scantronic | IP, seriale |
| Chuango, Daitem, Olympo | sistemi residenziali | IP, GSM |
| Came | XTS, automazioni | IP |

Codici vocali: `Casa Diforti, disinserisci l'allarme 000000`.
Codice allarme modificabile in Impostazioni → Sicurezza.

---

## 5. Videosorveglianza — URL tipici

| Marca | Snapshot | Stream RTSP |
|---|---|---|
| Hikvision | `http://IP/ISAPI/Streaming/channels/101/picture` | `rtsp://user:pass@IP:554/Streaming/Channels/101` |
| Dahua | `http://IP/cgi-bin/snapshot.cgi` | `rtsp://user:pass@IP:554/cam/realmonitor?channel=1&subtype=0` |
| Axis | `http://IP/axis-cgi/jpg/image.cgi` | `rtsp://IP/axis-media/media.amp` |
| Reolink | `http://IP/cgi-bin/api.cgi?cmd=Snap` | `rtsp://user:pass@IP:554/h264Preview_01_main` |
| Tapo | `http://IP/stream` | `rtsp://user:pass@IP:554/stream1` |
| Imou / Ezviz | `http://IP/snapshot.jpg` | `rtsp://user:pass@IP:554/cam/realmonitor` |
| UniFi Protect | API Protect | `rtsp://IP:7447/...` |
| Avigilon, Vivotek, Mobotix, Hanwha | ONVIF | ONVIF / RTSP |

Marchi coperti: Hikvision, Dahua, Axis, Reolink, Imou, Ezviz, Uniview, Hanwha, Bosch,
Mobotix, Avigilon, Vivotek, Foscam, Amcrest, Ring, Arlo, Blink, Eufy, Xiaomi, Aqara,
Tapo, Kasa, UniFi, Swann, TVT, Zavio, Milesight, Videotec, Netatmo, Grundig.

---

## 6. Clima e termostati

Nest (Google) · Ecobee · Daikin · Mitsubishi Electric · Panasonic · Samsung SmartThings ·
LG ThinQ · tado° · Netatmo · Honeywell Home · Bosch · Viessmann · Vaillant · Fondital ·
Beretta · Immergas · Ferroli · Riello · Giacomini · Wiser · Baxi · Haier hOn.

Termostato grafico: quadrante SVG con 50 tacche, setpoint 5–30 °C, modi
heat/cool/auto/off, programmazione settimanale, mappatura Matter `0x0301 Thermostat`.

---

## 7. Illuminazione

Philips Hue (Signify) · WiZ · LIFX · Nanoleaf · Yeelight · IKEA Tradfri/Dirigera ·
Govee · Ledvance/Osram · Artemide · Flos · Foscarini · Luceplan · iGuzzini ·
Sunricher · MiBoxer · MiLight.

## 8. Energia

Shelly Pro/EM · Fronius · SMA · SolarEdge · Enphase · Huawei FusionSolar · Growatt ·
Victron · Tesla Powerwall · Wibeee · Sonoff · Meross · Nous · BlitzWolf · Gosund · Teckin.

## 9. Accessi e serrature

Nuki · Yale · August · Danalock · Igloohome · Dormakaba · HID Global · Suprema · ZKTeco.

## 10. Tende e cancelli

Somfy (TaHoma) · Bubendorff · Nice · Cherubini · A-OK · BFT · Fadini · FAAC · Came.

## 11. Elettrodomestici e robot

Miele · Bosch/Siemens Home Connect · AEG/Electrolux · Whirlpool · Haier hOn · Smeg ·
Candy/Hoover · Beko · Liebherr · iRobot · Roborock · Ecovacs · Dreame · Dyson.

## 12. Audio, rete, sensori

Sonos · Bose · Denon HEOS · Yamaha MusicCast · Chromecast · Echo · HomePod ·
UniFi · Mikrotik · Araknis · Luxul · Synology · QNAP · Netgear · FRITZ!Box ·
Fibaro · Aeotec · Aqara · Xiaomi · Netatmo · Milesight · Dragino · Elsys · Qubino · Heatmiser.

---

## 13. Inserire una marca non presente

Il campo **Marca** è sempre a testo libero: scrivi il nome e premi Salva.
La marca viene registrata sul dispositivo e aggiunta a `brandsUsed` nello stato.

Per aggiungerla stabilmente al catalogo: modifica `app/assets/js/brands.js`:
```js
{ n:"Nome Marca", c:"Categoria", p:85, s:["Illuminazione","Termostato"], note:"protocollo/API" },
```
`p` = priorità di compatibilità (0–100), `s` = categorie supportate.

---

## 14. Aggiornare il firmware dei dispositivi

Nel modulo **Impostazioni → Manutenzione** ogni dispositivo mostra firmware,
ultimo contatto e stato. Pulsante *Verifica* esegue un controllo reale
(Shelly: chiamata diretta; Tuya: `GET /v1.0/devices/{id}`).

Aggiornamenti firmware veri si eseguono dall'app del produttore:
- **Shelly**: interfaccia web del dispositivo → *Firmware update*
- **Tuya**: app Smart Life → Dispositivo → Impostazioni → Aggiorna firmware
- **Hikvision/Dahua**: iVMS-4200 / web UI → Manutenzione → Aggiornamento
- **KNX**: ETS (richiede certificazione)

Dopo l'aggiornamento premi *Verifica* in Casa Diforti: i dati della piattaforma non si perdono.
