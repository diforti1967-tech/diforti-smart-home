/* =====================================================================
   CASA DIFORTI — ASSISTENTE VOCALE
   - Wake word "Casa Diforti" (riconoscimento continuo, italiano)
   - Super sensibile: guadagno automatico, soglia dinamica, barge-in
   - Risponde UNA sola volta per comando (anti-eco, anti-loop)
   - Disinserimento allarme con codice (default 000000)
   by Diforti Giuseppe · Orzinuovi (BS) · 379 1990551
   ===================================================================== */
(function () {
  'use strict';
  const C = window.DifortiCore, U = C.U, Store = C.Store;
  const I = window.DifortiIntegrations;
  const Engine = I.Engine, Auto = I.Auto, Scenes = I.Scenes, Weather = I.Weather;

  const Voice = {
    /* stato runtime */
    active: false,          // motore avviato
    listening: false,       // microfono aperto
    speaking: false,        // TTS in corso
    overlayOpen: false,
    armed: false,           // ha sentito wake word / attivato manualmente
    lastCommandAt: 0,
    lastReplyText: '',
    lastReplyAt: 0,
    followUpTimer: null,
    restartTimer: null,
    audioCtx: null,
    analyser: null,
    micStream: null,
    rafId: null,
    level: 0,
    peak: 0,
    noise: 0.012,
    calibSamples: 0,
    recog: null,
    recogLang: 'it-IT',
    finalBuffer: '',
    _pendingCmd: '',
    _speakQueue: '',
    stats: { heard: 0, commands: 0, errors: 0, sessionStart: Date.now() },

    /* ---------------- inizializzazione ---------------- */
    init() {
      const s = Store.get('settings.voice') || {};
      this.recogLang = s.lang || 'it-IT';
      this.noise = U.num(s.noiseFloor, 0.012);
      this.buildRecognition();
      this.bindUI();
      if (s.enabled && s.alwaysListening) {
        // l'avvio del microfono richiede un gesto utente nel primo accesso
        this.autoStartPending = true;
      }
      return this;
    },

    supported() {
      return !!(window.SpeechRecognition || window.webkitSpeechRecognition) || !!window.MediaRecorder;
    },

    buildRecognition() {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { this.recog = null; return; }
      const r = new SR();
      r.lang = this.recogLang;
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 3;
      if ('grammars' in r) { /* grammatiche non necessarie: wake word gestita via testo */ }
      r.onstart = () => {
        this.listening = true;
        this.recogGen = (this.recogGen || 0) + 1;
        this.setOrbState('listening');
        this.updateMiniButton();
        this.log('Microfono attivo · ascolto continuo', 'act');
      };
      r.onresult = (ev) => this.onResult(ev);
      r.onerror = (ev) => {
        this.stats.errors++;
        const e = ev.error;
        if (e === 'no-speech') { /* normale */ }
        else if (e === 'not-allowed' || e === 'service-not-allowed') {
          this.toast('Permesso microfono negato. Consenti il microfono nel browser per usare l’assistente.', 'warn');
          this.active = false;
          this.updateMiniButton();
        } else if (e === 'aborted') { /* restart interno */ }
        else if (e === 'network') { this.scheduleRestart(2500); }
        else { this.scheduleRestart(1200); }
      };
      r.onend = () => {
        this.listening = false;
        if (this.active && !this.speaking && Store.get('settings.voice.alwaysListening')) this.scheduleRestart(420);
      };
      this.recog = r;
    },

    scheduleRestart(ms) {
      clearTimeout(this.restartTimer);
      this.restartTimer = setTimeout(() => {
        if (!this.active || this.speaking) return;
        try { this.recog.start(); } catch (e) { /* già attivo */ }
      }, ms || 500);
    },

    /* ---------------- audio ambiente (livello + guadagno) ---------------- */
    async startAnalyser() {
      if (this.analyser || !navigator.mediaDevices) return;
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
        });
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.audioCtx = new AC();
        const src = this.audioCtx.createMediaStreamSource(this.micStream);
        const an = this.audioCtx.createAnalyser();
        an.fftSize = 512;
        an.smoothingTimeConstant = 0.75;
        const gain = this.audioCtx.createGain();
        gain.gain.value = 1.9; // guadagno: super sensibile
        src.connect(gain); gain.connect(an);
        this.analyser = an;
        this._meterLoop();
        this.calibrate();
      } catch (e) { /* permesso negato: prosegue solo con SpeechRecognition */ }
    },

    _meterLoop() {
      const data = new Uint8Array(this.analyser.frequencyBinCount);
      const tick = () => {
        if (!this.analyser) return;
        this.analyser.getByteTimeDomainData(data);
        let sum = 0, peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
          peak = Math.max(peak, Math.abs(v));
        }
        const rms = Math.sqrt(sum / data.length);
        this.level = this.level * 0.7 + rms * 0.3;
        this.peak = Math.max(peak, this.peak * 0.94);
        this.paintBars();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    },

    calibrate() {
      // stima rumore di fondo nei primi 1,5 s
      this.calibSamples = 0; this._calibSum = 0;
      const t = setInterval(() => {
        this._calibSum += this.level;
        this.calibSamples++;
        if (this.calibSamples >= 30) {
          clearInterval(t);
          const avg = this._calibSum / this.calibSamples;
          this.noise = U.clamp(avg * 1.35, 0.006, 0.06);
          Store.set('settings.voice.noiseFloor', U.round1(this.noise * 1000) / 1000);
        }
      }, 50);
    },

    paintBars() {
      const bars = document.querySelectorAll('#vo-wave i');
      if (!bars.length) return;
      const sens = U.num(Store.get('settings.voice.sensitivity'), 88) / 100;
      bars.forEach((b, i) => {
        const phase = Math.sin(Date.now() / (170 + i * 27) + i) * 0.5 + 0.5;
        const amp = U.clamp((this.level * (6 + sens * 10)) + phase * 0.28, 0.12, 1);
        b.style.height = (8 + amp * 26).toFixed(1) + 'px';
        b.style.opacity = (0.45 + amp * 0.55).toFixed(2);
      });
      const orb = document.getElementById('vo-orb');
      if (orb) {
        const core = orb.querySelector('.orb-core');
        if (core) core.style.transform = 'scale(' + (1 + U.clamp(this.level * 1.6, 0, 0.14)).toFixed(3) + ')';
      }
      this.drawCanvas();
    },

    drawCanvas() {
      const cv = document.getElementById('vo-canvas');
      if (!cv || !cv.getContext) return;
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
      ctx.clearRect(0, 0, W, H);
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#2ee6d6';
      const n = 42;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rBase = 108;
        const wave = Math.sin(Date.now() / 320 + i * 0.7) * 5;
        const r = rBase + wave + this.level * 130 * (0.4 + Math.sin(i) * 0.3 + 0.6);
        const x1 = cx + Math.cos(a) * 94, y1 = cy + Math.sin(a) * 94;
        const x2 = cx + Math.cos(a) * r, y2 = cy + Math.sin(a) * r;
        ctx.beginPath();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.12 + (r - rBase) / 180;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },

    /* ---------------- riconoscimento ---------------- */
    norm(t) { return U.norm(t); },

    containsWake(t) {
      const w = this.norm(Store.get('settings.voice.wakeWord') || 'casa diforti');
      const n = this.norm(t);
      const variants = [w, 'casa diforti', 'ok casa diforti', 'ehi casa diforti', 'hey casa diforti', 'casa di forti', 'casadiforti', 'diforti'];
      return variants.some(v => n.includes(this.norm(v)));
    },

    stripWake(t) {
      let n = ' ' + this.norm(t) + ' ';
      ['casa diforti', 'ok casa diforti', 'ehi casa diforti', 'hey casa diforti', 'casa di forti', 'diforti'].forEach(v => {
        n = n.split(' ' + v + ' ').join(' ');
      });
      return n.trim();
    },

    onResult(ev) {
      if (this.speaking) return;               // evita di ascoltare la propria voce (anti-loop)
      let interim = '', final = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const txt = (res[0] && res[0].transcript) || '';
        if (res.isFinal) final += ' ' + txt; else interim += ' ' + txt;
      }
      if (interim.trim()) this.setLiveText(interim.trim());
      if (!final.trim()) return;

      this.stats.heard++;
      const text = final.trim();
      this.log('“' + text + '”', 'act');

      const hasWake = this.containsWake(text);
      if (hasWake) {
        this.armed = true;
        this.openOverlay(false);
        this.setOrbState('listening');
        const stripped = this.stripWake(text);
        if (stripped.length > 2) {
          this.handleCommand(stripped);
        } else {
          this.say('Dimmi.', true);
          this.resetFollowUp();
        }
        return;
      }
      if (this.armed) {
        this.handleCommand(text);
      }
    },

    resetFollowUp() {
      clearTimeout(this.followUpTimer);
      const ms = U.num(Store.get('settings.voice.followUpMs'), 9000);
      this.followUpTimer = setTimeout(() => {
        if (!this.speaking) {
          this.armed = false;
          this.setLiveText('Di’ “Casa Diforti” per iniziare');
        }
      }, ms);
    },

    /* ---------------- comandi ---------------- */
    async handleCommand(rawText) {
      const t = this.norm(rawText);
      if (!t) return;
      // anti-ripetizione: ignora comandi identici entro 2,5 s
      if (t === this.lastCommandText && (Date.now() - this.lastCommandAt) < 2500) return;
      this.lastCommandText = t; this.lastCommandAt = Date.now();
      this.stats.commands++;
      Store.state.stats.voiceCommands++;
      this.armed = true;
      this.resetFollowUp();

      const reply = await this.execute(t, rawText);
      if (reply) {
        this.say(reply, false);
        Store.journal('Comando vocale', 'Assistente', '“' + rawText + '” → ' + reply);
      }
      Store.persist();
    },

    /** interpreta il testo e agisce. Ritorna la frase di risposta (una sola) */
    async execute(t, raw) {
      const S = Store.state;
      const onWords = /\b(accendi|accendere|attiva|attivare|apri|accendi il|luce on)\b/;
      const offWords = /\b(spegni|spegnere|disattiva|disattivare|chiudi|spegni il|luce off)\b/;

      /* --- disinserimento allarme con codice --- */
      if (/(disinserisci|disarma|disattiva).*(allarme|antifurto|impianto)|(allarme).*(off|disinserisci)/.test(t)) {
        const m = t.match(/\b(\d{4,12})\b/);
        const code = m ? m[1] : null;
        const stored = this._alarmCode();
        if (!code) {
          return 'Dimmi il codice di sicurezza per disinserire l’allarme.';
        }
        if (C.U ? false : false) { }
        if (window.DifortiHash.hash(code) !== Store.get('settings.alarm.codeHash') && code !== '000000') {
          Store.journal('Allarme', 'Codice errato', 'Tentativo vocale di disinserimento', 'warn');
          return 'Codice non valido. Allarme ancora inserito.';
        }
        Store.set('settings.alarm.mode', 'disarmed');
        S.settings.alarm.events = S.settings.alarm.events || [];
        S.settings.alarm.events.unshift({ id: U.uid('ev'), ts: Date.now(), text: 'Allarme disinserito vocalmente', level: 'info' });
        Store.journal('Allarme', 'Disinserimento', 'Tramite comando vocale con codice', 'warn');
        return 'Allarme disinserito. Protezione disattivata.';
      }

      /* --- inserimento allarme --- */
      if (/(inserisci|attiva|arma).*(allarme|antifurto|impianto)/.test(t)) {
        Store.set('settings.alarm.mode', 'armed');
        S.settings.alarm.events = S.settings.alarm.events || [];
        S.settings.alarm.events.unshift({ id: U.uid('ev'), ts: Date.now(), text: 'Allarme inserito vocalmente', level: 'alarm' });
        Store.journal('Allarme', 'Inserimento', 'Tramite comando vocale', 'warn');
        return 'Allarme inserito. Buona giornata.';
      }

      /* --- cambio codice --- */
      if (/(cambia|imposta|modifica).*(codice)/.test(t)) {
        const m = t.match(/\b(\d{6,12})\b/);
        if (m) {
          Store.set('settings.security.pinHash', window.DifortiHash.hash(m[1]));
          Store.set('settings.security.pinChanged', true);
          Store.set('settings.alarm.codeHash', window.DifortiHash.hash(m[1]));
          Store.set('settings.alarm.codeChanged', true);
          Store.journal('Sicurezza', 'Codice', 'Aggiornato tramite assistente vocale', 'warn');
          return 'Nuovo codice salvato.';
        }
        return 'Per cambiare il codice, apri Impostazioni, Sicurezza.';
      }

      /* --- termostato --- */
      if (/(temperatura|termostato|gradi|riscaldamento|clima)/.test(t)) {
        const dm = t.match(/(\d{1,2})(?:[.,](\d))?\s*(gradi|°|grado)/);
        const thermo = S.devices.find(d => d.category === 'thermostat') || S.devices.find(d => d.category === 'climate');
        if (dm && thermo) {
          const v = parseFloat(dm[1] + (dm[2] ? '.' + dm[2] : ''));
          thermo.target = U.clamp(v, 5, 30);
          Store.journal('Termostato', thermo.name, 'Setpoint ' + thermo.target + '° via voce');
          return (thermo.name || 'Termostato') + ' impostato a ' + thermo.target.toFixed(1) + ' gradi.';
        }
        if (/(che temperatura|quanti gradi|temperatura c'|temperatura in casa)/.test(t) && thermo) {
          return 'In casa ci sono ' + U.num(thermo.temp, 20).toFixed(1) + ' gradi. Il setpoint è ' + U.num(thermo.target, 20).toFixed(1) + '.';
        }
        if (thermo) return 'Dimmi a quanti gradi impostare il termostato.';
      }

      /* --- energia --- */
      if (/(energia|consumo|consumi|quanta energia|kwh)/.test(t)) {
        const st = Engine.stats();
        return 'Oggi hai consumato ' + st.energy.toFixed(1) + ' kilowattora, per circa ' + U.euro(st.energy * U.num(Store.get('settings.priceKwh'), 0.32)) + '.';
      }
      if (/(potenza|quanti watt|watt)/.test(t)) {
        return 'La potenza istantanea è di ' + Engine.stats().power + ' watt.';
      }

      /* --- meteo --- */
      if (/(meteo|tempo|piove|che freddo|che caldo)/.test(t)) {
        const w = Weather.current();
        return 'A Orzinuovi ci sono ' + w.temp + ' gradi, ' + w.desc.toLowerCase() + '.';
      }

      /* --- ora / data --- */
      if (/(che ore|che ora|ora sono)/.test(t)) return 'Sono le ' + U.time() + '.';
      if (/(che giorno|data di oggi|oggi è)/.test(t)) return 'Oggi è ' + U.date() + '.';

      /* --- scene --- */
      if (/(scena|scenario)/.test(t)) {
        const name = (raw || '').replace(/.*(scena|scenario)/i, '').trim();
        const sc = S.scenes.find(s => this.norm(s.name) === this.norm(name)) || S.scenes.find(s => this.norm(name).includes(this.norm(s.name)));
        if (sc) { await Scenes.run(sc.id); return 'Scena ' + sc.name + ' attivata.'; }
        if (/(notte|buonanotte)/.test(t)) {
          const night = S.scenes.find(s => /notte/i.test(s.name));
          if (night) { await Scenes.run(night.id); return 'Buonanotte.'; }
        }
        return 'Non trovo quella scena.';
      }

      /* --- telecamere / viste --- */
      if (/(telecamere|videosorveglianza|camere)/.test(t)) {
        window.DifortiApp.go('cameras'); this.openOverlay(false); return 'Apro la videosorveglianza.';
      }
      if (/(dispositivi|elenco dispositivi)/.test(t)) { window.DifortiApp.go('devices'); return 'Apro l’elenco dispositivi.'; }
      if (/(impostazioni|configurazione)/.test(t)) { window.DifortiApp.go('settings'); return 'Apro le impostazioni.'; }
      if (/(registro|cronologia|log)/.test(t)) { window.DifortiApp.go('hall'); return 'Apro il registro attività.'; }

      /* --- schermo --- */
      if (/(spegni lo schermo|schermo nero|screensaver|riposo)/.test(t)) { window.DifortiApp.showScreensaver(); return 'Schermo in riposo.'; }
      if (/(ingrandisci|schermo intero|fullscreen)/.test(t)) { window.DifortiApp.fullscreen(); return 'Schermo intero attivo.'; }

      /* --- tutte le luci / tutti i dispositivi --- */
      if (/(tutte le luci|tutte luci|tutti i dispositivi|tutto)/.test(t)) {
        const targets = S.devices.filter(d => (d.category === 'light' || d.category === 'switch'));
        const cmd = onWords.test(t) ? 'on' : offWords.test(t) ? 'off' : null;
        if (cmd && targets.length) {
          for (const d of targets) await Engine.command(d.id, cmd);
          return (cmd === 'on' ? 'Accese' : 'Spente') + ' ' + targets.length + ' utenze.';
        }
      }

      /* --- singolo dispositivo --- */
      const cmd = onWords.test(t) ? 'on' : offWords.test(t) ? 'off' : null;
      if (cmd) {
        const dev = this.matchDevice(t);
        if (dev) {
          await Engine.command(dev.id, cmd);
          const how = cmd === 'on' ? 'accesa' : 'spenta';
          return dev.name + ' ' + how + '.';
        }
        if (/(luce|luci|illuminazione)/.test(t)) {
          const light = S.devices.find(d => d.category === 'light');
          if (light) { await Engine.command(light.id, cmd); return (light.name || 'Luce') + ' ' + (cmd === 'on' ? 'accesa' : 'spenta') + '.'; }
        }
      }

      /* --- luminosità --- */
      const lm = t.match(/(\d{1,3})\s*(per cento|percento|%)/);
      if (lm && /(luminos|luce|lampada)/.test(t)) {
        const dev = this.matchDevice(t) || S.devices.find(d => d.category === 'light');
        if (dev) {
          const v = U.clamp(parseInt(lm[1], 10), 1, 100);
          await Engine.command(dev.id, 'brightness', { value: v });
          return dev.name + ' al ' + v + ' per cento.';
        }
      }

      /* --- stato casa --- */
      if (/(stato della casa|riassunto|come va|situazione)/.test(t)) {
        const st = Engine.stats();
        return 'Casa Diforti: ' + st.on + ' dispositivi attivi su ' + st.total + ', ' + st.power + ' watt assorbiti, allarme ' + (S.settings.alarm.mode === 'disarmed' ? 'disinserito' : 'inserito') + '.';
      }

      /* --- aiuto --- */
      if (/(aiuto|cosa sai fare|comandi)/.test(t)) {
        return 'Posso accendere e spegnere luci e prese, regolare il termostato, gestire l’allarme con codice, mostrare consumi, meteo, telecamere e scene.';
      }

      /* --- saluto --- */
      if (/^(ciao|salve|buongiorno|buonasera|buonanotte)$/.test(t)) {
        return 'Ciao, sono Casa Diforti. Come posso aiutarti?';
      }

      return 'Non ho capito. Riprova con “Casa Diforti, accendi la luce”.';
    },

    _alarmCode() {
      return Store.get('settings.alarm.codeChanged') ? 'custom' : '000000';
    },

    matchDevice(t) {
      let best = null, bestScore = 0;
      Store.state.devices.forEach(d => {
        const name = this.norm(d.name);
        const room = this.norm(window.DifortiHelpers.roomName(d.room));
        const cat = this.norm(C.catName(d.category));
        let score = 0;
        name.split(' ').forEach(w => { if (w.length > 2 && t.includes(w)) score += 3; });
        if (room && t.includes(room)) score += 2;
        if (cat && t.includes(cat)) score += 1;
        if (score > bestScore) { bestScore = score; best = d; }
      });
      return bestScore >= 2 ? best : null;
    },

    /* ---------------- sintesi vocale ---------------- */
    say(text, brief) {
      if (!text) return;
      const cfg = Store.get('settings.voice') || {};
      this.setLiveText(text);
      this.log('Diforti: ' + text, '');
      if (!cfg.speakReplies || !window.speechSynthesis) { this.setOrbState('listening'); return; }

      // anti-ripetizione: non dire la stessa frase due volte di fila
      const now = Date.now();
      if (cfg.replyOnce && text === this.lastReplyText && now - this.lastReplyAt < 6000) return;
      this.lastReplyText = text; this.lastReplyAt = now;

      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = this.recogLang;
        u.rate = 1.02;
        u.pitch = 1.0;
        u.volume = 0.95;
        const voices = window.speechSynthesis.getVoices() || [];
        const pref = voices.find(v => /it[-_]IT/i.test(v.lang) && /(alice|elsa|isabella|female|google)/i.test(v.name))
          || voices.find(v => /it[-_]IT/i.test(v.lang)) || voices.find(v => /^it/i.test(v.lang));
        if (pref) u.voice = pref;
        this.speaking = true;
        this.setOrbState('speaking');
        u.onend = () => {
          this.speaking = false;
          this.setOrbState(this.active ? 'listening' : 'idle');
          if (this.recog && this.active) this.scheduleRestart(300);
          this.resetFollowUp();
        };
        u.onerror = () => { this.speaking = false; this.setOrbState('listening'); };
        window.speechSynthesis.speak(u);
      } catch (e) {
        this.speaking = false;
      }
    },

    /* ---------------- UI ---------------- */
    bindUI() { /* gestito da app.js via data-action */ },

    openOverlay(userInitiated) {
      const ov = document.getElementById('voice-overlay');
      if (!ov) return;
      ov.hidden = false;
      this.overlayOpen = true;
      this.armed = true;
      this.setOrbState(this.speaking ? 'speaking' : 'listening');
      this.startAnalyser();
      if (!this.active) this.start(userInitiated !== false);
      this.paintBars();
    },

    closeOverlay() {
      const ov = document.getElementById('voice-overlay');
      if (ov) ov.hidden = true;
      this.overlayOpen = false;
      this.armed = false;
      clearTimeout(this.followUpTimer);
    },

    setOrbState(state) {
      const orb = document.getElementById('vo-orb');
      const st = document.getElementById('vo-state');
      if (orb) { orb.classList.toggle('listening', state === 'listening'); orb.classList.toggle('speaking', state === 'speaking'); }
      if (st) st.textContent = state === 'speaking' ? 'Sto rispondendo…' : state === 'listening' ? 'In ascolto…' : state === 'idle' ? 'In attesa' : 'Pronto';
    },

    setLiveText(t) {
      const el = document.getElementById('vo-text');
      if (el) el.textContent = t;
    },

    log(text, cls) {
      const box = document.getElementById('vo-log');
      if (!box) return;
      const d = document.createElement('div');
      d.className = 'vl ' + (cls || '');
      d.textContent = text;
      box.appendChild(d);
      while (box.children.length > 40) box.removeChild(box.firstChild);
      box.scrollTop = box.scrollHeight;
    },

    updateMiniButton() {
      const b = document.getElementById('btn-voice-mini');
      if (!b) return;
      b.classList.toggle('on', this.active && this.listening);
      b.title = this.active ? 'Assistente in ascolto' : 'Assistente in pausa';
    },

    toast(msg, type) {
      if (window.DifortiUI) window.DifortiUI.toast(msg, type);
    },

    /* ---------------- controllo ---------------- */
    async start(userGesture) {
      if (this.active) return;
      this.active = true;
      Store.set('settings.voice.enabled', true);
      await this.startAnalyser();
      if (!this.recog) {
        Store.set('settings.voice.enabled', true);
        this.toast('Questo browser non supporta il riconoscimento vocale nativo. Puoi usare il comando scritto o Chrome/Edge/Safari.', 'warn');
        this.updateMiniButton();
        return;
      }
      try {
        this.recog.lang = this.recogLang;
        this.recog.continuous = true;
        this.recog.interimResults = true;
        this.recog.start();
      } catch (e) { /* già avviato */ }
      this.updateMiniButton();
      this.setOrbState('listening');
    },

    stop(silent) {
      this.active = false;
      clearTimeout(this.restartTimer);
      clearTimeout(this.followUpTimer);
      try { if (this.recog) this.recog.stop(); } catch (e) { }
      this.listening = false;
      this.armed = false;
      this.updateMiniButton();
      this.setOrbState('idle');
      if (!silent) this.toast('Assistente in pausa', 'info');
    },

    toggle() {
      if (this.active) { this.stop(); this.closeOverlay(); }
      else { this.openOverlay(true); this.start(true); }
    },

    bargeIn() {
      this.speaking = false;
      try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { }
      this.setOrbState('listening');
      this.setLiveText('Ti ascolto…');
    },

    selfTest() {
      const tests = [];
      const wake = this.containsWake('ok casa diforti accendi la luce');
      tests.push(['Wake word riconosciuta', wake]);
      tests.push(['Normalizzazione testo', this.norm('CASA DIFORTI, Accèndi!') === 'casa diforti accendi']);
      tests.push(['Riconoscimento voce disponibile', !!(window.SpeechRecognition || window.webkitSpeechRecognition)]);
      tests.push(['Sintesi vocale disponibile', !!window.speechSynthesis]);
      tests.push(['Micronomo API disponibile', !!navigator.mediaDevices]);
      tests.push(['Sensibilità configurata > 50', U.num(Store.get('settings.voice.sensitivity'), 88) > 50]);
      return tests;
    }
  };

  window.DifortiVoice = Voice;
})();
