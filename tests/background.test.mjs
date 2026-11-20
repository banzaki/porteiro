// Runs the real background.js against an in-memory fake of the chrome.* APIs.
// Run: node --test tests/background.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const dir = new URL('../porteiro/', import.meta.url);
const read = name => readFileSync(new URL(name, dir), 'utf8');

function area(initial = {}) {
  const data = structuredClone(initial);
  return {
    data,
    async get(keys) {
      if (keys === null || keys === undefined) return structuredClone(data);
      const list = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      const out = {};
      for (const key of list) if (key in data) out[key] = structuredClone(data[key]);
      return out;
    },
    async set(values) { Object.assign(data, structuredClone(values)); },
    async remove(keys) { for (const key of [].concat(keys)) delete data[key]; }
  };
}

function startBackground(localData = {}) {
  let listener = null;
  let dynamicRules = [];
  const local = area(localData);
  const noop = async () => {};
  const event = { addListener() {} };
  const chrome = {
    runtime: {
      getURL: path => 'chrome-extension://test/' + path,
      getManifest: () => ({ version: '4.3.0' }),
      onInstalled: event, onStartup: event,
      onMessage: { addListener(fn) { listener = fn; } },
      openOptionsPage: noop, reload() {}
    },
    storage: { local, session: area() },
    declarativeNetRequest: {
      getDynamicRules: async () => dynamicRules,
      updateDynamicRules: async ({ addRules }) => { dynamicRules = addRules; },
      getSessionRules: async () => [],
      updateSessionRules: noop
    },
    alarms: { get: async () => null, create: noop, clear: noop, getAll: async () => [], onAlarm: event },
    tabs: { query: async () => [], update: noop, get: async () => ({}), onRemoved: event },
    webNavigation: { onHistoryStateUpdated: event }
  };
  const context = vm.createContext({ chrome, console, URL, structuredClone, setTimeout, fetch: async () => ({ json: async () => ({}) }) });
  context.importScripts = name => vm.runInContext(read(name), context, { filename: name });
  vm.runInContext(read('background.js'), context, { filename: 'background.js' });
  const send = message => new Promise(resolve => listener(message, { tab: { id: 1 } }, resolve));
  const PORTEIRO = vm.runInContext('PORTEIRO', context);
  return { send, local, PORTEIRO, rules: () => dynamicRules };
}

const defaults = app => JSON.parse(JSON.stringify(app.PORTEIRO.sanitizeSettings(app.PORTEIRO.DEFAULTS)));

test('a permanent release without a reason is refused and nothing changes', async () => {
  const app = startBackground();
  const settings = defaults(app);
  settings.siteOverrides['linkedin.com'] = false;
  const result = await app.send({ type: 'SAVE_SETTINGS', settings });
  assert.equal(result.ok, false);
  assert.equal(result.needsReason, true);
  assert.equal(app.local.data.settings, undefined);
  assert.equal(app.local.data.releases, undefined);
});

test('a generic reason is refused too', async () => {
  const app = startBackground();
  const settings = defaults(app);
  settings.siteOverrides['linkedin.com'] = false;
  const result = await app.send({ type: 'SAVE_SETTINGS', settings, reason: 'quero só dar uma olhada rapidinho no feed de lá' });
  assert.equal(result.ok, false);
});

test('a permanent release with a reason is saved and logged', async () => {
  const app = startBackground();
  const settings = defaults(app);
  settings.siteOverrides['linkedin.com'] = false;
  const reason = 'Liberei o LinkedIn para responder às mensagens dos recrutadores.';
  const result = await app.send({ type: 'SAVE_SETTINGS', settings, reason });
  assert.equal(result.ok, true);
  assert.equal(result.released, 1);
  assert.equal(app.local.data.settings.siteOverrides['linkedin.com'], false);
  const { releases } = await app.send({ type: 'GET_RELEASES' });
  assert.equal(releases.length, 1);
  assert.equal(releases[0].kind, 'permanent');
  assert.equal(releases[0].summary, 'LinkedIn');
  assert.equal(releases[0].reason, reason);
  assert.equal(releases[0].sites[0].rule, 'linkedin.com');
  assert.ok(releases[0].at > 0);
  const linkedin = app.rules().find(rule => rule.condition.regexFilter.includes('linkedin'));
  assert.equal(linkedin.action.type, 'allow');
});

test('blocking more, or changing limits, needs no reason and logs nothing', async () => {
  const app = startBackground();
  const settings = defaults(app);
  settings.categories.apostas = true;
  settings.minWaitSeconds = 20;
  const result = await app.send({ type: 'SAVE_SETTINGS', settings });
  assert.equal(result.ok, true);
  assert.equal(result.released, 0);
  assert.equal((await app.send({ type: 'GET_RELEASES' })).releases.length, 0);
});

test('clearing the history keeps the releases log', async () => {
  const app = startBackground();
  const settings = defaults(app);
  settings.categories.sociais = false;
  await app.send({ type: 'SAVE_SETTINGS', settings, reason: 'Semana de divulgação do meu projeto nas redes sociais.' });
  await app.send({ type: 'CLEAR_HISTORY' });
  const { releases } = await app.send({ type: 'GET_RELEASES' });
  assert.equal(releases.length, 1);
  assert.match(releases[0].summary, /sites \(Redes sociais\)/);
});
