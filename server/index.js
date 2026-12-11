#!/usr/bin/env node
/* =====================================================================
   CASA DIFORTI — SERVER
   - Serve l'applicazione (statico, PWA)
   - Proxy sicuro Tuya OpenAPI (firma HMAC-SHA256 lato server)
   - Discovery Shelly in LAN (scan HTTP + ARP)
   - Comandi Shelly Gen1/Gen2
   - Cartella download + elenco file + ZIP on demand
   - Backup / ripristino stato, journal
   Node.js >= 18 — nessuna dipendenza npm esterna
   by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
   ===================================================================== */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { URL } = require('url');
const { execFile } = require('child_process');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.resolve(__dirname, '..');
const APP_DIR = path.join(ROOT, 'app');
const DOWNLOADS_DIR = path.join(ROOT, 'downloads');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const TUYA_REGION = (process.env.TUYA_REGION || 'eu').toLowerCase();
const APP_USER = process.env.APP_USER || 'diforti';
const APP_PASSWORD = process.env.APP_PASSWORD || '';

const TUYA_HOSTS = {
  eu: 'https://openapi.tuyaeu.com',
  us: 'https://openapi.tuyaus.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
  ea: 'https://openapi-ueaz.tuyaus.com'
};

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

/* ---------------- log ---------------- */
function log(...a) { console.log('[' + new Date().toISOString() + ']', ...a); }

/* ---------------- file store (credenziali + stato) ---------------- */
const CRED_FILE = path.join(DATA_DIR, 'credentials.json');
function readCreds() {
  try { return JSON.parse(fs.readFileSync(CRED_FILE, 'utf8')); } catch (e) { return {}; }
}
function writeCreds(obj) {
  fs.writeFileSync(CRED_FILE, JSON.stringify(obj, null, 2), { mode: 0o600 });
}

/* ---------------- util HTTP ---------------- */
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}
function text(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('Body troppo grande')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function fetchJson(urlStr, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request({
      hostname: u.hostname, port: u.port, path: u.pathname + u.search, method: opts.method || 'GET',
      headers: opts.headers || {}, timeout: opts.timeout || 12000
    }, (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        let j = null;
        try { j = JSON.parse(d); } catch (e) { }
        resolve({ status: r.statusCode, headers: r.headers, json: j, text: d });
      });
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
    if (opts.body !== undefined) req.write(opts.body);
    req.end();
  });
}

/* =====================================================================
   TUYA OPEN API — firma ufficiale HMAC-SHA256
   ===================================================================== */
