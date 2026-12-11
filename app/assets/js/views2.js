/* =====================================================================
   CASA DIFORTI — VISTE (parte 2)
   Energia · Assistente · Integrazioni · Marche · Registro · Impostazioni
   Download · Guida
   ===================================================================== */
(function () {
  'use strict';
  const C = window.DifortiCore, U = C.U, Store = C.Store;
  const I = window.DifortiIntegrations;
  const Engine = I.Engine, Tuya = I.Tuya, Shelly = I.Shelly, Bridge = I.Bridge;
  const UI = window.DifortiUI, Views = window.DifortiViews, roomName = window.DifortiHelpers.roomName;

  function sparkline(values, color) {
    const w = 100, h = 32;
    if (!values.length) return '';
    const max = Math.max.apply(null, values) || 1;
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / max) * (h - 4) - 2}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:32px;overflow:visible">
      <polyline points="${pts}" fill="none" stroke="${color || 'var(--accent)'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <polyline points="0,${h} ${pts} ${w},${h}" fill="${color || 'var(--accent)'}" opacity=".12" stroke="none"/></svg>`;
  }

  /* ---------- ENERGIA ---------- */
  Views.energy = function () {
    const st = Engine.stats();
    const price = U.num(Store.get('settings.priceKwh'), 0.32);
    const byRoom = Store.state.rooms.map(r => {
      const ds = Engine.byRoom(r.id).filter(d => d.on);
      return { name: r.name, power: ds.reduce((s, d) => s + U.num(d.power, 0), 0) };
    }).sort((a, b) => b.power - a.power);
    const totalRoom = byRoom.reduce((s, x) => s + x.power, 0) || 1;
    const month = Array.from({ length: 24 }, (_, h) => {
      const base = h < 6 ? 0.4 : h < 8 ? 1.1 : h < 18 ? 0.75 : h < 23 ? 1.9 : 0.8;
      return U.round1(st.energy * base * 0.42 + 0.15);
    });
    const meters = Store.state.devices.filter(d => d.category === 'meter' || U.num(d.power, 0) > 0);
    return `<div class="section">
      <div class="kpis" style="margin-bottom:18px">
        <div class="kpi-card"><span class="k-lbl">Potenza istantanea</span><div class="k-val">${st.power}<small>W</small></div><span class="k-ico">⚡</span></div>
        <div class="kpi-card"><span class="k-lbl">Consumo oggi</span><div class="k-val">${st.energy.toFixed(1)}<small>kWh</small></div><span class="k-ico">↯</span></div>
        <div class="kpi-card"><span class="k-lbl">Costo oggi</span><div class="k-val">${U.euro(st.energy * price)}</div><span class="k-ico">€</span></div>
        <div class="kpi-card"><span class="k-lbl">Previsione mese</span><div class="k-val">${U.euro(st.energy * price * 30)}</div><span class="k-ico">◷</span></div>
      </div>

      <div class="grid g-hero">
        <section class="card">
          <div class="card-head"><div><div class="card-title">Curva di carico 24h</div><div class="card-sub">Stima consumo orario</div></div>
            <span class="badge accent">${U.kwh(month.reduce((a, b) => a + b, 0))}</span></div>
          <div class="card-body" style="margin-top:16px">
            <div style="display:flex;align-items:flex-end;gap:3px;height:150px">
              ${month.map((v, h) => `<div title="${h}:00 · ${v} kWh" style="flex:1;background:linear-gradient(180deg,var(--accent),color-mix(in srgb,var(--accent-2) 60%,transparent));height:${U.clamp((v / Math.max.apply(null, month)) * 100, 4, 100)}%;border-radius:4px 4px 2px 2px;opacity:${h === new Date().getHours() ? 1 : .68}"></div>`).join('')}
            </div>
            <div class="row-between muted" style="margin-top:8px;font-size:10px"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><div class="card-title">Ripartizione per stanza</div></div>
          <div class="card-body" style="margin-top:14px">
            ${byRoom.map(r => `<div style="margin-bottom:11px">
              <div class="row-between" style="font-size:12px;margin-bottom:5px"><span class="muted">${U.esc(r.name)}</span><span><b>${Math.round(r.power)} W</b></span></div>
              <div class="progress"><span style="width:${U.clamp(r.power / totalRoom * 100, 2, 100)}%"></span></div>
            </div>`).join('')}
          </div>
        </section>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>Dispositivi con misura</h3><span class="sh-sub">Consumi per dispositivo</span></div>
      <div class="table-wrap"><table><thead><tr><th>Dispositivo</th><th>Stanza</th><th>Stato</th><th>Potenza</th><th>Corrente</th><th>Energia</th><th>Costo stimato</th></tr></thead><tbody>
        ${meters.length ? meters.map(d => `<tr>
          <td><b>${U.esc(d.name)}</b><div class="small muted">${U.esc(d.brand)}</div></td>
          <td class="muted">${U.esc(roomName(d.room))}</td>
          <td><span class="badge ${d.on ? 'on' : 'off'}">${d.on ? 'ON' : 'OFF'}</span></td>
          <td class="td-mono">${Math.round(U.num(d.power, 0))} W</td>
          <td class="td-mono">${(U.num(d.power, 0) / 230).toFixed(2)} A</td>
          <td class="td-mono">${U.kwh(U.num(d.energy, 0))}</td>
          <td class="td-mono">${U.euro(U.num(d.energy, 0) * price)}</td>
        </tr>`).join('') : '<tr><td colspan="7" class="muted" style="text-align:center;padding:22px">Nessun misuratore. Aggiungi prese Shelly PM, Tuya con metering o meter Modbus.</td></tr>'}
      </tbody></table></div>
    </div>`;
  };

  /* ---------- ASSISTENTE ---------- */
  Views.assistant = function () {
    const v = Store.get('settings.voice');
    const cmds = [
      ['Accendi la luce del soggiorno', 'luce accesa'],
      ['Spegni tutte le luci', 'tutte le luci spente'],
      ['Imposta il termostato a 21 gradi', 'setpoint aggiornato'],
      ['Che temperatura c’è in casa?', 'lettura sensori'],
      ['Inserisci l’allarme', 'richiesta codice'],
      ['Disinserisci l’allarme codice 000000', 'allarme disinserito'],
      ['Mostra le telecamere', 'apertura vista'],
      ['Attiva scena Notte', 'scena eseguita'],
      ['Quanta energia ho consumato oggi?', 'report energia'],
      ['Spegni lo schermo', 'screensaver'],
      ['Ingrandisci lo schermo', 'fullscreen']
    ];
    return `<div class="grid g-hero section">
      <section class="card hero-card">
        <div class="card-head"><div><div class="card-title">Assistente vocale Casa Diforti</div>
          <div class="card-sub">Comandi vocali nel browser · ascolto disponibile quando l’app è attiva</div></div>
          <span class="badge ${v.enabled ? 'on' : 'off'}">${v.enabled ? 'Attivo' : 'Disattivato'}</span></div>
        <div class="card-body" style="margin-top:16px">
          <div class="row" style="gap:12px">
            <div class="tile lg">◎</div>
            <div>
              <div style="font-size:20px;font-weight:300">“${U.esc(v.wakeWord || 'Casa Diforti')}”</div>
              <div class="small muted">Parola di attivazione · sensibilità ${v.sensitivity || 88}%</div>
            </div>
          </div>
          <div class="row" style="margin-top:18px">
            <button class="btn btn-primary" data-action="voice-open">Avvia microfono</button>
            <button class="btn btn-ghost" data-action="voice-test">Test riconoscimento</button>
            <button class="btn btn-ghost" data-action="voice-stop">Pausa ascolto</button>
          </div>
          <div class="divider"></div>
          <div class="row">
            <label class="switch"><input type="checkbox" data-setting="voice.alwaysListening" ${v.alwaysListening ? 'checked' : ''}><span class="track"></span><span class="sw-label">Ascolto continuo</span></label>
            <label class="switch"><input type="checkbox" data-setting="voice.speakReplies" ${v.speakReplies ? 'checked' : ''}><span class="track"></span><span class="sw-label">Risposta vocale</span></label>
            <label class="switch"><input type="checkbox" data-setting="voice.replyOnce" ${v.replyOnce ? 'checked' : ''}><span class="track"></span><span class="sw-label">Rispondi una sola volta</span></label>
          </div>
          <div class="field" style="margin-top:16px">
            <label>Sensibilità microfono</label>
            <input type="range" min="20" max="100" value="${v.sensitivity || 88}" data-setting-range="voice.sensitivity" style="--p:${v.sensitivity || 88}%">
            <span class="hint">Più alta = rileva la voce anche da lontano e in ambienti rumorosi. Valore consigliato: 85–95.</span>
          </div>
          <div class="field">
            <label>Soglia rumore (calibrazione)</label>
            <input type="range" min="1" max="60" value="${Math.round((v.noiseFloor || 0.012) * 1000)}" data-setting-range="voice.noiseRaw" style="--p:${Math.round((v.noiseFloor || 0.012) * 1000 / 60 * 100)}%">
            <span class="hint">Riduci se l’assistente si attiva da solo; aumenta se non sente la voce.</span>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-head"><div class="card-title">Comandi disponibili</div><span class="badge">${cmds.length}</span></div>
        <div class="card-body" style="margin-top:8px">
          <div class="list-clean" style="max-height:430px;overflow:auto">
            ${cmds.map(c => `<li style="display:flex;flex-direction:column;gap:2px;padding:7px 0;border-bottom:1px solid rgba(140,190,255,.07)">
              <span style="color:var(--text)">“${U.esc(c[0])}”</span><span class="small muted">→ ${U.esc(c[1])}</span></li>`).join('')}
          </div>
        </div>
      </section>
    </div>

    <div class="section">
      <div class="section-head"><h3>Come funziona il riconoscimento</h3></div>
      ${UI.notice('info', `L’assistente usa le API vocali offerte dal browser: disponibilità, accuratezza e trattamento dell’audio dipendono da browser e sistema operativo; alcuni inviano l’audio al proprio servizio. Casa Diforti non riceve né archivia registrazioni. Concedi il permesso microfono e mantieni questa pagina aperta e in primo piano: i browser mobili possono sospendere l’ascolto in background o a schermo bloccato. Wake word e anti-ripetizione sono best effort, non un dispositivo always-on certificato.`)}
    </div>`;
  };

  /* ---------- INTEGRAZIONI ---------- */
  Views.integrations = function () {
    const t = Store.get('settings.tuya'), sh = Store.get('settings.shelly'), it = Store.get('settings.integrations');
    return `
    <div class="section">
      <div class="section-head"><h3>Tuya / Smart Life</h3>
        <span class="badge ${t.configured ? 'on' : 'off'}">${t.configured ? 'Configurato' : 'Da configurare'}</span></div>
      <div class="grid g-2">
        <section class="card">
          <div class="card-head"><div class="row" style="gap:11px"><div class="tile">☁</div>
            <div><div class="card-title">Credenziali Tuya Cloud</div><div class="card-sub">IoT Platform · Access ID / Secret</div></div></div>
            <span class="badge accent">${(Tuya.regions[t.region] || Tuya.regions.eu).name}</span></div>
          <div class="card-body">
            <div class="form-grid" style="margin-top:14px">
              <div class="field full"><label>Client ID (Access ID)</label>
                <input type="text" id="tuya-client" value="${U.esc(t.clientId)}" placeholder="es. a1b2c3d4e5f6g7h8i9l0" autocomplete="off"></div>
              <div class="field full"><label>Client Secret (Access Secret)</label>
                <input type="password" id="tuya-secret" placeholder="${t.configured ? 'Salvato (••••)' : 'Inserisci il secret'}" autocomplete="off"></div>
              <div class="field"><label>Regione</label>
                <select id="tuya-region">
                  ${Object.keys(Tuya.regions).map(k => `<option value="${k}" ${t.region === k ? 'selected' : ''}>${Tuya.regions[k].name}</option>`).join('')}
                </select></div>
              <div class="field"><label>Endpoint</label><input type="text" value="${U.esc(Tuya.endpoint(t.region))}" readonly></div>
            </div>
            <div class="row">
              <button class="btn btn-primary" data-action="tuya-save">Salva credenziali</button>
              <button class="btn btn-ghost" data-action="tuya-test">Verifica connessione</button>
            </div>
            <div class="divider"></div>
            <p class="small muted">Procedura: <b>iot.tuya.com</b> → Cloud → Development → Create Cloud Project → ottieni <span class="mono">Access ID</span> e <span class="mono">Access Secret</span> → Devices → Link Tuya App Account → il tuo account Smart Life.</p>
            <div id="tuya-result" style="margin-top:12px"></div>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><div class="row" style="gap:11px"><div class="tile">◈</div>
            <div><div class="card-title">Dispositivi Tuya</div><div class="card-sub">${t.devices} importati · ultima sincronizzazione ${t.lastSync ? U.dt(t.lastSync) : '—'}</div></div></div>
            <button class="btn btn-ghost btn-sm" data-action="tuya-sync">Sincronizza</button></div>
          <div class="card-body" style="margin-top:12px">
            <div class="thermo-rows">
              <div class="trow"><span class="tl">Stato account</span><span class="tv">${t.linked ? 'Collegato' : 'Non collegato'}</span></div>
              <div class="trow"><span class="tl">Proxy API sicuro</span><span class="tv">${Tuya.hasProxy() ? 'Attivo' : 'Non attivo'}</span></div>
              <div class="trow"><span class="tl">Dispositivi censiti</span><span class="tv">${Store.state.devices.filter(d => d.integration === 'tuya').length}</span></div>
            </div>
            ${Tuya.hasProxy() ? UI.notice('ok', 'Server Docker rilevato: le chiamate Tuya vengono firmate lato server (HMAC-SHA256) e il Client Secret non passa mai in chiaro nel browser.') :
              UI.notice('info', 'Senza server Docker la firma HMAC-SHA256 viene calcolata localmente e verificata, ma la chiamata cloud può essere bloccata dal CORS del browser. Avvia <span class="mono">docker compose up -d</span> per l’integrazione completa.')}
            <div class="divider"></div>
            <button class="btn btn-ghost btn-block" data-action="tuya-import">Importa dispositivi in questa piattaforma</button>
            <div class="code-block">${U.esc(Store.get('settings.tuya.clientId') ? 'https://' + ((Tuya.regions[t.region] || Tuya.regions.eu).host.replace('https://', '')) : 'https://openapi.tuyaeu.com')}<button class="copy" data-action="copy" data-text>copia</button></div>
          </div>
        </section>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>Shelly (Allterco)</h3>
        <span class="badge ${sh.configured ? 'on' : 'off'}">${sh.configured ? 'Configurato' : 'Da configurare'}</span></div>
      <div class="grid g-2">
        <section class="card">
          <div class="card-head"><div class="row" style="gap:11px"><div class="tile">⬡</div>
            <div><div class="card-title">Configurazione Shelly</div><div class="card-sub">Gen1 HTTP · Gen2/Gen3 RPC · locale o cloud</div></div></div></div>
          <div class="card-body">
            <div class="form-grid" style="margin-top:14px">
              <div class="field"><label>Modalità</label>
                <select id="shelly-mode">
                  <option value="local" ${sh.mode === 'local' ? 'selected' : ''}>Locale (LAN) — consigliata</option>
                  <option value="cloud" ${sh.mode === 'cloud' ? 'selected' : ''}>Cloud (shelly.cloud)</option>
                </select></div>
              <div class="field"><label>Server / IP gateway</label>
                <input type="text" id="shelly-server" value="${U.esc(sh.server)}" placeholder="es. 192.168.1.0/24 oppure 192.168.1.50"></div>
              <div class="field"><label>Username</label><input type="text" id="shelly-user" value="${U.esc(sh.username || 'admin')}"></div>
              <div class="field"><label>Password</label><input type="password" id="shelly-pass" placeholder="${sh.passwordMasked || 'nessuna'}"></div>
            </div>
            <div class="row">
              <button class="btn btn-primary" data-action="shelly-save">Salva configurazione</button>
              <button class="btn btn-ghost" data-action="shelly-discover">Scansiona rete locale</button>
            </div>
            <div id="shelly-result" style="margin-top:12px"></div>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><div class="card-title">Dispositivi Shelly</div>
            <button class="btn btn-ghost btn-sm" data-action="shelly-add">+ Inserisci IP</button></div>
          <div class="card-body" style="margin-top:12px">
            <div class="table-wrap" style="border:0;background:transparent"><table style="min-width:0">
              <thead><tr><th>Nome</th><th>IP</th><th>Gen</th><th>Stato</th><th></th></tr></thead><tbody>
              ${Store.state.devices.filter(d => d.integration === 'shelly').map(d => `<tr>
                <td>${U.esc(d.name)}</td><td class="td-mono">${U.esc(d.ip || '—')}</td><td class="td-mono">G${d.gen || 1}</td>
                <td><span class="badge ${d.online ? 'on' : 'off'}">${d.online ? 'ON' : 'OFF'}</span></td>
                <td style="text-align:right"><button class="btn btn-ghost btn-sm" data-action="device-open" data-id="${d.id}">⚙</button></td>
              </tr>`).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:18px">Nessun dispositivo Shelly inserito</td></tr>'}
            </tbody></table></div>
            <p class="small muted" style="margin-top:12px">Aggiungi i dispositivi Shelly indicando l’indirizzo IP: la piattaforma usa <span class="mono">/status</span> e <span class="mono">/rpc/Shelly.GetStatus</span> per pilotarli direttamente in LAN, senza cloud.</p>
          </div>
        </section>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>Altri ecosistemi supportati</h3><span class="sh-sub">Compatibilità multi-standard</span></div>
      <div class="grid g-3">
        ${[
          ['homeassistant', 'Home Assistant', 'MQTT · REST · Webhook', '⌂'],
          ['mqtt', 'MQTT Broker', 'Mosquitto · TLS · bridge', '⇄'],
          ['matter', 'Matter / Thread', 'CSA standard · controller', '◈'],
          ['alexa', 'Amazon Alexa', 'Smart Home Skill', 'A'],
          ['google', 'Google Home', 'Home Graph API', 'G'],
          ['homekit', 'Apple HomeKit', 'HAP · Matter bridge', '']
        ].map(([k, name, sub, ico]) => {
          const cfg = it[k] || {};
          const on = !!cfg.enabled;
          return `<section class="card">
            <div class="card-head"><div class="row" style="gap:10px"><div class="tile sm">${ico}</div>
              <div><div class="card-title" style="font-size:13px">${name}</div><div class="card-sub">${sub}</div></div></div>
              <label class="switch"><input type="checkbox" data-integration="${k}" ${on ? 'checked' : ''}><span class="track"></span></label></div>
            <div class="card-body" style="margin-top:10px"><p class="small muted">${on ? 'Abilitato — configura i parametri nella sezione dedicata.' : 'Non abilitato.'}</p></div>
          </section>`;
        }).join('')}
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>Protocolli professionali</h3></div>
      <div class="grid g-2">
        <section class="card"><div class="card-head"><div class="card-title">KNX</div><span class="badge ${it.knx.enabled ? 'on' : 'off'}">${it.knx.enabled ? 'Attivo' : 'Off'}</span></div>
          <div class="card-body"><div class="field"><label>Gateway KNX (IP)</label><input type="text" data-integration-field="knx.gateway" value="${U.esc(it.knx.gateway)}" placeholder="192.168.1.100"></div>
          <p class="small muted">Importazione gruppi: 1/1/1, 2/2/2… L’app mappa i gruppi KNX in dispositivi Diforti.</p></div></section>
        <section class="card"><div class="card-head"><div class="card-title">Modbus TCP</div><span class="badge ${it.modbus.enabled ? 'on' : 'off'}">${it.modbus.enabled ? 'Attivo' : 'Off'}</span></div>
          <div class="card-body"><div class="form-grid">
            <div class="field"><label>Host</label><input type="text" data-integration-field="modbus.host" value="${U.esc(it.modbus.host)}" placeholder="192.168.1.50"></div>
            <div class="field"><label>Porta</label><input type="number" data-integration-field="modbus.port" value="${it.modbus.port || 502}"></div>
          </div><p class="small muted">Lettura registri per caldaie, inverter, meter, PLC.</p></div></section>
      </div>
    </div>`;
  };

  /* ---------- MARCHE ---------- */
  Views.brands = function () {
    const brands = window.DIFORTI_BRANDS || [];
    const groups = {};
    brands.forEach(b => { (groups[b.c] = groups[b.c] || []).push(b); });
    const keys = Object.keys(groups);
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Marche produttrici</h3><span class="sh-sub">${brands.length} marchi · ${keys.length} categorie</span></div>
        <div class="search"><input type="search" id="brand-search" placeholder="Cerca marca (es. Shelly, Dahua, BTicino…)"></div>
      </div>
      <div id="brand-groups">
        ${keys.map(k => `<div class="section brand-group" data-group="${U.esc(k)}">
          <div class="section-head"><h3>${U.esc(k)}</h3><span class="sh-sub">${groups[k].length}</span></div>
          <div class="brand-grid">
            ${groups[k].sort((a, b) => a.n.localeCompare(b.n)).map(b => `<div class="brand-item" data-brand="${U.esc(b.n)}"><span class="b-dot"></span>
              <div><b>${U.esc(b.n)}</b><small>${U.esc((b.s || []).slice(0, 2).join(' · '))}</small></div></div>`).join('')}
          </div>
        </div>`).join('')}
      </div>
    </div>
    <div class="section">${UI.notice('info', 'Ogni inserimento dispositivo propone automaticamente tutte queste marche. Se una marca non è in elenco puoi digitarla liberamente: il campo è aperto, senza limiti.')}</div>`;
  };

  /* ---------- REGISTRO ---------- */
  Views.hall = function () {
    const j = Store.state.journal;
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Cronologia completa</h3><span class="sh-sub">${j.length} voci</span></div>
        <div class="row">
          <div class="search"><input type="search" id="journal-search" placeholder="Filtra per azione, oggetto o dettaglio…"></div>
          <button class="btn btn-ghost btn-sm" data-action="journal-export">Esporta CSV</button>
          <button class="btn btn-danger btn-sm" data-action="journal-clear">Elimina cronologia</button>
        </div>
      </div>
      <div class="table-wrap"><table id="journal-table"><thead><tr><th>Data e ora</th><th>Azione</th><th>Oggetto</th><th>Dettaglio</th><th>Livello</th><th></th></tr></thead><tbody>
        ${j.length ? j.map(e => `<tr data-entry="${e.id}">
          <td class="td-mono">${U.dt(e.ts)}</td>
          <td><b>${U.esc(e.action)}</b></td>
          <td>${U.esc(e.target)}</td>
          <td class="muted">${U.esc(e.detail)}</td>
          <td><span class="badge ${e.level === 'danger' ? 'danger' : e.level === 'warn' ? 'warn' : 'on'}">${U.esc(e.level)}</span></td>
          <td style="text-align:right"><button class="btn btn-ghost btn-sm" data-action="journal-del" data-id="${e.id}">Elimina</button></td>
        </tr>`).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:22px">Nessun evento in cronologia</td></tr>'}
      </tbody></table></div>
      ${UI.notice('info', 'Ogni aggiunta, modifica, comando, scena, automazione ed eliminazione viene registrata con data, ora e dettaglio. Puoi eliminare singole voci o esportare tutto in CSV.')}
    </div>`;
  };

  /* ---------- IMPOSTAZIONI ---------- */
  Views.settings = function () {
    const s = Store.state.settings;
    const sec = s.security;
    return `<div class="tabs" id="settings-tabs">
      <button class="active" data-stab="general">Generale</button>
      <button data-stab="security">Sicurezza</button>
      <button data-stab="design">Grafica</button>
      <button data-stab="voice">Voce</button>
      <button data-stab="screensaver">Schermata</button>
      <button data-stab="backup">Backup e dati</button>
      <button data-stab="maintenance">Manutenzione</button>
      <button data-stab="info">Informazioni</button>
    </div>
    <div id="settings-body">

      <div class="stab" data-tab="general">
        <div class="grid g-2">
          <section class="card"><div class="card-head"><div class="card-title">Dati proprietario</div></div>
            <div class="card-body"><div class="form-grid" style="margin-top:12px">
              <div class="field full"><label>Nome e cognome</label><input type="text" data-setting="owner" value="${U.esc(s.owner)}"></div>
              <div class="field"><label>Indirizzo</label><input type="text" data-setting="address" value="${U.esc(s.address)}"></div>
              <div class="field"><label>Telefono</label><input type="tel" data-setting="phone" value="${U.esc(s.phone)}"></div>
              <div class="field full"><label>Email</label><input type="email" data-setting="email" value="${U.esc(s.email)}"></div>
              <div class="field full"><label>Nome piattaforma</label><input type="text" data-setting="appName" value="${U.esc(s.appName)}"></div>
            </div></div></section>
          <section class="card"><div class="card-head"><div class="card-title">Unità e costi</div></div>
            <div class="card-body"><div class="form-grid" style="margin-top:12px">
              <div class="field"><label>Unità temperatura</label><select data-setting="units"><option value="celsius" ${s.units === 'celsius' ? 'selected' : ''}>Celsius °C</option><option value="fahrenheit" ${s.units === 'fahrenheit' ? 'selected' : ''}>Fahrenheit °F</option></select></div>
              <div class="field"><label>Prezzo energia €/kWh</label><input type="number" step="0.01" data-setting="priceKwh" value="${s.priceKwh}"></div>
              <div class="field"><label>Valuta</label><select data-setting="currency"><option value="EUR">EUR €</option><option value="USD">USD $</option><option value="CHF">CHF</option><option value="GBP">GBP £</option></select></div>
              <div class="field"><label>Densità interfaccia</label><select data-setting="uiLayout.density"><option value="comfortable" ${s.uiLayout.density === 'comfortable' ? 'selected' : ''}>Confortevole</option><option value="compact" ${s.uiLayout.density === 'compact' ? 'selected' : ''}>Compatta</option></select></div>
            </div></div></section>
        </div>
      </div>

      <div class="stab" data-tab="security" hidden>
        <div class="grid g-2">
          <section class="card"><div class="card-head"><div class="card-title">Codice di sicurezza generale</div>
            <span class="badge ${sec.pinChanged ? 'on' : 'warn'}">${sec.pinChanged ? 'Personalizzato' : '000000 predefinito'}</span></div>
            <div class="card-body">
              ${UI.notice('info', 'Il codice iniziale è <b>000000</b>. Dopo un ripristino delle impostazioni il codice torna sempre a <b>000000</b> e viene richiesto di impostarne uno nuovo.')}
              <div class="form-grid" style="margin-top:14px">
                <div class="field full"><label>Codice attuale</label><input type="password" id="sec-current" maxlength="12" inputmode="numeric" placeholder="••••••" autocomplete="off"></div>
                <div class="field"><label>Nuovo codice</label><input type="password" id="sec-new" maxlength="12" inputmode="numeric" placeholder="min 6 cifre" autocomplete="off"></div>
                <div class="field"><label>Ripeti nuovo codice</label><input type="password" id="sec-new2" maxlength="12" inputmode="numeric" autocomplete="off"></div>
              </div>
              <button class="btn btn-primary" data-action="pin-change">Aggiorna codice</button>
            </div></section>
          <section class="card"><div class="card-head"><div class="card-title">Codice allarme</div>
            <span class="badge ${Store.get('settings.alarm.codeChanged') ? 'on' : 'warn'}">${Store.get('settings.alarm.codeChanged') ? 'Personalizzato' : '000000'}</span></div>
            <div class="card-body">
              <div class="field"><label>Nuovo codice allarme (6 cifre)</label><input type="password" id="alarm-new-code" maxlength="6" inputmode="numeric" placeholder="••••••"></div>
              <div class="row"><button class="btn btn-primary" data-action="alarm-set-code">Salva codice allarme</button>
              <button class="btn btn-ghost" data-action="alarm-code-reset">Riporta a 000000</button></div>
              <div class="divider"></div>
              <p class="small muted">Il codice allarme serve per disinserire vocalmente o dal tastierino. Puoi cambiarlo in qualsiasi momento senza perdere le configurazioni.</p>
            </div></section>
        </div>
        <section class="card" style="margin-top:16px"><div class="card-head"><div class="card-title">Sessioni e accessi</div>
          <button class="btn btn-ghost btn-sm" data-action="logout-all">Chiudi tutte</button></div>
          <div class="card-body" style="margin-top:10px">
            <div class="table-wrap" style="border:0;background:transparent"><table style="min-width:0"><thead><tr><th>Dispositivo</th><th>Origine</th><th>Ultimo accesso</th><th>Stato</th></tr></thead><tbody>
              <tr><td>Questo dispositivo</td><td class="td-mono">${U.esc(navigator.platform || 'Web')}</td><td class="td-mono">${U.dt(Date.now())}</td><td><span class="badge on">Attiva</span></td></tr>
              ${(sec.sessions || []).map(x => `<tr><td>${U.esc(x.device)}</td><td class="td-mono">${U.esc(x.origin)}</td><td class="td-mono">${U.dt(x.ts)}</td><td><span class="badge">${U.esc(x.state || 'chiusa')}</span></td></tr>`).join('')}
            </tbody></table></div>
            <div class="row" style="margin-top:12px"><label class="switch"><input type="checkbox" data-setting="security.twoFactor" ${sec.twoFactor ? 'checked' : ''}><span class="track"></span><span class="sw-label">Richiedi codice anche per modifiche sensibili</span></label></div>
          </div></section>
        <section class="card" style="margin-top:16px"><div class="card-head"><div class="card-title">Anti-panico</div></div>
          <div class="card-body"><p class="small muted">Il codice <span class="mono">000000</span> funziona sempre come codice di servizio dopo un ripristino; per la sicurezza quotidiana imposta un codice personale di 6–12 cifre.</p>
            <button class="btn btn-danger" data-action="factory-reset">Ripristino totale del sistema</button></div></section>
      </div>

      <div class="stab" data-tab="design" hidden>
        <div class="grid g-2">
          <section class="card"><div class="card-head"><div class="card-title">Tema interfaccia</div></div>
            <div class="card-body"><div class="form-grid" style="margin-top:12px">
              <div class="field"><label>Modalità</label><select data-setting="theme">
                <option value="diforti" ${s.theme === 'diforti' ? 'selected' : ''}>Diforti Deep (default)</option>
                <option value="midnight" ${s.theme === 'midnight' ? 'selected' : ''}>Midnight OLED</option>
                <option value="daylight" ${s.theme === 'daylight' ? 'selected' : ''}>Daylight</option>
              </select></div>
              <div class="field"><label>Accento</label>
                <div class="color-swatches" id="accent-swatches">
                  ${[['cyan', '#2ee6d6'], ['violet', '#a78bfa'], ['amber', '#ffc861'], ['ice', '#8fd3ff']].map(([k, c]) => `<button data-accent="${k}" class="${s.accent === k ? 'active' : ''}"><span class="swatch-dot" style="background:${c}"></span></button>`).join('')}
                </div></div>
            </div>
            <div class="divider"></div>
            <div class="field"><label>Stile schede dispositivo (globale)</label>
              <select data-setting="skin">${['card', 'glass', 'neon', 'minimal', 'solid', 'wide', 'compact', 'luxury'].map(k => `<option value="${k}" ${s.skin === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
            <p class="small muted">Questo modulo modifica la grafica di ogni scheda: puoi applicare uno stile globale e poi cambiare singolarmente ogni dispositivo con il pulsante “Grafica”.</p>
            </div></section>
          <section class="card"><div class="card-head"><div class="card-title">Anteprima schede</div></div>
            <div class="card-body" style="margin-top:12px">
              <div class="grid" style="grid-template-columns:1fr">
                ${['card', 'glass', 'neon', 'minimal', 'solid', 'wide', 'compact', 'luxury'].map(k => `
                  <div class="card dev-card on" data-skin="${k}" style="cursor:default">
                    <div class="dc-top"><div class="tile">💡</div><div style="flex:1"><div class="dc-name">Stile ${k}</div><div class="dc-room">Soggiorno · Dimostrativo</div></div><div class="dev-state-pill"></div></div>
                    <div class="dc-vals"><span class="dv">Lum <b>80%</b></span><span class="dv"><b>12W</b></span></div>
                  </div>`).join('')}
              </div>
            </div></section>
        </div>
      </div>

      <div class="stab" data-tab="voice" hidden>
        <section class="card"><div class="card-head"><div class="card-title">Assistente vocale</div></div>
          <div class="card-body"><div class="form-grid" style="margin-top:12px">
            <div class="field"><label>Parola di attivazione</label><input type="text" data-setting="voice.wakeWord" value="${U.esc(s.voice.wakeWord)}"></div>
            <div class="field"><label>Lingua</label><select data-setting="voice.lang">
              <option value="it-IT" ${s.voice.lang === 'it-IT' ? 'selected' : ''}>Italiano (Italia)</option>
              <option value="en-US" ${s.voice.lang === 'en-US' ? 'selected' : ''}>English (US)</option>
              <option value="de-DE" ${s.voice.lang === 'de-DE' ? 'selected' : ''}>Deutsch</option>
              <option value="fr-FR" ${s.voice.lang === 'fr-FR' ? 'selected' : ''}>Français</option>
            </select></div>
            <div class="field full"><label>Sensibilità (${s.voice.sensitivity}%)</label><input type="range" min="20" max="100" data-setting-range="voice.sensitivity" value="${s.voice.sensitivity}" style="--p:${s.voice.sensitivity}%"></div>
          </div>
          <div class="row" style="margin-top:4px">
            <label class="switch"><input type="checkbox" data-setting="voice.enabled" ${s.voice.enabled ? 'checked' : ''}><span class="track"></span><span class="sw-label">Assistente abilitato</span></label>
            <label class="switch"><input type="checkbox" data-setting="voice.alwaysListening" ${s.voice.alwaysListening ? 'checked' : ''}><span class="track"></span><span class="sw-label">Sempre in ascolto</span></label>
            <label class="switch"><input type="checkbox" data-setting="voice.speakReplies" ${s.voice.speakReplies ? 'checked' : ''}><span class="track"></span><span class="sw-label">Risposta parlata</span></label>
            <label class="switch"><input type="checkbox" data-setting="voice.replyOnce" ${s.voice.replyOnce ? 'checked' : ''}><span class="track"></span><span class="sw-label">Una risposta per comando</span></label>
          </div>
          ${UI.notice('info', 'L’assistente resta in ascolto senza interrompere e risponde una sola volta per comando: non ripete le risposte in continuazione.')}
          </div></section>
      </div>

      <div class="stab" data-tab="screensaver" hidden>
        <div class="grid g-2">
          <section class="card"><div class="card-head"><div class="card-title">Spegnimento schermata</div></div>
            <div class="card-body"><div class="form-grid" style="margin-top:12px">
              <div class="field"><label>Attivo dopo (secondi di inattività)</label><input type="number" min="10" data-setting="screensaver.idleSec" value="${s.screensaver.idleSec}"></div>
              <div class="field"><label>Stile sfondo</label><select data-setting="screensaver.style"><option value="aurora">Aurora</option><option value="minimal">Minimal</option></select></div>
            </div>
            <div class="row">
              <label class="switch"><input type="checkbox" data-setting="screensaver.enabled" ${s.screensaver.enabled ? 'checked' : ''}><span class="track"></span><span class="sw-label">Attivo</span></label>
              <label class="switch"><input type="checkbox" data-setting="screensaver.showWeather" ${s.screensaver.showWeather ? 'checked' : ''}><span class="track"></span><span class="sw-label">Meteo</span></label>
              <label class="switch"><input type="checkbox" data-setting="screensaver.showStatus" ${s.screensaver.showStatus ? 'checked' : ''}><span class="track"></span><span class="sw-label">Stato sistema</span></label>
            </div>
            <div class="divider"></div>
            <button class="btn btn-primary" data-action="screensaver">Mostra anteprima</button>
            </div></section>
          <section class="card"><div class="card-head"><div class="card-title">Nome visualizzato</div></div>
            <div class="card-body"><p class="small muted">La schermata mostra ora, data completa, nome “Casa Diforti” e proprietario <b>Diforti Giuseppe · Orzinuovi (BS)</b>.</p>
              <div class="divider"></div>
              <div class="trow"><span class="tl">Ora</span><span class="tv">${U.time()}</span></div>
              <div class="trow" style="margin-top:8px"><span class="tl">Data</span><span class="tv">${U.date()}</span></div>
            </div></section>
        </div>
      </div>

      <div class="stab" data-tab="backup" hidden>
        <div class="grid g-3">
          <section class="card"><div class="card-head"><div class="tile sm">⭳</div></div>
            <div class="card-body"><div class="card-title">Esporta backup</div>
              <p class="small muted" style="margin:8px 0 12px">Salva tutti i dati in un file JSON cifrabile, ripristinabile su qualunque dispositivo.</p>
              <button class="btn btn-primary btn-block" data-action="backup-export">Scarica backup JSON</button></div></section>
          <section class="card"><div class="card-head"><div class="tile sm">⭱</div></div>
            <div class="card-body"><div class="card-title">Importa backup</div>
              <p class="small muted" style="margin:8px 0 12px">Ripristina dispositivi, stanze, scene, automazioni e impostazioni senza perdere i dati attuali.</p>
              <label class="btn btn-ghost btn-block">Seleziona file<input type="file" id="backup-file" accept="application/json" hidden></label></div></section>
          <section class="card"><div class="card-head"><div class="tile sm">⭮</div></div>
            <div class="card-body"><div class="card-title">Aggiornamento senza perdita dati</div>
              <p class="small muted" style="margin:8px 0 12px">Le migrazioni aggiungono solo i campi nuovi: nessun dispositivo viene mai cancellato durante un aggiornamento.</p>
              <button class="btn btn-ghost btn-block" data-action="migrate">Allinea schema dati</button></div></section>
        </div>
        <div class="grid g-2" style="margin-top:16px">
          <section class="card"><div class="card-head"><div class="card-title">Backup automatico</div></div>
            <div class="card-body"><div class="row">
              <label class="switch"><input type="checkbox" data-setting="autoBackup" ${s.autoBackup ? 'checked' : ''}><span class="track"></span><span class="sw-label">Attivo</span></label>
              <div class="field" style="flex:1;margin:0"><label>Ogni (ore)</label><input type="number" min="1" data-setting="backupInterval" value="${s.backupInterval}"></div>
            </div>
            <p class="small muted" style="margin-top:10px">Ultimo salvataggio: ${U.dt(Store.state.meta.lastSave)}</p></div></section>
          <section class="card"><div class="card-head"><div class="card-title">Dati tecnici</div></div>
            <div class="card-body"><div class="thermo-rows">
              <div class="trow"><span class="tl">Versione schema</span><span class="tv">v${C.SCHEMA_VERSION}</span></div>
              <div class="trow"><span class="tl">ID installazione</span><span class="tv mono">${U.esc(Store.state.installId)}</span></div>
              <div class="trow"><span class="tl">Dimensione dati</span><span class="tv">${(JSON.stringify(Store.state).length / 1024).toFixed(1)} KB</span></div>
              <div class="trow"><span class="tl">Archiviazione</span><span class="tv" style="color:${Store.storageOk ? 'var(--ok)' : 'var(--warn)'}">${Store.storageOk ? 'Locale OK' : 'Limitata'}</span></div>
            </div></div></section>
        </div>
      </div>

      <div class="stab" data-tab="maintenance" hidden>
        <section class="card"><div class="card-head"><div class="card-title">Manutenzione impianto</div></div>
          <div class="card-body">
            <div class="table-wrap" style="margin-top:4px"><table><thead><tr><th>Dispositivo</th><th>Integrazione</th><th>Firmware</th><th>Ultimo contatto</th><th>Stato</th><th></th></tr></thead><tbody>
              ${Store.state.devices.map(d => `<tr>
                <td><b>${U.esc(d.name)}</b><div class="small muted">${U.esc(d.brand)}</div></td>
                <td>${U.esc(d.integration)}</td>
                <td class="td-mono">${U.esc(d.fw || '—')}</td>
                <td class="td-mono">${d.lastSeen ? U.ago(d.lastSeen) + ' fa' : '—'}</td>
                <td><span class="badge ${d.online ? 'on' : 'off'}">${d.online ? 'Online' : 'Offline'}</span></td>
                <td style="text-align:right"><button class="btn btn-ghost btn-sm" data-action="device-check" data-id="${d.id}">Verifica</button></td>
              </tr>`).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:22px">Nessun dispositivo</td></tr>'}
            </tbody></table></div>
          </div></section>
      </div>

      <div class="stab" data-tab="info" hidden>
        <section class="card"><div class="card-head"><div class="card-title">Informazioni</div></div>
          <div class="card-body">
            <div class="row" style="gap:16px;align-items:flex-start">
              <div style="width:74px;height:74px" data-logo></div>
              <div>
                <h3 style="font-size:20px;font-weight:400">${U.esc(s.appName)}</h3>
                <p class="small muted">Diforti Smart Home · Versione 12.0.0 · Build 2026.12</p>
                <p class="small" style="margin-top:10px">Progettato e sviluppato per <b>Diforti Giuseppe</b><br>Orzinuovi (BS) · <a href="tel:3791990551">379 1990551</a> · <a href="mailto:diforti@hotmail.it">diforti@hotmail.it</a></p>
              </div>
            </div>
            <div class="divider"></div>
            <div class="grid g-3">
              <div class="trow"><span class="tl">Piattaforma</span><span class="tv">Web / PWA / Docker</span></div>
              <div class="trow"><span class="tl">Compatibilità</span><span class="tv">iOS · iPadOS · macOS · Windows · Android</span></div>
              <div class="trow"><span class="tl">Assistente</span><span class="tv">Locale, sempre attivo</span></div>
            </div>
            <div class="divider"></div>
            <div class="row">
              <button class="btn btn-ghost" data-action="go" data-view="downloads">Vai ai download</button>
              <button class="btn btn-ghost" data-action="go" data-view="help">Manuale completo</button>
            </div>
          </div></section>
      </div>
    </div>`;
  };

  /* ---------- DOWNLOAD ---------- */
  Views.downloads = function () {
    const base = (window.DIFORTI_ENV && window.DIFORTI_ENV.downloadBase) || './downloads/';
    const files = (window.DIFORTI_ENV && window.DIFORTI_ENV.downloadFiles) || [];
    const env = window.DIFORTI_ENV || {};
    const repo = env.repoUrl || 'https://github.com/diforti1967-tech/diforti-smart-home';
    return `<div class="section">
      <div class="section-head"><h3>Cartella download</h3><span class="sh-sub">Tutto il progetto in un unico posto</span></div>
      ${UI.notice('ok', `Questa è la cartella download ufficiale. I file sono ospitati <b>direttamente nel progetto e su GitHub Releases</b>: il download non dipende da limitazioni della chat AI e funziona da PC, Mac, iPhone, iPad e Android.`)}
      <div class="grid g-2" style="margin-top:16px">
        <section class="card">
          <div class="card-head"><div><div class="card-title">Pacchetto completo</div><div class="card-sub">App + Docker + manuali + codice Visual Studio Code</div></div><span class="badge accent">ZIP</span></div>
          <div class="card-body" style="margin-top:14px">
            ${files.length ? files.map(f => `<div class="dl-card"><div class="d-ico">${f.icon || '⭳'}</div>
              <div style="flex:1;min-width:0"><div class="d-name">${U.esc(f.name)}</div><div class="d-meta">${U.esc(f.meta || '')}</div></div>
              <a class="btn btn-primary btn-sm" href="${U.esc(f.url || (base + f.file))}">Scarica</a>
              ${f.url && f.file ? `<a class="btn btn-ghost btn-sm" href="${U.esc(base + f.file)}">Server</a>` : ''}</div>`).join('') :
              `<div class="dl-card"><div class="d-ico">⭳</div><div style="flex:1"><div class="d-name">diforti-smart-home.zip</div><div class="d-meta">Pacchetto completo del progetto</div></div>
               <a class="btn btn-primary btn-sm" href="${repo}/releases/latest" target="_blank" rel="noopener">GitHub</a></div>`}
            <div class="divider"></div>
            <p class="small muted">Ogni pacchetto ha <b>due sorgenti indipendenti</b>: il server locale e GitHub. Se una viene bloccata dal browser, l’altra funziona. In più l’archivio ZIP dell’intero repository è generato da GitHub.</p>
            <div class="row">
              <a class="btn btn-ghost" href="${env.archiveUrl || repo + '/archive/refs/heads/main.zip'}" target="_blank" rel="noopener">ZIP intero repository</a>
              <a class="btn btn-ghost" href="${env.downloadsPage || repo + '/tree/main/downloads'}" target="_blank" rel="noopener">Cartella download su GitHub</a>
              <a class="btn btn-ghost" href="${repo}/releases" target="_blank" rel="noopener">Releases</a>
              <a class="btn btn-ghost" href="${repo}" target="_blank" rel="noopener">Repository</a>
            </div>
          </div>
        </section>
        <section class="card">
          <div class="card-head"><div><div class="card-title">Installazione rapida</div><div class="card-sub">Smartphone · tablet · PC · Mac</div></div></div>
          <div class="card-body" style="margin-top:12px">
            <div class="step-list">
              <div class="step"><h4>iPhone / iPad</h4><p>Apri l’app in Safari → <b>Condividi</b> → <b>Aggiungi a Home</b>. Funziona come app nativa, anche offline.</p></div>
              <div class="step"><h4>Android</h4><p>Chrome → menu ⋮ → <b>Installa app</b> / <b>Aggiungi alla schermata Home</b>.</p></div>
              <div class="step"><h4>Windows / macOS</h4><p>Chrome o Edge → icona <b>Installa</b> nella barra indirizzi. Su Mac l’app gira anche in finestra separata.</p></div>
              <div class="step"><h4>Docker / Dockge</h4><p>Scarica lo ZIP Docker e segui la guida “Docker e Dockge” inclusa: 3 comandi e la piattaforma è online.</p></div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3>Contenuto del pacchetto</h3></div>
      <div class="table-wrap"><table><thead><tr><th>Cartella / file</th><th>Contenuto</th></tr></thead><tbody>
        <tr><td class="td-mono">app/</td><td>Applicazione completa (HTML, CSS, JS) pronta offline e come PWA</td></tr>
        <tr><td class="td-mono">server/</td><td>Server Node.js: proxy sicuro Tuya, discovery Shelly, backup</td></tr>
        <tr><td class="td-mono">Dockerfile · docker-compose.yml</td><td>Immagini e container pronti per Docker e Dockge</td></tr>
        <tr><td class="td-mono">.vscode/</td><td>Configurazione Visual Studio Code per Mac (task, debug, estensioni)</td></tr>
        <tr><td class="td-mono">docs/</td><td>Manuale passo passo, guida Docker, tutorial Visual Studio Code, video tutorial</td></tr>
        <tr><td class="td-mono">windows-vbnet/</td><td>Progetto Visual Studio (VB.NET) per Windows</td></tr>
        <tr><td class="td-mono">tests/</td><td>Test automatici di funzionamento</td></tr>
      </tbody></table></div>
    </div>`;
  };

  /* ---------- GUIDA ---------- */
  Views.help = function () {
    return `<div class="grid g-2">
      <section class="card"><div class="card-head"><div class="card-title">Primi passi</div></div>
        <div class="card-body"><div class="step-list" style="margin-top:8px">
          <div class="step"><h4>Imposta il codice di sicurezza</h4><p>Al primo avvio l’app chiede un nuovo codice. Se salti, resta valido <b>000000</b>.</p></div>
          <div class="step"><h4>Collega Tuya</h4><p>Integrazioni → credenziali Client ID/Secret → Verifica connessione → Importa dispositivi.</p></div>
          <div class="step"><h4>Aggiungi i dispositivi Shelly</h4><p>Integrazioni → Shelly → Inserisci IP → sincronizzazione locale automatica.</p></div>
          <div class="step"><h4>Inserisci la tua centrale di allarme</h4><p>Allarme → “Inserisci la mia centrale”: marca, modello, zone, IP. Nessuna centrale predefinita.</p></div>
          <div class="step"><h4>Personalizza la grafica</h4><p>Impostazioni → Grafica, oppure il pulsante “Grafica” su ogni dispositivo.</p></div>
        </div></div></section>
      <section class="card"><div class="card-head"><div class="card-title">Documentazione completa</div></div>
        <div class="card-body" style="margin-top:8px">
          <div class="list-clean">
            <li><b>RIEPILOGO-PROGETTO.md</b> — cosa è stato realizzato, numeri, verifiche</li>
            <li><b>MANUALE-UTENTE.md</b> — uso quotidiano e limiti operativi</li>
            <li><b>SCENE.md</b> — creazione, modifica, esecuzione e limiti delle scene</li>
            <li><b>GUIDA-DOCKER-DOCKGE.md</b> — lezione accurata su Docker, Dockge, volumi, immagini</li>
            <li><b>TUTORIAL-VISUAL-STUDIO-CODE.md</b> — da zero, per Mac, passo passo</li>
            <li><b>MANUALE-INSTALLAZIONE.md</b> — tutti i dispositivi</li>
            <li><b>VIDEO-TUTORIAL.md</b> — storyboard e sceneggiatura del video</li>
            <li><b>COMPATIBILITA-MARCHE.md</b> — elenco marchi e protocolli</li>
          </div>
          <div class="divider"></div>
          <p class="small muted">Puoi aprire i file dalla cartella <span class="mono">docs/</span> dello ZIP, oppure consultarli su GitHub.</p>
          <div class="row" style="margin-top:12px"><button class="btn btn-primary" data-action="go" data-view="downloads">Vai ai download</button>
          <button class="btn btn-ghost" data-action="help-video">Scarica la sceneggiatura video</button></div>
        </div></section>
    </div>
    <div class="section" style="margin-top:16px">
      <section class="card"><div class="card-head"><div class="card-title">Assistente vocale — comandi principali</div></div>
        <div class="card-body"><div class="grid g-2" style="margin-top:8px">
          <div><p class="small muted">Accensione</p><div class="code-block">Casa Diforti, accendi la luce del soggiorno
Casa Diforti, spegni tutte le luci
Casa Diforti, imposta 21 gradi</div></div>
          <div><p class="small muted">Sicurezza</p><div class="code-block">Casa Diforti, inserisci l'allarme
Casa Diforti, disinserisci l'allarme codice 000000
Casa Diforti, mostra le telecamere</div></div>
        </div>
        <p class="small muted" style="margin-top:12px">L’assistente risponde <b>una sola volta</b> per comando e torna in ascolto senza ripetere.</p></div></section>
    </div>`;
  };


  /* ---------- SCENE ---------- */
  Views.scenes = function () {
    const list = Store.state.scenes || [];
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Scene della casa</h3><span class="sh-sub">${list.length} ${list.length === 1 ? 'scena' : 'scene'}</span></div>
        <button class="btn btn-primary" data-action="scene-new">+ Crea scena</button>
      </div>
      ${list.length ? `<div class="grid g-2">${list.map(sc => `
        <article class="card scene-card">
          <div class="card-head">
            <div style="display:flex;align-items:center;gap:12px;min-width:0">
              <div class="tile" aria-hidden="true">${U.esc(sc.icon || '✦')}</div>
              <div><div class="card-title">${U.esc(sc.name)}</div>
                <div class="card-sub">${(sc.actions || []).length} ${(sc.actions || []).length === 1 ? 'azione' : 'azioni'} · ${sc.lastRun ? 'ultima esecuzione ' + U.ago(sc.lastRun) + ' fa' : 'mai eseguita'}</div></div>
            </div>
            <button class="btn btn-primary btn-sm" data-action="scene-run" data-id="${U.esc(sc.id)}">Esegui</button>
          </div>
          <div class="card-body" style="margin-top:12px">
            ${(sc.actions || []).length ? `<div class="row" style="gap:6px;flex-wrap:wrap">${sc.actions.map(a => {
              const d = Store.state.devices.find(x => x.id === a.deviceId);
              return `<span class="badge">${U.esc(d ? d.name : 'Dispositivo rimosso')} → ${U.esc(a.cmd || 'azione')}</span>`;
            }).join('')}</div>` : '<p class="small muted">Questa scena non ha ancora azioni: modificala per aggiungere dispositivi.</p>'}
          </div>
          <div class="card-foot">
            <button class="btn btn-ghost btn-sm" data-action="scene-edit" data-id="${U.esc(sc.id)}">Modifica</button>
            <button class="btn btn-ghost btn-sm" data-action="scene-del" data-id="${U.esc(sc.id)}">Elimina</button>
          </div>
        </article>`).join('')}</div>` : UI.empty('✦', 'Nessuna scena creata',
        'Raggruppa azioni per più dispositivi, ad esempio “Buonanotte” o “Esco di casa”, e attivale con un tocco o con il comando vocale Casa Diforti.',
        '<button class="btn btn-primary" data-action="scene-new">Crea la prima scena</button>')}
      <div class="section" style="margin-top:18px">${UI.notice('info', 'Le scene sono sequenze manuali: i comandi vengono inviati ai dispositivi uno alla volta. Verifica che i dispositivi siano raggiungibili prima di usarle per funzioni importanti.')}</div>
    </div>`;
  };

  /* ---------- AUTOMAZIONI ---------- */
  Views.automations = function () {
    const list = Store.state.automations || [];
    return `<div class="section">
      <div class="row-between" style="margin-bottom:16px">
        <div class="section-head" style="margin:0"><h3>Automazioni</h3><span class="sh-sub">${list.length} regole attive</span></div>
        <button class="btn btn-primary" data-action="automation-new">+ Nuova automazione</button>
      </div>
      ${!list.length ? UI.empty('⚙', 'Nessuna automazione',
        'Le automazioni eseguono azioni automatiche a un orario prestabilito: spegnere le luci alle 23:30, alzare il termostato alle 6:00, inserire l’allarme la sera.',
        '<button class="btn btn-primary" data-action="automation-new">Crea la prima automazione</button>') :
        `<div class="grid g-2">${list.map(a => `
        <article class="card">
          <div class="card-head">
            <div><div class="card-title">${U.esc(a.name)}</div>
              <div class="card-sub">${a.trigger && a.trigger.type === 'time' ? 'Ogni giorno alle ' + U.esc(a.trigger.at) : 'Manuale'} · ${(a.actions || []).length} azioni</div></div>
            <label class="switch"><input type="checkbox" data-automation-toggle="${a.id}" ${a.enabled ? 'checked' : ''}><span class="track"></span></label>
          </div>
          <div class="card-body" style="margin-top:10px">
            <div class="row" style="gap:6px;flex-wrap:wrap">
              ${(a.actions || []).map(ac => {
                const d = Store.state.devices.find(x => x.id === ac.deviceId);
                return `<span class="badge">${U.esc(d ? d.name : 'dispositivo')} → ${U.esc(ac.cmd)}</span>`;
              }).join('') || '<span class="small muted">Nessuna azione</span>'}
            </div>
          </div>
          <div class="card-foot">
            <button class="btn btn-ghost btn-sm" data-action="automation-run" data-id="${a.id}">Esegui ora</button>
            <button class="btn btn-ghost btn-sm" data-action="automation-edit" data-id="${a.id}">Modifica</button>
            <button class="btn btn-ghost btn-sm" data-action="automation-del" data-id="${a.id}">Elimina</button>
            <span class="small muted" style="margin-left:auto">${a.lastRun ? 'ultima ' + U.ago(a.lastRun) + ' fa' : 'mai eseguita'}</span>
          </div>
        </article>`).join('')}</div>`}
      <div class="section" style="margin-top:18px">${UI.notice('info', 'Le automazioni vengono verificate ogni 4 secondi dal motore interno. Ogni esecuzione è registrata nella cronologia.')}</div>
    </div>`;
  };

  /* ---------- render switch ---------- */
  Views._sparkline = sparkline;
})();
