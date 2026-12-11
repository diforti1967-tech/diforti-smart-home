/* Casa Diforti — Smart Home Professionale | by Diforti Giuseppe, Orzinuovi (Bs) 3791990551 */
const LS = { data:'diforti_data_v1', code:'diforti_security_code', seen:'diforti_seen_v1' };
const DEFAULT_CODE = '000000';
const BRANDS = [
 {n:'Tuya',c:'Smart Life / Tuya Cloud',g:'Configura: app Tuya Smart → Aggiungi dispositivo → in iot.tuya.com crea progetto Cloud con Client ID/Secret. Aggiorna: app Tuya Smart → Dispositivo → Impostazioni → Verifica aggiornamento firmware.'},
 {n:'Shelly',c:'Shelly Cloud / LAN',g:'Configura: collega Shelly al Wi-Fi, apri http://IP-SHELLY, imposta password e rete. Aggiorna: Settings → Firmware → Update. Controllo locale: /relay/0?turn=on|off'},
 {n:'Philips Hue',c:'Zigbee / Hue Bridge',g:'Configura: Hue Bridge in rete, app Hue → Impostazioni → Hue Bridges → Collega. Aggiorna: app Hue → Impostazioni → Aggiornamenti.'},
 {n:'IKEA Tradfri',c:'Zigbee',g:'Configura: hub Zigbee (HomeKit/Zigbee2MQTT) → aggiungi dispositivo. Aggiorna: app IKEA Home → Dispositivo → Aggiorna firmware.'},
 {n:'Aqara',c:'Zigbee / Matter',g:'Configura: hub Aqara M2/M3 → app Aqara → Aggiungi dispositivo. Aggiorna: app Aqara → Profilo → Aggiornamento firmware.'},
 {n:'Xiaomi / Mi Home',c:'Zigbee / Wi-Fi',g:'Configura: app Mi Home → + → aggiungi. Aggiorna: Mi Home → Dispositivo → … → Aggiornamento.'},
 {n:'Sonoff / eWeLink',c:'Wi-Fi',g:'Configura: app eWeLink → Aggiungi → pairing Wi-Fi 2.4GHz. Aggiorna: eWeLink → Dispositivo → Impostazioni → Firmware.'},
 {n:'Fibaro',c:'Z-Wave',g:'Configura: Home Center → Dispositivi → Aggiungi (inclusione Z-Wave). Aggiorna: Home Center → Configurazione → Aggiornamenti.'},
 {n:'KNX / Gira / Jung',c:'KNX bus',g:'Configura: ETS + attuatore KNX, indirizzi individuali e gruppi. Aggiorna: ETS → aggiornamento progetto e firmware attuatore.'},
 {n:'Lutron',c:'RA2 / Caséta',g:'Configura: Lutron App / Smart Bridge → aggiungi dimmer. Aggiorna: Lutron App → Impostazioni → Aggiornamento.'},
 {n:'SmartThings (Samsung)',c:'Zigbee/Z-Wave/Matter',g:'Configura: app SmartThings → + → Aggiungi dispositivo. Aggiorna: SmartThings → Dispositivi → … → Aggiornamento.'},
 {n:'Apple HomeKit',c:'HomeKit / Matter',g:'Configura: app Casa → + → Aggiungi accessorio (codice QR). Aggiorna: app Casa → accessorio → Impostazioni.'},
 {n:'Google Nest / Home',c:'Wi-Fi / Thread',g:'Configura: Google Home → + → Configura dispositivo. Aggiorna: Google Home → Impostazioni → Informazioni dispositivo.'},
 {n:'Amazon Alexa',c:'Alexa / Matter',g:'Configura: app Alexa → Dispositivi → + → Aggiungi. Aggiorna: Alexa → Dispositivi → Impostazioni dispositivo.'},
 {n:'Bosch Smart Home',c:'Zigbee',g:'Configura: Bosch Smart Home Controller → app Bosch → Aggiungi. Aggiorna: app Bosch → Impostazioni → Aggiornamento.'},
 {n:'Somfy',c:'RTS / io / Zigbee',g:'Configura: Somfy Connect / TaHoma → app Somfy → Aggiungi. Aggiorna: TaHoma → Configurazione → Aggiornamento.'},
 {n:'Netatmo',c:'Wi-Fi',g:'Configura: app Netatmo → Aggiungi casa/dispositivo. Aggiorna: Netatmo → Impostazioni → Aggiornamento firmware.'},
 {n:'Withings',c:'Wi-Fi / Bluetooth',g:'Configura: app Withings → Dispositivi → +. Aggiorna: Withings → Dispositivi → Aggiornamento.'},
 {n:'Ring',c:'Wi-Fi',g:'Configura: app Ring → Configura dispositivo. Aggiorna: Ring → Dispositivi → Informazioni → Aggiornamento.'},
 {n:'Arlo',c:'Wi-Fi',g:'Configura: app Arlo → Dispositivi → Aggiungi. Aggiorna: Arlo → Dispositivi → … → Aggiornamento firmware.'},
 {n:'Eufy',c:'Wi-Fi',g:'Configura: app Eufy → Aggiungi dispositivo. Aggiorna: Eufy → Dispositivo → Impostazioni → Firmware.'},
 {n:'Reolink',c:'Wi-Fi / PoE / ONVIF',g:'Configura: app Reolink → Aggiungi (QR/IP). Aggiorna: Reolink → Impostazioni → Firmware.'},
 {n:'Hikvision',c:'ONVIF / PoE',g:'Configura: Hik-Connect / NVR → aggiungi telecamera. Aggiorna: Hik-Connect → Dispositivo → Aggiornamento.'},
 {n:'Dahua',c:'ONVIF / PoE',g:'Configura: DMSS / NVR → aggiungi. Aggiorna: DMSS → Dispositivo → Aggiornamento firmware.'},
 {n:'Ajax Systems',c:'Jeweller / Wi-Fi',g:'Configura: app Ajax → Aggiungi dispositivo (scansione QR). Aggiorna: Ajax → Dispositivi → Aggiornamento firmware.'},
 {n:'Verisure',c:'Proprietario',g:'Configura: app Verisure → Dispositivi → Aggiungi. Aggiorna: Verisure → Impostazioni → Aggiornamento.'},
 {n:'Matter / Thread',c:'Standard universale',g:'Configura: hub Matter (Apple/Google/Alexa/SmartThings) → aggiungi con QR. Aggiorna: dall\'app dell\'hub.'},
 {n:'Zigbee2MQTT / Home Assistant',c:'Open source',g:'Configura: Home Assistant → Integrazioni → Zigbee2MQTT → aggiungi. Aggiorna: HA → Impostazioni → Aggiornamenti.'},
];
let data = loadData();
let voice = { listening:false, state:'idle', lastCmd:'', lastTime:0, recognition:null, speaking:false };
let idleTimer=null, pinBuffer='';

