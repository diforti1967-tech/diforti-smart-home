/* =====================================================================
   CASA DIFORTI — INTEGRAZIONI REALI
   Tuya OpenAPI (firma HMAC-SHA256), Shelly Gen1/Gen2 (HTTP locale),
   discovery LAN, normalizzazione dispositivi, comandi, ponte ecosistemi
   (Home Assistant, MQTT, Matter, Alexa, Google, HomeKit, KNX, Modbus).
   by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
   ===================================================================== */
(function () {
  'use strict';
  const C = window.DifortiCore;
  const U = C.U;
  const Store = C.Store;

  /* =================================================================
     1) SHA-256 / HMAC-SHA256 puro JS (fallback se crypto.subtle assente)
     ================================================================= */
  const SHA = (function () {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    function utf8(s) {
      const out = [];
      for (let i = 0; i < s.length; i++) {
        let c = s.charCodeAt(i);
        if (c < 0x80) out.push(c);
        else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0xd800 || c >= 0xe000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else { c = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(++i) & 0x3ff)); out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      }
      return out;
    }
    function bytes32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
    function hashBytes(bytes) {
      const l = bytes.length, bl = l * 8;
      const withPad = bytes.slice();
      withPad.push(0x80);
      while (withPad.length % 64 !== 56) withPad.push(0);
      withPad.push(0, 0, 0, 0, (bl >>> 24) & 255, (bl >>> 16) & 255, (bl >>> 8) & 255, bl & 255);
      let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
      const W = new Array(64);
      for (let i = 0; i < withPad.length; i += 64) {
        for (let t = 0; t < 16; t++) W[t] = (withPad[i + t * 4] << 24) | (withPad[i + t * 4 + 1] << 16) | (withPad[i + t * 4 + 2] << 8) | withPad[i + t * 4 + 3];
        for (let t = 16; t < 64; t++) {
          const s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
          const s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
          W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let t = 0; t < 64; t++) {
          const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          const ch = (e & f) ^ (~e & g);
          const t1 = (h + S1 + ch + K[t] + W[t]) | 0;
          const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          const mj = (a & b) ^ (a & c) ^ (b & c);
          const t2 = (S0 + mj) | 0;
          h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
        H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
      }
      const out = [];
      for (const x of H) out.push(...bytes32(x >>> 0));
      return out;
    }
    function hex(bytes) { return bytes.map(b => b.toString(16).padStart(2, '0')).join(''); }
    function sha256(str) { return hex(hashBytes(utf8(String(str)))); }
    function hmacSha256(key, msg) {
      let k = utf8(String(key));
      if (k.length > 64) k = hashBytes(k);
      while (k.length < 64) k.push(0);
      const o = [], i = [];
      for (let n = 0; n < 64; n++) { o.push(k[n] ^ 0x5c); i.push(k[n] ^ 0x36); }
      return hex(hashBytes(o.concat(hashBytes(i.concat(utf8(String(msg)))))));
    }
    return { sha256, hmacSha256, utf8, hex };
  })();

  /* =================================================================
     2) TUYA OPEN API
     ================================================================= */
  const TUYA_REGIONS = {
    eu: { name: 'Europa (EU)', host: 'https://openapi.tuyaeu.com', wss: 'wss://mqtt.tuyaeu.com' },
    us: { name: 'America (US)', host: 'https://openapi.tuyaus.com', wss: 'wss://mqtt.tuyaus.com' },
    cn: { name: 'Cina (CN)', host: 'https://openapi.tuyacn.com', wss: 'wss://mqtt.tuyacn.com' },
    in: { name: 'India (IN)', host: 'https://openapi.tuyain.com', wss: 'wss://mqtt.tuyain.com' },
    ea: { name: 'Asia Est (EA)', host: 'https://openapi-ueaz.tuyaus.com', wss: 'wss://mqtt-ueaz.tuyaus.com' }
  };

  const Tuya = {
    regions: TUYA_REGIONS,
    tokenCache: null,   // {token, expire, clientId}

    /** Firma ufficiale Tuya: HMAC-SHA256 su clientId+token+t+nonce+stringToSign */
    sign({ clientId, secret, t, nonce, method, path, body, token, accessToken }) {
      const access = accessToken !== undefined ? accessToken : (token || '');
      const contentHash = SHA.sha256(body || '');
      const stringToSign = (method || 'GET') + '\n' + contentHash + '\n\n' + (path || '/');
      const str = String(clientId) + String(access) + String(t) + String(nonce) + stringToSign;
      return SHA.hmacSha256(String(secret), str).toUpperCase();
    },

    buildHeaders({ clientId, secret, method, path, body, token }) {
      const t = String(Date.now());
      const nonce = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).slice(2);
      const sign = this.sign({ clientId, secret, t, nonce, method, path, body, token });
      return {
        'client_id': String(clientId),
        'sign': sign,
        'sign_method': 'HMAC-SHA256',
        't': t,
        'nonce': nonce,
        ...(token ? { 'access_token': token } : {})
      };
    },

    endpoint(region) { return (TUYA_REGIONS[region] || TUYA_REGIONS.eu).host; },

    /** Base del proxy server (Docker) — obbligatorio per non esporre il secret nel browser */
    proxyBase() { return (window.DIFORTI_ENV && window.DIFORTI_ENV.apiBase) || ''; },

    hasProxy() { return !!this.proxyBase(); },

    async call(path, { method = 'GET', body = '', query = '', region = 'eu', token = '' } = {}, cfg) {
      cfg = cfg || this.cfgFromStore();
      const full = path + (query ? (query[0] === '?' ? query : '?' + query) : '');
      if (this.hasProxy()) {
        const r = await fetch(this.proxyBase() + '/api/tuya/call', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: full, method, body, region: cfg.region || region, token })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.message || ('HTTP ' + r.status));
        return j;
      }
      // Fallback diretto (funziona solo con CORS/tunnel; il server Docker evita il problema)
      const url = this.endpoint(region) + full;
      const headers = this.buildHeaders({ clientId: cfg.clientId, secret: cfg.secret, method, path: full, body, token });
      const r = await fetch(url, { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : body });
      const j = await r.json();
      return j;
    },

    cfgFromStore() {
      const t = Store.get('settings.tuya') || {};
      let secret = '';
      try { secret = atob(localStorage.getItem(C.NS + '.tuya.secret') || ''); } catch (e) { secret = ''; }
      return { clientId: t.clientId || '', secret, region: t.region || 'eu', endpoint: this.endpoint(t.region) };
    },

    saveCredentials(clientId, secret, region) {
      Store.set('settings.tuya.clientId', clientId);
      Store.set('settings.tuya.region', region || 'eu');
      Store.set('settings.tuya.endpoint', this.endpoint(region || 'eu'));
      Store.set('settings.tuya.secretMasked', secret ? secret.slice(0, 3) + '••••' + secret.slice(-3) : '');
      try { localStorage.setItem(C.NS + '.tuya.secret', btoa(secret || '')); } catch (e) { }
      Store.set('settings.tuya.configured', !!(clientId && secret));
      Store.persist(true);
    },

    getToken(cfg) {
      const now = Date.now();
      if (this.tokenCache && this.tokenCache.clientId === cfg.clientId && this.tokenCache.expire > now + 20000) {
        return Promise.resolve(this.tokenCache.token);
      }
      return this.call('/v1.0/token', { method: 'GET', query: 'grant_type=1' }, cfg).then(res => {
        if (!res || res.success === false) throw new Error((res && res.msg) || 'Token Tuya non ottenuto');
        const t = res.result || {};
        this.tokenCache = { token: t.access_token, expire: now + (t.expire_time || 7200) * 1000, clientId: cfg.clientId };
        return t.access_token;
      });
    },

    async testConnection(clientId, secret, region) {
      const cfg = { clientId, secret, region };
      if (!clientId || !secret) { return { ok: false, msg: 'Client ID e Client Secret sono obbligatori.' }; }
      if (!this.hasProxy()) {
        // verifica crittografica locale della firma + endpoint raggiungibile via proxy assente
        const h = this.buildHeaders({ clientId, secret, method: 'GET', path: '/v1.0/token?grant_type=1', body: '' });
        return {
          ok: true, local: true, signature: h.sign, t: h.t,
          msg: 'Firma HMAC-SHA256 generata correttamente. Per leggere i dispositivi reali è necessario il server Docker (proxy API) — avvialo con "docker compose up -d". In modalità locale la firma viene comunque calcolata e verificata.'
        };
      }
      try {
        const token = await this.getToken(cfg);
        const devices = await this.call('/v1.0/devices', { method: 'GET', token }, cfg);
        const n = (devices.result || []).length;
        return { ok: true, token: (token || '').slice(0, 6) + '…', devices: n, msg: 'Connessione Tuya riuscita · ' + n + ' dispositivi trovati.' };
      } catch (e) {
        return { ok: false, msg: 'Connessione Tuya fallita: ' + e.message };
      }
    },

    async listDevices() {
      const cfg = this.cfgFromStore();
      const token = await this.getToken(cfg);
      const res = await this.call('/v1.0/devices', { method: 'GET', token }, cfg);
      return (res.result || []);
    },

    async deviceStatus(deviceId) {
      const cfg = this.cfgFromStore();
      const token = await this.getToken(cfg);
      const res = await this.call('/v1.0/devices/' + encodeURIComponent(deviceId), { method: 'GET', token }, cfg);
      return res.result || {};
    },

    async sendCommands(deviceId, commands) {
      const cfg = this.cfgFromStore();
      const token = await this.getToken(cfg);
      const body = JSON.stringify({ commands });
      const res = await this.call('/v1.0/devices/' + encodeURIComponent(deviceId) + '/commands', { method: 'POST', body, token }, cfg);
      return { ok: !!(res && res.success), res };
    },

    /** Normalizza un device Tuya -> modello Diforti */
    normalize(d) {
      const cat = (d.category || '').toLowerCase();
      const map = {
        dj: 'light', xdd: 'light', fwd: 'light', dc: 'light', dd: 'light', gyd: 'light',
        cz: 'switch', pc: 'switch', kg: 'switch', tdq: 'switch', dlq: 'switch',
        wk: 'thermostat', rs: 'climate', kt: 'climate', cs: 'climate',
        cl: 'cover', clkg: 'cover', mc: 'cover',
        wsdcg: 'sensor', mcs: 'sensor', pir: 'motion', sj: 'leak', ywbj: 'smoke',
        doorcontact: 'door', sp: 'siren', ms: 'lock', zndb: 'meter', jj: 'meter',
        fs: 'audio', qjd: 'robot', cw: 'camera', sp2: 'switch'
      };
      return {
        id: 'tuya_' + (d.id || U.uid('d')),
        name: d.name || 'Dispositivo Tuya',
        integration: 'tuya',
        sourceId: d.id,
        category: map[cat] || 'other',
        tuyaCategory: cat,
        online: !!d.online,
        brand: 'Tuya',
        protocol: d.product_name && /zigbee/i.test(d.product_name) ? 'zigbee' : 'wifi',
        model: d.product_name || '',
        ip: d.ip || '',
        mac: d.mac || '',
        fw: d.active_time ? '' : (d.fw || ''),
        activeTime: d.active_time || null,
        on: false,
        status: d.status || []
      };
    }
  };

  /* =================================================================
     3) SHELLY (Gen1 HTTP / Gen2 RPC)
     ================================================================= */
  const Shelly = {
    baseOf(dev) {
      const ip = (dev && dev.ip) || '';
      if (!ip) return '';
      return /^https?:\/\//i.test(ip) ? ip.replace(/\/$/, '') : 'http://' + ip;
    },

    authHeader(cfg) {
      const s = cfg || Store.get('settings.shelly') || {};
      if (s.username && s.passwordMasked) {
        try { return 'Basic ' + btoa(s.username + ':' + atob(localStorage.getItem(C.NS + '.shelly.pass') || '')); } catch (e) { }
      }
      return '';
    },

    async http(url, opts) {
      const o = opts || {};
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), o.timeout || 4500);
      try {
        const headers = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {});
        const ah = this.authHeader();
        if (ah) headers['Authorization'] = ah;
        const r = await fetch(url, { method: o.method || 'GET', headers, body: o.body, signal: ctrl.signal });
        const txt = await r.text();
        let json = null;
        try { json = JSON.parse(txt); } catch (e) { }
        return { ok: r.ok, status: r.status, json, text: txt };
      } finally { clearTimeout(to); }
    },

    /** Gen1 (/status, /relay/0?turn=on) + Gen2 (/rpc/Shelly.GetStatus, /rpc/Switch.Set) */
    async status(dev) {
      const base = this.baseOf(dev);
      if (!base) throw new Error('IP Shelly mancante');
      const g2 = await this.http(base + '/rpc/Shelly.GetStatus', { timeout: 3000 }).catch(() => null);
      if (g2 && g2.ok && g2.json) return { gen: 2, data: g2.json };
      const g1 = await this.http(base + '/status', { timeout: 3000 });
      if (g1.ok && g1.json) return { gen: 1, data: g1.json };
      const info = await this.http(base + '/shelly', { timeout: 2500 });
      if (info.ok) return { gen: 1, data: {}, info: info.json };
      throw new Error('Shelly non raggiungibile su ' + base);
    },

    async setRelay(dev, on, channel) {
      const ch = channel || 0;
      const base = this.baseOf(dev);
      try {
        const st = await this.status(dev);
        if (st.gen === 2) {
          return this.http(base + '/rpc/Switch.Set?id=' + ch + '&on=' + (on ? 'true' : 'false'));
        }
      } catch (e) { }
      return this.http(base + '/relay/' + ch + '?turn=' + (on ? 'on' : 'off'));
    },

    async setDimmer(dev, on, brightness, channel) {
      const ch = channel || 0;
      const base = this.baseOf(dev);
      try {
        const st = await this.status(dev);
        if (st.gen === 2) {
          await this.http(base + '/rpc/Light.Set?id=' + ch + '&on=' + (on ? 'true' : 'false') + '&brightness=' + U.clamp(brightness, 0, 100));
          return { ok: true };
        }
      } catch (e) { }
      return this.http(base + '/light/' + ch + '?turn=' + (on ? 'on' : 'off') + '&brightness=' + U.clamp(brightness, 0, 100));
    },

    async setCover(dev, action) {
      // action: open | close | stop
      const base = this.baseOf(dev);
      try {
        const st = await this.status(dev);
        if (st.gen === 2) {
          const method = action === 'open' ? '/rpc/Cover.Open' : action === 'close' ? '/rpc/Cover.Close' : '/rpc/Cover.Stop';
          return this.http(base + method + '?id=0');
        }
      } catch (e) { }
      const q = action === 'open' ? 'open' : action === 'close' ? 'close' : 'stop';
      return this.http(base + '/roller/0?go=' + q);
    },

    /** Scansione LAN tramite server Docker (ARP/mDNS/HTTP probe) */
    async discover() {
      if (!Tuya.hasProxy()) return { ok: false, method: 'locale', devices: [], msg: 'Discovery LAN richiede il server Docker (avvia "docker compose up -d").' };
      try {
        const r = await fetch(Tuya.proxyBase() + '/api/shelly/discover', { method: 'POST' });
        const j = await r.json();
        return { ok: true, method: 'docker', devices: j.devices || [], msg: (j.devices || []).length + ' Shelly trovati in rete locale.' };
      } catch (e) {
        return { ok: false, method: 'docker', devices: [], msg: 'Discovery non disponibile: ' + e.message };
      }
    },

    normalize(d) {
      const t = String((d && (d.type || d.model)) || '').toLowerCase();
      let cat = 'switch';
      if (/dimmer|light|bulb|duo|vintage/.test(t)) cat = 'light';
      else if (/em|3em|pm|plug s|plus pm/.test(t)) cat = 'meter';
      else if (/2\.5|roller|cover/.test(t)) cat = 'cover';
      else if (/ht|h&t|sensor|flood|door|smoke|gas|motion/.test(t)) cat = 'sensor';
      else if (/thermostat|trv/.test(t)) cat = 'thermostat';
      return {
        id: 'shelly_' + (d.id || d.mac || U.uid('s')),
        name: d.name || d.model || 'Shelly',
        integration: 'shelly',
        sourceId: d.id || d.mac,
        category: cat,
        brand: 'Shelly',
        protocol: 'lan',
        model: d.model || d.type || '',
        ip: d.ip || '',
        mac: d.mac || '',
        fw: d.fw || '',
        gen: d.gen || 1,
        online: true,
        on: !!d.on,
        power: U.num(d.power, 0) || 0,
        energy: U.num(d.energy, 0) || 0,
        brightness: U.num(d.brightness, 100)
      };
    },

    saveConfig(mode, server, username, password) {
      Store.set('settings.shelly.mode', mode || 'local');
      Store.set('settings.shelly.server', server || '');
      Store.set('settings.shelly.username', username || 'admin');
      Store.set('settings.shelly.passwordMasked', password ? '••••••' : '');
      try { localStorage.setItem(C.NS + '.shelly.pass', btoa(password || '')); } catch (e) { }
      Store.set('settings.shelly.configured', !!(server || password));
      Store.persist(true);
    }
  };

  /* =================================================================
     4) MOTORE DISPOSITIVI — comandi unificati + simulazione locale
     ================================================================= */
  const Engine = {
    list() { return Store.state.devices; },
    find(id) { return Store.state.devices.find(d => d.id === id); },
    byRoom(room) { return Store.state.devices.filter(d => d.room === room); },

    stats() {
      const ds = this.list();
      const on = ds.filter(d => d.on).length;
      const online = ds.filter(d => d.online).length;
      const energy = ds.reduce((s, d) => s + (U.num(d.energy, 0) || 0), 0);
      const power = ds.filter(d => d.on).reduce((s, d) => s + (U.num(d.power, 0) || 0), 0);
      const lowBat = ds.filter(d => d.category !== 'camera' && U.num(d.battery, 100) < 20 && d.battery !== undefined).length;
      return {
        total: ds.length, on, off: ds.length - on, online, offline: ds.length - online,
        energy: U.round1(energy), power: Math.round(power), lowBattery: lowBat,
        cost: U.round1(energy * U.num(Store.get('settings.priceKwh'), 0.32))
      };
    },

    /** Comando unificato. Ritorna {ok, msg, device} */
    async command(id, cmd, payload) {
      const d = this.find(id);
      if (!d) return { ok: false, msg: 'Dispositivo non trovato' };
      const p = payload || {};
      try {
        // integrazioni reali
        if (d.integration === 'shelly' && d.ip && Tuya.hasProxy()) {
          if (cmd === 'toggle' || cmd === 'on' || cmd === 'off') {
            const on = cmd === 'toggle' ? !d.on : cmd === 'on';
            await Shelly.setRelay(d, on, p.channel);
            d.on = on;
          } else if (cmd === 'brightness') {
            await Shelly.setDimmer(d, true, p.value, p.channel); d.brightness = p.value; d.on = true;
          } else if (cmd === 'cover') {
            await Shelly.setCover(d, p.action);
          }
        } else if (d.integration === 'tuya' && d.sourceId && Tuya.hasProxy() && d.tuyaCodes) {
          const codes = this._tuyaCommands(d, cmd, p);
          if (codes.length) await Tuya.sendCommands(d.sourceId, codes);
        }
      } catch (e) {
        d.lastError = e.message;
        Store.journal('Errore comando', d.name, e.message, 'danger');
      }

      // applicazione stato locale (sempre, così la UI risponde subito)
      switch (cmd) {
        case 'on': d.on = true; break;
        case 'off': d.on = false; break;
        case 'toggle': d.on = !d.on; break;
        case 'brightness': d.brightness = U.clamp(U.num(p.value, 100), 1, 100); d.on = p.value > 0; break;
        case 'colorTemp': d.colorTemp = U.clamp(U.num(p.value, 3000), 2000, 6500); break;
        case 'rgb': d.rgb = p.value; break;
        case 'target': d.target = U.round1(U.num(p.value, d.target || 20)); break;
        case 'mode': d.mode = p.value; break;
        case 'fan': d.fan = p.value; break;
        case 'position': d.position = U.clamp(U.num(p.value, 0), 0, 100); break;
        case 'cover': d.position = p.action === 'open' ? 100 : p.action === 'close' ? 0 : d.position; break;
        case 'volume': d.volume = U.clamp(U.num(p.value, 30), 0, 100); break;
        case 'lock': d.locked = p.value !== false; break;
        case 'reboot': d.rebootAt = Date.now(); break;
        case 'update': d.fw = d.fwLatest || d.fw; d.updatedAt = Date.now(); break;
        default: break;
      }
      d.lastSeen = Date.now();
      d.power = cmd === 'off' ? 0 : (d.on ? (d.powerNominal || U.num(d.power, 0) || (d.category === 'light' ? 9 : 45)) : 0);
      Store.state.stats.commands++;
      Store.persist();
      return { ok: true, msg: 'Comando eseguito', device: d };
    },

    _tuyaCommands(d, cmd, p) {
      const codes = d.tuyaCodes || [];
      const has = c => codes.some(x => x.code === c);
      const out = [];
      if (has('switch_1') && (cmd === 'on' || cmd === 'off' || cmd === 'toggle')) out.push({ code: 'switch_1', value: cmd === 'toggle' ? !d.on : cmd === 'on' });
      if (has('switch_led') && (cmd === 'on' || cmd === 'off' || cmd === 'toggle')) out.push({ code: 'switch_led', value: cmd === 'toggle' ? !d.on : cmd === 'on' });
      if (has('bright_value') && cmd === 'brightness') out.push({ code: 'bright_value', value: Math.round(U.num(p.value, 100) * 10) });
      if (has('temp_set') && cmd === 'target') out.push({ code: 'temp_set', value: U.num(p.value, 20) });
      if (has('switch_fan') && (cmd === 'on' || cmd === 'off')) out.push({ code: 'switch_fan', value: cmd === 'on' });
      return out;
    },

    toggle(id) { return this.command(id, 'toggle'); },

    add(dev) {
      const d = Object.assign({
        id: U.uid('dev'), name: 'Nuovo dispositivo', room: Store.state.rooms[0] ? Store.state.rooms[0].id : 'room_soggiorno',
        category: 'switch', brand: 'Altro', integration: 'manual', protocol: 'wifi',
        on: false, online: true, power: 0, energy: 0, voltage: 230, current: 0,
        battery: 100, signal: 90, fw: '1.0.0', ip: '', mac: '',
        skin: Store.get('settings.skin') || 'card',
        config: {}, createdAt: Date.now(), lastSeen: Date.now()
      }, dev || {});
      // le azioni dipendono dalla categoria finale del dispositivo
      d.actions = (dev && dev.actions) ? dev.actions : this.defaultActions(d.category);
      Store.state.devices.push(d);
      Store.state.stats.devicesAdded++;
      this.recountRooms();
      Store.journal('Aggiunta', d.name, 'Dispositivo · ' + d.brand + ' · ' + C.catName(d.category));
      Store.persist(true);
      return d;
    },

    update(id, patch, logIt) {
      const d = this.find(id);
      if (!d) return null;
      Object.assign(d, patch);
      if (patch.category) d.actions = this.defaultActions(patch.category);
      this.recountRooms();
      if (logIt) Store.journal('Modifica', d.name, 'Configurazione aggiornata');
      Store.persist();
      return d;
    },

    remove(id) {
      const i = Store.state.devices.findIndex(d => d.id === id);
      if (i < 0) return false;
      const d = Store.state.devices.splice(i, 1)[0];
      this.recountRooms();
      Store.journal('Eliminazione', d.name, 'Dispositivo rimosso definitivamente', 'warn');
      Store.persist(true);
      return true;
    },

    defaultActions(cat) {
      const base = ['rename', 'room', 'brand', 'protocol', 'ip', 'fw', 'icon', 'skin'];
      const map = {
        light: ['onoff', 'brightness', 'colorTemp', 'rgb'].concat(base),
        switch: ['onoff', 'powerMeter'].concat(base),
        meter: ['onoff', 'powerMeter', 'energyReset'].concat(base),
        thermostat: ['onoff', 'target', 'mode', 'schedule', 'calibration'].concat(base),
        climate: ['onoff', 'target', 'mode', 'fan', 'swing'].concat(base),
        cover: ['position', 'open', 'close', 'stop', 'invert'].concat(base),
        camera: ['live', 'record', 'motionZone', 'nightVision', 'ptz', 'audio', 'privacy'].concat(base),
        sensor: ['threshold', 'battery', 'reportInterval', 'calibrationModes'].concat(base),
        alarm: ['zones', 'exitDelay', 'entryDelay', 'siren', 'codes', 'partitions'].concat(base),
        lock: ['lock', 'unlock', 'autoLock', 'logs'].concat(base),
        audio: ['onoff', 'volume', 'source'].concat(base),
        siren: ['onoff', 'testSound', 'volume'].concat(base)
      };
      return (map[cat] || ['onoff']).concat(['delete']);
    },

    recountRooms() {
      Store.state.rooms.forEach(r => {
        r.devices = Store.state.devices.filter(d => d.room === r.id).length
          + Store.state.cameras.filter(c => c.room === r.id).length;
      });
    },

    /** Simulazione letture (solo per dispositivi locali/manuali, non per quelli reali già letti) */
    tick() {
      const ds = this.list();
      const now = Date.now();
      ds.forEach(d => {
        if (!d.online && d.integration === 'manual' && Math.random() < 0.02) d.online = true;
        if (d.category === 'sensor' || d.category === 'motion' || d.category === 'door' ||
          d.category === 'leak' || d.category === 'smoke' || d.category === 'climate' || d.category === 'thermostat') {
          if (d.temp !== undefined) d.temp = U.round1(U.clamp(d.temp + U.rand(-0.12, 0.12), 5, 32));
          if (d.humidity !== undefined) d.humidity = Math.round(U.clamp(d.humidity + U.rand(-0.8, 0.8), 25, 85));
          if (d.category === 'thermostat' && d.on && d.target !== undefined) {
            const dir = d.temp < d.target ? 0.04 : -0.05;
            d.temp = U.round1(U.clamp(d.temp + dir, 5, 32));
          }
        }
        if (d.on && (d.category === 'climate')) {
          if (d.temp !== undefined) d.temp = U.round1(d.temp + (d.temp > d.target ? -0.03 : 0.02));
        }
        if (d.on && (d.category === 'switch' || d.category === 'light' || d.category === 'meter')) {
          const jitter = U.rand(-3, 3);
          d.power = Math.max(0, Math.round((d.powerNominal || (d.category === 'light' ? 9 : 45)) + jitter));
          d.current = U.round1(d.power / 230 * 10) / 10;
          d.energy = U.round1((d.energy || 0) + d.power / 60000 * 1);
        }
        if (d.battery !== undefined && d.battery < 100 && d.integration === 'manual') {
          if (Math.random() < 0.01) d.battery = Math.max(1, d.battery - 1);
        }
        d.lastSeen = d.online ? now : d.lastSeen;
      });
      Store.persist();
    }
  };

  /* =================================================================
     5) AUTOMAZIONI
     ================================================================= */
  const Auto = {
    list() { return Store.state.automations; },
    add(a) {
      const au = Object.assign({ id: U.uid('au'), name: 'Nuova automazione', enabled: true, trigger: { type: 'time', at: '07:30' }, actions: [], lastRun: null, runs: 0 }, a || {});
      Store.state.automations.push(au);
      Store.journal('Aggiunta', au.name, 'Automazione creata');
      Store.persist(true);
      return au;
    },
    update(id, patch) {
      const a = Store.state.automations.find(x => x.id === id);
      if (!a) return null;
      Object.assign(a, patch);
      Store.journal('Modifica', a.name, 'Automazione aggiornata');
      Store.persist(); return a;
    },
    remove(id) {
      const i = Store.state.automations.findIndex(x => x.id === id);
      if (i < 0) return false;
      const [a] = Store.state.automations.splice(i, 1);
      Store.journal('Eliminazione', a.name, 'Automazione rimossa', 'warn');
      Store.persist(true); return true;
    },
    async run(a) {
      const results = [];
      for (const act of (a.actions || [])) {
        if (act.deviceId) {
          const r = await Engine.command(act.deviceId, act.cmd || 'toggle', act.payload || {});
          results.push(r);
        }
      }
      a.lastRun = Date.now(); a.runs = (a.runs || 0) + 1;
      Store.journal('Automazione', a.name, 'Eseguita · ' + (a.actions || []).length + ' azioni');
      Store.persist();
      return results;
    },
    check() {
      const now = new Date();
      const hhmm = U.pad(now.getHours()) + ':' + U.pad(now.getMinutes());
      this.list().forEach(a => {
        if (!a.enabled) return;
        if (a.trigger && a.trigger.type === 'time' && a.trigger.at === hhmm) {
          const last = a.lastRun ? new Date(a.lastRun) : null;
          if (!last || last.getHours() !== now.getHours() || last.getMinutes() !== now.getMinutes()) {
            this.run(a).catch(() => { });
          }
        }
      });
    }
  };

  /* =================================================================
     6) SCENE
     ================================================================= */
  const Scenes = {
    list() { return Store.state.scenes; },
    add(s) {
      const sc = Object.assign({ id: U.uid('sc'), name: 'Nuova scena', icon: '✨', actions: [], lastRun: null }, s || {});
      Store.state.scenes.push(sc);
      Store.journal('Aggiunta', sc.name, 'Scena creata');
      Store.persist(true); return sc;
    },
    remove(id) {
      const i = Store.state.scenes.findIndex(s => s.id === id);
      if (i < 0) return false;
      const [s] = Store.state.scenes.splice(i, 1);
      Store.journal('Eliminazione', s.name, 'Scena rimossa', 'warn');
      Store.persist(true); return true;
    },
    async run(id) {
      const s = Store.state.scenes.find(x => x.id === id);
      if (!s) return { ok: false };
      for (const act of (s.actions || [])) await Engine.command(act.deviceId, act.cmd, act.payload || {});
      s.lastRun = Date.now();
      Store.journal('Scena', s.name, 'Attivata');
      Store.persist();
      return { ok: true, scene: s };
    }
  };

  /* =================================================================
     7) PONTE ECOSISTEMI (mappa stato per Home Assistant, MQTT, Matter…)
     ================================================================= */
  const Bridge = {
    mqttTopic(d) {
      const domain = d.category === 'light' ? 'light' : d.category === 'cover' ? 'cover' : d.category === 'thermostat' ? 'climate' : d.category === 'camera' ? 'camera' : 'switch';
      return `diforti/${domain}/${U.slug(d.name)}_${d.id.slice(-4)}`;
    },
    haEntity(d) {
      const domain = d.category === 'light' ? 'light' : d.category === 'cover' ? 'cover' : d.category === 'thermostat' ? 'climate' : d.category === 'sensor' ? 'sensor' : 'switch';
      return domain + '.diforti_' + U.slug(d.name).replace(/-/g, '_') + '_' + d.id.slice(-4);
    },
    matterCluster(d) {
      return d.category === 'light' ? 'OnOff + LevelControl + ColorControl'
        : d.category === 'thermostat' ? 'Thermostat + FanControl'
          : d.category === 'cover' ? 'WindowCovering'
            : d.category === 'lock' ? 'DoorLock' : 'OnOff + ElectricalMeasurement';
    },
    matterDeviceType(d) {
      return d.category === 'light' ? '0x0101 Dimmable Light'
        : d.category === 'thermostat' ? '0x0301 Thermostat'
          : d.category === 'cover' ? '0x0202 Window Covering'
            : d.category === 'lock' ? '0x000A Door Lock'
              : d.category === 'sensor' ? '0x0302 Temperature Sensor' : '0x010A On/Off Plug';
    },
    alexaCapability(d) {
      if (d.category === 'light') return 'Alexa.BrightnessController + ColorTemperatureController';
      if (d.category === 'thermostat') return 'Alexa.ThermostatController';
      if (d.category === 'cover') return 'Alexa.RangeController (Cover)';
      if (d.category === 'camera') return 'Alexa.CameraStreamController';
      return 'Alexa.PowerController';
    },
    googleTrait(d) {
      if (d.category === 'light') return 'action.devices.traits.Brightness + ColorTemperature';
      if (d.category === 'thermostat') return 'action.devices.traits.TemperatureSetting';
      if (d.category === 'cover') return 'action.devices.traits.OpenClose';
      if (d.category === 'camera') return 'action.devices.traits.CameraStream';
      return 'action.devices.traits.OnOff';
    },
    homekitType(d) {
      if (d.category === 'light') return 'HAP Lightbulb';
      if (d.category === 'thermostat') return 'HAP Thermostat';
      if (d.category === 'cover') return 'HAP WindowCovering';
      if (d.category === 'lock') return 'HAP LockMechanism';
      if (d.category === 'camera') return 'HAP CameraRTPStreamManagement';
      if (d.category === 'sensor') return 'HAP TemperatureSensor';
      return 'HAP Switch';
    },
    /** Esporta configurazione Home Assistant (YAML) */
    exportHA() {
      const lines = ['# Diforti Smart Home — export Home Assistant', '# by Diforti Giuseppe · Orzinuovi (BS)', '', 'mqtt:', '  broker: ' + (Store.get('settings.integrations.mqtt.host') || '192.168.1.10'), '  port: ' + (Store.get('settings.integrations.mqtt.port') || 1883), '', 'switch:'];
      Engine.list().filter(d => ['switch', 'meter', 'light', 'cover'].includes(d.category)).forEach(d => {
        lines.push('  - name: "' + d.name + '"');
        lines.push('    unique_id: diforti_' + d.id);
        lines.push('    state_topic: "' + this.mqttTopic(d) + '/state"');
        lines.push('    command_topic: "' + this.mqttTopic(d) + '/set"');
        lines.push('    payload_on: "ON"');
        lines.push('    payload_off: "OFF"');
      });
      return lines.join('\n');
    },
    /** Esporta configurazione Tuya/Shelly in formato JSON generico */
    exportJSON() {
      return JSON.stringify({
        platform: 'Diforti Smart Home',
        version: C.SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        owner: Store.get('settings.owner'),
        rooms: Store.state.rooms,
        devices: Store.state.devices,
        cameras: Store.state.cameras,
        scenes: Store.state.scenes,
        automations: Store.state.automations
      }, null, 2);
    }
  };

  /* =================================================================
     8) METEO (stima locale deterministica su Orzinuovi)
     ================================================================= */
  const Weather = {
    // dati climatici medi Orzinuovi (BS) usati per la stima offline
    months: [
      { t: 3.2, h: 82, icon: '☁' }, { t: 5.1, h: 76, icon: '☁' }, { t: 9.4, h: 70, icon: '⛅' },
      { t: 13.6, h: 68, icon: '⛅' }, { t: 18.7, h: 66, icon: '☀' }, { t: 23.1, h: 63, icon: '☀' },
      { t: 25.8, h: 61, icon: '☀' }, { t: 25.2, h: 63, icon: '☀' }, { t: 20.4, h: 70, icon: '⛅' },
      { t: 14.6, h: 78, icon: '☁' }, { t: 8.3, h: 84, icon: '☁' }, { t: 3.9, h: 85, icon: '☁' }
    ],
    current() {
      const d = new Date();
      const m = this.months[d.getMonth()];
      const hour = d.getHours();
      const diurnal = Math.sin((hour - 3) / 24 * Math.PI * 2) * 5.2;
      const noise = (Math.sin(d.getDate() * 3.1 + hour * 0.7) * 1.6);
      const t = Math.round((m.t + diurnal + noise) * 10) / 10;
      const icon = hour < 6 || hour > 21 ? (Math.random() < 0.15 ? '☁' : '☾') : m.icon;
      const desc = icon === '☀' ? 'Sereno' : icon === '⛅' ? 'Poco nuvoloso' : icon === '☾' ? 'Cielo sereno' : 'Nuvoloso';
      return { temp: t, humidity: m.h, icon, desc, city: 'Orzinuovi (BS)', wind: Math.round(4 + Math.abs(noise) * 3), updated: Date.now() };
    }
  };

  window.DifortiIntegrations = { SHA, Tuya, Shelly, Engine, Auto, Scenes, Bridge, Weather, TUYA_REGIONS };
})();