const tuya = {
  token: null,
  expireAt: 0,
  clientId: '',

  get cfg() {
    const c = readCreds();
    return {
      clientId: process.env.TUYA_CLIENT_ID || (c.tuya && c.tuya.clientId) || '',
      secret: process.env.TUYA_CLIENT_SECRET || (c.tuya && c.tuya.secret) || '',
      region: (process.env.TUYA_REGION || (c.tuya && c.tuya.region) || 'eu').toLowerCase()
    };
  },

  sign({ clientId, secret, t, nonce, method, path: p, body, token }) {
    const contentHash = crypto.createHash('sha256').update(body || '').digest('hex');
    const stringToSign = method + '\n' + contentHash + '\n\n' + p;
    const str = clientId + (token || '') + t + nonce + stringToSign;
    return crypto.createHmac('sha256', secret).update(str).digest('hex').toUpperCase();
  },

  headers({ path: p, method = 'GET', body = '', token }) {
    const { clientId, secret } = this.cfg;
    const t = Date.now().toString();
    const nonce = crypto.randomUUID();
    const h = {
      client_id: clientId,
      sign: this.sign({ clientId, secret, t, nonce, method, path: p, body, token }),
      sign_method: 'HMAC-SHA256',
      t,
      nonce,
      'Content-Type': 'application/json'
    };
    if (token) h.access_token = token;
    return h;
  },

  async call(p, { method = 'GET', body = '', token = '' } = {}) {
    const { region, clientId, secret } = this.cfg;
    if (!clientId || !secret) throw new Error('Credenziali Tuya non configurate sul server (env TUYA_CLIENT_ID / TUYA_CLIENT_SECRET o file credentials.json)');
    const base = TUYA_HOSTS[region] || TUYA_HOSTS.eu;
    const headers = this.headers({ path: p, method, body, token });
    const r = await fetchJson(base + p, { method, headers, body: method === 'GET' ? undefined : body });
    if (!r.json) throw new Error('Risposta Tuya non valida (HTTP ' + r.status + ')');
    return r.json;
  },

  async getToken(force) {
    const { clientId } = this.cfg;
    if (!force && this.token && this.expireAt > Date.now() + 30000 && this.clientId === clientId) return this.token;
    const res = await this.call('/v1.0/token?grant_type=1', { method: 'GET' });
    if (!res.success) throw new Error(res.msg || 'Token Tuya non ottenuto');
    this.token = res.result.access_token;
    this.clientId = clientId;
    this.expireAt = Date.now() + (res.result.expire_time || 7200) * 1000;
    return this.token;
  },

  async api(p, opts = {}) {
    const token = opts.token || await this.getToken();
    let res = await this.call(p, Object.assign({}, opts, { token }));
    if (res && res.code && String(res.code).startsWith('1010')) { // token scaduto
      const tk = await this.getToken(true);
      res = await this.call(p, Object.assign({}, opts, { token: tk }));
    }
    return res;
  },

  async test() {
    const t0 = Date.now();
    await this.getToken(true);
    const devs = await this.api('/v1.0/devices');
    return {
      ok: true, latencyMs: Date.now() - t0,
      devices: (devs.result || []).length,
      message: 'Connessione Tuya OK'
    };
  }
};

/* =====================================================================
   SHELLY — Gen1 / Gen2 + discovery LAN
   ===================================================================== */
const shelly = {
  base(ip) { return /^https?:\/\//i.test(ip) ? ip.replace(/\/$/, '') : 'http://' + ip; },

  async status(ip) {
    let r = null;
    try { r = await fetchJson(this.base(ip) + '/rpc/Shelly.GetStatus', { timeout: 3500 }); if (r.json) return { gen: 2, data: r.json }; } catch (e) { }
    r = await fetchJson(this.base(ip) + '/status', { timeout: 3500 });
    if (r.json) return { gen: 1, data: r.json };
    r = await fetchJson(this.base(ip) + '/shelly', { timeout: 2500 });
    if (r.json) return { gen: 1, data: r.json };
    throw new Error('Shelly non raggiungibile: ' + ip);
  },

  async command(ip, type, id, action, params) {
    const base = this.base(ip);
    let gen = 2;
    try { const st = await this.status(ip); gen = st.gen; } catch (e) { }
    const q = params ? '&' + new URLSearchParams(params).toString() : '';
    if (gen === 2) {
      const map = {
        switch: '/rpc/Switch.Set?id=' + id + '&on=' + (action === 'on' ? 'true' : 'false'),
        light: '/rpc/Light.Set?id=' + id + '&on=' + (action === 'on' ? 'true' : 'false') + q,
        cover: '/rpc/Cover.' + (action === 'open' ? 'Open' : action === 'close' ? 'Close' : 'Stop') + '?id=' + id
      };
      const url = map[type] || map.switch;
      return fetchJson(base + url, { timeout: 6000 });
    }
    const map1 = {
      switch: '/relay/' + id + '?turn=' + action,
      light: '/light/' + id + '?turn=' + action + q,
      cover: '/roller/' + id + '?go=' + action
    };
    return fetchJson(base + (map1[type] || map1.switch), { timeout: 6000 });
  },

  async discover(timeoutMs = 4200) {
    const subnets = localSubnets();
    const found = [];
    const seen = new Set();
    const tasks = [];
    for (const sn of subnets) {
      for (let i = 1; i <= 254; i++) {
        const ip = sn + '.' + i;
        tasks.push((async () => {
          if (seen.has(ip)) return;
          seen.add(ip);
          try {
            const r = await fetchJson('http://' + ip + '/shelly', { timeout: 700 });
            if (r.json && (r.json.type || r.json.mac)) {
              found.push(Object.assign({ ip }, r.json));
            }
          } catch (e) { }
        })());
        if (tasks.length >= 254 * Math.min(subnets.length, 2)) { /* prosegue */ }
      }
    }
    const guard = new Promise(res => setTimeout(res, timeoutMs));
    await Promise.race([Promise.all(tasks), guard]);
    // arricchisce con /status (nome personalizzato, relay)
    for (const d of found) {
      try {
        const s = await fetchJson('http://' + d.ip + '/status', { timeout: 1200 });
        if (s.json) {
          d.status = s.json;
          d.name = s.json.name || d.name || ('Shelly ' + d.ip);
          d.on = !!(s.json.relays && s.json.relays[0] && s.json.relays[0].ison);
          d.power = (s.json.meters && s.json.meters[0] && s.json.meters[0].power) || 0;
        }
      } catch (e) { }
    }
    return found;
  }
};

function localSubnets() {
  const nets = [];
  const ifs = os.networkInterfaces();
  for (const k of Object.keys(ifs)) {
    for (const a of ifs[k] || []) {
      if (a.family === 'IPv4' && !a.internal) {
        const p = a.address.split('.');
        nets.push(p.slice(0, 3).join('.'));
      }
    }
  }
  return Array.from(new Set(nets));
}

/* =====================================================================
   ROUTER
   ===================================================================== */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.zip': 'application/zip', '.pdf': 'application/pdf', '.mp4': 'video/mp4'
};