function loadData(){
  try{ const d=JSON.parse(localStorage.getItem(LS.data)); if(d&&d.version===1) return d; }catch(e){}
  return {version:1, devices:[], alarms:[], history:[], thermo:{current:21,target:21,mode:'auto',humidity:45,schedule:null},
    settings:{theme:'dark',accent:'#38bdf8',density:'comfortable',ssTimeout:60,wakeWord:'casa diforti',sensitivity:85,alwaysOn:true,voiceConfirm:true},
    tuya:{}, shelly:{}};
}
function save(){ localStorage.setItem(LS.data, JSON.stringify(data)); }
function getCode(){ return localStorage.getItem(LS.code) || DEFAULT_CODE; }
function setCode(c){ localStorage.setItem(LS.code, c); }
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
function toast(m){ const t=document.getElementById('toast'); t.textContent=m; t.style.display='block'; setTimeout(()=>t.style.display='none',3200); }
function log(action, detail){ data.history.unshift({id:uid(), time:new Date().toISOString(), action, detail:detail||''}); data.history=data.history.slice(0,500); save(); renderHistory(); }
function esc(s){ return String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- NAV ---------- */
const TITLES={dashboard:'📊 Dashboard',thermostat:'🌡️ Termostato',devices:'💡 Dispositivi',alarm:'🚨 Centrale Allarme',brands:'🏷️ Marche & Guide',integrations:'🔌 Tuya & Shelly',voice:'🎙️ Assistente Vocale',history:'🕘 Cronologia',settings:'⚙️ Impostazioni & Sicurezza',download:'⬇️ Download & Docker'};
function showView(v){ document.querySelectorAll('.view').forEach(s=>s.classList.toggle('active', s.id==='view-'+v)); document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active', b.dataset.view===v)); document.getElementById('viewTitle').textContent=TITLES[v]||v; document.getElementById('sidebar').classList.remove('open'); resetIdle(); }
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.getElementById('menuBtn').onclick=()=>document.getElementById('sidebar').classList.toggle('open');
function closeModal(id){ document.getElementById(id).classList.remove('open'); }
function openModal(id){ document.getElementById(id).classList.add('open'); }

/* ---------- CLOCK / SCREENSAVER ---------- */
function tick(){ const n=new Date(); const s=n.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}); const d=n.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  document.getElementById('clock').textContent=s+' · '+d; document.getElementById('ssTime').textContent=s; document.getElementById('ssDate').textContent=d; }
setInterval(tick,1000); tick();
function resetIdle(){ clearTimeout(idleTimer); const t=(data.settings.ssTimeout||60)*1000; idleTimer=setTimeout(()=>document.getElementById('screensaver').classList.add('open'), t); }
['click','keydown','touchstart'].forEach(e=>document.addEventListener(e,()=>{ document.getElementById('screensaver').classList.remove('open'); resetIdle(); },{passive:true}));
document.getElementById('screensaverBtn').onclick=()=>document.getElementById('screensaver').classList.add('open');

