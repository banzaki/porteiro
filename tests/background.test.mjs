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

function startBackground(localData = {}, tabUrl = '') {
  let listener = null;
  let dynamicRules = [];
  let sessionRules = [];
  const updates = [];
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
      getSessionRules: async () => sessionRules,
      updateSessionRules: async ({ removeRuleIds = [], addRules = [] }) => {
        sessionRules = sessionRules.filter(rule => !removeRuleIds.includes(rule.id)).concat(addRules);
      }
    },
    alarms: { get: async () => null, create: noop, clear: noop, getAll: async () => [], onAlarm: event },
    tabs: { query: async () => [], update: async (id, props) => { updates.push(props.url); }, get: async () => ({ url: tabUrl }), onRemoved: event },
    webNavigation: { onHistoryStateUpdated: event }
  };
  const context = vm.createContext({ chrome, console, URL, structuredClone, setTimeout, fetch: async () => ({ json: async () => ({}) }) });
  context.importScripts = name => vm.runInContext(read(name), context, { filename: name });
  vm.runInContext(read('background.js'), context, { filename: 'background.js' });
  const send = message => new Promise(resolve => listener(message, { tab: { id: 1, url: tabUrl } }, resolve));
  const PORTEIRO = vm.runInContext('PORTEIRO', context);
  return { send, local, PORTEIRO, rules: () => dynamicRules, sessionRules: () => sessionRules, updates };
}
const blockedTab = site => 'chrome-extension://test/blocked.html?site=x#src=' + encodeURIComponent(site);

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

test('quick question: block info tells the page to ask "work or waste time?"', async () => {
  const app = startBackground({}, blockedTab('https://www.reddit.com/r/pcmasterrace/'));
  const info = await app.send({ type: 'GET_BLOCK_INFO' });
  assert.equal(info.ok, true);
  assert.equal(info.quickGate, true);
  assert.deepEqual([...info.quickMinutes], [5, 10, 15, 20, 30, 45, 60]);
});

test('quick question: "work" with minutes opens the door for that tab and logs it', async () => {
  const app = startBackground({}, blockedTab('https://www.reddit.com/r/pcmasterrace/'));
  const result = await app.send({ type: 'QUICK_UNLOCK', minutes: 20 });
  assert.equal(result.ok, true);
  assert.ok(result.expiresAt - Date.now() > 19 * 60000);
  assert.equal(app.sessionRules().length, 1);
  assert.deepEqual([...app.sessionRules()[0].condition.tabIds], [1]);
  assert.equal(app.updates.at(-1), 'https://www.reddit.com/r/pcmasterrace/');
  const { releases } = await app.send({ type: 'GET_RELEASES' });
  assert.equal(releases[0].minutes, 20);
  assert.equal(releases[0].domain, 'reddit.com');
});

test('quick question: invalid minutes are refused', async () => {
  const app = startBackground({}, blockedTab('https://www.reddit.com/'));
  assert.equal((await app.send({ type: 'QUICK_UNLOCK', minutes: 999 })).ok, false);
  assert.equal(app.sessionRules().length, 0);
});

test('quick question: "waste time" keeps the door shut and sends the tab away', async () => {
  const app = startBackground({}, blockedTab('https://www.reddit.com/'));
  const result = await app.send({ type: 'QUICK_REFUSE' });
  assert.equal(result.ok, true);
  assert.equal(app.sessionRules().length, 0);
  assert.equal(app.updates.at(-1), 'chrome://newtab/');
  assert.equal(app.local.data.stats.rejected, 1);
});

test('quick question: no asking again right after the time is up', async () => {
  const app = startBackground({}, blockedTab('https://www.reddit.com/'));
  assert.equal((await app.send({ type: 'QUICK_UNLOCK', minutes: 5 })).ok, true);
  const again = await app.send({ type: 'QUICK_UNLOCK', minutes: 5 });
  assert.equal(again.ok, false);
  assert.match(again.error, /Você acabou de sair\. Volta em 2\d min\./);
  const info = await app.send({ type: 'GET_BLOCK_INFO' });
  // 5 minutes of use plus the 15-minute pause.
  assert.ok(info.quickCooldownUntil - Date.now() > 19 * 60000);
});

test('quick question: after the pause you can ask again', async () => {
  const app = startBackground({ quickCooldowns: { 'reddit.com': Date.now() - 1000 } }, blockedTab('https://www.reddit.com/'));
  assert.equal((await app.send({ type: 'QUICK_UNLOCK', minutes: 5 })).ok, true);
});

test('quick question: the daily limit still applies', async () => {
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}|reddit.com`;
  const app = startBackground({ dailyUsage: { [key]: 3 } }, blockedTab('https://www.reddit.com/'));
  const fourth = await app.send({ type: 'QUICK_UNLOCK', minutes: 5 });
  assert.equal(fourth.ok, false);
  assert.match(fourth.error, /liberações/);
});

test('quick question: a site without it cannot skip the mission form', async () => {
  const app = startBackground({}, blockedTab('https://www.instagram.com/'));
  const result = await app.send({ type: 'QUICK_UNLOCK', minutes: 10 });
  assert.equal(result.ok, false);
  assert.equal(app.sessionRules().length, 0);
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
