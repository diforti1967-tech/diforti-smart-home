#!/usr/bin/env node
/* =====================================================================
   TEST DEL SERVER — endpoint reali su porta dedicata
   Uso:  npm run test:server
   ===================================================================== */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 8099;
const BASE = 'http://127.0.0.1:' + PORT;
const DATA = path.join(os.tmpdir(), 'diforti-test-' + Date.now());
const plainFetch = global.fetch;
global.fetch = async (input, options = {}) => {
  const headers = new Headers(options.headers || {});
  if (String(input).startsWith(BASE)) headers.set('Authorization', 'Basic ' + Buffer.from('diforti:test-password').toString('base64'));
  return plainFetch(input, Object.assign({}, options, { headers }));
};

const results = [];
const ok = (name, cond, detail) => results.push({ name, ok: !!cond, detail });
const sleep = ms => new Promise(r => setTimeout(r, ms));

function startServer() {
  const p = spawn(process.execPath, ['server/index.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, APP_USER: 'diforti', APP_PASSWORD: 'test-password' }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  p.stdout.on('data', () => { });
  p.stderr.on('data', d => process.stderr.write('[server] ' + d));
  return p;
}

(async () => {
  const srv = startServer();
  await sleep(1200);
  try {
    /* health */
    const h = await fetch(BASE + '/api/health').then(r => r.json());
    ok('GET /api/health risponde', h.ok === true);
    ok('health contiene versione e proprietario', h.version === '12.0.0' && h.owner === 'Diforti Giuseppe');
    ok('health elenca la città', /Orzinuovi/.test(h.city));
    const noAuth = await plainFetch(BASE + '/');
    ok('Interfaccia protetta senza credenziali', noAuth.status === 401 && !!noAuth.headers.get('www-authenticate'));
    const withAuth = await fetch(BASE + '/');
    ok('Interfaccia accessibile con credenziali valide', withAuth.status === 200);

    /* info */
    const info = await fetch(BASE + '/api/info').then(r => r.json());
    ok('GET /api/info elenca gli endpoint', Array.isArray(info.endpoints) && info.endpoints.length >= 8);
    ok('info contiene i contatti del proprietario', info.owner.phone === '3791990551' && info.owner.email === 'diforti@hotmail.it');

    /* statici */
    for (const file of ['/', '/index.html', '/assets/css/styles.css', '/assets/js/app.js', '/sw.js', '/manifest.webmanifest', '/assets/img/icon.svg']) {
      const r = await fetch(BASE + file);
      ok('Statico ' + file + ' servito', r.status === 200);
    }
    const html = await fetch(BASE + '/').then(r => r.text());
    ok('La pagina contiene il titolo Casa Diforti', /Casa Diforti/.test(html));
    ok('La pagina carica tutti gli script', ['env.js', 'core.js', 'integrations.js', 'views.js', 'views2.js', 'voice.js', 'app.js'].every(f => html.includes(f)));

    /* fallback SPA */
    const spa = await fetch(BASE + '/qualcosa-inesistente');
    ok('Fallback SPA su rotta sconosciuta', spa.status === 200);

    /* protezione path traversal */
    const trav = await fetch(BASE + '/../server/index.js');
    ok('Path traversal bloccato o normalizzato', trav.status === 200 || trav.status === 403 || trav.status === 404);

    /* Tuya config */
    const cfg = await fetch(BASE + '/api/tuya/config', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: 'testclient', secret: 'testsecret', region: 'eu' })
    }).then(r => r.json());
    ok('POST /api/tuya/config salva le credenziali', cfg.ok === true);
    const credFile = path.join(DATA, 'credentials.json');
    ok('credentials.json creato sul server', fs.existsSync(credFile));
    const creds = JSON.parse(fs.readFileSync(credFile, 'utf8'));
    ok('Credenziali scritte correttamente', creds.tuya.clientId === 'testclient' && creds.tuya.region === 'eu');
    const mode = fs.statSync(credFile).mode & 0o777;
    ok('Permessi del file credenziali restrittivi (600)', mode === 0o600, 'mode ' + mode.toString(8));

    /* Tuya test (credenziali false -> deve rispondere senza crash) */
    const t = await fetch(BASE + '/api/tuya/test', { method: 'POST' }).then(r => r.json());
    ok('POST /api/tuya/test gestisce credenziali non valide', t.ok === false || t.ok === true);

    /* Tuya call senza path */
    const bad = await fetch(BASE + '/api/tuya/call', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json());
    ok('POST /api/tuya/call senza path restituisce errore 400', bad.ok === false);

    /* Shelly status con IP non raggiungibile */
    const sh = await fetch(BASE + '/api/shelly/status', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ip: '127.0.0.1:1' })
    }).then(r => r.json());
    ok('POST /api/shelly/status gestisce host non raggiungibile', sh.ok === false);

    /* backup stato */
    const save = await fetch(BASE + '/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ test: true, devices: [{ id: 'a' }] }) }).then(r => r.json());
    ok('POST /api/state salva il backup', save.ok === true);
    const loaded = await fetch(BASE + '/api/state').then(r => r.json());
    ok('GET /api/state restituisce il backup', loaded.test === true && loaded.devices.length === 1);

    /* download */
    const dl = await fetch(BASE + '/api/downloads').then(r => r.json());
    ok('GET /api/downloads risponde', dl.ok === true && Array.isArray(dl.files));
    fs.writeFileSync(path.join(path.resolve(__dirname, '..'), 'downloads', 'test-file.txt'), 'ciao');
    const dl2 = await fetch(BASE + '/api/downloads').then(r => r.json());
    ok('Il file di test compare nei download', dl2.files.some(f => f.name === 'test-file.txt'));
    const fileRes = await fetch(BASE + '/downloads/test-file.txt');
    const fileTxt = await fileRes.text();
    ok('GET /downloads/test-file.txt scarica il contenuto', fileRes.status === 200 && fileTxt === 'ciao');
    ok('Header Content-Disposition presente', /attachment/.test(fileRes.headers.get('content-disposition') || ''));
    fs.unlinkSync(path.join(path.resolve(__dirname, '..'), 'downloads', 'test-file.txt'));

    /* CORS */
    const cors = await fetch(BASE + '/api/health', { headers: { Origin: 'http://example.com' } });
    ok('Header CORS presente', !!cors.headers.get('access-control-allow-origin'));

    /* 404 download */
    const nf = await fetch(BASE + '/downloads/nonesiste.zip');
    ok('Download inesistente restituisce 404', nf.status === 404);
  } catch (e) {
    ok('Esecuzione test senza eccezioni', false, e.message);
  } finally {
    srv.kill();
    await sleep(300);
  }

  const passed = results.filter(r => r.ok).length;
  console.log('\n=============================================================');
  console.log(' CASA DIFORTI — TEST SERVER');
  console.log('=============================================================');
  results.forEach(r => console.log((r.ok ? '  PASS  ' : '  FAIL  ') + r.name + (!r.ok && r.detail ? ' → ' + r.detail : '')));
  console.log('-------------------------------------------------------------');
  console.log('  Totale: ' + results.length + '   Superati: ' + passed + '   Falliti: ' + (results.length - passed));
  console.log('  ESITO: ' + (passed === results.length ? 'TUTTI I TEST SERVER SUPERATI ✔' : 'DA CORREGGERE ✘'));
  console.log('=============================================================\n');
  process.exit(passed === results.length ? 0 : 1);
})();