/* ---------- THEME ---------- */
function applyTheme(){ const s=data.settings; document.body.classList.toggle('light', s.theme==='light'); document.body.classList.toggle('compact', s.density==='compact'); document.documentElement.style.setProperty('--accent', s.accent); }
function saveSettings(){ data.settings.theme=document.getElementById('themeSel').value; data.settings.accent=document.getElementById('accentColor').value; data.settings.density=document.getElementById('densitySel').value; data.settings.ssTimeout=+document.getElementById('ssTimeout').value||60; save(); applyTheme(); log('Impostazioni grafica salvate'); toast('✅ Grafica salvata'); resetIdle(); }

/* ---------- THERMOSTAT ---------- */
function renderThermo(){ const t=data.thermo; document.getElementById('thermoCurrent').textContent=t.current.toFixed(1)+'°'; document.getElementById('thermoTargetText').textContent='Target '+t.target+'°';
  const pct=Math.max(0,Math.min(1,(t.target-5)/30)); document.getElementById('thermoArc').style.strokeDashoffset=String(704*(1-pct));
  document.getElementById('humidity').value=t.humidity; document.getElementById('humidityVal').textContent=t.humidity+'%';
  document.querySelectorAll('#thermoModes .mode').forEach(b=>b.classList.toggle('primary', b.dataset.mode===t.mode));
  document.getElementById('scheduleInfo').textContent=t.schedule?('Programma attivo: '+t.schedule.time+' → '+t.schedule.temp+'°C'):'Nessun programma attivo.'; updateStats(); }
function changeTemp(d){ data.thermo.target=Math.max(5,Math.min(35,+(data.thermo.target+d).toFixed(1))); save(); renderThermo(); log('Termostato','Target impostato a '+data.thermo.target+'°C'); }
document.querySelectorAll('#thermoModes .mode').forEach(b=>b.onclick=()=>{ data.thermo.mode=b.dataset.mode; save(); renderThermo(); log('Termostato','Modalità '+b.dataset.mode); });
document.getElementById('humidity').oninput=e=>{ data.thermo.humidity=+e.target.value; document.getElementById('humidityVal').textContent=e.target.value+'%'; save(); };
function saveSchedule(){ const time=document.getElementById('scheduleTime').value, temp=+document.getElementById('scheduleTemp').value; if(!time||!temp){toast('⚠️ Inserisci ora e temperatura');return;} data.thermo.schedule={time,temp}; save(); renderThermo(); log('Termostato','Programma '+time+' → '+temp+'°C'); toast('✅ Programma salvato'); }

/* ---------- DEVICES ---------- */
function openDeviceForm(id){ const d=id?data.devices.find(x=>x.id===id):null; document.getElementById('deviceModalTitle').textContent=d?'✏️ Modifica dispositivo':'➕ Nuovo dispositivo';
  document.getElementById('dId').value=d?d.id:''; document.getElementById('dName').value=d?d.name:''; document.getElementById('dType').value=d?d.type:'luce'; document.getElementById('dBrand').value=d?d.brand:''; document.getElementById('dRoom').value=d?d.room:''; document.getElementById('dIcon').value=d?d.icon:'💡'; document.getElementById('dColor').value=d?d.color:'#38bdf8'; document.getElementById('dStyle').value=d?d.style:'glass'; document.getElementById('dSize').value=d?d.size:'normal'; document.getElementById('dIp').value=d?d.ip:''; document.getElementById('dNotes').value=d?d.notes:''; openModal('deviceModal'); }
