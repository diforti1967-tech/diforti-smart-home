/* =====================================================================
   CASA DIFORTI — CORE
   Storage, stato, sicurezza, hash, migrazioni, journal, SVG icons.
   by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
   ===================================================================== */
(function () {
  'use strict';

  const NS = 'diforti';
  const SCHEMA_VERSION = 12;
  const LS_KEY = NS + '.state.v1';
  const LS_USER = NS + '.user';        // persistenza locale cifrata leggera (password)
  const DEFAULT_PIN = '000000';
  let DEFAULT_PIN_HASH = '';

  /* ---------------- HASH (definito subito, usato dai default) ---------------- */
  window.DifortiHash = window.DifortiHash || {};
  window.DifortiHash.hash = function (str) {
    // FNV-1a 64-bit (2 round) — adatto a un PIN locale; non e' crittografia militare
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    const s = String(str) + '::' + NS;
    for (let i = 0; i < s.length; i++) {
      h1 ^= s.charCodeAt(i); h1 = Math.imul(h1, 16777619) >>> 0;
      h2 = (h2 + s.charCodeAt(i) * 31) >>> 0; h2 = Math.imul(h2, 2654435761) >>> 0;
    }
    return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0'));
  };
  DEFAULT_PIN_HASH = window.DifortiHash.hash(DEFAULT_PIN);

  /* ---------------- UTILS ---------------- */
  const U = {
    uid(prefix = 'id') {
      const r = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint8Array(8)) : Math.random().toString(36).slice(2);
      let s = '';
      if (typeof r === 'string') s = r;
      else for (const b of r) s += b.toString(36);
      return prefix + '_' + s.slice(0, 12) + Date.now().toString(36).slice(-4);
    },
    esc(v) {
      if (v === null || v === undefined) return '';
      return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    clone(o) { return JSON.parse(JSON.stringify(o)); },
    num(v, d = 0) { const n = Number(v); return isFinite(n) ? n : d; },
    clamp(v, a, b) { return Math.min(b, Math.max(a, v)); },
    round1(v) { return Math.round(Number(v) * 10) / 10; },
    euro(v) { return (Number(v) || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }); },
    kwh(v) { return (Number(v) || 0).toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' kWh'; },
    pad(n) { return String(n).padStart(2, '0'); },
    time(d = new Date()) { return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); },
    timeSec(d = new Date()) { return U.time(d) + ':' + U.pad(d.getSeconds()); },
    date(d = new Date()) {
      const wd = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'][d.getDay()];
      return wd + ' ' + d.getDate() + ' ' + ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'][d.getMonth()] + ' ' + d.getFullYear();
    },
    dt(ts) {
      if (!ts) return '—';
      const d = new Date(ts);
      return U.pad(d.getDate()) + '/' + U.pad(d.getMonth() + 1) + ' ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()) + ':' + U.pad(d.getSeconds());
    },
    ago(ts) {
      const s = Math.floor((Date.now() - ts) / 1000);
      if (s < 60) return 'ora';
      if (s < 3600) return Math.floor(s / 60) + ' min';
      if (s < 86400) return Math.floor(s / 3600) + ' h';
      return Math.floor(s / 86400) + ' g';
    },
    norm(s) {
      return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
    },
    slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''); },
    debounce(fn, ms) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; },
    byId(id) { return document.getElementById(id); },
    qs(s, r) { return (r || document).querySelector(s); },
    qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); },
    rand(a, b) { return a + Math.random() * (b - a); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  };

  /* ---------------- DEFAULT STATE ---------------- */
  function defaultSettings() {
    return {
      owner: 'Diforti Giuseppe',
      address: 'Orzinuovi (BS)',
      phone: '3791990551',
      email: 'diforti@hotmail.it',
      appName: 'Casa Diforti',
      theme: 'diforti',
      accent: 'cyan',
      skin: 'card',
      units: 'celsius',
      currency: 'EUR',
      priceKwh: 0.32,
      autoBackup: true,
      backupInterval: 24,       // ore
      screensaver: { enabled: true, idleSec: 120, showWeather: true, showStatus: true, style: 'aurora', dim: true },
      security: {
        pinHash: DEFAULT_PIN_HASH,
        pinChanged: false,
        pinLength: 6,
        forceSetPin: true,       // al primo avvio chiede il nuovo codice
        alarmCodeHash: DEFAULT_PIN_HASH,
        alarmCodeChanged: false,
        sessions: [],
        twoFactor: false
      },
      alarm: {
        mode: 'disarmed',        // disarmed | armed | home | night
        exitDelay: 30,
        entryDelay: 20,
        sirenOnAlarm: true,
        notifyPush: true,
        autoArmNight: false,
        panels: [],              // NESSUNA centrale di esempio — inserite dall'utente
        sensors: [],
        events: []
      },
      voice: {
        enabled: true,
        alwaysListening: true,
        wakeWord: 'casa diforti',
        sensitivity: 88,          // 1..100
        confirmSpeech: true,
        speakReplies: true,
        replyOnce: true,          // risponde una sola volta per comando
        followUpMs: 9000,
        lang: 'it-IT',
        noiseFloor: 0.012,
        clickToTalk: true
      },
      tuya: {
        configured: false, clientId: '', secretMasked: '', region: 'eu',
        endpoint: 'https://openapi.tuyaeu.com', accessTokenMasked: '', linked: false,
        userId: '', projectName: '', devices: 0, lastSync: null
      },
      shelly: {
        configured: false, mode: 'local', server: '', username: 'admin',
        passwordMasked: '', devices: [], lastSync: null, pollSec: 15
      },
      integrations: {
        homeassistant: { enabled: false, url: '', tokenMasked: '' },
        mqtt: { enabled: false, host: '', port: 1883, user: '', tls: false },
        matter: { enabled: false, controller: '' },
        alexa: { enabled: false }, google: { enabled: false }, homekit: { enabled: false },
        knx: { enabled: false, gateway: '' }, modbus: { enabled: false, host: '', port: 502 }
      },
      deviceSkins: {},           // per-device override {deviceId: skin}
      uiLayout: { dashboardOrder: [], density: 'comfortable' },
      notifications: { motion: true, alarm: true, offline: true, energy: true, updates: true },
      telemetry: false,
      createdAt: Date.now(),
      lastBoot: null
    };
  }

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      installId: 'DIF-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
      settings: defaultSettings(),
      rooms: [],
      devices: [],
      cameras: [],
      scenes: [],
      automations: [],
      journal: [],
      alarmRefs: [],     // riferimenti utente alle centrali (inseriti manualmente)
      brandsUsed: [],
      stats: { devicesAdded: 0, commands: 0, voiceCommands: 0, alarmsTriggered: 0 },
      meta: { firstRun: true, lastMigration: SCHEMA_VERSION, lastSave: Date.now() }
    };
  }

  /* ---------------- MIGRAZIONI ---------------- */
  function migrate(st) {
    if (!st || typeof st !== 'object') return defaultState();
    const base = defaultState();
    st.version = U.num(st.version, 0);
    // merge profondo con i default: aggiunge chiavi nuove senza perdere dati (aggiornamenti sicuri)
    function deepMerge(target, def) {
      if (Array.isArray(def)) return Array.isArray(target) ? target : def.slice();
      if (typeof def === 'object' && def !== null) {
        const out = (typeof target === 'object' && target !== null && !Array.isArray(target)) ? target : {};
        for (const k of Object.keys(def)) out[k] = deepMerge(out[k], def[k]);
        return out;
      }
      return target === undefined || target === null ? def : target;
    }
    let merged = deepMerge(st, base);
    // regola richiesta: dopo un reset impostazioni il PIN torna SEMPRE 000000
    if (!merged.settings || !merged.settings.security || !merged.settings.security.pinHash) {
      merged.settings.security = base.settings.security;
    }
    merged.version = SCHEMA_VERSION;
    merged.meta = merged.meta || {};
    merged.meta.lastMigration = SCHEMA_VERSION;
    return merged;
  }

  /* ---------------- STORE ---------------- */
  const Store = {
    state: null,
    listeners: {},
    saveTimer: null,
    storageOk: true,

    init() {
      let raw = null;
      try { raw = localStorage.getItem(LS_KEY); }
      catch (e) { this.storageOk = false; }
      let parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { parsed = null; }
      if (!parsed) {
        this.state = defaultState();
        this.state.rooms = defaultRooms();
        this.persist(true);
      } else {
        this.state = migrate(parsed);
      }
      this.state.settings.lastBoot = Date.now();
      return this;
    },

    persist(immediate) {
      const doIt = () => {
        try {
          this.state.meta.lastSave = Date.now();
          localStorage.setItem(LS_KEY, JSON.stringify(this.state));
        } catch (e) {
          this.storageOk = false;
          // fallback: prova a salvare senza journal (evita quota exceeded)
          try {
            const copy = JSON.parse(JSON.stringify(this.state));
            copy.journal = (copy.journal || []).slice(0, 60);
            localStorage.setItem(LS_KEY, JSON.stringify(copy));
            this.storageOk = true;
          } catch (e2) { console.warn('[diforti] storage non disponibile', e2); }
        }
      };
      if (immediate) { clearTimeout(this.saveTimer); doIt(); }
      else { clearTimeout(this.saveTimer); this.saveTimer = setTimeout(doIt, 220); }
      this.emit('state');
    },

    get(k) {
      return k.split('.').reduce((o, p) => (o == null ? o : o[p]), this.state);
    },

    set(k, v, silent) {
      const parts = k.split('.');
      let o = this.state;
      for (let i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null) o[parts[i]] = {}; o = o[parts[i]]; }
      o[parts[parts.length - 1]] = v;
      if (!silent) this.persist();
    },

    on(evt, fn) { (this.listeners[evt] = this.listeners[evt] || []).push(fn); return () => this.off(evt, fn); },
    off(evt, fn) { this.listeners[evt] = (this.listeners[evt] || []).filter(f => f !== fn); },
    emit(evt, data) { (this.listeners[evt] || []).slice().forEach(f => { try { f(data); } catch (e) { console.error(e); } }); },

    /* --- journal (cronologia con modifiche/elimina) --- */
    journal(action, target, detail, level) {
      const e = { id: U.uid('j'), ts: Date.now(), action, target: target || '—', detail: detail || '', level: level || 'info' };
      this.state.journal.unshift(e);
      if (this.state.journal.length > 500) this.state.journal.length = 500;
      this.persist();
      return e;
    },
    deleteJournalEntry(id) {
      const i = this.state.journal.findIndex(x => x.id === id);
      if (i >= 0) {
        const e = this.state.journal.splice(i, 1)[0];
        this.journal('Eliminazione', 'Registro', 'Rimossa voce: ' + e.action + ' · ' + e.target, 'warn');
        return true;
      }
      return false;
    },
    clearJournal() {
      const n = this.state.journal.length;
      this.state.journal = [];
      this.persist(true);
      return n;
    },

    /* --- reset totale / parziale --- */
    resetAll() {
      try { localStorage.removeItem(LS_KEY); } catch (e) { }
      this.state = defaultState();
      this.state.rooms = defaultRooms();
      this.state.meta.firstRun = true;
      this.state.settings.security.forceSetPin = true;
      this.persist(true);
      this.journal('Reset', 'Sistema', 'Ripristino totale: PIN riportato a 000000', 'danger');
      this.emit('reset');
    },
    resetSettingsKeepData() {
      const keep = {
        rooms: this.state.rooms, devices: this.state.devices, cameras: this.state.cameras,
        scenes: this.state.scenes, automations: this.state.automations, journal: this.state.journal
      };
      this.state = defaultState();
      Object.assign(this.state, keep);
      this.state.settings.security.forceSetPin = true;  // PIN = 000000 e richiesta nuovo codice
      this.persist(true);
      this.journal('Reset', 'Impostazioni', 'Impostazioni ripristinate · PIN = 000000 · richiesto nuovo codice', 'danger');
      this.emit('reset');
    }
  };

  function defaultRooms() {
    return [
      { id: 'room_soggiorno', name: 'Soggiorno', icon: '🛋', color: '#2ee6d6', devices: 0 },
      { id: 'room_cucina', name: 'Cucina', icon: '🍳', color: '#ffb84d', devices: 0 },
      { id: 'room_camera', name: 'Camera matrimoniale', icon: '🛏', color: '#8a7bff', devices: 0 },
      { id: 'room_bagno', name: 'Bagno', icon: '🛁', color: '#4d9dff', devices: 0 },
      { id: 'room_garage', name: 'Garage', icon: '🚗', color: '#9fb3cc', devices: 0 },
      { id: 'room_esterno', name: 'Esterno / Giardino', icon: '🌿', color: '#3ddc97', devices: 0 }
    ];
  }

  /* ---------------- SVG ICONS ---------------- */
  const ICONS = {
    logo: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="lg1" x1="0" y1="0" x2="64" y2="64"><stop stop-color="#2ee6d6"/><stop offset=".55" stop-color="#4d9dff"/><stop offset="1" stop-color="#8a7bff"/></linearGradient></defs>
      <path d="M32 5 6 25.5V59h52V25.5L32 5Z" stroke="url(#lg1)" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M24 59V38h16v21" stroke="url(#lg1)" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="32" cy="27" r="6" stroke="url(#lg1)" stroke-width="2.4"/>
      <circle cx="32" cy="27" r="2" fill="#2ee6d6"/>
      <path d="M14 46h6M44 46h6" stroke="url(#lg1)" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`,
    bulb: '💡', plug: '🔌', thermo: '🌡', ac: '❄', blind: '🪟', sensor: '📡', drop: '💧', fire: '🔥',
    door: '🚪', motion: '👁', camera: '📹', shield: '🛡', siren: '📢', lock: '🔐', bolt: '⚡', appliance: '🍽',
    robot: '🤖', audio: '🔊', hub: '🔷', gate: '🚧', water: '🌱', pool: '🏊', solar: '☀', battery: '🔋', dot: '◈',
    wifi: '📶', cloud: '☁', update: '⭮', power: '⏻', temp: '🌡', humidity: '💧', energy: '⚡'
  };
  function icon(name) { return ICONS[name] || ICONS.dot; }
  function catIcon(cat) {
    const c = (window.DIFORTI_CATEGORIES || []).find(x => x.k === cat);
    return c ? icon(c.icon) : icon('dot');
  }
  function catName(cat) {
    const c = (window.DIFORTI_CATEGORIES || []).find(x => x.k === cat);
    return c ? c.n : cat;
  }

  /* ---------------- DATE helpers ---------------- */
  function todayKey(d = new Date()) {
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  }

  window.DifortiCore = {
    NS, SCHEMA_VERSION, DEFAULT_PIN, DEFAULT_PIN_HASH,
    U, Store, icon, catIcon, catName, ICONS, defaultState, defaultSettings, defaultRooms, migrate, todayKey
  };
})();