function safeJoin(base, target) {
  const p = path.normalize(path.join(base, target));
  if (!p.startsWith(base)) return null;
  return p;
}

function validBasicAuth(header) {
  if (!APP_PASSWORD) return true;
  if (!header || !/^Basic\s/i.test(header)) return false;
  let decoded = '';
  try { decoded = Buffer.from(header.slice(6), 'base64').toString('utf8'); } catch (e) { return false; }
  const split = decoded.indexOf(':');
  if (split < 0) return false;
  const user = Buffer.from(decoded.slice(0, split));
  const pass = Buffer.from(decoded.slice(split + 1));
  const expectedUser = Buffer.from(APP_USER);
  const expectedPass = Buffer.from(APP_PASSWORD);
  return user.length === expectedUser.length && pass.length === expectedPass.length &&
    crypto.timingSafeEqual(user, expectedUser) && crypto.timingSafeEqual(pass, expectedPass);
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  let file = safeJoin(APP_DIR, rel);
  if (!file) return text(res, 403, 'Accesso negato');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    // SPA fallback
    file = path.join(APP_DIR, 'index.html');
    if (!fs.existsSync(file)) return text(res, 404, 'App non trovata');
  }
  const ext = path.extname(file).toLowerCase();
  const stat = fs.statSync(file);
  const etag = '"' + stat.size + '-' + stat.mtimeMs + '"';
  if (req.headers['if-none-match'] === etag) { res.writeHead(304); return res.end(); }
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'ETag': etag,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff'
  });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const p = u.pathname;

  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  // Healthcheck Docker intentionally stays public; all app, download and integration routes are gated.
  if (APP_PASSWORD && p !== '/api/health' && !validBasicAuth(req.headers.authorization)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Casa Diforti", charset="UTF-8"');
    return text(res, 401, 'Autenticazione richiesta');
  }

  try {
    /* ---------- health ---------- */
    if (p === '/api/health') {
      return json(res, 200, {
        ok: true, app: 'Diforti Smart Home', version: '12.0.0',
        owner: 'Diforti Giuseppe', city: 'Orzinuovi (BS)', phone: '3791990551',
        uptime: Math.round(process.uptime()), node: process.version,
        tuyaConfigured: !!(tuya.cfg.clientId && tuya.cfg.secret),
        subnets: localSubnets(), time: new Date().toISOString()
      });
    }

    /* ---------- Tuya ---------- */
    if (p === '/api/tuya/config' && req.method === 'POST') {
      const b = JSON.parse(await readBody(req) || '{}');
      if (!b.clientId || !b.secret) return json(res, 400, { ok: false, message: 'clientId e secret obbligatori' });
      const creds = readCreds();
      creds.tuya = { clientId: String(b.clientId).trim(), secret: String(b.secret).trim(), region: String(b.region || 'eu').toLowerCase(), savedAt: Date.now() };
      writeCreds(creds);
      tuya.token = null; tuya.expireAt = 0;
      log('Tuya: credenziali salvate per regione', creds.tuya.region);
      return json(res, 200, { ok: true, message: 'Credenziali Tuya salvate sul server' });
    }

    if (p === '/api/tuya/test' && req.method === 'POST') {
      try { return json(res, 200, Object.assign({ configured: true }, await tuya.test())); }
      catch (e) { return json(res, 200, { ok: false, error: e.message, configured: !!(tuya.cfg.clientId && tuya.cfg.secret) }); }
    }

    if (p === '/api/tuya/call' && req.method === 'POST') {
      const b = JSON.parse(await readBody(req) || '{}');
      if (!b.path) return json(res, 400, { ok: false, message: 'path obbligatorio' });
      const r = await tuya.api(b.path, { method: b.method || 'GET', body: b.body || '' });
      return json(res, 200, r);
    }

    if (p === '/api/tuya/devices') {
      const r = await tuya.api('/v1.0/devices');
      return json(res, 200, r);
    }

    if (p.startsWith('/api/tuya/devices/')) {
      const rest = p.replace('/api/tuya/devices/', '');
      const [id, action] = rest.split('/');
      if (req.method === 'POST' && action === 'commands') {
        const b = JSON.parse(await readBody(req) || '{}');
        const r = await tuya.api('/v1.0/devices/' + encodeURIComponent(id) + '/commands', { method: 'POST', body: JSON.stringify({ commands: b.commands || [] }) });
        return json(res, 200, r);
      }
      const r = await tuya.api('/v1.0/devices/' + encodeURIComponent(id));
      return json(res, 200, r);
    }

    /* ---------- Shelly ---------- */
    if (p === '/api/shelly/discover' && req.method === 'POST') {
      const devs = await shelly.discover();
      return json(res, 200, { ok: true, count: devs.length, devices: devs });
    }
    if (p === '/api/shelly/status' && req.method === 'POST') {
      const b = JSON.parse(await readBody(req) || '{}');
      if (!b.ip) return json(res, 400, { ok: false, message: 'ip obbligatorio' });
      try { return json(res, 200, { ok: true, data: await shelly.status(b.ip) }); }
      catch (e) { return json(res, 200, { ok: false, error: e.message }); }
    }
    if (p === '/api/shelly/command' && req.method === 'POST') {
      const b = JSON.parse(await readBody(req) || '{}');
      if (!b.ip) return json(res, 400, { ok: false, message: 'ip obbligatorio' });
      try {
        const r = await shelly.command(b.ip, b.type || 'switch', b.id || 0, b.action || 'toggle', b.params);
        return json(res, 200, { ok: true, result: r.json || r.text });
      } catch (e) { return json(res, 200, { ok: false, error: e.message }); }
    }

    /* ---------- backup stato ---------- */
    if (p === '/api/state' && req.method === 'POST') {
      const body = await readBody(req, 8 * 1024 * 1024);
      const file = path.join(DATA_DIR, 'state-backup.json');
      fs.writeFileSync(file, body);
      const vers = path.join(DATA_DIR, 'state-' + Date.now() + '.json');
      try { fs.writeFileSync(vers, body); } catch (e) { }
      // mantiene gli ultimi 10 backup
      const backups = fs.readdirSync(DATA_DIR).filter(f => /^state-\d+\.json$/.test(f)).sort();
      while (backups.length > 10) { try { fs.unlinkSync(path.join(DATA_DIR, backups.shift())); } catch (e) { } }
      return json(res, 200, { ok: true, savedAt: Date.now(), size: body.length });
    }
    if (p === '/api/state' && req.method === 'GET') {
      const file = path.join(DATA_DIR, 'state-backup.json');
      if (!fs.existsSync(file)) return json(res, 404, { ok: false, message: 'Nessun backup sul server' });
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return fs.createReadStream(file).pipe(res);
    }

    /* ---------- download ---------- */
    if (p === '/api/downloads') {
      const files = fs.readdirSync(DOWNLOADS_DIR)
        .filter(f => !f.startsWith('.'))
        .map(f => {
          const st = fs.statSync(path.join(DOWNLOADS_DIR, f));
          return { name: f, size: st.size, ts: st.mtimeMs };
        })
        .sort((a, b) => b.ts - a.ts);
      return json(res, 200, { ok: true, count: files.length, files });
    }

    if (p.startsWith('/downloads/')) {
      const rel = p.replace('/downloads/', '');
      const file = safeJoin(DOWNLOADS_DIR, rel);
      if (!file || !fs.existsSync(file)) return text(res, 404, 'File non trovato');
      const st = fs.statSync(file);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': st.size,
        'Content-Disposition': 'attachment; filename="' + path.basename(file) + '"'
      });
      return fs.createReadStream(file).pipe(res);
    }

    /* ---------- info ---------- */
    if (p === '/api/info') {
      return json(res, 200, {
        app: 'Casa Diforti', version: '12.0.0',
        owner: { name: 'Diforti Giuseppe', city: 'Orzinuovi (BS)', phone: '3791990551', email: 'diforti@hotmail.it' },
        endpoints: ['/api/health', '/api/tuya/config', '/api/tuya/test', '/api/tuya/devices', '/api/shelly/discover', '/api/shelly/status', '/api/shelly/command', '/api/state', '/api/downloads', '/downloads/<file>'],
        tuya: { configured: !!(tuya.cfg.clientId && tuya.cfg.secret), region: tuya.cfg.region, hosts: TUYA_HOSTS }
      });
    }

    /* ---------- static ---------- */
    return serveStatic(req, res, p);
  } catch (e) {
    log('ERRORE', req.method, p, e.message);
    if (!res.headersSent) json(res, 500, { ok: false, error: e.message });
  }
});

server.listen(PORT, HOST, () => {
  const nets = localSubnets();
  log('=================================================================');
  log(' CASA DIFORTI — Diforti Smart Home v12.0.0');
  log(' by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551');
  log('-----------------------------------------------------------------');
  log(' App:        http://localhost:' + PORT);
  nets.forEach(n => log(' Rete:       http://' + n + '.x:' + PORT));
  log(' Dati:       ' + DATA_DIR);
  log(' Download:   ' + DOWNLOADS_DIR);
  log(' Tuya:       ' + (tuya.cfg.clientId ? 'configurato (' + tuya.cfg.region + ')' : 'da configurare in Integrazioni o via env'));
  log(' Accesso:    ' + (APP_PASSWORD ? 'protetto da Basic Auth (utente ' + APP_USER + ')' : 'senza password (solo rete fidata / sviluppo)'));
  log(' Nodo:       ' + process.version + ' · PID ' + process.pid);
  log('=================================================================');
});

process.on('SIGTERM', () => { log('SIGTERM: arresto pulito'); server.close(() => process.exit(0)); });
process.on('SIGINT', () => { log('SIGINT: arresto pulito'); server.close(() => process.exit(0)); });
process.on('unhandledRejection', (e) => log('Promise non gestita:', e && e.message));
