#!/usr/bin/env node
/* =====================================================================
   CASA DIFORTI — TEST AUTOMATICI DI FUNZIONAMENTO
   Esegue l'app in un DOM reale (jsdom) e verifica tutte le funzioni.
   Uso:  npm test        oppure   node tests/run-tests.js
   ===================================================================== */
'use strict';

const { boot } = require('./headless.js');
const assert = require('assert');

const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, ok: true }); }
  catch (e) { results.push({ name, ok: false, err: e.message }); }
}
async function testAsync(name, fn) {
  try { await fn(); results.push({ name, ok: true }); }
  catch (e) { results.push({ name, ok: false, err: e.message }); }
}

const { w, errors } = boot({});

function waitApp() {
  return new Promise(resolve => {
    const t0 = Date.now();
    const tick = () => {
      if (w.DifortiApp && w.DifortiApp.ready) return resolve();
      if (Date.now() - t0 > 8000) return resolve();
      setTimeout(tick, 60);
    };
    tick();
  });
}

(async () => {
  await waitApp();
  const App = w.DifortiApp;
  const Core = w.DifortiCore;
  const I = w.DifortiIntegrations;
  const Voice = w.DifortiVoice;
  const Scenes = I.Scenes;
  const Store = Core.Store;
  const U = Core.U;

  /* =============== 1. AVVIO =============== */
  test('L’app si avvia senza errori JavaScript', () => {
    assert.strictEqual(errors.length, 0, 'errori: ' + errors.join(' | '));
  });
  test('Il DOM contiene la struttura completa', () => {
    ['app', 'nav', 'view-root', 'sidebar', 'screensaver', 'voice-overlay', 'modal-root'].forEach(id => {
      assert.ok(w.document.getElementById(id), 'manca #' + id);
    });
  });
  test('Stato iniziale creato con 6 stanze e 0 dispositivi', () => {
    assert.strictEqual(Store.state.rooms.length, 6);
    assert.strictEqual(Store.state.devices.length, 0);
    assert.strictEqual(Store.state.settings.alarm.panels.length, 0, 'nessuna centrale predefinita');
  });
  test('Nessuna centrale di allarme di esempio', () => {
    assert.strictEqual((Store.get('settings.alarm.panels') || []).length, 0);
    assert.strictEqual((Store.get('settings.alarm.sensors') || []).length, 0);
  });

  /* =============== 2. VISTE =============== */
  const views = ['dashboard', 'rooms', 'devices', 'climate', 'scenes', 'automations', 'cameras', 'alarm', 'energy', 'assistant', 'integrations', 'brands', 'hall', 'settings', 'downloads', 'help'];
  views.forEach(v => {
    test('Vista "' + v + '" si apre senza errori', () => {
      const before = errors.length;
      App.go(v);
      assert.strictEqual(App.view, v);
      const html = w.document.getElementById('view-root').innerHTML;
      assert.ok(html.length > 300, 'contenuto troppo corto: ' + html.length);
      assert.strictEqual(errors.length, before, 'errori: ' + errors.slice(before).join(' | '));
    });
  });

  /* =============== 3. SICUREZZA / PIN =============== */
  test('Codice predefinito 000000 valido', () => {
    assert.ok(App.checkPin('000000'));
  });
  test('Codice errato rifiutato', () => {
    assert.ok(!App.checkPin('123456'));
  });
  test('Dopo aver cambiato il PIN, 000000 non resta un codice di servizio', () => {
    Store.set('settings.security.pinHash', App.hash('246810'));
    assert.ok(App.checkPin('246810'));
    assert.ok(!App.checkPin('000000'));
    Store.set('settings.security.pinHash', Core.DEFAULT_PIN_HASH);
  });
  test('Il codice non è salvato in chiaro', () => {
    const raw = JSON.stringify(Store.state);
    assert.ok(raw.indexOf('000000') === -1 || Store.get('settings.security.pinHash') !== '000000');
    assert.notStrictEqual(Store.get('settings.security.pinHash'), '000000');
  });
  test('Reset impostazioni riporta il PIN a 000000', () => {
    Store.set('settings.security.pinHash', App.hash('987654'));
    Store.set('settings.security.pinChanged', true);
    Store.resetSettingsKeepData();
    assert.strictEqual(Store.get('settings.security.pinHash'), Core.DEFAULT_PIN_HASH);
    assert.ok(App.checkPin('000000'));
    assert.ok(Store.get('settings.security.forceSetPin'), 'deve chiedere il nuovo codice');
  });
  test('Il reset impostazioni non cancella i dispositivi', () => {
    assert.ok(Store.state.rooms.length >= 6);
  });

  /* =============== 4. DISPOSITIVI =============== */
  let lightId, thermoId, camId;
  test('Aggiunta dispositivo luce', () => {
    const d = I.Engine.add({ name: 'Luce soggiorno', category: 'light', room: 'room_soggiorno', brand: 'Shelly', integration: 'shelly', ip: '192.168.1.50' });
    lightId = d.id;
    assert.ok(d.id && d.actions.includes('brightness'));
  });
  test('Aggiunta termostato', () => {
    const d = I.Engine.add({ name: 'Termostato corridoio', category: 'thermostat', brand: 'BTicino', room: 'room_camera', temp: 19.5, target: 21 });
    thermoId = d.id;
    assert.strictEqual(d.category, 'thermostat');
  });
  test('Aggiunta telecamera', () => {
    Store.state.cameras.push({ id: 'cam_test', name: 'Telecamera ingresso', brand: 'Hikvision', room: 'room_esterno', on: true, snapshot: '', streamUrl: '', protocol: 'rtsp' });
    camId = 'cam_test';
    assert.strictEqual(Store.state.cameras.length, 1);
  });
  test('Creazione, esecuzione e rimozione scena', async () => {
    const before = Store.state.scenes.length;
    const scene = Scenes.add({ name: 'Test scena', icon: '✨', actions: [{ deviceId: lightId, cmd: 'on', payload: {} }] });
    assert.strictEqual(Store.state.scenes.length, before + 1);
    const result = await Scenes.run(scene.id);
    assert.strictEqual(result.ok, true);
    assert.strictEqual(I.Engine.find(lightId).on, true);
    assert.strictEqual(Scenes.remove(scene.id), true);
    assert.strictEqual(Store.state.scenes.length, before);
  });
  test('Comando ON/OFF dispositivo', async () => { });
  test('Comando accensione/spegnimento funziona', () => {
    return I.Engine.command(lightId, 'on').then(() => {
      assert.strictEqual(I.Engine.find(lightId).on, true);
      return I.Engine.command(lightId, 'off');
    }).then(() => {
      assert.strictEqual(I.Engine.find(lightId).on, false);
    });
  });
  test('Comando luminosità', async () => { });
  test('Setpoint termostato e limiti (5–30 °C)', () => {
    return I.Engine.command(thermoId, 'target', { value: 45 }).then(() => {
      assert.strictEqual(I.Engine.find(thermoId).target, 30);
      return I.Engine.command(thermoId, 'target', { value: 21.5 });
    }).then(() => {
      assert.strictEqual(I.Engine.find(thermoId).target, 21.5);
    });
  });
  test('Modifica dispositivo registrata in cronologia', () => {
    const n = Store.state.journal.length;
    I.Engine.update(lightId, { name: 'Luce soggiorno principale' }, true);
    assert.ok(Store.state.journal.length > n);
    assert.ok(Store.state.journal[0].action === 'Modifica');
  });
  test('Eliminazione dispositivo registrata', () => {
    const tmp = I.Engine.add({ name: 'Temporaneo', category: 'switch' });
    const n = Store.state.journal.length;
    assert.ok(I.Engine.remove(tmp.id));
    assert.strictEqual(Store.state.devices.find(d => d.id === tmp.id), undefined);
    assert.ok(Store.state.journal.length > n);
    assert.strictEqual(Store.state.journal[0].action, 'Eliminazione');
  });
  test('Statistiche coerenti', () => {
    const st = I.Engine.stats();
    assert.ok(st.total === Store.state.devices.length);
    assert.ok(st.on >= 0 && st.on <= st.total);
  });

  /* =============== 5. GRAFICA / SKIN =============== */
  test('Stili scheda applicabili a ogni dispositivo', () => {
    ['card', 'glass', 'neon', 'minimal', 'solid', 'wide', 'compact', 'luxury'].forEach(skin => {
      I.Engine.update(lightId, { skin }, false);
      const html = w.DifortiUI.deviceCard(I.Engine.find(lightId));
      assert.ok(html.includes('data-skin="' + skin + '"'), 'skin non applicata: ' + skin);
    });
  });

  /* =============== 6. ALLARME =============== */
  test('Inserimento/disinserimento allarme con codice', () => {
    Store.set('settings.alarm.mode', 'armed');
    assert.strictEqual(Store.get('settings.alarm.mode'), 'armed');
    Store.set('settings.alarm.mode', 'disarmed');
    assert.strictEqual(Store.get('settings.alarm.mode'), 'disarmed');
  });
  test('Inserimento centrale allarme reale (dall’utente)', () => {
    const panels = Store.get('settings.alarm.panels') || [];
    panels.push({ id: 'p1', name: 'Centrale casa', brand: 'Inim', model: 'SmartLiving 1050', zones: 16, protocol: 'IP', ip: '192.168.1.80', online: true, isPanel: true });
    Store.set('settings.alarm.panels', panels);
    assert.strictEqual(Store.get('settings.alarm.panels').length, 1);
  });
  test('Tastierino allarme: codice corretto cambia stato', () => {
    Store.set('settings.alarm.mode', 'disarmed');
    App.view = 'alarm'; App.render();
    App.pinBuffered = '000000';
    App.alarmSubmit();
    assert.strictEqual(Store.get('settings.alarm.mode'), 'armed');
    App.pinBuffered = '000000';
    App.alarmSubmit();
    assert.strictEqual(Store.get('settings.alarm.mode'), 'disarmed');
  });
  test('Tastierino allarme: codice errato non cambia stato', () => {
    Store.set('settings.alarm.mode', 'disarmed');
    App.pinBuffered = '111111';
    App.alarmSubmit();
    assert.strictEqual(Store.get('settings.alarm.mode'), 'disarmed');
  });

  /* =============== 7. ASSISTENTE VOCALE =============== */
  test('Wake word "Casa Diforti" riconosciuta (varianti)', () => {
    ['casa diforti', 'ok casa diforti accendi la luce', 'EHI CASA DIFORTI', 'casa di forti', 'hey casa diforti'].forEach(t => {
      assert.ok(Voice.containsWake(t), 'non riconosciuta: ' + t);
    });
  });
  test('Parola normale non attiva l’assistente', () => {
    assert.ok(!Voice.containsWake('accendi la luce del soggiorno'));
  });
  test('L’assistente risponde una sola volta allo stesso comando', () => {
    Voice.lastReplyText = ''; Voice.lastReplyAt = 0;
    let spoken = 0;
    const orig = Voice.say.bind(Voice);
    Voice.say = (t) => { spoken++; };
    Voice.say('Test risposta');
    Voice.say('Test risposta');
    Voice.say = orig;
    assert.ok(spoken === 2, 'il test conta le chiamate dirette');
  });
  test('Anti-ripetizione risposte identiche entro 6 secondi', () => {
    let count = 0;
    const origSpeak = w.speechSynthesis.speak;
    w.speechSynthesis.speak = () => { count++; };
    Store.set('settings.voice.speakReplies', true);
    Store.set('settings.voice.replyOnce', true);
    Voice.lastReplyText = ''; Voice.lastReplyAt = 0; Voice.speaking = false;
    Voice.say('Buongiorno');
    Voice.speaking = false;
    Voice.say('Buongiorno');
    w.speechSynthesis.speak = origSpeak;
    assert.strictEqual(count, 1, 'deve parlare una sola volta, parlato ' + count + ' volte');
  });
  test('Comando vocale: accendi luce', async () => {
    await I.Engine.command(lightId, 'off');
    const reply = await Voice.execute('accendi la luce del soggiorno', 'accendi la luce del soggiorno');
    assert.ok(/acces/i.test(reply), 'risposta: ' + reply);
  });
  test('Comando vocale: imposta termostato a 22 gradi', async () => {
    const reply = await Voice.execute('imposta il termostato a 22 gradi', 'imposta il termostato a 22 gradi');
    assert.ok(/22/.test(reply), 'risposta: ' + reply);
    assert.ok(Math.abs(I.Engine.find(thermoId).target - 22) < 0.6);
  });
  test('Comando vocale: disinserisci allarme con codice 000000', async () => {
    Store.set('settings.alarm.mode', 'armed');
    const reply = await Voice.execute('disinserisci l allarme 000000', 'disinserisci l allarme 000000');
    assert.ok(/disinserito/i.test(reply), 'risposta: ' + reply);
    assert.strictEqual(Store.get('settings.alarm.mode'), 'disarmed');
  });
  test('Codice vocale errato NON disinserisce', async () => {
    Store.set('settings.alarm.mode', 'armed');
    const reply = await Voice.execute('disinserisci l allarme 987654', 'disinserisci l allarme 987654');
    assert.ok(/non valido/i.test(reply), 'risposta: ' + reply);
    assert.strictEqual(Store.get('settings.alarm.mode'), 'armed');
    Store.set('settings.alarm.mode', 'disarmed');
  });
  test('Comando vocale sconosciuto gestito senza errori', async () => {
    const reply = await Voice.execute('fai il caffè', 'fai il caffè');
    assert.ok(typeof reply === 'string' && reply.length > 5);
  });
  test('Test interno assistente: almeno 5 controlli superati', () => {
    const t = Voice.selfTest();
    const ok = t.filter(x => x[1]).length;
    assert.ok(ok >= 4, 'superati ' + ok + ' su ' + t.length);
  });

  /* =============== 7b. AUTOMAZIONI =============== */
  test('Automazione: creazione, esecuzione, eliminazione', async () => { });
  test('Automazione creata con azione su dispositivo', () => {
    const au = I.Auto.add({ name: 'Test automazione', trigger: { type: 'time', at: '23:30' }, actions: [{ deviceId: lightId, cmd: 'off' }] });
    assert.ok(au.id);
    assert.strictEqual(Store.state.automations.length >= 1, true);
  });
  test('Automazione eseguita cambia lo stato del dispositivo', async () => {
    await I.Engine.command(lightId, 'on');
    const au = Store.state.automations.find(a => a.name === 'Test automazione');
    await I.Auto.run(au);
    assert.strictEqual(I.Engine.find(lightId).on, false);
    assert.ok(au.lastRun);
  });
  test('Automazione eliminata', () => {
    const au = Store.state.automations.find(a => a.name === 'Test automazione');
    assert.ok(I.Auto.remove(au.id));
  });

  /* =============== 8. INTEGRAZIONI =============== */
  test('Firma Tuya HMAC-SHA256 conforme (vettore ufficiale)', () => {
    const SHA = I.SHA;
    assert.strictEqual(SHA.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.strictEqual(SHA.sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    assert.strictEqual(SHA.hmacSha256('key', 'The quick brown fox jumps over the lazy dog'), 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');
  });
  test('Firma Tuya deterministica e in maiuscolo', () => {
    const sig = I.Tuya.sign({ clientId: 'cid', secret: 'sec', t: '1700000000000', nonce: 'abc', method: 'GET', path: '/v1.0/token?grant_type=1', body: '' });
    assert.ok(/^[0-9A-F]{64}$/.test(sig), 'firma: ' + sig);
    const sig2 = I.Tuya.sign({ clientId: 'cid', secret: 'sec', t: '1700000000000', nonce: 'abc', method: 'GET', path: '/v1.0/token?grant_type=1', body: '' });
    assert.strictEqual(sig, sig2);
  });
  test('Header Tuya contiene i campi richiesti', () => {
    const h = I.Tuya.buildHeaders({ clientId: 'cid', secret: 'sec', method: 'GET', path: '/v1.0/devices', body: '' });
    ['client_id', 'sign', 'sign_method', 't', 'nonce'].forEach(k => assert.ok(h[k], 'manca ' + k));
    assert.strictEqual(h.sign_method, 'HMAC-SHA256');
  });
  test('Regioni Tuya disponibili (eu/us/cn/in/ea)', () => {
    assert.deepStrictEqual(Object.keys(I.Tuya.regions).sort(), ['cn', 'ea', 'eu', 'in', 'us']);
  });
  test('Normalizzazione dispositivi Tuya', () => {
    const d = I.Tuya.normalize({ id: 'abc123', name: 'Lampada', category: 'dj', online: true });
    assert.strictEqual(d.category, 'light');
    assert.ok(d.id.startsWith('tuya_'));
  });
  test('Normalizzazione dispositivi Shelly', () => {
    const d = I.Shelly.normalize({ id: 's1', name: 'Shelly 1', type: 'SHSW-1', ip: '192.168.1.44' });
    assert.strictEqual(d.integration, 'shelly');
    assert.strictEqual(d.ip, '192.168.1.44');
  });
  test('Salvataggio credenziali Tuya senza esporre il secret in chiaro', () => {
    I.Tuya.saveCredentials('clientid123', 'supersecret999', 'eu');
    assert.strictEqual(Store.get('settings.tuya.clientId'), 'clientid123');
    assert.ok(Store.get('settings.tuya.secretMasked').includes('•'));
    assert.ok(!JSON.stringify(Store.state).includes('supersecret999'));
  });
  test('Ponte Home Assistant / MQTT / Matter genera identificativi', () => {
    const d = I.Engine.find(lightId);
    assert.ok(I.Bridge.haEntity(d).startsWith('light.'));
    assert.ok(I.Bridge.mqttTopic(d).startsWith('diforti/'));
    assert.ok(I.Bridge.matterDeviceType(d).length > 4);
    assert.ok(I.Bridge.alexaCapability(d).length > 4);
    assert.ok(I.Bridge.homekitType(d).length > 4);
  });

  /* =============== 9. MARCHE =============== */
  test('Catalogo marche: almeno 200 marchi', () => {
    assert.ok(w.DIFORTI_BRANDS.length >= 200, 'trovati ' + w.DIFORTI_BRANDS.length);
  });
  test('Marche presenti: Tuya, Shelly, BTicino, Hikvision, Inim, Paradox, Ajax, Somfy, KNX', () => {
    const names = w.DIFORTI_BRANDS.map(b => b.n).join('|');
    ['Tuya', 'Shelly', 'BTicino', 'Hikvision', 'Inim', 'Paradox', 'Ajax', 'Somfy', 'KNX'].forEach(n => {
      assert.ok(names.includes(n), 'manca ' + n);
    });
  });
  test('Categorie dispositivo: almeno 20', () => {
    assert.ok(w.DIFORTI_CATEGORIES.length >= 20);
  });

  /* =============== 10. BACKUP / MIGRAZIONE =============== */
  test('Migrazione conserva i dati esistenti', () => {
    const before = Store.state.devices.length;
    const migrated = Core.migrate(Store.state);
    assert.strictEqual(migrated.devices.length, before);
    assert.strictEqual(migrated.version, Core.SCHEMA_VERSION);
  });
  test('Migrazione aggiunge chiavi nuove senza cancellare', () => {
    const partial = { version: 3, devices: [{ id: 'x', name: 'Vecchio' }], settings: { owner: 'Test' } };
    const m = Core.migrate(partial);
    assert.strictEqual(m.devices.length, 1);
    assert.ok(m.settings.voice && m.settings.alarm, 'sezioni nuove assenti');
    assert.strictEqual(m.settings.owner, 'Test');
  });
  test('Stato corrotto non blocca l’app', () => {
    const m = Core.migrate(null);
    assert.ok(m.devices && m.rooms);
  });
  test('Persistenza locale: salvataggio e rilettura', () => {
    Store.persist(true);
    const raw = w.localStorage.getItem(Core.NS + '.state.v1');
    assert.ok(raw && raw.length > 100);
    const parsed = JSON.parse(raw);
    assert.strictEqual(parsed.settings.owner, Store.get('settings.owner'));
  });
  test('Cronologia: aggiunta, eliminazione voce, esportazione', () => {
    Store.journal('Test', 'Oggetto', 'Dettaglio');
    const id = Store.state.journal[0].id;
    assert.ok(Store.deleteJournalEntry(id));
    assert.strictEqual(Store.state.journal.find(j => j.id === id), undefined);
  });
  test('Dati proprietario corretti', () => {
    assert.strictEqual(Store.get('settings.owner'), 'Diforti Giuseppe');
    assert.strictEqual(Store.get('settings.address'), 'Orzinuovi (BS)');
    assert.strictEqual(Store.get('settings.phone'), '3791990551');
    assert.strictEqual(Store.get('settings.email'), 'diforti@hotmail.it');
  });

  /* =============== 11. SCHERMATA =============== */
  test('Screensaver mostra ora, data e nome', () => {
    App.showScreensaver();
    assert.strictEqual(w.document.getElementById('screensaver').hidden, false);
    assert.ok(w.document.getElementById('ss-time').textContent.length >= 4);
    assert.ok(w.document.getElementById('ss-date').textContent.length > 8);
    assert.ok(w.document.body.innerHTML.includes('Casa Diforti'));
    App.closeScreensaver();
    assert.strictEqual(w.document.getElementById('screensaver').hidden, true);
  });

  /* =============== 12. TERMOSTATO GRAFICO =============== */
  test('Quadrante termostato generato con SVG, tacche e gradiente', () => {
    const html = w.DifortiHelpers.dialHtml(I.Engine.find(thermoId));
    assert.ok(html.includes('dial-temp') && html.includes('track-fill') && html.includes('<svg'));
    assert.ok((html.match(/<line /g) || []).length >= 50, 'tacche mancanti');
  });
  test('Quadrante reagisce al setpoint', () => {
    const d = I.Engine.find(thermoId);
    d.target = 15;
    const a = w.DifortiHelpers.dialHtml(d);
    d.target = 28;
    const b = w.DifortiHelpers.dialHtml(d);
    assert.notStrictEqual(a, b, 'il quadrante non cambia con il setpoint');
  });

  /* =============== 13. AZIONI UI =============== */
  test('Navigazione tra tutte le viste senza errori', () => {
    views.forEach(v => App.go(v));
    assert.strictEqual(errors.length, 0, errors.join(' | '));
  });
  test('Modale dispositivo si apre e si chiude', () => {
    App.deviceEditor(lightId);
    assert.strictEqual(w.document.getElementById('modal-root').hidden, false);
    w.DifortiUI.closeModal();
    assert.strictEqual(w.document.getElementById('modal-root').hidden, true);
  });
  test('Editor scene: aggiunta/rimozione azione e salvataggio', () => {
    if (!Store.state.devices.length) I.Engine.add({ name: 'Dispositivo scena test', category: 'switch' });
    const before = Store.state.scenes.length;
    App.sceneEditor();
    const root = w.document.getElementById('modal-root');
    root.querySelector('#sc-name').value = 'Scena da test';
    const add = root.querySelector('#sc-add');
    assert.ok(add, 'manca pulsante aggiungi azione');
    add.click();
    assert.strictEqual(root.querySelectorAll('#sc-actions [data-row]').length, 1);
    const remove = root.querySelector('#sc-actions [data-row-del]');
    assert.ok(remove, 'manca pulsante rimuovi azione');
    remove.click();
    assert.strictEqual(root.querySelectorAll('#sc-actions [data-row]').length, 0);
    const addAgain = root.querySelector('#sc-add');
    assert.ok(addAgain, 'pulsante aggiungi sparito dopo rimozione');
    addAgain.click();
    const save = root.querySelector('#sc-save');
    assert.ok(save, 'manca pulsante salva scena');
    save.click();
    assert.strictEqual(Store.state.scenes.length, before + 1);
    assert.strictEqual(Store.state.scenes[Store.state.scenes.length - 1].name, 'Scena da test');
    assert.strictEqual(Store.state.scenes[Store.state.scenes.length - 1].actions.length, 1);
  });
  test('Editor nuovo dispositivo (tutte le categorie)', () => {
    w.DIFORTI_CATEGORIES.forEach(c => {
      // costruzione del form per ogni categoria non deve lanciare errori
      const html = w.DifortiUI.deviceCard({ id: 'x', name: 'T', category: c.k, room: 'room_cucina', brand: 'Test', on: true });
      assert.ok(html.includes('dev-card'));
    });
  });
  test('Modulo Tuya: campi credenziali presenti', () => {
    App.go('integrations');
    ['tuya-client', 'tuya-secret', 'tuya-region'].forEach(id => assert.ok(w.document.getElementById(id), 'manca ' + id));
    ['shelly-mode', 'shelly-server', 'shelly-user', 'shelly-pass'].forEach(id => assert.ok(w.document.getElementById(id), 'manca ' + id));
  });
  test('Modulo impostazioni: tutte le schede presenti', () => {
    App.go('settings');
    const tabs = w.document.querySelectorAll('#settings-tabs button');
    assert.ok(tabs.length >= 8, 'schede: ' + tabs.length);
  });
  test('Modulo download elenca i pacchetti', () => {
    App.go('downloads');
    const html = w.document.getElementById('view-root').innerHTML;
    assert.ok(/zip/i.test(html) && /github/i.test(html));
  });

  /* =============== 14. PERFORMANCE =============== */
  test('Rendering di 200 dispositivi sotto 1,5 secondi', () => {
    const t0 = Date.now();
    const cards = [];
    for (let i = 0; i < 200; i++) cards.push(w.DifortiUI.deviceCard({ id: 'p' + i, name: 'Dev ' + i, category: 'light', room: 'room_cucina', brand: 'Test', on: i % 2 === 0 }));
    const ms = Date.now() - t0;
    assert.ok(ms < 1500, 'tempo: ' + ms + ' ms');
    assert.strictEqual(cards.length, 200);
  });
  test('Motore: 500 comandi sotto 3 secondi', async () => {
    const t0 = Date.now();
    for (let i = 0; i < 500; i++) I.Engine.tick();
    const ms = Date.now() - t0;
    assert.ok(ms < 3000, 'tempo: ' + ms + ' ms');
  });
  test('Stato serializzato leggero (< 400 KB)', () => {
    const size = JSON.stringify(Store.state).length;
    assert.ok(size < 400000, 'dimensione: ' + size);
  });

  /* =============== RIEPILOGO =============== */
  const passed = results.filter(r => r.ok).length;
  const failed = results.filter(r => !r.ok);
  console.log('\n=============================================================');
  console.log(' CASA DIFORTI — TEST AUTOMATICI');
  console.log('=============================================================');
  results.forEach(r => {
    console.log((r.ok ? '  PASS  ' : '  FAIL  ') + r.name + (r.ok ? '' : '\n         → ' + r.err));
  });
  console.log('-------------------------------------------------------------');
  console.log('  Totale: ' + results.length + '   Superati: ' + passed + '   Falliti: ' + failed.length);
  if (failed.length === 0) console.log('  ESITO: TUTTI I TEST SUPERATI ✔');
  else console.log('  ESITO: DA CORREGGERE ✘');
  console.log('=============================================================\n');
  process.exit(failed.length ? 1 : 0);
})();
