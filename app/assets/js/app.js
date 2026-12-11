/* =====================================================================
   CASA DIFORTI — APP CONTROLLER
   Routing, azioni, moduli di configurazione, PIN, allarme, schermata
   by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
   ===================================================================== */
(function () {
  'use strict';
  const C = window.DifortiCore, U = C.U, Store = C.Store;
  const I = window.DifortiIntegrations;
  const Engine = I.Engine, Auto = I.Auto, Scenes = I.Scenes, Tuya = I.Tuya, Shelly = I.Shelly, Weather = I.Weather, Bridge = I.Bridge;
  const UI = window.DifortiUI, Views = window.DifortiViews, roomName = window.DifortiHelpers.roomName, dialHtml = window.DifortiHelpers.dialHtml;
  const Voice = window.DifortiVoice;

  const VIEW_TITLES = {
    dashboard: ['Dashboard', 'Panoramica della casa'],
    rooms: ['Stanze', 'Ambienti e dispositivi'],
    devices: ['Dispositivi', 'Controllo totale'],
    climate: ['Termostati', 'Clima e riscaldamento'],
    scenes: ['Scene', 'Azioni coordinate della casa'],
    automations: ['Automazioni', 'Regole automatiche'],
    cameras: ['Videosorveglianza', 'Telecamere e NVR'],
    alarm: ['Centrale allarme', 'Protezione e zone'],
    energy: ['Energia', 'Consumi e costi'],
    assistant: ['Assistente vocale', 'Comandi e sensibilità'],
    integrations: ['Tuya / Shelly', 'Credenziali e sincronizzazione'],
    brands: ['Marche', 'Compatibilità mondiale'],
    hall: ['Registro', 'Cronologia completa'],
    settings: ['Impostazioni', 'Configurazione piattaforma'],
    downloads: ['Download', 'Pacchetti e installazione'],
    help: ['Guida', 'Manuale e tutorial']
  };

  const App = {
    view: 'dashboard',
    idleTimer: null,
    tickTimer: null,
    screenOn: true,
    pinBuffered: '',
    ready: false,

    /* ---------------- boot ---------------- */
    boot() {
      Store.init();
      this.applyTheme();
      this.injectLogos();
      this.bindGlobal();
      this.restoreVoice();
      this.routeFromHash();
      this.startTimers();
      this.registerSW();
      this.fetchDownloads();
      setTimeout(() => {
        document.getElementById('splash').classList.add('gone');
        document.getElementById('app').hidden = false;
        this.ready = true;
        this.maybeFirstRunPin();
      }, 1400);
      this.updateWeather();
      setInterval(() => this.updateWeather(), 600000);
      console.log('%cCasa Diforti · Diforti Smart Home', 'color:#2ee6d6;font-weight:700', '\nby Diforti Giuseppe · Orzinuovi (BS) · 379 1990551');
    },

    injectLogos() {
      document.querySelectorAll('[data-logo]').forEach(el => { el.innerHTML = C.ICONS.logo; el.style.display = 'block'; });
    },

    applyTheme() {
      const s = Store.state.settings;
      document.documentElement.setAttribute('data-theme', s.theme || 'diforti');
      document.documentElement.setAttribute('data-accent', s.accent || 'cyan');
    },

    restoreVoice() {
      const v = Store.get('settings.voice');
      if (!v || !v.enabled) return;
      // Il browser richiede un gesto: al primo click avviamo se "sempre in ascolto"
      const once = () => {
        document.removeEventListener('pointerdown', once);
        if (Store.get('settings.voice.alwaysListening')) Voice.start(false);
      };
      document.addEventListener('pointerdown', once, { once: true });
    },

    registerSW() {
      if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('./sw.js').catch(() => { });
      }
    },

    async fetchDownloads() {
      try {
        const r = await fetch('./api/downloads', { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        window.DIFORTI_ENV = window.DIFORTI_ENV || {};
        window.DIFORTI_ENV.downloadFiles = (j.files || []).map(f => ({ file: f.name, name: f.name, meta: (f.size / 1048576).toFixed(2) + ' MB · ' + U.dt(f.ts), icon: /docker|dockge/i.test(f.name) ? '⬢' : /zip/i.test(f.name) ? '⭳' : '⭳' }));
        window.DIFORTI_ENV.downloadBase = './downloads/';
        if (this.view === 'downloads') this.render();
      } catch (e) { /* statico: si usa l'elenco predefinito */ }
    },

    /* ---------------- routing ---------------- */
    routeFromHash() {
      const h = (location.hash || '#dashboard').replace('#', '').split('?')[0];
      this.go(VIEW_TITLES[h] ? h : 'dashboard', true);
    },
    go(view, skipHash) {
      if (!VIEW_TITLES[view]) view = 'dashboard';
      this.view = view;
      if (!skipHash) {
        try { history.replaceState(null, '', '#' + view); } catch (e) { location.hash = view; }
      }
      document.querySelectorAll('#nav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
      const t = VIEW_TITLES[view];
      U.byId('view-title').textContent = t[0];
      U.byId('view-sub').textContent = t[1] + ' · Casa Diforti';
      document.getElementById('app').classList.remove('nav-open');
      this.render();
      const root = U.byId('view-root');
      if (root) root.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    render() {
      const root = U.byId('view-root');
      if (!root) return;
      const fn = Views[this.view] || Views.dashboard;
      try {
        root.innerHTML = fn();
        root.style.animation = 'none';
        void root.offsetWidth;
        root.style.animation = '';
      } catch (e) {
        console.error('[diforti] errore vista', this.view, e);
        root.innerHTML = UI.empty('!', 'Errore di visualizzazione', 'Ricaricando l’app i dati restano salvati. Dettaglio: ' + U.esc(e.message));
      }
      this.afterRender();
    },
    afterRender() {
      // range slider riempimento
      document.querySelectorAll('input[type=range]').forEach(r => {
        const upd = () => {
          const min = +r.min || 0, max = +r.max || 100;
          r.style.setProperty('--p', ((+r.value - min) / (max - min) * 100) + '%');
        };
        r.addEventListener('input', upd); upd();
      });
      if (this.view === 'devices') {
        const search = U.byId('dev-search');
        if (search) search.oninput = U.debounce(() => this.filterDevices(), 140);
        document.querySelectorAll('#dev-filter button').forEach(b => b.onclick = () => {
          document.querySelectorAll('#dev-filter button').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          this.filterDevices(b.dataset.cat);
        });
      }
      if (this.view === 'brands') {
        const s = U.byId('brand-search');
        if (s) s.oninput = U.debounce(() => {
          const q = U.norm(s.value);
          document.querySelectorAll('.brand-group').forEach(g => {
            let visible = 0;
            g.querySelectorAll('.brand-item').forEach(b => {
              const ok = !q || U.norm(b.dataset.brand).includes(q);
              b.style.display = ok ? '' : 'none'; if (ok) visible++;
            });
            g.style.display = visible ? '' : 'none';
          });
        }, 130);
      }
      if (this.view === 'hall') {
        const s = U.byId('journal-search');
        if (s) s.oninput = U.debounce(() => {
          const q = U.norm(s.value);
          document.querySelectorAll('#journal-table tbody tr').forEach(tr => {
            tr.style.display = !q || U.norm(tr.textContent).includes(q) ? '' : 'none';
          });
        }, 130);
      }
      if (this.view === 'settings') {
        document.querySelectorAll('#settings-tabs button').forEach(b => b.onclick = () => {
          document.querySelectorAll('#settings-tabs button').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          document.querySelectorAll('.stab').forEach(s => s.hidden = s.dataset.tab !== b.dataset.stab);
        });
        const bf = U.byId('backup-file');
        if (bf) bf.onchange = (e) => this.importBackup(e.target.files[0]);
        document.querySelectorAll('[data-setting]').forEach(inp => this.bindSettingInput(inp));
        document.querySelectorAll('[data-setting-range]').forEach(inp => this.bindSettingInput(inp, true));
        document.querySelectorAll('[data-integration]').forEach(chk => {
          chk.onchange = () => {
            const k = chk.dataset.integration;
            Store.set('settings.integrations.' + k + '.enabled', chk.checked);
            Store.journal('Integrazione', k, chk.checked ? 'Abilitata' : 'Disabilitata');
            UI.toast((chk.checked ? 'Abilitato: ' : 'Disabilitato: ') + k, 'ok');
          };
        });
        document.querySelectorAll('[data-integration-field]').forEach(inp => {
          const k = inp.dataset.integrationField;
          inp.onchange = () => { Store.set('settings.integrations.' + k, inp.value); UI.toast('Parametro salvato', 'ok'); };
        });
        document.querySelectorAll('#accent-swatches button').forEach(b => b.onclick = () => {
          Store.set('settings.accent', b.dataset.accent);
          this.applyTheme();
          document.querySelectorAll('#accent-swatches button').forEach(x => x.classList.toggle('active', x === b));
          UI.toast('Accento aggiornato', 'ok');
        });
      }
      if (this.view === 'alarm') this.bindKeypad();
      if (this.view === 'automations') {
        document.querySelectorAll('[data-automation-toggle]').forEach(chk => {
          chk.onchange = () => {
            Auto.update(chk.dataset.automationToggle, { enabled: chk.checked });
            UI.toast(chk.checked ? 'Automazione attivata' : 'Automazione disattivata', 'ok');
          };
        });
      }
    },

    filterDevices(cat) {
      const q = U.norm((U.byId('dev-search') || {}).value || '');
      const active = cat || (document.querySelector('#dev-filter button.active') || {}).dataset.cat || 'all';
      const list = Engine.list().filter(d => {
        const okCat = active === 'all' || d.category === active;
        const okQ = !q || U.norm([d.name, d.brand, roomName(d.room), C.catName(d.category), d.ip].join(' ')).includes(q);
        return okCat && okQ;
      });
      const grid = U.byId('dev-grid');
      if (!grid) return;
      grid.innerHTML = list.length ? `<div class="grid g-auto">${list.map(UI.deviceCard).join('')}</div>`
        : UI.empty('⌕', 'Nessun risultato', 'Modifica la ricerca o il filtro di categoria.');
    },

    bindSettingInput(inp, isRange) {
      const key = isRange ? inp.dataset.settingRange : inp.dataset.setting;
      const commit = () => {
        let v;
        if (inp.type === 'checkbox') v = inp.checked;
        else if (inp.type === 'range' || inp.type === 'number') v = Number(inp.value);
        else v = inp.value;
        if (key === 'voice.noiseRaw') { Store.set('settings.voice.noiseFloor', v / 1000); return; }
        Store.set('settings.' + key, v);
        if (key === 'theme' || key === 'accent') this.applyTheme();
        if (key === 'appName') { document.querySelectorAll('.brand-text strong').forEach(e => e.textContent = v); }
        if (key === 'skin') { UI.toast('Stile schede aggiornato', 'ok'); }
        if (key === 'voice.sensitivity') { const lbl = inp.previousElementSibling; }
      };
      if (isRange) inp.oninput = commit;
      else { inp.onchange = commit; }
    },

    /* ---------------- timers ---------------- */
    startTimers() {
      clearInterval(this.tickTimer);
      this.tickTimer = setInterval(() => {
        if (document.hidden) return;
        try { Engine.tick(); Auto.check(); } catch (e) { }
        if (this.view === 'dashboard' || this.view === 'climate' || this.view === 'energy' || this.view === 'devices') {
          if (this._lastRender && Date.now() - this._lastRender > 12000) { this._lastRender = Date.now(); this.render(); }
        }
        this.updateScreensaverClock();
      }, 4000);
      this._lastRender = Date.now();
      this.bindIdle();
    },

    bindIdle() {
      const reset = () => {
        clearTimeout(this.idleTimer);
        const sec = U.num(Store.get('settings.screensaver.idleSec'), 120);
        if (!Store.get('settings.screensaver.enabled')) return;
        this.idleTimer = setTimeout(() => { if (!this.screenOn) return; this.showScreensaver(); }, Math.max(10, sec) * 1000);
      };
      ['pointerdown', 'keydown', 'mousemove', 'touchstart', 'wheel'].forEach(ev => document.addEventListener(ev, reset, { passive: true }));
      reset();
    },

    /* ---------------- screensaver ---------------- */
    showScreensaver() {
      const ss = U.byId('screensaver');
      if (!ss) return;
      ss.hidden = false;
      this.screenOn = false;
      this.updateScreensaverClock();
      const w = Weather.current();
      const st = Engine.stats();
      const status = U.byId('ss-status');
      if (status) status.textContent = Store.get('settings.screensaver.showStatus')
        ? `${st.on} dispositivi attivi · Allarme ${Store.get('settings.alarm.mode') === 'disarmed' ? 'disinserito' : 'inserito'}`
        : 'Casa Diforti';
      const ss2 = ss.querySelector('.ss-owner');
      if (ss2) ss2.textContent = Store.get('settings.owner') + ' · ' + Store.get('settings.address');
    },
    closeScreensaver() {
      const ss = U.byId('screensaver');
      if (ss) ss.hidden = true;
      this.screenOn = true;
      clearTimeout(this.idleTimer);
      this.bindIdle();
    },
    updateScreensaverClock() {
      const ss = U.byId('screensaver');
      if (!ss || ss.hidden) return;
      const t = U.byId('ss-time'), d = U.byId('ss-date');
      if (t) t.textContent = U.time();
      if (d) d.textContent = U.date();
    },

    fullscreen() {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        (el.requestFullscreen || el.webkitRequestFullscreen || function () { }).call(el).catch?.(() => { });
        UI.toast('Schermo intero attivo', 'ok');
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen || function () { }).call(document);
      }
    },

    updateWeather() {
      const w = Weather.current();
      const ico = U.byId('weather-ico'), txt = U.byId('weather-txt');
      if (ico) ico.textContent = w.icon;
      if (txt) txt.textContent = w.temp + '° · ' + w.city;
    },

    /* ---------------- PIN / sicurezza ---------------- */
    hash(v) { return window.DifortiHash.hash(v); },
    checkPin(v) {
      const stored = Store.get('settings.security.pinHash');
      // Il codice iniziale è 000000, ma dopo la modifica non deve restare un PIN di servizio.
      return /^\d{6,12}$/.test(String(v || '')) && this.hash(v) === stored;
    },
    maybeFirstRunPin() {
      const sec = Store.get('settings.security');
      if (!sec.pinChanged && sec.forceSetPin) this.pinSetupModal(true);
    },
    pinSetupModal(skippable) {
      UI.modal({
        title: 'Imposta il codice di sicurezza',
        sub: 'Casa Diforti · Sicurezza impianto',
        body: `<p class="small" style="line-height:1.65;color:var(--text-dim)">Benvenuto, <b>${U.esc(Store.get('settings.owner'))}</b>. Il codice predefinito è <b>000000</b>. Dopo ogni ripristino delle impostazioni il codice torna sempre a <b>000000</b> e viene richiesto un nuovo codice.</p>
          <div class="notice info" style="margin-top:12px"><span class="n-ico">i</span><div>Puoi impostarlo ora oppure mantenere <b>000000</b> e cambiarlo in seguito da <b>Impostazioni → Sicurezza</b>.</div></div>
          <div class="form-grid" style="margin-top:16px">
            <div class="field"><label>Nuovo codice (6–12 cifre)</label><input type="password" id="pin-a" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="••••••"></div>
            <div class="field"><label>Ripeti codice</label><input type="password" id="pin-b" inputmode="numeric" maxlength="12" autocomplete="off" placeholder="••••••"></div>
          </div>
          <div id="pin-err" class="small" style="color:var(--danger)"></div>`,
        footer: `${skippable ? '<button class="btn btn-ghost" data-action="modal-close">Mantieni 000000</button>' : ''}
                 <button class="btn btn-primary" id="pin-save">Salva codice</button>`,
        onMount(root) {
          root.querySelector('#pin-save').onclick = () => {
            const a = root.querySelector('#pin-a').value.trim(), b = root.querySelector('#pin-b').value.trim();
            const err = root.querySelector('#pin-err');
            if (!/^\d{6,12}$/.test(a)) { err.textContent = 'Il codice deve contenere da 6 a 12 cifre.'; return; }
            if (a !== b) { err.textContent = 'I due codici non coincidono.'; return; }
            Store.set('settings.security.pinHash', App.hash(a));
            Store.set('settings.security.pinChanged', true);
            Store.set('settings.security.forceSetPin', false);
            Store.set('settings.alarm.codeHash', App.hash(a));
            Store.set('settings.alarm.codeChanged', true);
            Store.journal('Sicurezza', 'Codice', 'Nuovo codice impostato');
            UI.closeModal();
            UI.toast('Codice di sicurezza salvato', 'ok');
          };
        },
        onClose() {
          Store.set('settings.security.forceSetPin', false);
          Store.persist();
        }
      });
    },
    changePinFlow() {
      const cur = (U.byId('sec-current') || {}).value || '';
      const a = (U.byId('sec-new') || {}).value || '';
      const b = (U.byId('sec-new2') || {}).value || '';
      if (!this.checkPin(cur)) return UI.toast('Codice attuale non valido', 'err');
      if (!/^\d{6,12}$/.test(a)) return UI.toast('Il nuovo codice deve avere 6–12 cifre', 'err');
      if (a !== b) return UI.toast('I codici non coincidono', 'err');
      Store.set('settings.security.pinHash', this.hash(a));
      Store.set('settings.security.pinChanged', true);
      Store.set('settings.alarm.codeHash', this.hash(a));
      Store.set('settings.alarm.codeChanged', true);
      Store.journal('Sicurezza', 'Codice', 'Codice aggiornato da impostazioni', 'warn');
      UI.toast('Codice aggiornato', 'ok');
      this.render();
    },

    /* ---------------- tastierino allarme ---------------- */
    bindKeypad() {
      const kp = U.byId('alarm-keypad');
      if (!kp) return;
      this.pinBuffered = '';
      kp.querySelectorAll('button').forEach(b => b.onclick = () => {
        const k = b.dataset.key;
        if (k === 'clear') this.pinBuffered = '';
        else if (k === 'ok') { this.alarmSubmit(); return; }
        else if (this.pinBuffered.length < 12) this.pinBuffered += k;
        const dots = document.querySelectorAll('#alarm-dots i');
        dots.forEach((d, i) => d.classList.toggle('on', i < this.pinBuffered.length));
      });
    },
    alarmSubmit() {
      if (!this.checkPin(this.pinBuffered)) {
        this.pinBuffered = '';
        document.querySelectorAll('#alarm-dots i').forEach(d => d.classList.remove('on'));
        UI.toast('Codice non valido', 'err');
        return;
      }
      const mode = Store.get('settings.alarm.mode');
      const next = mode === 'disarmed' ? 'armed' : 'disarmed';
      Store.set('settings.alarm.mode', next);
      const ev = Store.get('settings.alarm.events') || [];
      ev.unshift({ id: U.uid('ev'), ts: Date.now(), text: 'Allarme ' + (next === 'armed' ? 'inserito' : 'disinserito') + ' da tastierino', level: next === 'armed' ? 'alarm' : 'info' });
      Store.set('settings.alarm.events', ev.slice(0, 60));
      Store.journal('Allarme', next === 'armed' ? 'Inserimento' : 'Disinserimento', 'Tastierino con codice');
      this.pinBuffered = '';
      UI.toast(next === 'armed' ? 'Allarme inserito' : 'Allarme disinserito', 'ok');
      this.render();
    },

    /* ---------------- modali: dispositivo ---------------- */
    deviceEditor(id, prefill) {
      const d = id ? Engine.find(id) : null;
      const b = window.DIFORTI_BRANDS || [];
      const cats = window.DIFORTI_CATEGORIES || [];
      const isNew = !d;
      const cats_order = [];
      const data = d || Object.assign({ name: '', room: Store.state.rooms[0] && Store.state.rooms[0].id, category: (prefill && prefill.cat) || 'switch', brand: '', model: '', protocol: 'wifi', ip: '', mac: '', fw: '', brightness: 100, temp: 21, target: 21, mode: 'heat', battery: 100, position: 100, notes: '' }, prefill || {});
      const brandList = Array.from(new Set(b.map(x => x.n))).sort();
      UI.modal({
        title: isNew ? 'Aggiungi dispositivo' : 'Configura: ' + d.name,
        sub: isNew ? 'Qualsiasi marca, qualsiasi protocollo · nessun limite' : 'Controllo completo · ' + d.brand,
        wide: true,
        body: `<div class="tabs" style="margin-bottom:16px">
            <button class="active" data-dtab="base">Generale</button>
            <button data-dtab="tech">Connessione</button>
            <button data-dtab="func">Funzioni</button>
            <button data-dtab="look">Grafica</button>
          </div>
          <div class="dtab" data-tab="base">
            <div class="form-grid">
              <div class="field full"><label>Nome dispositivo</label><input type="text" id="ed-name" value="${U.esc(data.name)}" placeholder="es. Luce soggiorno, Termostato corridoio, Centrale allarme"></div>
              <div class="field"><label>Categoria</label><select id="ed-cat">${cats.map(c => `<option value="${c.k}" ${data.category === c.k ? 'selected' : ''}>${c.n}</option>`).join('')}</select></div>
              <div class="field"><label>Stanza</label><select id="ed-room">${Store.state.rooms.map(r => `<option value="${r.id}" ${data.room === r.id ? 'selected' : ''}>${U.esc(r.name)}</option>`).join('')}</select></div>
              <div class="field"><label>Marca (${brandList.length} disponibili, testo libero)</label>
                <input type="text" id="ed-brand" list="brand-list" value="${U.esc(data.brand)}" placeholder="es. Shelly, Tuya, BTicino…">
                <datalist id="brand-list">${brandList.map(x => `<option value="${U.esc(x)}"></option>`).join('')}</datalist></div>
              <div class="field"><label>Modello</label><input type="text" id="ed-model" value="${U.esc(data.model || '')}" placeholder="es. Shelly Plus 2PM"></div>
              <div class="field full"><label>Note</label><textarea id="ed-notes" placeholder="Posizione, numero di serie, configurazione particolare…">${U.esc(data.notes || '')}</textarea></div>
                <div class="field full"><label class="switch"><input type="checkbox" id="ed-fav" ${data.favorite ? 'checked' : ''}><span class="track"></span><span class="sw-label">Mostra in dashboard tra i preferiti</span></label></div>
            </div>
          </div>
          <div class="dtab" data-tab="tech" hidden>
            <div class="form-grid">
              <div class="field"><label>Integrazione</label><select id="ed-int">
                ${['manual', 'tuya', 'shelly', 'homeassistant', 'mqtt', 'matter', 'knx', 'modbus', 'custom'].map(k => `<option value="${k}" ${data.integration === k ? 'selected' : ''}>${k}</option>`).join('')}
              </select></div>
              <div class="field"><label>Protocollo</label><select id="ed-proto">
                ${['wifi', 'lan', 'zigbee', 'zwave', 'matter', 'thread', 'knx', 'rs485', 'modbus', 'cloud', 'bluetooth', 'rf433'].map(k => `<option value="${k}" ${data.protocol === k ? 'selected' : ''}>${k}</option>`).join('')}
              </select></div>
              <div class="field"><label>Indirizzo IP / host</label><input type="text" id="ed-ip" value="${U.esc(data.ip || '')}" placeholder="192.168.1.50"></div>
              <div class="field"><label>Indirizzo MAC</label><input type="text" id="ed-mac" value="${U.esc(data.mac || '')}" placeholder="AA:BB:CC:DD:EE:FF"></div>
              <div class="field"><label>Firmware</label><input type="text" id="ed-fw" value="${U.esc(data.fw || '')}" placeholder="1.0.0"></div>
              <div class="field"><label>ID Tuya / Shelly (se presente)</label><input type="text" id="ed-source" value="${U.esc(data.sourceId || '')}"></div>
            </div>
            ${UI.notice('info', 'Se indichi un IP Shelly, la piattaforma dialoga direttamente con il dispositivo in LAN (Gen1 /status e Gen2 RPC). Con Tuya vengono usati ID e comandi dell’app Smart Life.')}
          </div>
          <div class="dtab" data-tab="func" hidden>
            <div class="form-grid">
              <div class="field"><label>Luminosità base (%)</label><input type="number" min="0" max="100" id="ed-bright" value="${U.num(data.brightness, 100)}"></div>
              <div class="field"><label>Temperatura attuale (°C)</label><input type="number" step="0.1" id="ed-temp" value="${U.num(data.temp, 21)}"></div>
              <div class="field"><label>Setpoint termostato (°C)</label><input type="number" step="0.1" id="ed-target" value="${U.num(data.target, 21)}"></div>
              <div class="field"><label>Modo clima</label><select id="ed-mode">
                ${['heat', 'cool', 'auto', 'off'].map(m => `<option value="${m}" ${data.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select></div>
              <div class="field"><label>Batteria (%)</label><input type="number" min="0" max="100" id="ed-batt" value="${U.num(data.battery, 100)}"></div>
              <div class="field"><label>Potenza nominale (W)</label><input type="number" min="0" id="ed-pw" value="${U.num(data.powerNominal, 0)}"></div>
            </div>
            <div class="divider"></div>
            <p class="small muted">Azioni disponibili per questa categoria:</p>
            <div class="row" style="margin-top:8px">${(data.actions || Engine.defaultActions(data.category)).map(a => `<span class="badge">${U.esc(a)}</span>`).join('')}</div>
          </div>
          <div class="dtab" data-tab="look" hidden>
            <div class="field"><label>Stile scheda</label>
              <select id="ed-skin">${['card', 'glass', 'neon', 'minimal', 'solid', 'wide', 'compact', 'luxury'].map(k => `<option value="${k}" ${(data.skin || 'card') === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
            <div class="field"><label>Icona personalizzata (emoji o simbolo)</label><input type="text" id="ed-icon" maxlength="3" value="${U.esc(data.icon || '')}" placeholder="es. 💡"></div>
            <div class="field"><label>Colore accento dispositivo</label><input type="text" id="ed-color" value="${U.esc(data.color || '')}" placeholder="#2ee6d6"></div>
            <div class="divider"></div>
            <div class="field"><label>Anteprima live</label><div id="ed-preview">${UI.deviceCard(Object.assign({}, data, { name: data.name || 'Nuovo dispositivo', on: true, id: 'preview' }))}</div></div>
          </div>`,
        footer: `${!isNew ? '<button class="btn btn-danger" id="ed-del">Elimina</button>' : ''}
                 <button class="btn btn-ghost" data-action="modal-close">Annulla</button>
                 <button class="btn btn-primary" id="ed-save">${isNew ? 'Aggiungi dispositivo' : 'Salva modifiche'}</button>`,
        onMount(root) {
          root.querySelectorAll('[data-dtab]').forEach(b => b.onclick = () => {
            root.querySelectorAll('[data-dtab]').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            root.querySelectorAll('.dtab').forEach(t => t.hidden = t.dataset.tab !== b.dataset.dtab);
          });
          const prev = () => {
            const fake = Object.assign({}, data, {
              name: root.querySelector('#ed-name').value, category: root.querySelector('#ed-cat').value,
              room: root.querySelector('#ed-room').value, brand: root.querySelector('#ed-brand').value,
              skin: root.querySelector('#ed-skin').value, icon: root.querySelector('#ed-icon').value,
              color: root.querySelector('#ed-color').value, on: true, id: 'preview'
            });
            const box = root.querySelector('#ed-preview');
            if (box) box.innerHTML = UI.deviceCard(fake);
          };
          root.querySelectorAll('[data-dtab]').forEach(() => { });
          ['#ed-name', '#ed-cat', '#ed-brand', '#ed-skin', '#ed-icon', '#ed-color', '#ed-room'].forEach(sel => {
            const el = root.querySelector(sel); if (el) { el.oninput = prev; el.onchange = prev; }
          });
          const del = root.querySelector('#ed-del');
          if (del) del.onclick = async () => {
            if (await UI.confirm('Eliminare il dispositivo?', 'Il dispositivo <b>' + U.esc(d.name) + '</b> verrà rimosso dalla piattaforma. L’operazione è registrata nella cronologia.', { danger: true, ok: 'Elimina' })) {
              Engine.remove(d.id); UI.closeModal(); UI.toast('Dispositivo eliminato', 'ok'); App.render();
            }
          };
          root.querySelector('#ed-save').onclick = () => {
            const v = sel => { const e = root.querySelector(sel); return e ? e.value : ''; };
            const name = v('#ed-name').trim();
            if (!name) return UI.toast('Inserisci il nome del dispositivo', 'err');
            const patch = {
              name, category: v('#ed-cat'), room: v('#ed-room'), brand: v('#ed-brand') || 'Altro',
              model: v('#ed-model'), notes: v('#ed-notes'), favorite: root.querySelector('#ed-fav').checked,
              integration: v('#ed-int'), protocol: v('#ed-proto'), ip: v('#ed-ip'), mac: v('#ed-mac'),
              fw: v('#ed-fw'), sourceId: v('#ed-source'), brightness: U.num(v('#ed-bright'), 100),
              temp: U.num(v('#ed-temp'), 21), target: U.num(v('#ed-target'), 21), mode: v('#ed-mode'),
              battery: U.num(v('#ed-batt'), 100), powerNominal: U.num(v('#ed-pw'), 0),
              skin: v('#ed-skin'), icon: v('#ed-icon'), color: v('#ed-color')
            };
            if (isNew) {
              const nd = Engine.add(patch);
              UI.toast('Dispositivo aggiunto: ' + nd.name, 'ok');
            } else {
              Engine.update(d.id, patch, true);
              UI.toast('Modifiche salvate', 'ok');
            }
            UI.closeModal(); App.render();
          };
        }
      });
    },

    deviceOpen(id) {
      const d = Engine.find(id);
      if (!d) return;
      const status = [];
      const push = (l, v) => status.push(`<div class="trow"><span class="tl">${l}</span><span class="tv">${v}</span></div>`);
      push('Stato', d.on ? '<span style="color:var(--ok)">Acceso</span>' : 'Spento');
      push('Connessione', d.online ? 'Online' : 'Offline');
      if (d.temp !== undefined) push('Temperatura', U.num(d.temp, 0).toFixed(1) + ' °C');
      if (d.target !== undefined) push('Setpoint', U.num(d.target, 0).toFixed(1) + ' °C');
      if (d.brightness !== undefined) push('Luminosità', d.brightness + ' %');
      if (d.position !== undefined) push('Posizione', d.position + ' %');
      if (d.power) push('Potenza', Math.round(d.power) + ' W');
      if (d.energy) push('Energia', U.kwh(d.energy));
      if (d.battery !== undefined) push('Batteria', d.battery + ' %');
      if (d.signal !== undefined) push('Segnale', d.signal + ' %');
      if (d.ip) push('IP', d.ip);
      if (d.mac) push('MAC', d.mac);
      if (d.fw) push('Firmware', d.fw);
      if (d.integration) push('Integrazione', d.integration);
      if (d.protocol) push('Protocollo', d.protocol);
      push('Ultimo contatto', d.lastSeen ? U.dt(d.lastSeen) : '—');

      UI.modal({
        title: d.name, sub: d.brand + ' · ' + roomName(d.room) + ' · ' + C.catName(d.category), wide: true,
        body: `<div class="grid g-2">
          <div>
            <div class="tile lg" style="margin-bottom:14px">${d.icon || C.catIcon(d.category)}</div>
            <div class="thermo-rows">${status.join('')}</div>
          </div>
          <div>
            <p class="small muted" style="margin-bottom:10px">Controllo</p>
            <div class="row">
              ${d.category === 'thermostat' || d.category === 'climate' ? `<button class="btn btn-ghost btn-sm" data-action="temp-down" data-id="${d.id}">−1°</button>
                <button class="btn btn-ghost btn-sm" data-action="temp-up" data-id="${d.id}">+1°</button>` : ''}
              <button class="btn ${d.on ? 'btn-danger' : 'btn-primary'} btn-sm" data-action="device-toggle" data-id="${d.id}">${d.on ? 'Spegni' : 'Accendi'}</button>
              <button class="btn btn-ghost btn-sm" data-action="device-skin" data-id="${d.id}">Grafica</button>
              <button class="btn btn-ghost btn-sm" data-action="device-check" data-id="${d.id}">Verifica</button>
            </div>
            <div class="divider"></div>
            <p class="small muted">Ponte ecosistemi</p>
            <div class="thermo-rows" style="margin-top:8px">
              <div class="trow"><span class="tl">Home Assistant</span><span class="tv mono" style="font-size:11px">${U.esc(Bridge.haEntity(d))}</span></div>
              <div class="trow"><span class="tl">MQTT</span><span class="tv mono" style="font-size:11px">${U.esc(Bridge.mqttTopic(d))}</span></div>
              <div class="trow"><span class="tl">Matter</span><span class="tv" style="font-size:11px">${U.esc(Bridge.matterDeviceType(d))}</span></div>
              <div class="trow"><span class="tl">Alexa</span><span class="tv" style="font-size:11px">${U.esc(Bridge.alexaCapability(d))}</span></div>
              <div class="trow"><span class="tl">Google</span><span class="tv" style="font-size:11px">${U.esc(Bridge.googleTrait(d))}</span></div>
              <div class="trow"><span class="tl">HomeKit</span><span class="tv" style="font-size:11px">${U.esc(Bridge.homekitType(d))}</span></div>
            </div>
            ${d.notes ? `<div class="divider"></div><p class="small muted">Note</p><p class="small">${U.esc(d.notes)}</p>` : ''}
          </div>
        </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Chiudi</button>
                 <button class="btn btn-primary" id="dev-edit">Configura dispositivo</button>`,
        onMount(root) {
          root.querySelector('#dev-edit').onclick = () => { UI.closeModal(); App.deviceEditor(d.id); };
        }
      });
    },

    deviceSkin(id) {
      const d = Engine.find(id);
      if (!d) return;
      const skins = ['card', 'glass', 'neon', 'minimal', 'solid', 'wide', 'compact', 'luxury'];
      UI.modal({
        title: 'Grafica dispositivo', sub: d.name,
        body: `<p class="small muted">Scegli lo stile della scheda. L’anteprima si aggiorna subito; salva per applicare.</p>
          <div class="row" style="margin:14px 0">${skins.map(k => `<button class="btn btn-ghost btn-sm ${(d.skin === k) ? 'active' : ''}" data-skin-pick="${k}" style="${d.skin === k ? 'border-color:var(--accent);color:var(--accent)' : ''}">${k}</button>`).join('')}</div>
          <div id="skin-preview" class="grid" style="grid-template-columns:1fr;max-width:280px">${UI.deviceCard(Object.assign({}, d, { skin: d.skin || 'card', on: true }))}</div>
          <div class="form-grid" style="margin-top:14px">
            <div class="field"><label>Icona</label><input type="text" id="sk-icon" maxlength="3" value="${U.esc(d.icon || '')}" placeholder="💡"></div>
            <div class="field"><label>Colore</label><input type="text" id="sk-color" value="${U.esc(d.color || '')}" placeholder="#2ee6d6"></div>
          </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="sk-save">Salva grafica</button>`,
        onMount(root) {
          let picked = d.skin || 'card';
          root.querySelectorAll('[data-skin-pick]').forEach(b => b.onclick = () => {
            picked = b.dataset.skinPick;
            root.querySelectorAll('[data-skin-pick]').forEach(x => { x.style.borderColor = ''; x.style.color = ''; });
            b.style.borderColor = 'var(--accent)'; b.style.color = 'var(--accent)';
            root.querySelector('#skin-preview').innerHTML = UI.deviceCard(Object.assign({}, d, { skin: picked, on: true }));
          });
          root.querySelector('#sk-save').onclick = () => {
            Engine.update(d.id, { skin: picked, icon: root.querySelector('#sk-icon').value, color: root.querySelector('#sk-color').value }, true);
            Store.journal('Grafica', d.name, 'Stile scheda: ' + picked);
            UI.closeModal(); UI.toast('Grafica aggiornata', 'ok'); App.render();
          };
        }
      });
    },

    /* ---------------- camera / room / scene / panel / zone ---------------- */
    cameraEditor(id) {
      const c = id ? Store.state.cameras.find(x => x.id === id) : null;
      const data = c || { name: '', brand: '', room: Store.state.rooms[0] && Store.state.rooms[0].id, streamUrl: '', snapshot: '', on: true, protocol: 'rtsp', ip: '', ptz: false, night: true, motion: true };
      UI.modal({
        title: id ? 'Configura telecamera' : 'Aggiungi telecamera', sub: 'Videosorveglianza · qualsiasi marca', wide: true,
        body: `<div class="form-grid">
            <div class="field"><label>Nome</label><input type="text" id="cam-name" value="${U.esc(data.name)}"></div>
            <div class="field"><label>Marca</label><input type="text" id="cam-brand" list="cam-brands" value="${U.esc(data.brand)}">
              <datalist id="cam-brands">${(window.DIFORTI_BRANDS || []).filter(b => b.s.some(x => /Telecamera|NVR/i.test(x))).map(b => `<option value="${U.esc(b.n)}"></option>`).join('')}</datalist></div>
            <div class="field"><label>Stanza</label><select id="cam-room">${Store.state.rooms.map(r => `<option value="${r.id}" ${data.room === r.id ? 'selected' : ''}>${U.esc(r.name)}</option>`).join('')}</select></div>
            <div class="field"><label>Protocollo</label><select id="cam-proto">${['rtsp', 'onvif', 'http', 'hls', 'webrtc'].map(p => `<option value="${p}" ${data.protocol === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field full"><label>URL stream (RTSP / HLS)</label><input type="text" id="cam-stream" value="${U.esc(data.streamUrl || '')}" placeholder="rtsp://user:pass@192.168.1.60:554/stream1"></div>
            <div class="field full"><label>URL snapshot (JPG)</label><input type="text" id="cam-snap" value="${U.esc(data.snapshot || '')}" placeholder="http://192.168.1.60/ISAPI/Streaming/channels/101/picture"></div>
            <div class="field"><label>IP</label><input type="text" id="cam-ip" value="${U.esc(data.ip || '')}"></div>
            <div class="field"><label>NVR / registratore</label><input type="text" id="cam-nvr" value="${U.esc(data.nvr || '')}"></div>
          </div>
          <div class="row" style="margin-top:6px">
            <label class="switch"><input type="checkbox" id="cam-on" ${data.on ? 'checked' : ''}><span class="track"></span><span class="sw-label">Attiva</span></label>
            <label class="switch"><input type="checkbox" id="cam-ptz" ${data.ptz ? 'checked' : ''}><span class="track"></span><span class="sw-label">PTZ</span></label>
            <label class="switch"><input type="checkbox" id="cam-night" ${data.night ? 'checked' : ''}><span class="track"></span><span class="sw-label">Visione notturna</span></label>
            <label class="switch"><input type="checkbox" id="cam-motion" ${data.motion ? 'checked' : ''}><span class="track"></span><span class="sw-label">Rilevamento movimento</span></label>
          </div>
          ${UI.notice('info', 'Molte telecamere Hikvision, Dahua, Axis e Reolink espongono RTSP e snapshot HTTP: basta copiare l’URL dal manuale del dispositivo (o dalla guida COMPATIBILITA-MARCHE).')}`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="cam-save">Salva</button>`,
        onMount(root) {
          root.querySelector('#cam-save').onclick = () => {
            const v = s => { const e = root.querySelector(s); return e ? e.value : ''; };
            if (!v('#cam-name').trim()) return UI.toast('Inserisci il nome', 'err');
            const patch = {
              name: v('#cam-name'), brand: v('#cam-brand') || 'Altro', room: v('#cam-room'),
              protocol: v('#cam-proto'), streamUrl: v('#cam-stream'), snapshot: v('#cam-snap'),
              ip: v('#cam-ip'), nvr: v('#cam-nvr'), on: root.querySelector('#cam-on').checked,
              ptz: root.querySelector('#cam-ptz').checked, night: root.querySelector('#cam-night').checked,
              motion: root.querySelector('#cam-motion').checked
            };
            if (id) {
              const cc = Store.state.cameras.find(x => x.id === id);
              Object.assign(cc, patch);
              Store.journal('Modifica', patch.name, 'Telecamera aggiornata');
            } else {
              Store.state.cameras.push(Object.assign({ id: U.uid('cam'), createdAt: Date.now() }, patch));
              Store.journal('Aggiunta', patch.name, 'Telecamera · ' + patch.brand);
            }
            Engine.recountRooms();
            Store.persist(true);
            UI.closeModal(); UI.toast('Telecamera salvata', 'ok'); App.render();
          };
        }
      });
    },

    cameraOpen(id) {
      const c = Store.state.cameras.find(x => x.id === id);
      if (!c) return;
      const src = c.streamUrl || c.snapshot;
      UI.modal({
        title: c.name, sub: c.brand + ' · ' + roomName(c.room) + ' · ' + c.protocol, wide: true,
        body: `<div class="cam-feed" style="aspect-ratio:16/9;border-radius:14px">
            ${/\.(jpg|jpeg|png)/i.test(src) || /picture|snapshot/i.test(src) ? `<img src="${U.esc(src)}" alt="" onerror="this.remove()">` : ''}
            <div class="cam-scan"></div><span class="cam-live">LIVE</span><span class="cam-time">${U.timeSec()}</span>
          </div>
          <div class="thermo-rows" style="margin-top:14px">
            <div class="trow"><span class="tl">Protocollo</span><span class="tv">${U.esc(c.protocol)}</span></div>
            <div class="trow"><span class="tl">IP</span><span class="tv">${U.esc(c.ip || '—')}</span></div>
            <div class="trow"><span class="tl">Stream</span><span class="tv mono" style="font-size:10.5px;max-width:60%;overflow:hidden;text-overflow:ellipsis">${U.esc(c.streamUrl || '—')}</span></div>
            <div class="trow"><span class="tl">NVR</span><span class="tv">${U.esc(c.nvr || '—')}</span></div>
            <div class="trow"><span class="tl">Stato</span><span class="tv">${c.on ? 'Attiva' : 'Disattivata'}</span></div>
          </div>
          ${/^rtsp/i.test(c.streamUrl || '') ? UI.notice('info', 'I browser non riproducono RTSP direttamente: apri lo stream con il lettore del NVR oppure usa il server Docker che converte RTSP in HLS per la visione nel pannello.') : ''}`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Chiudi</button><button class="btn btn-primary" id="cam-edit">Configura</button>`,
        onMount(root) { root.querySelector('#cam-edit').onclick = () => { UI.closeModal(); App.cameraEditor(c.id); }; }
      });
    },

    roomEditor(id) {
      const r = id ? Store.state.rooms.find(x => x.id === id) : null;
      const data = r || { name: '', icon: '🏠', color: '#2ee6d6' };
      UI.modal({
        title: id ? 'Modifica stanza' : 'Nuova stanza',
        body: `<div class="form-grid">
          <div class="field full"><label>Nome stanza</label><input type="text" id="rm-name" value="${U.esc(data.name)}" placeholder="es. Studio, Taverna, Box auto"></div>
          <div class="field"><label>Icona</label><input type="text" id="rm-icon" maxlength="2" value="${U.esc(data.icon)}"></div>
          <div class="field"><label>Colore</label><input type="text" id="rm-color" value="${U.esc(data.color)}"></div>
        </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button>
          ${id ? '<button class="btn btn-danger" id="rm-del">Elimina</button>' : ''}
          <button class="btn btn-primary" id="rm-save">Salva</button>`,
        onMount(root) {
          root.querySelector('#rm-save').onclick = () => {
            const name = root.querySelector('#rm-name').value.trim();
            if (!name) return UI.toast('Inserisci il nome', 'err');
            const patch = { name, icon: root.querySelector('#rm-icon').value || '🏠', color: root.querySelector('#rm-color').value || '#2ee6d6' };
            if (id) { Object.assign(r, patch); Store.journal('Modifica', name, 'Stanza aggiornata'); }
            else { Store.state.rooms.push(Object.assign({ id: U.uid('room'), devices: 0 }, patch)); Store.journal('Aggiunta', name, 'Nuova stanza'); }
            Store.persist(true); UI.closeModal(); UI.toast('Stanza salvata', 'ok'); App.render();
          };
          const del = root.querySelector('#rm-del');
          if (del) del.onclick = async () => {
            const n = Store.state.devices.filter(d => d.room === id).length;
            if (await UI.confirm('Eliminare la stanza?', n ? `Ci sono <b>${n}</b> dispositivi in questa stanza: verranno spostati in “Senza stanza”.` : 'La stanza verrà rimossa.', { danger: true, ok: 'Elimina' })) {
              Store.state.rooms = Store.state.rooms.filter(x => x.id !== id);
              Store.state.devices.forEach(d => { if (d.room === id) d.room = ''; });
              Store.journal('Eliminazione', r.name, 'Stanza rimossa', 'warn');
              Store.persist(true); Engine.recountRooms(); UI.closeModal(); App.render();
            }
          };
        }
      });
    },

    sceneEditor(id) {
      const sc = id ? Store.state.scenes.find(x => x.id === id) : null;
      const data = sc || { name: '', icon: '✨', actions: [] };
      const devs = Store.state.devices;
      UI.modal({
        title: id ? 'Modifica scena' : 'Nuova scena', sub: 'Più dispositivi con un solo comando', wide: true,
        body: `<div class="form-grid">
            <div class="field"><label>Nome scena</label><input type="text" id="sc-name" value="${U.esc(data.name)}" placeholder="es. Buonanotte, Cinema, Uscita"></div>
            <div class="field"><label>Icona</label><input type="text" id="sc-icon" maxlength="2" value="${U.esc(data.icon)}"></div>
          </div>
          <div class="divider"></div>
          <p class="small muted" style="margin-bottom:8px">Azioni</p>
          <div id="sc-actions">
            ${(data.actions || []).map(a => App.sceneActionRow(a, devs)).join('') || '<p class="small muted">Nessuna azione. Aggiungi la prima.</p>'}
          </div>
          <button class="btn btn-ghost btn-sm" id="sc-add" style="margin-top:10px">+ Aggiungi azione</button>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="sc-save">Salva scena</button>`,
        onMount(root) {
          const bindRow = (row) => {
            const deviceSelect = row.querySelector('[data-role=device]');
            const cmdSelect = row.querySelector('[data-role=cmd]');
            if (deviceSelect) deviceSelect.onchange = () => {
              row.dataset.device = deviceSelect.value;
              const dev = Store.state.devices.find(d => d.id === deviceSelect.value);
              cmdSelect.innerHTML = App.cmdOptions(dev ? dev.category : 'switch');
            };
            const remove = row.querySelector('[data-row-del]');
            if (remove) remove.onclick = () => {
              row.remove();
              const box = root.querySelector('#sc-actions');
              if (!box.querySelector('[data-row]')) box.innerHTML = '<p class="small muted">Nessuna azione. Aggiungi la prima.</p>';
            };
          };
          root.querySelectorAll('#sc-actions [data-row]').forEach(bindRow);
          root.querySelector('#sc-add').onclick = () => {
            if (!devs.length) return UI.toast('Aggiungi prima un dispositivo', 'warn');
            const div = document.createElement('div');
            div.innerHTML = App.sceneActionRow({ deviceId: devs[0].id, cmd: 'on' }, devs);
            const row = div.firstElementChild;
            const box = root.querySelector('#sc-actions');
            if (box.querySelector('p')) box.innerHTML = '';
            box.appendChild(row); bindRow(row);
          };
          root.querySelector('#sc-save').onclick = () => {
            const name = root.querySelector('#sc-name').value.trim();
            if (!name) return UI.toast('Inserisci il nome della scena', 'err');
            const actions = Array.from(root.querySelectorAll('#sc-actions [data-row]')).map(row => ({
              deviceId: row.dataset.device,
              cmd: row.querySelector('[data-role=cmd]').value,
              payload: {}
            })).filter(a => a.deviceId);
            if (id) { Object.assign(sc, { name, icon: root.querySelector('#sc-icon').value, actions }); Store.journal('Modifica', name, 'Scena aggiornata'); }
            else { Scenes.add({ name, icon: root.querySelector('#sc-icon').value, actions }); }
            Store.persist(true); UI.closeModal(); UI.toast('Scena salvata', 'ok'); App.render();
          };
        }
      });
    },
    cmdOptions(cat, selected) {
      const cmds = cat === 'thermostat' || cat === 'climate' ? ['on', 'off']
        : cat === 'cover' ? ['cover', 'position']
          : cat === 'lock' ? ['lock', 'unlock'] : ['on', 'off', 'toggle', 'brightness'];
      return cmds.map(c => `<option value="${c}" ${c === selected ? 'selected' : ''}>${c}</option>`).join('');
    },
    sceneActionRow(a, devs) {
      const dev = devs.find(d => d.id === a.deviceId) || devs[0] || {};
      return `<div class="row" data-row style="gap:8px;margin-bottom:8px;align-items:center" data-device="${U.esc(dev.id || '')}">
        <select style="flex:2" data-role="device" aria-label="Dispositivo">${devs.map(d => `<option value="${U.esc(d.id)}" ${d.id === dev.id ? 'selected' : ''}>${U.esc(d.name)}</option>`).join('')}</select>
        <select style="flex:1" data-role="cmd" aria-label="Azione">${App.cmdOptions(dev.category || 'switch', a.cmd || 'on')}</select>
        <button class="icon-btn" style="width:32px;height:32px;font-size:12px" data-row-del aria-label="Rimuovi azione">✕</button>
      </div>`;
    },

    panelEditor(id) {
      const p = id ? (Store.get('settings.alarm.panels') || []).find(x => x.id === id) : null;
      const data = p || { name: '', brand: '', model: '', protocol: 'IP', zones: 8, ip: '', port: '', serial: '', notes: '', partitions: 1, online: true };
      const alarmBrands = (window.DIFORTI_BRANDS || []).filter(b => b.c === 'Allarme' || b.s.some(x => /Centrale/i.test(x)));
      UI.modal({
        title: id ? 'Configura centrale' : 'Inserisci la tua centrale di allarme',
        sub: 'Nessuna centrale di esempio: questi dati sono forniti da te',
        wide: true,
        body: `${UI.notice('info', 'Questa piattaforma <b>non crea centrali predefinite</b>. Inserisci i dati della tua centrale reale: marca, modello, numero di zone, canale di comunicazione. Potrai gestirla vocale e da tastierino.')}
          <div class="form-grid" style="margin-top:14px">
            <div class="field full"><label>Nome impianto</label><input type="text" id="pn-name" value="${U.esc(data.name)}" placeholder="es. Centrale casa Orzinuovi"></div>
            <div class="field"><label>Marca</label><input type="text" id="pn-brand" list="panel-brands" value="${U.esc(data.brand)}" placeholder="Paradox, Inim, Tecnoalarm, Ajax…">
              <datalist id="panel-brands">${alarmBrands.map(b => `<option value="${U.esc(b.n)}"></option>`).join('')}</datalist></div>
            <div class="field"><label>Modello</label><input type="text" id="pn-model" value="${U.esc(data.model || '')}" placeholder="es. EVO192, SmartLiving 1050"></div>
            <div class="field"><label>Protocollo / canale</label><select id="pn-proto">
              ${['IP', 'RS485', 'GSM/4G', 'Wi-Fi', 'LAN + Cloud', 'Modbus', 'KNX', 'Seriale'].map(k => `<option value="${k}" ${data.protocol === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select></div>
            <div class="field"><label>Numero zone</label><input type="number" min="1" max="512" id="pn-zones" value="${data.zones}"></div>
            <div class="field"><label>Partizioni</label><input type="number" min="1" max="32" id="pn-part" value="${data.partitions || 1}"></div>
            <div class="field"><label>Indirizzo IP</label><input type="text" id="pn-ip" value="${U.esc(data.ip || '')}" placeholder="192.168.1.80"></div>
            <div class="field"><label>Porta</label><input type="text" id="pn-port" value="${U.esc(data.port || '')}" placeholder="es. 8000"></div>
            <div class="field full"><label>Numero di serie / ID</label><input type="text" id="pn-serial" value="${U.esc(data.serial || '')}"></div>
            <div class="field full"><label>Note tecniche</label><textarea id="pn-notes" placeholder="Codici installatore, schede, contatti…">${U.esc(data.notes || '')}</textarea></div>
          </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="pn-save">Inserisci centrale</button>`,
        onMount(root) {
          root.querySelector('#pn-save').onclick = () => {
            const v = s => { const e = root.querySelector(s); return e ? e.value : ''; };
            if (!v('#pn-name').trim() || !v('#pn-brand').trim()) return UI.toast('Nome e marca sono obbligatori', 'err');
            const patch = {
              name: v('#pn-name'), brand: v('#pn-brand'), model: v('#pn-model'), protocol: v('#pn-proto'),
              zones: U.num(v('#pn-zones'), 8), partitions: U.num(v('#pn-part'), 1), ip: v('#pn-ip'),
              port: v('#pn-port'), serial: v('#pn-serial'), notes: v('#pn-notes'), online: true,
              isPanel: true, id: id || U.uid('panel'), createdAt: Date.now()
            };
            const panels = Store.get('settings.alarm.panels') || [];
            if (id) {
              const i = panels.findIndex(x => x.id === id);
              if (i >= 0) panels[i] = Object.assign({}, panels[i], patch);
              Store.journal('Modifica', patch.name, 'Centrale aggiornata');
            } else {
              panels.push(patch);
              Store.journal('Aggiunta', patch.name, 'Centrale allarme · ' + patch.brand + ' ' + (patch.model || ''));
            }
            Store.set('settings.alarm.panels', panels);
            Store.state.brandsUsed = Array.from(new Set((Store.state.brandsUsed || []).concat([patch.brand])));
            Store.persist(true); UI.closeModal(); UI.toast('Centrale inserita', 'ok'); App.render();
          };
        }
      });
    },

    zoneEditor() {
      UI.modal({
        title: 'Aggiungi zona / sensore',
        sub: 'Associa una zona della centrale o un sensore smart',
        body: `<div class="form-grid">
          <div class="field full"><label>Nome zona</label><input type="text" id="zn-name" placeholder="es. Porta ingresso, Finestra cucina"></div>
          <div class="field"><label>Tipo</label><select id="zn-type">
            ${['Movimento', 'Contatto porta/finestra', 'Perimetrale', 'Fumo', 'Acqua', 'Vibrazione', 'Sirena', 'Tastiera', 'Altro'].map(k => `<option>${k}</option>`).join('')}
          </select></div>
          <div class="field"><label>Numero zona</label><input type="number" min="0" max="512" id="zn-num" value="1"></div>
          <div class="field full"><label>Collega a dispositivo esistente (opzionale)</label>
            <select id="zn-dev"><option value="">— nessuno —</option>${Store.state.devices.map(d => `<option value="${d.id}">${U.esc(d.name)}</option>`).join('')}</select></div>
        </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="zn-save">Aggiungi zona</button>`,
        onMount(root) {
          root.querySelector('#zn-save').onclick = () => {
            const name = root.querySelector('#zn-name').value.trim();
            if (!name) return UI.toast('Inserisci il nome della zona', 'err');
            const sensors = Store.get('settings.alarm.sensors') || [];
            sensors.push({ id: U.uid('zone'), name, type: root.querySelector('#zn-type').value, zone: U.num(root.querySelector('#zn-num').value, 1), deviceId: root.querySelector('#zn-dev').value, open: false, alarm: false });
            Store.set('settings.alarm.sensors', sensors);
            Store.journal('Aggiunta', name, 'Zona allarme');
            Store.persist(true); UI.closeModal(); UI.toast('Zona aggiunta', 'ok'); App.render();
          };
        }
      });
    },

    /* ---------------- scene / allarme azioni ---------------- */
    async alarmArmMenu() {
      const mode = Store.get('settings.alarm.mode');
      if (mode !== 'disarmed') { this.alarmCodePrompt('disarm'); return; }
      UI.modal({
        title: 'Inserisci allarme', sub: 'Scegli il tipo di inserimento',
        body: `<div class="grid" style="gap:10px">
          ${[['armed', 'Totale', 'Tutte le zone attive', '⛨'], ['home', 'Parziale', 'Zone perimetrali, casa abitata', '⌂'], ['night', 'Notte', 'Perimetrale + notte', '☾']].map(([k, n, d, i]) => `
            <button class="card" style="text-align:left;display:flex;gap:12px;align-items:center" data-arm="${k}"><div class="tile">${i}</div>
            <div><div class="card-title" style="font-size:13px">${n}</div><div class="card-sub">${d}</div></div></button>`).join('')}
        </div>`,
        onMount(root) {
          root.querySelectorAll('[data-arm]').forEach(b => b.onclick = () => { UI.closeModal(); App.alarmCodePrompt('arm', b.dataset.arm); });
        }
      });
    },

    alarmCodePrompt(kind, mode) {
      let buf = '';
      const renderDots = () => Array.from({ length: 6 }).map((_, i) => `<i class="${i < buf.length ? 'on' : ''}"></i>`).join('');
      UI.modal({
        title: kind === 'arm' ? 'Inserisci codice per attivare' : 'Inserisci codice per disinserire',
        sub: 'Codice predefinito 000000',
        body: `<div class="code-dots" id="cp-dots">${renderDots()}</div>
          <div class="keypad" id="cp-pad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
            <button data-k="c">C</button><button data-k="0">0</button><button data-k="ok" style="color:var(--accent)">✓</button>
          </div>
          <p class="small muted center" style="margin-top:12px">Puoi cambiare il codice in Impostazioni → Sicurezza</p>`,
        footer: false,
        onMount(root) {
          const dots = root.querySelector('#cp-dots');
          const submit = () => {
            if (!App.checkPin(buf)) { buf = ''; dots.innerHTML = renderDots(); UI.toast('Codice errato', 'err'); return; }
            const panels = Store.get('settings.alarm.panels') || [];
            if (kind === 'arm' && !panels.length) {
              // inserimento senza centrale: consentito ma segnalato
              UI.toast('Nessuna centrale inserita: l’allarme è in modalità sorveglianza piattaforma', 'warn', 5000);
            }
            Store.set('settings.alarm.mode', kind === 'arm' ? (mode || 'armed') : 'disarmed');
            const ev = Store.get('settings.alarm.events') || [];
            ev.unshift({ id: U.uid('ev'), ts: Date.now(), text: 'Allarme ' + (kind === 'arm' ? 'inserito (' + (mode || 'armed') + ')' : 'disinserito'), level: kind === 'arm' ? 'alarm' : 'info' });
            Store.set('settings.alarm.events', ev.slice(0, 60));
            Store.journal('Allarme', kind === 'arm' ? 'Inserimento' : 'Disinserimento', 'Con codice');
            UI.closeModal(); UI.toast(kind === 'arm' ? 'Allarme inserito' : 'Allarme disinserito', 'ok'); App.render();
          };
          root.querySelectorAll('#cp-pad button').forEach(b => b.onclick = () => {
            const k = b.dataset.k;
            if (k === 'c') buf = '';
            else if (k === 'ok') return submit();
            else if (buf.length < 12) buf += k;
            dots.innerHTML = renderDots();
          });
        }
      });
    },

    alarmSetCode() {
      UI.modal({
        title: 'Codice allarme', sub: 'Codice predefinito 000000',
        body: `<div class="field"><label>Nuovo codice (6 cifre)</label><input type="password" id="ac-new" maxlength="6" inputmode="numeric" placeholder="••••••"></div>
          <div class="field"><label>Codice attuale</label><input type="password" id="ac-cur" maxlength="12" inputmode="numeric" placeholder="per conferma"></div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="ac-save">Salva</button>`,
        onMount(root) {
          root.querySelector('#ac-save').onclick = () => {
            const cur = root.querySelector('#ac-cur').value, nw = root.querySelector('#ac-new').value;
            if (!App.checkPin(cur)) return UI.toast('Codice attuale errato', 'err');
            if (!/^\d{6}$/.test(nw)) return UI.toast('Il codice deve avere 6 cifre', 'err');
            Store.set('settings.security.pinHash', App.hash(nw));
            Store.set('settings.security.pinChanged', true);
            Store.set('settings.security.forceSetPin', false);
            Store.set('settings.alarm.codeHash', App.hash(nw));
            Store.set('settings.alarm.codeChanged', true);
            Store.journal('Sicurezza', 'Codice allarme', 'Aggiornato', 'warn');
            UI.closeModal(); UI.toast('Codice allarme aggiornato', 'ok'); App.render();
          };
        }
      });
    },

    automationEditor(id) {
      const a = id ? (Store.state.automations || []).find(x => x.id === id) : null;
      const data = a || { name: '', enabled: true, trigger: { type: 'time', at: '07:30' }, actions: [] };
      const devs = Store.state.devices;
      UI.modal({
        title: id ? 'Modifica automazione' : 'Nuova automazione',
        sub: 'Esecuzione automatica a orario prestabilito', wide: true,
        body: `<div class="form-grid">
            <div class="field"><label>Nome automazione</label><input type="text" id="au-name" value="${U.esc(data.name)}" placeholder="es. Buonanotte, Sveglia, Uscita casa"></div>
            <div class="field"><label>Orario di esecuzione</label><input type="time" id="au-at" value="${U.esc((data.trigger && data.trigger.at) || '07:30')}"></div>
          </div>
          <div class="divider"></div>
          <p class="small muted" style="margin-bottom:8px">Azioni</p>
          <div id="au-actions">
            ${(data.actions || []).map(x => App.sceneActionRow(x, devs)).join('') || '<p class="small muted">Nessuna azione.</p>'}
          </div>
          <button class="btn btn-ghost btn-sm" id="au-add" style="margin-top:10px">+ Aggiungi azione</button>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="au-save">Salva automazione</button>`,
        onMount(root) {
          const bindRow = (row) => {
            const deviceSelect = row.querySelector('[data-role=device]');
            const cmdSelect = row.querySelector('[data-role=cmd]');
            if (deviceSelect) deviceSelect.onchange = () => {
              row.dataset.device = deviceSelect.value;
              const dev = Store.state.devices.find(d => d.id === deviceSelect.value);
              cmdSelect.innerHTML = App.cmdOptions(dev ? dev.category : 'switch');
            };
            const remove = row.querySelector('[data-row-del]');
            if (remove) remove.onclick = () => {
              row.remove();
              const box = root.querySelector('#au-actions');
              if (!box.querySelector('[data-row]')) box.innerHTML = '<p class="small muted">Nessuna azione.</p>';
            };
          };
          root.querySelectorAll('#au-actions [data-row]').forEach(bindRow);
          root.querySelector('#au-add').onclick = () => {
            if (!devs.length) return UI.toast('Aggiungi prima un dispositivo', 'warn');
            const div = document.createElement('div');
            div.innerHTML = App.sceneActionRow({ deviceId: devs[0].id, cmd: 'on' }, devs);
            const row = div.firstElementChild;
            const box = root.querySelector('#au-actions');
            if (box.querySelector('p')) box.innerHTML = '';
            box.appendChild(row); bindRow(row);
          };
          root.querySelector('#au-save').onclick = () => {
            const name = root.querySelector('#au-name').value.trim();
            if (!name) return UI.toast('Inserisci il nome', 'err');
            const at = root.querySelector('#au-at').value || '07:30';
            const actions = Array.from(root.querySelectorAll('#au-actions [data-row]')).map(row => ({
              deviceId: row.dataset.device, cmd: row.querySelector('[data-role=cmd]').value, payload: {}
            })).filter(x => x.deviceId);
            if (id) {
              Auto.update(id, { name, trigger: { type: 'time', at }, actions });
            } else {
              Auto.add({ name, trigger: { type: 'time', at }, actions });
            }
            UI.closeModal(); UI.toast('Automazione salvata', 'ok'); App.render();
          };
        }
      });
    },

    /* ---------------- backup ---------------- */
    exportBackup() {
      const payload = {
        app: 'Diforti Smart Home', version: C.SCHEMA_VERSION, exportedAt: new Date().toISOString(),
        owner: Store.get('settings.owner'), state: Store.state
      };
      this.download('diforti-backup-' + C.todayKey() + '.json', JSON.stringify(payload, null, 2), 'application/json');
      Store.journal('Backup', 'Esportazione', 'Backup completo scaricato');
      UI.toast('Backup scaricato', 'ok');
    },
    importBackup(file) {
      if (!file) return;
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const j = JSON.parse(fr.result);
          const incoming = j.state || j;
          if (!incoming.devices && !incoming.rooms) throw new Error('File non valido');
          UI.confirm('Importare il backup?', 'I dati attuali verranno integrati con quelli del file. Nessun dispositivo viene perso.', { ok: 'Importa' }).then(ok => {
            if (!ok) return;
            const merged = C.migrate(Object.assign({}, Store.state, {
              devices: this.mergeById(Store.state.devices, incoming.devices || []),
              rooms: this.mergeById(Store.state.rooms, incoming.rooms || []),
              cameras: this.mergeById(Store.state.cameras, incoming.cameras || []),
              scenes: this.mergeById(Store.state.scenes, incoming.scenes || []),
              automations: this.mergeById(Store.state.automations, incoming.automations || [])
            }));
            Store.state = merged;
            Store.persist(true);
            Store.journal('Backup', 'Importazione', 'Backup ripristinato');
            App.render(); UI.toast('Backup importato', 'ok');
          });
        } catch (e) { UI.toast('File di backup non valido: ' + e.message, 'err'); }
      };
      fr.readAsText(file);
    },
    mergeById(current, incoming) {
      const map = new Map((current || []).map(x => [x.id, x]));
      (incoming || []).forEach(x => { if (!x.id) x.id = U.uid('m'); map.set(x.id, Object.assign(map.get(x.id) || {}, x)); });
      return Array.from(map.values());
    },
    download(filename, content, mime) {
      try {
        const blob = typeof content === 'string' ? new Blob([content], { type: mime || 'text/plain' }) : content;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      } catch (e) { UI.toast('Download non disponibile in questo browser', 'err'); }
    },

    /* ---------------- azioni globali ---------------- */
    handleAction(el, e) {
      const a = el.dataset.action;
      if (!a) return false;
      const id = el.dataset.id;
      const stop = () => { e && e.preventDefault(); e && e.stopPropagation(); };
      switch (a) {
        case 'toggle-sidebar': stop(); document.getElementById('app').classList.toggle('nav-open'); return true;
        case 'fullscreen': stop(); this.fullscreen(); return true;
        case 'screensaver': stop(); this.showScreensaver(); return true;
        case 'screensaver-close': stop(); this.closeScreensaver(); return true;
        case 'modal-close': stop(); UI.closeModal(); return true;
        case 'go': stop(); this.go(el.dataset.view); return true;
        case 'open-profile': stop(); this.go('settings'); return true;
        case 'voice-toggle': stop(); Voice.toggle(); return true;
        case 'voice-open': stop(); Voice.openOverlay(true); return true;
        case 'voice-stop': stop(); Voice.stop(); return true;
        case 'voice-barge': stop(); Voice.bargeIn(); return true;
        case 'voice-test': stop(); this.voiceTest(); return true;
        case 'device-new': stop(); this.deviceEditor(null, { cat: el.dataset.cat, room: el.dataset.room }); return true;
        case 'device-open': stop(); this.deviceOpen(id); return true;
        case 'device-skin': stop(); this.deviceSkin(id); return true;
        case 'device-toggle': stop(); Engine.toggle(id).then(() => { this.render(); }); return true;
        case 'temp-up': stop(); this.changeTemp(id, +0.5); return true;
        case 'temp-down': stop(); this.changeTemp(id, -0.5); return true;
        case 'temp-mode': stop(); this.cycleMode(id); return true;
        case 'temp-mode-set': stop(); Engine.update(id, { mode: el.dataset.mode }, true); Store.journal('Termostato', (Engine.find(id) || {}).name || id, 'Modo ' + el.dataset.mode); this.render(); return true;
        case 'temp-sched': stop(); this.scheduleModal(id); return true;
        case 'device-check': stop(); this.checkDevice(id); return true;
        case 'room-new': stop(); this.roomEditor(); return true;
        case 'room-edit': stop(); this.roomEditor(id); return true;
        case 'room-open': stop(); this.go('devices'); U.byId('dev-search').value = ''; this.render(); return true;
        case 'camera-new': stop(); this.cameraEditor(); return true;
        case 'camera-edit': stop(); this.cameraEditor(id); return true;
        case 'camera-open': stop(); this.cameraOpen(id); return true;
        case 'scene-new': stop(); this.sceneEditor(); return true;
        case 'scene-edit': stop(); this.sceneEditor(id); return true;
        case 'scene-del': stop(); UI.confirm('Eliminare la scena?', 'La scena verrà rimossa. I dispositivi e le altre scene non saranno modificati.', { danger: true, ok: 'Elimina' }).then(ok => { if (ok) { Scenes.remove(id); this.render(); UI.toast('Scena eliminata', 'ok'); } }); return true;
        case 'automation-new': stop(); this.automationEditor(); return true;
        case 'automation-edit': stop(); this.automationEditor(id); return true;
        case 'automation-del': stop(); UI.confirm('Eliminare l’automazione?', 'La regola verrà rimossa dal motore.', { danger: true, ok: 'Elimina' }).then(ok => { if (ok) { Auto.remove(id); this.render(); UI.toast('Automazione eliminata', 'ok'); } }); return true;
        case 'automation-run': stop(); { const au = (Store.state.automations || []).find(x => x.id === id); if (au) Auto.run(au).then(() => { UI.toast('Automazione eseguita', 'ok'); this.render(); }); } return true;
        case 'scene-run': stop(); Scenes.run(id).then(r => { UI.toast('Scena attivata', 'ok'); this.render(); }); return true;
        case 'panel-new': stop(); this.panelEditor(); return true;
        case 'panel-edit': stop(); this.panelEditor(id); return true;
        case 'panel-del': stop(); this.deletePanel(id); return true;
        case 'zone-new': stop(); this.zoneEditor(); return true;
        case 'zone-del': stop(); this.deleteZone(id); return true;
        case 'alarm-arm-menu': stop(); this.alarmArmMenu(); return true;
        case 'alarm-quick': stop(); this.alarmArmMenu(); return true;
        case 'alarm-set-code': stop(); this.alarmSetCode(); return true;
        case 'alarm-code-reset': stop(); Store.set('settings.security.pinHash', C.DEFAULT_PIN_HASH); Store.set('settings.security.pinChanged', false); Store.set('settings.security.forceSetPin', true); Store.set('settings.alarm.codeHash', C.DEFAULT_PIN_HASH); Store.set('settings.alarm.codeChanged', false); Store.journal('Sicurezza', 'Codice allarme', 'Riportato a 000000; nuovo codice richiesto', 'warn'); UI.toast('Codice riportato a 000000: imposta un nuovo codice in Sicurezza', 'ok'); this.render(); return true;
        case 'alarm-test': stop(); this.alarmTest(); return true;
        case 'alarm-events-clear': stop(); UI.confirm('Pulire gli eventi?', 'Gli eventi allarme verranno eliminati dalla vista (restano in cronologia).', { danger: true }).then(ok => { if (ok) { Store.set('settings.alarm.events', []); this.render(); } }); return true;
        case 'pin-change': stop(); this.changePinFlow(); return true;
        case 'tuya-save': stop(); this.tuyaSave(); return true;
        case 'tuya-test': stop(); this.tuyaTest(); return true;
        case 'tuya-sync': stop(); this.tuyaSync(); return true;
        case 'tuya-import': stop(); this.tuyaImport(); return true;
        case 'shelly-save': stop(); this.shellySave(); return true;
        case 'shelly-discover': stop(); this.shellyDiscover(); return true;
        case 'shelly-add': stop(); this.shellyAdd(); return true;
        case 'backup-export': stop(); this.exportBackup(); return true;
        case 'migrate': stop(); Store.state = C.migrate(Store.state); Store.persist(true); UI.toast('Schema dati allineato a v' + C.SCHEMA_VERSION, 'ok'); this.render(); return true;
        case 'journal-export': stop(); this.exportJournal(); return true;
        case 'journal-clear': stop(); this.clearJournal(); return true;
        case 'journal-del': stop(); Store.deleteJournalEntry(id); this.render(); return true;
        case 'factory-reset': stop(); this.factoryReset(); return true;
        case 'logout-all': stop(); Store.set('settings.security.sessions', []); UI.toast('Sessioni chiuse', 'ok'); return true;
        case 'help-video': stop(); this.download('VIDEO-TUTORIAL.md', 'Scarica la sceneggiatura completa dalla cartella docs dello ZIP.', 'text/markdown'); return true;
        case 'copy': stop(); try { navigator.clipboard.writeText(el.dataset.text || el.parentElement.textContent.replace('copia', '').trim()); UI.toast('Copiato', 'ok'); } catch (err) { } return true;
        default: return false;
      }
    },

    changeTemp(id, delta) {
      const d = Engine.find(id);
      if (!d) return;
      const v = U.clamp(U.round1(U.num(d.target, 20) + delta), 5, 30);
      Engine.command(id, 'target', { value: v });
      Store.journal('Termostato', d.name, 'Setpoint ' + v + '°');
      this.render();
    },
    cycleMode(id) {
      const d = Engine.find(id);
      if (!d) return;
      const modes = ['heat', 'cool', 'auto', 'off'];
      const next = modes[(modes.indexOf(d.mode || 'heat') + 1) % modes.length];
      Engine.update(id, { mode: next }, true);
      UI.toast('Modo: ' + next, 'ok');
      this.render();
    },
    scheduleModal(id) {
      const d = Engine.find(id);
      if (!d) return;
      const sched = d.weekly || { lun: [['07:00', 21], ['22:30', 17.5]], mar: [['07:00', 21], ['22:30', 17.5]], mer: [['07:00', 21], ['22:30', 17.5]], gio: [['07:00', 21], ['22:30', 17.5]], ven: [['07:00', 21], ['23:30', 18]], sab: [['08:30', 21], ['23:30', 18]], dom: [['08:30', 21], ['22:30', 17.5]] };
      UI.modal({
        title: 'Programmazione settimanale', sub: d.name, wide: true,
        body: `<div class="table-wrap"><table><thead><tr><th>Giorno</th><th>Fascia 1</th><th>Fascia 2</th><th>Fascia 3</th></tr></thead><tbody>
          ${Object.keys(sched).map(g => `<tr><td><b>${g.toUpperCase()}</b></td>
            ${[0, 1, 2].map(i => `<td class="td-mono">${sched[g][i] ? sched[g][i][0] + ' → ' + sched[g][i][1] + '°' : '—'}</td>`).join('')}
          </tr>`).join('')}
        </tbody></table></div>
        <div class="notice info" style="margin-top:14px"><span class="n-ico">i</span><div>La programmazione viene applicata dal motore interno e sincronizzata con Tuya/Shelly quando l’integrazione è attiva.</div></div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Chiudi</button><button class="btn btn-primary" id="sched-save">Salva</button>`,
        onMount(root) {
          root.querySelector('#sched-save').onclick = () => {
            Engine.update(id, { weekly: sched }, true);
            Store.journal('Termostato', d.name, 'Programmazione settimanale aggiornata');
            UI.closeModal(); UI.toast('Programmazione salvata', 'ok');
          };
        }
      });
    },
    async checkDevice(id) {
      const d = Engine.find(id);
      if (!d) return;
      let ok = false, msg = '';
      if (d.integration === 'shelly' && d.ip) {
        try { const st = await Shelly.status(d); ok = true; msg = 'Shelly Gen' + st.gen + ' raggiungibile'; d.gen = st.gen; if (st.data && st.data.temperature !== undefined) d.temp = st.data.temperature; }
        catch (err) { msg = 'Shelly non raggiungibile: ' + err.message; }
      } else if (d.integration === 'tuya') {
        if (Tuya.hasProxy()) { try { const st = await Tuya.deviceStatus(d.sourceId); ok = true; msg = 'Tuya risponde'; d.tuyaCodes = st.status || []; } catch (err) { msg = err.message; } }
        else { ok = true; msg = 'Integrazione Tuya configurata (verifica in rete richiede il server Docker)'; }
      } else {
        ok = true; msg = 'Dispositivo locale: stato coerente (' + (d.online ? 'online' : 'offline') + ')';
      }
      d.lastSeen = Date.now(); d.online = ok ? true : d.online;
      Store.persist();
      UI.toast(msg, ok ? 'ok' : 'err', 5000);
      Store.journal(ok ? 'Verifica' : 'Errore verifica', d.name, msg, ok ? 'info' : 'danger');
      this.render();
    },
    deletePanel(id) {
      const panels = Store.get('settings.alarm.panels') || [];
      const p = panels.find(x => x.id === id);
      if (!p) return;
      UI.confirm('Eliminare la centrale?', 'Stai rimuovendo <b>' + U.esc(p.name) + '</b>. Le zone collegate resteranno.', { danger: true, ok: 'Elimina' }).then(ok => {
        if (!ok) return;
        Store.set('settings.alarm.panels', panels.filter(x => x.id !== id));
        Store.journal('Eliminazione', p.name, 'Centrale allarme rimossa', 'warn');
        this.render();
      });
    },
    deleteZone(id) {
      const sensors = Store.get('settings.alarm.sensors') || [];
      const z = sensors.find(x => x.id === id);
      Store.set('settings.alarm.sensors', sensors.filter(x => x.id !== id));
      Store.journal('Eliminazione', z ? z.name : id, 'Zona allarme rimossa', 'warn');
      this.render();
    },
    alarmTest() {
      UI.toast('Simulazione locale: nessuna sirena o centrale reale è stata comandata.', 'warn', 6500);
      Store.journal('Manutenzione', 'Simulazione allarme', 'Nessun comando inviato a una centrale reale');
    },
    factoryReset() {
      UI.confirm('Ripristino totale', 'Tutti i dati verranno eliminati: dispositivi, stanze, telecamere, scene, centrali, cronologia e impostazioni.', {
        danger: true, ok: 'Ripristina tutto',
        warn: 'Dopo il ripristino il codice di sicurezza torna a <b>000000</b> e verrà richiesto di impostarne uno nuovo.'
      }).then(ok => {
        if (!ok) return;
        Store.resetAll();
        this.applyTheme();
        this.go('dashboard');
        setTimeout(() => this.pinSetupModal(true), 600);
        UI.toast('Sistema ripristinato · codice 000000', 'warn', 6000);
      });
    },
    clearJournal() {
      UI.confirm('Eliminare la cronologia?', 'Tutte le voci del registro verranno rimosse definitivamente.', { danger: true, ok: 'Elimina tutto' }).then(ok => {
        if (!ok) return;
        const n = Store.clearJournal();
        Store.journal('Eliminazione', 'Registro', 'Eliminate ' + n + ' voci', 'warn');
        this.render(); UI.toast('Cronologia eliminata', 'ok');
      });
    },
    exportJournal() {
      const rows = [['Data', 'Ora', 'Azione', 'Oggetto', 'Dettaglio', 'Livello']];
      Store.state.journal.forEach(j => {
        const d = new Date(j.ts);
        rows.push([d.toLocaleDateString('it-IT'), d.toLocaleTimeString('it-IT'), j.action, j.target, j.detail, j.level]);
      });
      const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n');
      this.download('diforti-cronologia-' + C.todayKey() + '.csv', '\ufeff' + csv, 'text/csv');
      UI.toast('Cronologia esportata in CSV', 'ok');
    },

    voiceTest() {
      const tests = Voice.selfTest();
      const passed = tests.filter(t => t[1]).length;
      UI.modal({
        title: 'Test assistente vocale', sub: passed + '/' + tests.length + ' controlli superati',
        body: `<div class="thermo-rows">${tests.map(([n, ok]) => `<div class="trow"><span class="tl">${U.esc(n)}</span>
          <span class="badge ${ok ? 'on' : 'danger'}">${ok ? 'OK' : 'NO'}</span></div>`).join('')}</div>
          <div class="notice info" style="margin-top:14px"><span class="n-ico">i</span><div>Prova a dire: <b>“Casa Diforti, accendi la luce”</b>. L’assistente deve rispondere una sola volta e tornare in ascolto.</div></div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Chiudi</button><button class="btn btn-primary" id="vt-run">Avvia microfono</button>`,
        onMount(root) { root.querySelector('#vt-run').onclick = () => { UI.closeModal(); Voice.openOverlay(true); }; }
      });
    },

    /* ---------------- Tuya / Shelly ---------------- */
    tuyaSave() {
      const cid = U.byId('tuya-client').value.trim();
      const sec = U.byId('tuya-secret').value.trim();
      const region = U.byId('tuya-region').value;
      if (!cid) return UI.toast('Inserisci il Client ID', 'err');
      let secret = sec;
      if (!secret) { try { secret = atob(localStorage.getItem(C.NS + '.tuya.secret') || ''); } catch (e) { } }
      if (!secret) return UI.toast('Inserisci il Client Secret', 'err');
      Tuya.saveCredentials(cid, secret, region);
      Store.journal('Integrazione', 'Tuya', 'Credenziali salvate · regione ' + region);
      UI.toast('Credenziali Tuya salvate', 'ok');
      this.render();
    },
    async tuyaTest() {
      const cid = U.byId('tuya-client').value.trim();
      let sec = U.byId('tuya-secret').value.trim();
      if (!sec) { try { sec = atob(localStorage.getItem(C.NS + '.tuya.secret') || ''); } catch (e) { } }
      const region = U.byId('tuya-region').value;
      const box = U.byId('tuya-result');
      if (box) box.innerHTML = `<div class="notice info"><span class="n-ico">…</span><div>Verifica in corso…</div></div>`;
      const r = await Tuya.testConnection(cid, sec, region);
      if (box) box.innerHTML = `<div class="notice ${r.ok ? 'ok' : ''}"><span class="n-ico">${r.ok ? '✓' : '!'}</span>
        <div>${U.esc(r.msg)}${r.signature ? `<div class="mono" style="margin-top:6px;font-size:10px;word-break:break-all">Firma: ${r.signature}</div>` : ''}</div></div>`;
      Store.journal(r.ok ? 'Verifica' : 'Errore', 'Tuya', r.msg, r.ok ? 'info' : 'danger');
    },
    async tuyaSync() {
      if (!Tuya.hasProxy()) return UI.toast('Sincronizzazione reale richiede il server Docker attivo', 'warn', 5200);
      try {
        const list = await Tuya.listDevices();
        Store.set('settings.tuya.devices', list.length);
        Store.set('settings.tuya.lastSync', Date.now());
        Store.set('settings.tuya.linked', true);
        UI.toast('Trovati ' + list.length + ' dispositivi Tuya', 'ok');
        Store.journal('Integrazione', 'Tuya', 'Sincronizzazione · ' + list.length + ' dispositivi');
        this.render();
      } catch (e) { UI.toast('Errore sync Tuya: ' + e.message, 'err'); }
    },
    async tuyaImport() {
      if (!Tuya.hasProxy()) {
        return UI.toast('Import reale disponibile con il server Docker attivo. Nel frattempo puoi inserire i dispositivi manualmente.', 'warn', 6000);
      }
      try {
        const list = await Tuya.listDevices();
        let n = 0;
        list.forEach(t => {
          if (Store.state.devices.some(d => d.sourceId === t.id && d.integration === 'tuya')) return;
          const nd = Tuya.normalize(t);
          nd.room = Store.state.rooms[0] ? Store.state.rooms[0].id : '';
          Engine.add(nd); n++;
        });
        Store.set('settings.tuya.lastSync', Date.now());
        Store.set('settings.tuya.devices', list.length);
        UI.toast(n + ' dispositivi Tuya importati', 'ok');
        Store.journal('Integrazione', 'Tuya', 'Importati ' + n + ' dispositivi');
        this.render();
      } catch (e) { UI.toast('Errore import: ' + e.message, 'err'); }
    },
    shellySave() {
      const mode = U.byId('shelly-mode').value, server = U.byId('shelly-server').value, user = U.byId('shelly-user').value, pass = U.byId('shelly-pass').value;
      Shelly.saveConfig(mode, server, user, pass);
      Store.journal('Integrazione', 'Shelly', 'Configurazione salvata · ' + mode);
      UI.toast('Configurazione Shelly salvata', 'ok');
      this.render();
    },
    async shellyDiscover() {
      const box = U.byId('shelly-result');
      if (box) box.innerHTML = `<div class="notice info"><span class="n-ico">…</span><div>Scansione della rete locale…</div></div>`;
      const r = await Shelly.discover();
      if (box) box.innerHTML = `<div class="notice ${r.ok ? 'ok' : ''}"><span class="n-ico">${r.ok ? '✓' : '!'}</span><div>${U.esc(r.msg)}</div></div>`;
      if (r.ok && r.devices.length) {
        (r.devices || []).forEach(s => {
          if (Store.state.devices.some(d => d.mac && d.mac === s.mac)) return;
          const nd = Shelly.normalize(s);
          nd.room = Store.state.rooms[0] ? Store.state.rooms[0].id : '';
          Engine.add(nd);
        });
        this.render();
      }
    },
    shellyAdd() {
      UI.modal({
        title: 'Inserisci Shelly', sub: 'Indirizzo IP del dispositivo',
        body: `<div class="form-grid">
          <div class="field"><label>Nome</label><input type="text" id="sh-name" placeholder="es. Shelly cucina"></div>
          <div class="field"><label>IP</label><input type="text" id="sh-ip" placeholder="192.168.1.50"></div>
          <div class="field"><label>Categoria</label><select id="sh-cat">${(window.DIFORTI_CATEGORIES || []).filter(c => ['light', 'switch', 'meter', 'cover', 'sensor', 'thermostat'].includes(c.k)).map(c => `<option value="${c.k}">${c.n}</option>`).join('')}</select></div>
          <div class="field"><label>Generazione</label><select id="sh-gen"><option value="2">Gen2 / Gen3 (RPC)</option><option value="1">Gen1 (HTTP)</option></select></div>
        </div>`,
        footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="sh-save">Aggiungi</button>`,
        onMount(root) {
          root.querySelector('#sh-save').onclick = () => {
            const ip = root.querySelector('#sh-ip').value.trim();
            if (!ip) return UI.toast('Inserisci l’IP', 'err');
            const nd = Engine.add({
              name: root.querySelector('#sh-name').value || 'Shelly ' + ip,
              ip, integration: 'shelly', brand: 'Shelly', protocol: 'lan',
              category: root.querySelector('#sh-cat').value, gen: U.num(root.querySelector('#sh-gen').value, 2),
              room: Store.state.rooms[0] ? Store.state.rooms[0].id : '', online: true
            });
            UI.closeModal(); UI.toast('Shelly aggiunto', 'ok'); App.render();
            App.checkDevice(nd.id);
          };
        }
      });
    },

    /* ---------------- eventi globali ---------------- */
    bindGlobal() {
      document.addEventListener('click', (e) => {
        // chiudi modale cliccando lo sfondo
        if (e.target && e.target.id === 'modal-root') { UI.closeModal(); return; }
        const el = e.target.closest('[data-action]');
        if (el) { if (this.handleAction(el, e)) return; }
        // card dispositivo
        const card = e.target.closest('.dev-card[data-device]');
        if (card && !e.target.closest('[data-action]') && !e.target.closest('.dev-state-pill')) {
          const did = card.dataset.device;
          if (did && did !== 'preview') this.deviceOpen(did);
          return;
        }
        const del = e.target.closest('[data-row-del]');
        if (del) { const row = del.closest('[data-row]'); if (row) row.remove(); }
        // navigazione
        const nav = e.target.closest('.nav-item');
        if (nav && nav.dataset.view) { this.go(nav.dataset.view); return; }
      });
      document.addEventListener('change', (e) => {
        const t = e.target;
        if (t.matches('[data-row] [data-role=device]')) {
          const row = t.closest('[data-row]');
          row.dataset.device = t.value;
        }
      });
      window.addEventListener('hashchange', () => this.routeFromHash());
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          const ss = U.byId('screensaver');
          if (ss && !ss.hidden) { this.closeScreensaver(); return; }
        }
        // scorciatoia: Ctrl/Cmd + K apre voce
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); Voice.openOverlay(true); }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { try { Voice.recog && Voice.recog.abort && Voice.recog.abort(); } catch (e) { } }
        else if (Store.get('settings.voice.alwaysListening') && Voice.active) { Voice.scheduleRestart(400); }
      });
      // sync multi-scheda
      window.addEventListener('storage', (e) => {
        if (e.key === C.NS + '.state.v1') {
          try {
            const incoming = JSON.parse(e.newValue);
            if (incoming && incoming.meta) { Store.state = C.migrate(incoming); this.applyTheme(); this.render(); }
          } catch (err) { }
        }
      });
    }
  };

  window.DifortiApp = App;
  document.addEventListener('DOMContentLoaded', () => App.boot());
})();
