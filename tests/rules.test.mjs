// Run: node --test tests/rules.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PORTEIRO = require('../porteiro/shared.js');

const base = () => PORTEIRO.sanitizeSettings(PORTEIRO.DEFAULTS);
const rules = sites => sites.map(site => site.rule);

test('no change releases nothing', () => {
  assert.deepEqual(PORTEIRO.releasedSites(base(), base()), []);
});

test('switching one blocked site off is a release', () => {
  const after = base();
  after.siteOverrides['linkedin.com'] = false;
  const released = PORTEIRO.releasedSites(base(), after);
  assert.deepEqual(rules(released), ['linkedin.com']);
  assert.equal(released[0].category, 'Redes sociais');
  assert.equal(PORTEIRO.releaseSummary(released), 'LinkedIn');
});

test('switching a whole category off releases every site in it', () => {
  const after = base();
  after.categories.sociais = false;
  const released = PORTEIRO.releasedSites(base(), after);
  // reddit.com has the quick question by default, so it stays behind the door.
  assert.equal(released.length, PORTEIRO.CATEGORIES.sociais.sites.length - 1);
  assert.ok(!rules(released).includes('reddit.com'));
  assert.match(PORTEIRO.releaseSummary(released), /^\d+ sites \(Redes sociais\)$/);
});

test('blocking more is not a release', () => {
  const after = base();
  after.categories.apostas = true;
  assert.deepEqual(PORTEIRO.releasedSites(base(), after), []);
});

test('removing a blocked custom site is a release', () => {
  const before = base();
  before.customSites.push({ rule: 'exemplo.com', label: 'Exemplo', categoryKey: 'sociais' });
  const released = PORTEIRO.releasedSites(before, base());
  assert.deepEqual(rules(released), ['exemplo.com']);
});

test('a more specific exception under a blocked domain is a release', () => {
  const after = base();
  // jogos is off by default, so this new site is open, although uol.com.br is blocked.
  after.customSites.push({ rule: 'esporte.uol.com.br', label: 'UOL Esporte', categoryKey: 'jogos' });
  const released = PORTEIRO.releasedSites(base(), after);
  assert.deepEqual(rules(released), ['esporte.uol.com.br']);
});

test('adding a new site to an open category releases nothing', () => {
  const after = base();
  after.customSites.push({ rule: 'site-novo-qualquer.com', label: 'Novo', categoryKey: 'jogos' });
  assert.deepEqual(PORTEIRO.releasedSites(base(), after), []);
});

test('release reason: accepts a real reason', () => {
  assert.equal(PORTEIRO.evaluateRelease('Liberei o LinkedIn para responder às mensagens dos recrutadores.').ok, true);
});

test('release reason: rejects empty, short and generic reasons', () => {
  assert.equal(PORTEIRO.evaluateRelease('').ok, false);
  assert.equal(PORTEIRO.evaluateRelease('preciso').ok, false);
  assert.equal(PORTEIRO.evaluateRelease('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa').ok, false);
  assert.equal(PORTEIRO.evaluateRelease('Quero só dar uma olhada no que está rolando por lá').ok, false);
  assert.equal(PORTEIRO.evaluateRelease('palavra '.repeat(100)).ok, false);
});

test('quick question: reddit is on by default and stays blocked even with its switch off', () => {
  const cfg = base();
  assert.deepEqual(cfg.quickGateSites, ['reddit.com']);
  cfg.siteOverrides['reddit.com'] = false;
  const match = PORTEIRO.findMatch('https://www.reddit.com/r/pcmasterrace/', cfg);
  assert.ok(match);
  assert.equal(match.quickGate, true);
  assert.equal(PORTEIRO.findMatch('https://www.linkedin.com/feed/', cfg).quickGate, false);
});

test('quick question: unknown or invalid domains are dropped, an empty list is kept', () => {
  const cfg = PORTEIRO.sanitizeSettings({ ...base(), quickGateSites: ['reddit.com', 'reddit.com', 'nao-cadastrado.com', '???'] });
  assert.deepEqual(cfg.quickGateSites, ['reddit.com']);
  assert.deepEqual(PORTEIRO.sanitizeSettings({ ...base(), quickGateSites: [] }).quickGateSites, []);
});

test('quick question: taking a released site off the list is a release', () => {
  const before = base();
  before.siteOverrides['reddit.com'] = false;
  const after = structuredClone(before);
  after.quickGateSites = [];
  assert.deepEqual(rules(PORTEIRO.releasedSites(before, after)), ['reddit.com']);
  assert.deepEqual(PORTEIRO.releasedSites(after, before), []);
});

test('temporary unlock reason still works as before', () => {
  assert.equal(PORTEIRO.evaluateReason('Ler uma matéria específica para o trabalho', 'Anotar os dados e fechar').ok, true);
  assert.equal(PORTEIRO.evaluateReason('curto', 'curto').ok, false);
});
