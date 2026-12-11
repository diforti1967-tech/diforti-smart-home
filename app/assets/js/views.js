/* =====================================================================
   CASA DIFORTI — UI KIT + VISTE (parte 1)
   Dashboard · Stanze · Dispositivi · Termostati · Telecamere · Allarme
   ===================================================================== */
(function () {
  'use strict';
  const C = window.DifortiCore, U = C.U, Store = C.Store;
  const I = window.DifortiIntegrations;
  const Engine = I.Engine, Weather = I.Weather;

  /* ================= UI KIT ================= */
  const UI = {
    toast(msg, type, ms) {
      const root = document.getElementById('toast-root');
      if (!root) return;
      const el = document.createElement('div');
      const ico = type === 'err' ? '✕' : type === 'warn' ? '!' : type === 'ok' ? '✓' : 'i';
      el.className = 'toast ' + (type || '');
      el.innerHTML = `<span class="t-ico">${ico}</span><div>${U.esc(msg)}</div>`;
      root.appendChild(el);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms || 3400);
    },

    modal(opts) {
      const root = document.getElementById('modal-root');
      root.hidden = false;
      root.innerHTML = `
        <div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
          <div class="modal-head">
            <div style="flex:1">
              <h3>${U.esc(opts.title || '')}</h3>
              ${opts.sub ? `<p>${U.esc(opts.sub)}</p>` : ''}
            </div>
            <button class="close-x" data-action="modal-close" aria-label="Chiudi">✕</button>
          </div>
          <div class="modal-body">${opts.body || ''}</div>
          ${opts.footer === false ? '' : `<div class="modal-foot">${opts.footer || '<button class="btn btn-ghost" data-action="modal-close">Chiudi</button>'}</div>`}
        </div>`;
      const onKey = (e) => { if (e.key === 'Escape') UI.closeModal(); };
      document.addEventListener('keydown', onKey);
      root._onKey = onKey;
      root._opts = opts;
      if (typeof opts.onMount === 'function') opts.onMount(root);
      return root;
    },
    closeModal() {
      const root = document.getElementById('modal-root');
      if (!root || root.hidden) return;
      if (root._onKey) document.removeEventListener('keydown', root._onKey);
      if (root._opts && typeof root._opts.onClose === 'function') root._opts.onClose();
      root.hidden = true; root.innerHTML = ''; root._opts = null;
    },
    confirm(title, text, opts) {
      const o = opts || {};
      return new Promise(resolve => {
        UI.modal({
          title: title,
          body: `<p style="font-size:13.5px;line-height:1.65;color:var(--text-dim)">${text}</p>
                 ${o.warn ? `<div class="notice" style="margin-top:14px"><span class="n-ico">!</span><div>${o.warn}</div></div>` : ''}`,
          footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button>
                   <button class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${U.esc(o.ok || 'Conferma')}</button>`,
          onMount(root) {
            root.querySelector('#confirm-ok').onclick = () => { UI.closeModal(); resolve(true); };
            root._resolve = resolve;
          },
          onClose() { resolve(false); }
        });
      });
    },
    prompt(title, label, opts) {
      const o = opts || {};
      return new Promise(resolve => {
        UI.modal({
          title, sub: o.sub,
          body: `<div class="field"><label>${U.esc(label)}</label>
            <input type="${o.type || 'text'}" id="prompt-input" value="${U.esc(o.value || '')}" placeholder="${U.esc(o.placeholder || '')}" ${o.maxlength ? 'maxlength=' + o.maxlength : ''} autocomplete="off">
            ${o.hint ? `<span class="hint">${o.hint}</span>` : ''}</div>`,
          footer: `<button class="btn btn-ghost" data-action="modal-close">Annulla</button><button class="btn btn-primary" id="prompt-ok">${U.esc(o.ok || 'Salva')}</button>`,
          onMount(root) {
            const inp = root.querySelector('#prompt-input');
            setTimeout(() => inp.focus(), 60);
            const done = () => { const v = inp.value.trim(); UI.closeModal(); resolve(v || null); };
            root.querySelector('#prompt-ok').onclick = done;
            inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
          },
          onClose() { resolve(null); }
        });
      });
    },
    deviceCard(d) {
      const skin = d.skin || Store.get('settings.skin') || 'card';
      const cat = d.category;
      const vals = [];
      if (cat === 'thermostat' || cat === 'climate') {
        vals.push(`<span class="dv">Temp <b>${U.num(d.temp, 20).toFixed(1)}°</b></span>`);
        vals.push(`<span class="dv">Set <b>${U.num(d.target, 20).toFixed(1)}°</b></span>`);
      }
      if (d.brightness !== undefined && cat === 'light') vals.push(`<span class="dv">Lum <b>${d.brightness}%</b></span>`);
      if (d.on && d.power) vals.push(`<span class="dv"><b>${Math.round(d.power)}W</b></span>`);
      if (d.battery !== undefined && (cat === 'sensor' || cat === 'door' || cat === 'motion' || cat === 'lock'))
        vals.push(`<span class="dv">Bat <b>${d.battery}%</b></span>`);
      if (d.temp !== undefined && cat === 'sensor') vals.push(`<span class="dv"><b>${d.temp.toFixed(1)}°</b> ${d.humidity !== undefined ? d.humidity + '%' : ''}</span>`);
      if (d.position !== undefined && cat === 'cover') vals.push(`<span class="dv">Pos <b>${d.position}%</b></span>`);
      if (d.locked !== undefined && cat === 'lock') vals.push(`<span class="dv"><b>${d.locked ? 'Chiusa' : 'Aperta'}</b></span>`);
      if (d.brand) vals.push(`<span class="dv">${U.esc(d.brand)}</span>`);
      return `<article class="card dev-card ${d.on ? 'on' : 'off'}" data-skin="${U.esc(skin)}" data-device="${d.id}" title="${U.esc(d.name)}">
        <div class="dc-top">
          <div class="tile">${U.esc(d.icon || C.catIcon(cat))}</div>
          <div style="flex:1;min-width:0">
            <div class="dc-name">${U.esc(d.name)}</div>
            <div class="dc-room">${U.esc(roomName(d.room))} · ${U.esc(d.integration === 'tuya' ? 'Tuya' : d.integration === 'shelly' ? 'Shelly' : (d.brand || 'Locale'))}</div>
          </div>
          <div class="dev-state-pill" data-action="device-toggle" data-id="${d.id}" title="Accendi / Spegni"></div>
        </div>
        <div class="dc-vals">${vals.join('') || `<span class="dv">${d.online ? 'Online' : 'Offline'}</span>`}</div>
      </article>`;
    },
    empty(icon, title, text, actionHtml) {
      return `<div class="empty"><div class="e-ico">${icon}</div><h4>${U.esc(title)}</h4><p>${text}</p>${actionHtml || ''}</div>`;
    },
    notice(kind, text) {
      const ico = kind === 'ok' ? '✓' : kind === 'info' ? 'i' : '!';
      return `<div class="notice ${kind === 'info' ? 'info' : kind === 'ok' ? 'ok' : ''}"><span class="n-ico">${ico}</span><div>${text}</div></div>`;
    }
  };

  function roomName(id) {
    const r = Store.state.rooms.find(x => x.id === id);
    return r ? r.name : 'Senza stanza';
  }

  /* ================= DIAL TERMOSTATO ================= */
  function dialHtml(d, compact) {
    const min = 5, max = 30, val = U.num(d.target, 20);
    const pct = U.clamp((val - min) / (max - min), 0, 1);
    const R = 46, CIRC = 2 * Math.PI * R;
    const off = CIRC * (1 - pct);
    let ticks = '';
    for (let i = 0; i <= 50; i++) {
      const a = (i / 50) * 360 - 90;
      const maj = i % 5 === 0;
      const r1 = maj ? 36 : 38, r2 = 41;
      const x1 = 50 + Math.cos(a * Math.PI / 180) * r1, y1 = 50 + Math.sin(a * Math.PI / 180) * r1;
      const x2 = 50 + Math.cos(a * Math.PI / 180) * r2, y2 = 50 + Math.sin(a * Math.PI / 180) * r2;
      ticks += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" class="${maj ? 'maj' : ''}"/>`;
    }
    const modeLabel = { heat: 'Riscaldamento', cool: 'Raffrescamento', auto: 'Automatico', off: 'Spento', dry: 'Deumidifica', fan: 'Ventilazione' }[d.mode || 'heat'] || 'Riscaldamento';
    return `<div class="dial" data-device-dial="${d.id}">
      <svg viewBox="0 0 100 100">
        <defs><linearGradient id="dialGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--accent)"/><stop offset="60%" stop-color="var(--accent-2)"/><stop offset="100%" stop-color="var(--accent-3)"/>
        </linearGradient></defs>
        <g class="ticks">${ticks}</g>
        <circle class="track-bg" cx="50" cy="50" r="${R}"/>
        <circle class="track-fill" cx="50" cy="50" r="${R}" stroke-dasharray="${CIRC.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>
      </svg>
      <div class="dial-core">
        <div class="dial-temp">${U.num(d.temp, 20).toFixed(1)}<sup>°C</sup></div>
        <div class="dial-set">Impostato ${val.toFixed(1)}°</div>
        <div class="dial-mode">${modeLabel}${d.humidity !== undefined ? ' · ' + d.humidity + '% UR' : ''}</div>
      </div>
      <div class="dial-btns">
        <button class="icon-btn" data-action="temp-down" data-id="${d.id}" aria-label="Meno">−</button>
        <button class="icon-btn" data-action="device-toggle" data-id="${d.id}" aria-label="Accendi">⏻</button>
        <button class="icon-btn" data-action="temp-up" data-id="${d.id}" aria-label="Più">+</button>
      </div>
    </div>`;
  }

  /* ================= VISTE ================= */
  const Views = {};

  /* ---------- DASHBOARD ---------- */
  Views.dashboard = function () {
    const s = Store.state, st = Engine.stats(), w = Weather.current();
    const hour = new Date().getHours();
    const greet = hour < 6 ? 'Buonanotte' : hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const name = (Store.get('settings.owner') || 'Diforti Giuseppe').split(' ')[0];
    const thermo = s.devices.find(d => d.category === 'thermostat');
    const favs = s.devices.filter(d => d.favorite).slice(0, 6);
    const list = favs.length ? favs : s.devices.slice(0, 6);
    const alarm = s.settings.alarm;
    const alarmActive = alarm.mode && alarm.mode !== 'disarmed';

    return `
    <div class="grid g-hero section">
      <section class="card hero-card">
        <div class="card-head">
          <div>
            <div class="badge accent">${w.icon} ${w.temp}° · ${U.esc(w.desc)}</div>
            <h1 style="font-size:clamp(22px,3.4vw,32px);font-weight:300;letter-spacing:-.02em;margin-top:14px">
              ${greet}, <span class="hl">${U.esc(name)}</span>
            </h1>
            <p class="muted small" style="margin-top:6px">${U.date()} · ${U.time()} · Orzinuovi (BS)</p>
          </div>
          <div class="tile lg">◉</div>
        </div>
        <div class="card-foot" style="margin-top:20px">
          <button class="btn btn-primary" data-action="voice-open">◎ Parla con Casa Diforti</button>
          <button class="btn btn-ghost" data-action="go" data-view="devices">Gestisci dispositivi</button>
          <span class="badge ${Store.get('settings.voice.alwaysListening') ? 'on' : 'off'}" style="margin-left:auto">
            ${Store.get('settings.voice.alwaysListening') ? 'Assistente attivo' : 'Assistente in pausa'}
          </span>
        </div>
        <div class="kpis" style="margin-top:20px">
          <div class="kpi-card"><span class="k-lbl">Dispositivi</span><div class="k-val">${st.total}<small>totali</small></div><span class="k-ico">◈</span><span class="k-spark"></span></div>
          <div class="kpi-card"><span class="k-lbl">Attivi</span><div class="k-val" style="color:var(--accent)">${st.on}<small>on</small></div><span class="k-ico">⏻</span><span class="k-spark"></span></div>
          <div class="kpi-card"><span class="k-lbl">Potenza</span><div class="k-val">${st.power}<small>W</small></div><span class="k-ico">⚡</span><span class="k-spark"></span></div>
          <div class="kpi-card"><span class="k-lbl">Oggi</span><div class="k-val">${st.energy.toFixed(1)}<small>kWh</small></div><span class="k-ico">↯</span><span class="k-spark"></span></div>
        </div>
      </section>

      <section class="card">
        <div class="card-head">
          <div><div class="card-title">Sicurezza casa</div><div class="card-sub">Centrale allarme</div></div>
          <span class="badge ${alarmActive ? 'danger' : 'on'}">${alarmActive ? 'Inserito' : 'Disinserito'}</span>
        </div>
        <div class="card-body" style="text-align:center;padding:18px 0 6px">
          <div style="font-size:44px;color:${alarmActive ? 'var(--danger)' : 'var(--ok)'}">${alarmActive ? '⛨' : '⛉'}</div>
          <div style="font-size:16px;margin-top:8px;font-weight:600">${alarmActive ? 'Allarme inserito' : 'Allarme disinserito'}</div>
          <p class="muted small" style="margin-top:6px">${(alarm.panels || []).length ? (alarm.panels.length + ' centrali configurate') : 'Nessuna centrale configurata'}</p>
        </div>
        <div class="card-foot">
          <button class="btn btn-ghost btn-sm" data-action="go" data-view="alarm">Gestisci allarme</button>
          <button class="btn btn-ghost btn-sm" data-action="alarm-quick">${alarmActive ? 'Disinserisci' : 'Inserisci'}</button>
        </div>
      </section>
    </div>

    <div class="section">
      <div class="section-head"><h3>Termostato ambiente</h3><span class="sh-sub">${thermo ? U.esc(thermo.name) : 'Nessun termostato'}</span></div>
      ${thermo ? `<section class="card">
        <div class="thermo">
          ${dialHtml(thermo)}
          <div class="thermo-side">
            <div class="thermo-rows">
              <div class="trow"><span class="tl">Temperatura rilevata</span><span class="tv">${U.num(thermo.temp, 20).toFixed(1)} °C</span></div>
              <div class="trow"><span class="tl">Umidità relativa</span><span class="tv">${U.num(thermo.humidity, 50)} %</span></div>
              <div class="trow"><span class="tl">Programma</span><span class="tv">${thermo.mode === 'cool' ? 'Raffrescamento' : 'Riscaldamento'} · ${thermo.schedule || 'Comfort'}</span></div>
              <div class="trow"><span class="tl">Stato caldaia</span><span class="tv" style="color:${thermo.on ? 'var(--ok)' : 'var(--text-mute)'}">${thermo.on ? 'In funzione' : 'Standby'}</span></div>
            </div>
            <div class="sched">
              ${['06', '09', '12', '18', '22'].map((h, i) => `<div class="s ${new Date().getHours() >= +h && (i === 4 || new Date().getHours() < +['06', '09', '12', '18', '22'][i + 1]) ? 'now' : ''}">${h}:00<b>${[21, 20, 19.5, 21, 17.5][i]}°</b></div>`).join('')}
            </div>
            <div class="row">
              <button class="btn btn-ghost btn-sm" data-action="go" data-view="climate">Dettagli e programmazione</button>
              <button class="btn btn-ghost btn-sm" data-action="temp-mode" data-id="${thermo.id}">Cambia modo</button>
            </div>
          </div>
        </div>
      </section>` : UI.empty('🌡', 'Nessun termostato configurato',
        'Aggiungi un termostato Tuya, Shelly o di qualsiasi marca per visualizzarlo qui con il quadrante professionale.',
        '<button class="btn btn-primary" data-action="device-new" data-cat="thermostat">Aggiungi termostato</button>')}
    </div>

    <div class="section">
      <div class="section-head"><h3>Scene rapide</h3><span class="sh-sub">${s.scenes.length} scene</span></div>
      ${s.scenes.length ? `<div class="grid g-tight">${s.scenes.map(sc => `
        <button class="card" style="text-align:left" data-action="scene-run" data-id="${sc.id}">
          <div class="row" style="gap:10px">
            <div class="tile sm">${sc.icon || '✨'}</div>
            <div><div class="card-title" style="font-size:13px">${U.esc(sc.name)}</div>
            <div class="card-sub">${(sc.actions || []).length} azioni</div></div>
          </div>
        </button>`).join('')}</div>` : UI.empty('✨', 'Nessuna scena', 'Le scene permettono di attivare più dispositivi con un tocco o un comando vocale.',
          '<button class="btn btn-primary" data-action="scene-new">Crea la prima scena</button>')}
    </div>

    <div class="section">
      <div class="section-head"><h3>Dispositivi</h3><button class="btn btn-ghost btn-sm" data-action="go" data-view="devices">Tutti →</button></div>
      ${list.length ? `<div class="grid g-auto">${list.map(UI.deviceCard).join('')}</div>` : UI.empty('◈', 'Nessun dispositivo',
        'Collega Tuya o Shelly, oppure inserisci manualmente qualsiasi dispositivo smart home: telecamere, sensori, centrali di allarme, termostati, serrature e altro.',
        '<div class="row" style="justify-content:center"><button class="btn btn-primary" data-action="go" data-view="integrations">Collega Tuya / Shelly</button><button class="btn btn-ghost" data-action="device-new">Inserimento manuale</button></div>')}
    </div>

    <div class="section">
      <div class="section-head"><h3>Stanze</h3><span class="sh-sub">${s.rooms.length} ambienti</span></div>
      <div class="grid g-tight">
        ${s.rooms.map(r => `
        <button class="card room-card" data-action="room-open" data-id="${r.id}">
          <div class="room-visual">${r.icon || '🏠'}</div>
          <div class="room-body">
            <div class="card-title">${U.esc(r.name)}</div>
            <div class="card-sub">${Engine.byRoom(r.id).length} dispositivi · ${Engine.byRoom(r.id).filter(d => d.on).length} attivi</div>
          </div>
        </button>`).join('')}
      </div>
    </div>

    ${s.cameras.length ? `<div class="section">
      <div class="section-head"><h3>Videosorveglianza</h3><button class="btn btn-ghost btn-sm" data-action="go" data-view="cameras">Tutte →</button></div>
      <div class="grid g-3">${s.cameras.slice(0, 3).map(cam => `
        <article class="card cam-card ${cam.on ? '' : 'cam-off'}" data-action="camera-open" data-id="${cam.id}">
          <div class="cam-feed"><img src="${U.esc(cam.snapshot || '')}" alt="" onerror="this.style.display='none'"><div class="cam-scan"></div>
          <span class="cam-live">LIVE</span><span class="cam-time">${U.timeSec()}</span></div>
          <div class="cam-body"><div class="card-title" style="font-size:13px">${U.esc(cam.name)}</div>
          <div class="card-sub">${U.esc(cam.brand)} · ${U.esc(roomName(cam.room))}</div></div>
        </article>`).join('')}</div>
    </div>` : ''}

    <div class="section">
      <div class="section-head"><h3>Attività recente</h3><button class="btn btn-ghost btn-sm" data-action="go" data-view="hall">Registro completo →</button></div>
      <div class="table-wrap"><table><thead><tr><th>Data</th><th>Azione</th><th>Oggetto</th><th>Dettaglio</th></tr></thead><tbody>
        ${s.journal.slice(0, 6).map(j => `<tr><td class="td-mono">${U.dt(j.ts)}</td><td>${U.esc(j.action)}</td><td>${U.esc(j.target)}</td><td class="muted">${U.esc(j.detail)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted" style="text-align:center;padding:20px">Nessuna attività registrata</td></tr>'}
      </tbody></table></div>
    </div>`;
  };

  /* ---------- STANZE ---------- */
  Views.rooms = function () {
    const s = Store.state;
    return `<div class="section">
      <div class="section-head"><h3>Ambienti della casa</h3>
        <div class="row"><button class="btn btn-ghost btn-sm" data-action="room-new">+ Nuova stanza</button></div></div>
      <div class="grid g-auto">
        ${s.rooms.map(r => {
          const ds = Engine.byRoom(r.id);
          return `<article class="card room-card" data-action="room-open" data-id="${r.id}">
            <div class="room-visual" style="background:linear-gradient(150deg,${r.color}44,${r.color}11)">${r.icon || '🏠'}</div>
            <div class="room-body">
              <div class="row-between"><div class="card-title">${U.esc(r.name)}</div>
                <span class="badge ${ds.filter(d => d.on).length ? 'accent' : ''}">${ds.filter(d => d.on).length}/${ds.length}</span></div>
              <div class="card-sub">${ds.map(d => U.esc(d.name)).slice(0, 3).join(', ') || 'Nessun dispositivo'}</div>
              <div class="row" style="margin-top:12px">
                <button class="btn btn-ghost btn-sm" data-action="room-edit" data-id="${r.id}">Modifica</button>
                <button class="btn btn-ghost btn-sm" data-action="device-new" data-room="${r.id}">+ Dispositivo</button>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>
    </div>`;
  };

  /* ---------- DISPOSITIVI ---------- */
  Views.devices = function () {
    const s = Store.state;
    const cats = Array.from(new Set(s.devices.map(d => d.category)));
    return `
    <div class="section">
      <div class="row" style="margin-bottom:16px">
        <div class="search"><input type="search" id="dev-search" placeholder="Cerca per nome, marca, stanza…"></div>
        <div class="segmented" id="dev-filter">
          <button class="active" data-cat="all">Tutti (${s.devices.length})</button>
          ${cats.map(c => `<button data-cat="${c}">${C.catName(c)} (${s.devices.filter(d => d.category === c).length})</button>`).join('')}
        </div>
        <button class="btn btn-primary" data-action="device-new">+ Aggiungi dispositivo</button>
      </div>
      <div id="dev-grid">${s.devices.length ? `<div class="grid g-auto">${s.devices.map(UI.deviceCard).join('')}</div>` :
        UI.empty('◈', 'Nessun dispositivo inserito',
          'Puoi importare i tuoi dispositivi Tuya e Shelly dalle integrazioni, oppure inserirne uno manualmente specificando marca, modello, protocollo e IP.',
          '<div class="row" style="justify-content:center"><button class="btn btn-primary" data-action="go" data-view="integrations">Importa Tuya / Shelly</button><button class="btn btn-ghost" data-action="device-new">Inserimento manuale</button></div>')}</div>
    </div>`;
  };

  /* ---------- TERMOSTATI ---------- */
  Views.climate = function () {
    const s = Store.state;
    const list = s.devices.filter(d => d.category === 'thermostat' || d.category === 'climate');
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Clima e termostati</h3></div>
        <button class="btn btn-primary" data-action="device-new" data-cat="thermostat">+ Aggiungi termostato</button>
      </div>
      ${!list.length ? UI.empty('🌡', 'Nessun termostato',
        'Inserisci un termostato Tuya, Shelly, Nest, tado°, BTicino, Netatmo, Honeywell o di qualsiasi altra marca. Ogni termostato avrà il suo quadrante grafico personalizzabile.',
        '<button class="btn btn-primary" data-action="device-new" data-cat="thermostat">Aggiungi termostato</button>') :
        list.map(d => `<section class="card section" style="margin-bottom:18px">
          <div class="card-head" style="margin-bottom:10px">
            <div><div class="card-title">${U.esc(d.name)}</div><div class="card-sub">${U.esc(d.brand)} · ${U.esc(roomName(d.room))} · ${U.esc(d.protocol || 'wifi')}</div></div>
            <span class="badge ${d.on ? 'on' : 'off'}">${d.on ? 'In funzione' : 'Spento'}</span>
          </div>
          <div class="thermo">
            ${dialHtml(d)}
            <div class="thermo-side">
              <div class="thermo-rows">
                <div class="trow"><span class="tl">Temperatura attuale</span><span class="tv">${U.num(d.temp, 20).toFixed(1)} °C</span></div>
                <div class="trow"><span class="tl">Setpoint</span><span class="tv">${U.num(d.target, 20).toFixed(1)} °C</span></div>
                <div class="trow"><span class="tl">Modo</span><span class="tv">${U.esc(d.mode || 'heat')}</span></div>
                <div class="trow"><span class="tl">Ventola</span><span class="tv">${U.esc(d.fan || 'auto')}</span></div>
                <div class="trow"><span class="tl">Batteria</span><span class="tv">${d.battery !== undefined ? d.battery + '%' : 'Alimentato'}</span></div>
              </div>
              <div class="row">
                <div class="segmented">${['heat', 'cool', 'auto', 'off'].map(m => `<button class="${(d.mode || 'heat') === m ? 'active' : ''}" data-action="temp-mode-set" data-id="${d.id}" data-mode="${m}">${m}</button>`).join('')}</div>
              </div>
              <div class="row">
                <button class="btn btn-ghost btn-sm" data-action="device-open" data-id="${d.id}">Configura</button>
                <button class="btn btn-ghost btn-sm" data-action="device-skin" data-id="${d.id}">Grafica</button>
                <button class="btn btn-ghost btn-sm" data-action="temp-sched" data-id="${d.id}">Programmazione</button>
              </div>
            </div>
          </div>
        </section>`).join('')}
    </div>`;
  };

  /* ---------- TELECAMERE ---------- */
  Views.cameras = function () {
    const cams = Store.state.cameras;
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Videosorveglianza</h3><span class="sh-sub">${cams.length} telecamere</span></div>
        <button class="btn btn-primary" data-action="camera-new">+ Aggiungi telecamera</button>
      </div>
      ${!cams.length ? UI.empty('📹', 'Nessuna telecamera',
        'Aggiungi telecamere IP di qualsiasi marca (Hikvision, Dahua, Axis, Reolink, Tapo, Imou, Ezviz, UniFi…). Inserisci URL RTSP o snapshot per la visualizzazione nel pannello.',
        '<button class="btn btn-primary" data-action="camera-new">Aggiungi telecamera</button>') :
        `<div class="grid g-3">${cams.map(cam => `
        <article class="card cam-card ${cam.on ? '' : 'cam-off'}">
          <div class="cam-feed" data-action="camera-open" data-id="${cam.id}">
            <img src="${U.esc(cam.snapshot || '')}" alt="" onerror="this.style.display='none'">
            <div class="cam-scan"></div>
            <span class="cam-live">${cam.on ? 'LIVE' : 'OFF'}</span>
            <span class="cam-time">${U.timeSec()}</span>
          </div>
          <div class="cam-body">
            <div class="row-between">
              <div><div class="card-title" style="font-size:13px">${U.esc(cam.name)}</div>
              <div class="card-sub">${U.esc(cam.brand)} · ${U.esc(roomName(cam.room))}</div></div>
              <span class="badge ${cam.on ? 'on' : 'off'}">${cam.on ? 'Online' : 'Offline'}</span>
            </div>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-ghost btn-sm" data-action="camera-open" data-id="${cam.id}">Apri</button>
              <button class="btn btn-ghost btn-sm" data-action="camera-edit" data-id="${cam.id}">Configura</button>
            </div>
          </div>
        </article>`).join('')}</div>`}
    </div>`;
  };

  /* ---------- ALLARME ---------- */
  Views.alarm = function () {
    const a = Store.get('settings.alarm');
    const sensors = a.sensors || [];
    const panels = a.panels || [];
    const armed = a.mode !== 'disarmed';
    const labels = { disarmed: 'Disinserito', armed: 'Inserito totale', home: 'Inserito parziale', night: 'Inserito notte' };
    const zones = sensors.concat(panels.filter(p => p.isPanel).map(p => ({ id: p.id, name: p.name, type: 'Centrale', zone: 0 })));
    return `<div class="section">
      <div class="grid g-hero">
        <section class="card hero-card">
          <div class="alarm-hero">
            <div class="arm-circle ${armed ? 'armed' : ''}">
              <div class="arm-shield">${armed ? '⛨' : '⛉'}</div>
              <div class="arm-state">${labels[a.mode] || 'Disinserito'}</div>
              <div class="arm-sub">${armed ? 'Protezione attiva' : 'Impianto a riposo'}</div>
            </div>
            <div class="thermo-side">
              ${UI.notice('warn', '<b>Nota importante:</b> questa schermata gestisce solo lo stato dimostrativo locale. Inserire marca, IP e modello non crea un’integrazione con la centrale e non attiva sirene o sensori reali. Non usare questa schermata come sistema di sicurezza certificato.')}
              <div class="row">
                <button class="btn btn-primary" data-action="alarm-arm-menu">${armed ? 'Disinserisci' : 'Inserisci allarme'}</button>
                <button class="btn btn-ghost" data-action="alarm-test">Simula test</button>
              </div>
              <div class="thermo-rows" style="margin-top:6px">
                <div class="trow"><span class="tl">Ritardo uscita</span><span class="tv">${a.exitDelay} s</span></div>
                <div class="trow"><span class="tl">Ritardo ingresso</span><span class="tv">${a.entryDelay} s</span></div>
                <div class="trow"><span class="tl">Sirena automatica</span><span class="tv">${a.sirenOnAlarm ? 'Sì' : 'No'}</span></div>
                <div class="trow"><span class="tl">Notifiche push</span><span class="tv">${a.notifyPush ? 'Attive' : 'Disattivate'}</span></div>
              </div>
              <p class="small muted">Codice allarme: <span class="hl">${a.codeChanged ? 'personalizzato' : '000000 (predefinito)'}</span> · modificabile in Impostazioni → Sicurezza</p>
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div><div class="card-title">Centrali di allarme</div><div class="card-sub">Inserite da te · ${panels.length}</div></div>
            <button class="btn btn-ghost btn-sm" data-action="panel-new">+ Centrale</button></div>
          <div class="card-body" style="margin-top:12px">
            ${!panels.length ? `<div class="empty" style="padding:22px 14px">
              <div class="e-ico">🛡</div><h4>Nessuna centrale inserita</h4>
              <p>Questa piattaforma non crea centrali di esempio: inserisci tu marca, modello, numero zone, IP e protocollo della tua centrale reale.</p>
              <button class="btn btn-primary" data-action="panel-new">Inserisci la mia centrale</button></div>` :
              panels.map(p => `<div class="zone-row">
                <span class="tile sm">🛡</span>
                <div style="flex:1"><div class="z-name">${U.esc(p.name)}</div>
                <div class="z-type">${U.esc(p.brand)} · ${U.esc(p.model || '')} · ${U.esc(p.protocol || '')}</div></div>
                <span class="badge ${p.online ? 'on' : 'off'}">${p.online ? 'Online' : 'Offline'}</span>
                <button class="icon-btn" style="width:30px;height:30px;font-size:12px" data-action="panel-edit" data-id="${p.id}">⚙</button>
                <button class="icon-btn" style="width:30px;height:30px;font-size:12px" data-action="panel-del" data-id="${p.id}">✕</button>
              </div>`).join('')}
          </div>
        </section>
      </div>
    </div>

    <div class="grid g-2 section">
      <section class="card">
        <div class="card-head"><div><div class="card-title">Zone e sensori</div><div class="card-sub">${sensors.length} zone</div></div>
          <button class="btn btn-ghost btn-sm" data-action="zone-new">+ Zona</button></div>
        <div class="card-body" style="margin-top:12px">
          ${!zones.length ? `<p class="small muted" style="padding:10px 0">Nessuna zona configurata. Aggiungi sensori o zone della tua centrale per monitorarle qui.</p>` :
            zones.map(z => `<div class="zone-row ${z.alarm ? 'alarm' : ''}">
              <span class="tile sm">${z.type === 'Centrale' ? '🛡' : '📡'}</span>
              <div class="z-name">${U.esc(z.name)}</div>
              <span class="z-type">${U.esc(z.type || 'Sensore')}${z.zone ? ' · Z' + z.zone : ''}</span>
              <span class="badge ${z.alarm ? 'danger' : z.open ? 'warn' : 'on'}">${z.alarm ? 'Allarme' : z.open ? 'Aperto' : 'Riposo'}</span>
              <button class="icon-btn" style="width:30px;height:30px;font-size:12px" data-action="zone-del" data-id="${z.id}">✕</button>
            </div>`).join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-head"><div><div class="card-title">Eventi allarme</div><div class="card-sub">Ultimi eventi</div></div>
          <button class="btn btn-ghost btn-sm" data-action="alarm-events-clear">Pulisci</button></div>
        <div class="card-body" style="margin-top:12px">
          ${!(a.events || []).length ? `<p class="small muted" style="padding:10px 0">Nessun evento registrato.</p>` :
            `<div class="table-wrap" style="border:0;background:transparent"><table style="min-width:0"><tbody>
              ${a.events.slice(0, 8).map(e => `<tr><td class="td-mono" style="width:110px">${U.dt(e.ts)}</td><td>${U.esc(e.text)}</td>
              <td style="width:70px"><span class="badge ${e.level === 'alarm' ? 'danger' : e.level === 'warn' ? 'warn' : 'on'}">${e.level || 'info'}</span></td></tr>`).join('')}
            </tbody></table></div>`}
        </div>
      </section>
    </div>

    <div class="section">
      <div class="section-head"><h3>Accesso rapido tastierino</h3><span class="sh-sub">Inserimento / disinserimento con codice</span></div>
      <section class="card">
        <div class="row" style="gap:22px;align-items:flex-start;flex-wrap:wrap">
          <div style="flex:1;min-width:260px">
            <div class="code-dots" id="alarm-dots">${Array.from({ length: 6 }).map(() => '<i></i>').join('')}</div>
            <div class="keypad" id="alarm-keypad">
              ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-key="${n}">${n}</button>`).join('')}
              <button data-key="clear">C</button><button data-key="0">0</button><button data-key="ok" style="color:var(--accent)">✓</button>
            </div>
            <p class="small muted" style="margin-top:12px;text-align:center">Codice predefinito <b>000000</b> · personalizzabile in Impostazioni → Sicurezza</p>
          </div>
          <div style="flex:1;min-width:260px">
            ${UI.notice('info', 'Puoi anche disinserire a voce: di’ <b>“Casa Diforti, disinserisci l’allarme”</b> e pronuncia il codice. L’assistente conferma solo una volta, senza rispondere in continuazione.')}
            <div class="divider"></div>
            <div class="row">
              <button class="btn btn-ghost" data-action="alarm-set-code">Modifica codice allarme</button>
              <button class="btn btn-ghost" data-action="go" data-view="settings">Sicurezza</button>
            </div>
          </div>
        </div>
      </section>
    </div>`;
  };

  /* ---------- ENERGIA (parte 2) ---------- */
  window.DifortiUI = UI;
  window.DifortiViews = Views;
  window.DifortiHelpers = { dialHtml, roomName };
})();