function saveDevice(){ const name=document.getElementById('dName').value.trim(); if(!name){toast('⚠️ Inserisci il nome');return;}
  const obj={id:document.getElementById('dId').value||uid(), name, type:document.getElementById('dType').value, brand:document.getElementById('dBrand').value.trim(), room:document.getElementById('dRoom').value.trim(), icon:document.getElementById('dIcon').value||'💡', color:document.getElementById('dColor').value, style:document.getElementById('dStyle').value, size:document.getElementById('dSize').value, ip:document.getElementById('dIp').value.trim(), notes:document.getElementById('dNotes').value.trim(), on:false, level:80};
  const i=data.devices.findIndex(x=>x.id===obj.id); if(i>=0){ obj.on=data.devices[i].on; data.devices[i]=obj; log('Dispositivo modificato',name);} else { data.devices.push(obj); log('Dispositivo aggiunto',name+' ('+obj.brand+')'); }
  save(); closeModal('deviceModal'); renderDevices(); toast('✅ Dispositivo salvato'); }
function deleteDevice(id){ const d=data.devices.find(x=>x.id===id); if(!confirm('Eliminare "'+(d?d.name:'')+'"?'))return; data.devices=data.devices.filter(x=>x.id!==id); save(); renderDevices(); log('Dispositivo eliminato', d?d.name:''); }
function toggleDevice(id){ const d=data.devices.find(x=>x.id===id); if(!d)return; d.on=!d.on; save(); renderDevices(); log('Dispositivo '+(d.on?'acceso':'spento'), d.name); speak((d.on?'Accendo ':'Spengo ')+d.name); }
function setLevel(id,v){ const d=data.devices.find(x=>x.id===id); if(d){ d.level=+v; save(); } }
function renderDevices(){ const q=(document.getElementById('deviceSearch').value||'').toLowerCase(), f=document.getElementById('deviceFilter').value;
  const list=data.devices.filter(d=>(!f||d.type===f)&&(!q||d.name.toLowerCase().includes(q)||(d.brand||'').toLowerCase().includes(q)));
  document.getElementById('devicesEmpty').style.display=data.devices.length?'none':'block';
  document.getElementById('devicesGrid').innerHTML=list.map(d=>`<div class="device ${d.style} ${d.size} ${d.on?'on':''}" style="--dc:${esc(d.color)}">
    <div class="icon">${esc(d.icon)}</div><h3>${esc(d.name)}</h3><div class="meta">${esc(d.type)} · ${esc(d.brand||'—')} · ${esc(d.room||'—')}${d.ip?' · '+esc(d.ip):''}</div>
    ${d.notes?`<p class="meta">${esc(d.notes)}</p>`:''}
    <label class="meta">Livello <input type="range" min="0" max="100" value="${d.level??80}" onchange="setLevel('${d.id}',this.value)"> ${d.level??80}%</label>
    <div class="actions"><button onclick="toggleDevice('${d.id}')">${d.on?'⏻ Spegni':'⏻ Accendi'}</button><button onclick="openDeviceForm('${d.id}')">✏️ Modifica</button><button onclick="deleteDevice('${d.id}')">🗑️</button></div></div>`).join('');
  document.getElementById('quickActions').innerHTML=data.devices.slice(0,8).map(d=>`<button class="btn" onclick="toggleDevice('${d.id}')">${esc(d.icon)} ${esc(d.name)}: ${d.on?'ON':'OFF'}</button>`).join('')||'<span class="muted">Nessun dispositivo: aggiungine uno.</span>';
  updateStats(); }
function updateStats(){ document.getElementById('statDevices').textContent=data.devices.length; document.getElementById('statOn').textContent=data.devices.filter(d=>d.on).length;
  document.getElementById('statAlarm').textContent=data.alarms.length?data.alarms.map(a=>a.state==='disarmed'?'Disattivata':a.state==='armed'?'Attivata':'Notte').join(', '):'—';
  document.getElementById('statTemp').textContent=data.thermo.current.toFixed(1)+'°'; }

