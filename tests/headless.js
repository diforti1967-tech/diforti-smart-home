/* Harness jsdom: carica l'app esattamente come il browser */
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const APP = path.join(ROOT, 'app');

function boot(opts = {}) {
  const vc = new VirtualConsole();
  const errors = [];
  vc.on('jsdomError', e => errors.push('jsdomError: ' + e.message));
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  if (opts.verbose) vc.sendTo(console);

  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8')
    .replace(/<script src="([^"]+)"><\/script>/g, '');

  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    resources: undefined,
    url: 'http://localhost:8080/',
    pretendToBeVisual: true,
    virtualConsole: vc
  });
  const w = dom.window;
  // localStorage funzionante
  const store = {};
  Object.defineProperty(w, 'localStorage', {
    value: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
      clear: () => { Object.keys(store).forEach(k => delete store[k]); },
      key: i => Object.keys(store)[i],
      get length() { return Object.keys(store).length; }
    }, configurable: true
  });
  // media / speech stub
  w.navigator.mediaDevices = undefined;
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.SpeechSynthesisUtterance = function (t) { this.text = t; };
  w.speechSynthesis = { speak() { }, cancel() { }, getVoices() { return []; } };
  w.AudioContext = undefined;

  const order = ['env', 'vendor', 'brands', 'core', 'integrations', 'views', 'views2', 'voice', 'app'];
  order.forEach(f => {
    const code = fs.readFileSync(path.join(APP, 'assets', 'js', f + '.js'), 'utf8');
    const s = w.document.createElement('script');
    s.textContent = code;
    w.document.head.appendChild(s);
  });
  return { dom, w, errors, store };
}

module.exports = { boot, ROOT, APP };