/* ---------- ALARM (user inserts own central) ---------- */
function openAlarmForm(id){ const a=id?data.alarms.find(x=>x.id===id):null; document.getElementById('aId').value=a?a.id:''; document.getElementById('aName').value=a?a.name:''; document.getElementById('aBrand').value=a?a.brand:''; document.getElementById('aModel').value=a?a.model:''; document.getElementById('aZones').value=a?a.zones:8; document.getElementById('aState').value=a?a.state:'disarmed'; document.getElementById('aNotes').value=a?a.notes:''; openModal('alarmModal'); }
function saveAlarm(){ const name=document.getElementById('aName').value.trim(); if(!name){toast('⚠️ Inserisci il nome della centrale');return;}
  const obj={id:document.getElementById('aId').value||uid(), name, brand:document.getElementById('aBrand').value.trim(), model:document.getElementById('aModel').value.trim(), zones:+document.getElementById('aZones').value||8, state:document.getElementById('aState').value, notes:document.getElementById('aNotes').value.trim()};
  const i=data.alarms.findIndex(x=>x.id===obj.id); if(i>=0)data.alarms[i]=obj; else data.alarms.push(obj);
  save(); closeModal('alarmModal'); renderAlarms(); log('Centrale allarme salvata', name); toast('✅ Centrale salvata'); }
function deleteAlarm(id){ if(!confirm('Eliminare questa centrale?'))return; data.alarms=data.alarms.filter(x=>x.id!==id); save(); renderAlarms(); log('Centrale allarme eliminata'); }
function setAlarmState(state){ if(!data.alarms.length){toast('⚠️ Inserisci prima la tua centrale');return;} data.alarms.forEach(a=>a.state=state); save(); renderAlarms(); log('Allarme', state==='armed'?'Attivato':state==='night'?'Modalità notte':'Disattivato'); }
function renderAlarms(){ document.getElementById('alarmEmpty').style.display=data.alarms.length?'none':'block';
  document.getElementById('alarmList').innerHTML=data.alarms.map(a=>`<div class="device" style="margin-bottom:12px"><div class="icon">🚨</div><h3>${esc(a.name)}</h3><div class="meta">${esc(a.brand)} ${esc(a.model)} · ${a.zones} zone · Stato: <strong>${a.state==='armed'?'🔴 Attivata':a.state==='night'?'🌙 Notte':'🟢 Disattivata'}</strong></div>${a.notes?`<p class="meta">${esc(a.notes)}</p>`:''}
  <div class="actions"><button onclick="setAlarmState('armed')">🔴 Attiva</button><button onclick="setAlarmState('night')">🌙 Notte</button><button onclick="setAlarmState('disarmed')">🟢 Disattiva</button><button onclick="openAlarmForm('${a.id}')">✏️ Modifica</button><button onclick="deleteAlarm('${a.id}')">🗑️</button></div></div>`).join('');
  renderPinPad(); updateStats(); }
function renderPinPad(){ pinBuffer=''; const pad=document.getElementById('pinPad'); pad.innerHTML=[1,2,3,4,5,6,7,8,9,'C',0,'⌫'].map(k=>`<button onclick="pinPress('${k}')">${k}</button>`).join(''); }
function pinPress(k){ if(k==='C')pinBuffer=''; else if(k==='⌫')pinBuffer=pinBuffer.slice(0,-1); else if(pinBuffer.length<6)pinBuffer+=k;
  document.getElementById('pinMsg').textContent='PIN: '+'•'.repeat(pinBuffer.length);
  if(pinBuffer.length===6){ if(pinBuffer===getCode()){ setAlarmState(data.alarms.some(a=>a.state!=='disarmed')?'disarmed':'armed'); document.getElementById('pinMsg').textContent='✅ Codice corretto'; speak('Codice corretto'); } else { document.getElementById('pinMsg').textContent='❌ Codice errato'; speak('Codice errato'); } pinBuffer=''; } }

/* ---------- BRANDS ---------- */
function renderBrands(){ const q=(document.getElementById('brandSearch').value||'').toLowerCase();
  document.getElementById('brandsGrid').innerHTML=BRANDS.filter(b=>!q||b.n.toLowerCase().includes(q)||b.c.toLowerCase().includes(q)).map((b,i)=>`<div class="device"><div class="icon">🏷️</div><h3>${esc(b.n)}</h3><div class="meta">${esc(b.c)}</div><div class="actions"><button onclick="showBrand(${BRANDS.indexOf(b)})">📖 Guida configurazione &amp; aggiornamento</button></div></div>`).join(''); }
function showBrand(i){ const b=BRANDS[i]; document.getElementById('brandTitle').textContent='🏷️ '+b.n; document.getElementById('brandBody').innerHTML='<p class="muted">'+esc(b.c)+'</p><p>'+esc(b.g)+'</p>'; openModal('brandModal'); }

/* ---------- INTEGRATIONS ---------- */
function saveTuya(){ data.tuya={id:document.getElementById('tuyaId').value, secret:document.getElementById('tuyaSecret').value, region:document.getElementById('tuyaRegion').value, device:document.getElementById('tuyaDevice').value, key:document.getElementById('tuyaKey').value}; save(); log('Credenziali Tuya salvate'); toast('✅ Tuya salvato (solo su questo dispositivo)'); }
function saveShelly(){ data.shelly={ip:document.getElementById('shellyIp').value, auth:document.getElementById('shellyAuth').value, channel:document.getElementById('shellyChannel').value}; save(); log('Credenziali Shelly salvate'); toast('✅ Shelly salvato'); }
async function testIntegration(kind){ const el=document.getElementById(kind==='Tuya'?'tuyaStatus':'shellyStatus'); el.textContent='⏳ Test in corso…';
  if(kind==='Shelly'&&data.shelly.ip){ try{ const r=await fetch('http://'+data.shelly.ip+'/status',{mode:'no-cors'}); el.textContent='✅ Shelly raggiungibile (rete locale). Controllo: /relay/'+data.shelly.channel+'?turn=on|off'; }catch(e){ el.textContent='⚠️ Shelly non raggiungibile da browser (CORS/rete). Verifica IP e stessa rete Wi-Fi, oppure apri http://'+data.shelly.ip; } }
  else el.textContent='ℹ️ Credenziali salvate. Il test reale avviene sulla tua rete locale con il tuo account '+kind+'. Vedi la guida qui sopra.'; log('Test integrazione',kind); }

/* ---------- VOICE (anti-loop) ---------- */
const SR = window.SpeechRecognition||window.webkitSpeechRecognition;
function speak(text){ if(!('speechSynthesis' in window))return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='it-IT'; u.rate=1; voice.speaking=true; u.onend=()=>{ voice.speaking=false; if(voice.listening) startRecognition(); }; speechSynthesis.speak(u); }
function testVoice(){ speak('Ciao, sono Casa Diforti. Sono pronto ad aiutarti.'); }
function setVoiceUI(state, transcript){ document.getElementById('voiceState').textContent=state; if(transcript!==undefined)document.getElementById('voiceTranscript').textContent='“'+transcript+'”';
  const b=document.getElementById('voiceBadge'); const on=voice.listening; b.textContent=on?'🎙️ Voce: IN ASCOLTO':'🎙️ Voce: OFF'; b.className='badge '+(on?'on':'off'); document.getElementById('voiceToggle').textContent=on?'⏹️ Disattiva voce':'🎙️ Attiva voce'; document.getElementById('voiceOrb').textContent=voice.speaking?'🔊':on?'🎙️':'😴'; }
function toggleVoice(){ voice.listening?stopVoice():startVoice(); }
document.getElementById('voiceToggle').onclick=toggleVoice;
function startVoice(){ if(!SR){ toast('⚠️ Riconoscimento vocale non supportato: usa Chrome/Edge o Safari recente, oppure scrivi il comando.'); setVoiceUI('Voce non supportata in questo browser'); return; }
  voice.listening=true; voice.state='idle'; setVoiceUI('🎙️ In ascolto… di\' “'+data.settings.wakeWord+'”'); log('Assistente vocale attivato'); startRecognition(); }
function stopVoice(){ voice.listening=false; if(voice.recognition)try{voice.recognition.stop()}catch(e){} setVoiceUI('⏹️ Ascolto disattivato'); log('Assistente vocale disattivato'); }
function startRecognition(){ if(!voice.listening||voice.speaking||!SR)return; if(voice.recognition)try{voice.recognition.stop()}catch(e){}
  const r=new SR(); r.lang='it-IT'; r.continuous=true; r.interimResults=false; r.maxAlternatives=1; voice.recognition=r;
  r.onresult=e=>{ const res=e.results[e.results.length-1][0]; const conf=res.confidence??1; const thresh=1-(data.settings.sensitivity/100)*0.6; if(conf<thresh){ setVoiceUI('🔇 Ignorato (confidenza bassa: '+Math.round(conf*100)+'%)'); return; } onTranscript(res.transcript.trim().toLowerCase()); };
  r.onerror=e=>{ if(e.error==='not-allowed'){ setVoiceUI('❌ Microfono negato: consenti l\'accesso al microfono'); voice.listening=false; setVoiceUI('❌ Microfono negato'); } };
  r.onend=()=>{ if(voice.listening&&!voice.speaking) setTimeout(startRecognition,400); };
  try{r.start()}catch(e){} }
function onTranscript(text){ if(!text)return; setVoiceUI('🎙️ Ho sentito: '+text, text);
  const now=Date.now(); if(text===voice.lastCmd && now-voice.lastTime<4000){ setVoiceUI('🛡️ Comando già eseguito: ignoro la ripetizione (anti-loop)'); return; } // anti-loop: no risposte continue
  const wake=(data.settings.wakeWord||'casa diforti').toLowerCase();
  if(voice.state==='idle'){ if(text.includes(wake)){ voice.state='awaiting'; voice.lastCmd=text; voice.lastTime=now; speak('Sono qui, dimmi pure.'); setVoiceUI('👂 Ti ascolto, dimmi il comando…'); setTimeout(()=>{ if(voice.state==='awaiting'){voice.state='idle'; setVoiceUI('🎙️ In ascolto… di\' “'+wake+'”');} },8000); } return; }
  if(voice.state==='awaiting'){ voice.state='idle'; voice.lastCmd=text; voice.lastTime=now; executeCommand(text); } }
function handleTextCommand(){ const v=document.getElementById('voiceTextInput').value.trim().toLowerCase(); if(!v)return; const wake=(data.settings.wakeWord||'casa diforti').toLowerCase(); const cmd=v.replace(wake,'').trim()||v; executeCommand(cmd); document.getElementById('voiceTextInput').value=''; }
function executeCommand(text){ const t=text.toLowerCase(); const say=m=>{ if(data.settings.voiceConfirm)speak(m); setVoiceUI('✅ '+m, text); log('Comando vocale', text+' → '+m); };
  const tempMatch=t.match(/(\d+(?:[.,]\d+)?)\s*grad/); if(tempMatch&&(t.includes('temperatura')||t.includes('gradi'))){ data.thermo.target=+tempMatch[1].replace(',','.'); save(); renderThermo(); return say('Temperatura impostata a '+data.thermo.target+' gradi.'); }
  if(t.includes('che temperatura')) return say('La temperatura attuale è '+data.thermo.current.toFixed(1)+' gradi, target '+data.thermo.target+' gradi.');
  if(t.includes('che ore')) return say('Sono le '+new Date().toLocaleTimeString('it-IT',{hour:'numeric',minute:'numeric'})+'.');
  if(t.includes('allarme')){ const codeMatch=t.match(/codice\s*(\d{6})/); if(!codeMatch) return say('Per l\'allarme serve il codice di sicurezza.'); if(codeMatch[1]!==getCode()) return say('Codice errato.'); if(t.includes('disattiva')||t.includes('spegni')){ setAlarmState('disarmed'); return say('Allarme disattivato.'); } if(t.includes('attiva')||t.includes('accendi')){ setAlarmState('armed'); return say('Allarme attivato.'); } return say('Allarme: '+(data.alarms[0]?data.alarms[0].state:'nessuna centrale inserita')+'.'); }
  const on=t.includes('accendi')||t.includes('apri'); const off=t.includes('spegni')||t.includes('chiudi');
  if(on||off){ const d=data.devices.find(x=>t.includes(x.name.toLowerCase())); if(d){ d.on=on; save(); renderDevices(); return say((on?'Accendo ':'Spengo ')+d.name+'.'); } return say('Dispositivo non trovato. Inseriscilo nella sezione Dispositivi.'); }
  return say('Comando non riconosciuto. Prova: accendi, spegni, imposta la temperatura a 22 gradi.'); }
function saveVoiceSettings(){ data.settings.wakeWord=document.getElementById('wakeWord').value.trim().toLowerCase()||'casa diforti'; data.settings.sensitivity=+document.getElementById('sensitivity').value; data.settings.alwaysOn=document.getElementById('alwaysOn').checked; data.settings.voiceConfirm=document.getElementById('voiceConfirm').checked; save(); log('Impostazioni voce salvate'); toast('✅ Voce salvata'); }
document.getElementById('sensitivity').oninput=e=>document.getElementById('sensVal').textContent=e.target.value+'%';

/* ---------- SECURITY CODE ---------- */
function changeCode(){ const c=document.getElementById('newCode').value.trim(); if(!/^\d{6}$/.test(c)){ document.getElementById('codeMsg').textContent='⚠️ Il codice deve avere 6 cifre.'; return; } setCode(c); document.getElementById('codeMsg').textContent='✅ Nuovo codice impostato.'; document.getElementById('newCode').value=''; log('Codice di sicurezza modificato'); }
function setFirstCode(keep){ const c=keep?DEFAULT_CODE:document.getElementById('firstCode').value.trim(); if(!keep&&!/^\d{6}$/.test(c)){ toast('⚠️ Codice di 6 cifre'); return; } setCode(c); localStorage.setItem(LS.seen,'1'); closeModal('codeModal'); log('Codice di sicurezza impostato'); toast('✅ Codice salvato'); }

/* ---------- HISTORY / BACKUP / RESET ---------- */
function renderHistory(){ const el=document.getElementById('historyList'); el.innerHTML=data.history.length?data.history.map(h=>`<div class="history-item"><time>${new Date(h.time).toLocaleString('it-IT')}</time><strong>${esc(h.action)}</strong><span class="muted">${esc(h.detail)}</span></div>`).join(''):'<p class="muted">Nessuna modifica registrata.</p>'; }
function clearHistory(){ if(!confirm('Eliminare tutta la cronologia?'))return; data.history=[]; save(); renderHistory(); }
function download(name, content, type){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([content],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
function exportHistory(){ download('cronologia-casa-diforti.json', JSON.stringify(data.history,null,2),'application/json'); }
function exportBackup(){ download('backup-casa-diforti.json', JSON.stringify(data,null,2),'application/json'); log('Backup esportato'); }
function importBackup(e){ const f=e.target.files[0]; if(!f)return; const r=new FileReader(); r.onload=()=>{ try{ const d=JSON.parse(r.result); if(d.version!==1)throw 0; data=d; save(); init(); log('Backup importato'); toast('✅ Backup importato senza perdere i dati'); }catch(_){ toast('❌ File non valido'); } }; r.readAsText(f); }
function resetAll(){ if(!confirm('Ripristinare TUTTE le impostazioni? Dispositivi e configurazioni verranno eliminati. Il codice tornerà a 000000.'))return;
  localStorage.removeItem(LS.data); setCode(DEFAULT_CODE); data=loadData(); save(); init(); log('Reset impostazioni eseguito'); openModal('codeModal'); toast('🔐 Reset completato: codice tornato a 000000. Impostane uno nuovo.'); }

/* ---------- INIT ---------- */
function init(){ document.getElementById('brandList').innerHTML=BRANDS.map(b=>`<option value="${esc(b.n)}">`).join('');
  document.getElementById('themeSel').value=data.settings.theme; document.getElementById('accentColor').value=data.settings.accent; document.getElementById('densitySel').value=data.settings.density; document.getElementById('ssTimeout').value=data.settings.ssTimeout;
  document.getElementById('wakeWord').value=data.settings.wakeWord; document.getElementById('sensitivity').value=data.settings.sensitivity; document.getElementById('sensVal').textContent=data.settings.sensitivity+'%'; document.getElementById('alwaysOn').checked=data.settings.alwaysOn; document.getElementById('voiceConfirm').checked=data.settings.voiceConfirm;
  if(data.tuya.id)document.getElementById('tuyaId').value=data.tuya.id; if(data.shelly.ip)document.getElementById('shellyIp').value=data.shelly.ip;
  applyTheme(); renderThermo(); renderDevices(); renderAlarms(); renderBrands(); renderHistory(); setVoiceUI('In attesa…'); resetIdle(); }
init();
if(!localStorage.getItem(LS.seen)) openModal('codeModal'); // primo avvio: chiede nuovo codice (default 000000)
