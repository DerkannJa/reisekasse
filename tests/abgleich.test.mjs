import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import * as A from '../js/abgleich.js';
import { baueServer } from '../sync/server.mjs';

const K = A.KAUF_FELDER;
const kauf = (id, betrag = 100, x = {}) => ({ id, zeit: 1, tag: '2027-03-01', betrag, waehrung: 'JPY', land: 'JP', eigen: 1, eigenCode: 'EUR', kursOffen: false, kursTag: '2027-01-01', ...x });

test('geänderter Kauf bekommt neuen Zeitstempel, unveränderter nicht', () => {
  const r = {};
  A.erfasse(r, [kauf('a')], 10, K);
  assert.equal(r.a.geaendert, 10);
  A.erfasse(r, [kauf('a')], 20, K);
  assert.equal(r.a.geaendert, 10);
  A.erfasse(r, [kauf('a', 200)], 30, K);
  assert.equal(r.a.geaendert, 30);
  assert.equal(r.a.betrag, 200);
});

test('verschwundener Kauf wird zum Grabstein, Rückgängig holt ihn zurück', () => {
  const r = {};
  A.erfasse(r, [kauf('a')], 10, K);
  A.erfasse(r, [], 20, K);
  assert.equal(r.a.geloescht, true);
  assert.deepEqual(A.lebend(r), []);
  A.erfasse(r, [kauf('a')], 30, K);
  assert.equal(r.a.geloescht, undefined);
  assert.equal(A.lebend(r).length, 1);
});

test('jüngerer Stand gewinnt beim Zusammenführen, auch eine Löschung', () => {
  const lokal = {}, fern = {};
  A.erfasse(lokal, [kauf('a'), kauf('b')], 10, K);
  A.erfasse(fern, [kauf('a'), kauf('b')], 10, K);
  A.erfasse(fern, [kauf('b')], 50, K);          // fern löscht a
  A.erfasse(lokal, [kauf('a', 300), kauf('b')], 40, K); // lokal ändert a später als 10, aber früher als 50
  const m = A.zusammenfuehren(lokal, fern);
  assert.equal(m.a.geloescht, true);            // Löschung (50) schlägt Änderung (40)
  assert.equal(m.b.geaendert, 10);
});

test('Namen werden genauso abgeglichen', () => {
  const r = {};
  A.erfasse(r, [{ id: 'r1', v: 'Japan' }], 5, A.NAME_FELDER);
  const m = A.zusammenfuehren(r, { r1: { id: 'r1', v: 'Tokio', geaendert: 9 } });
  assert.equal(A.lebend(m)[0].v, 'Tokio');
});

test('saeubern lehnt kaputte Daten ab und lässt Gültiges durch', () => {
  assert.ok(A.saeubern({ a: { id: 'a', geaendert: 1, betrag: 5, land: 'JP' } }, K));
  assert.equal(A.saeubern({ 'x y': { id: 'x y', geaendert: 1 } }, K), null);
  assert.equal(A.saeubern({ a: { id: 'a', geaendert: 1, betrag: { x: 1 } } }, K), null);
  assert.equal(A.saeubern({ a: { id: 'a', geaendert: 1, hack: 'nein' } }, K), null);
  assert.equal(A.saeubern({ a: { id: 'b', geaendert: 1 } }, K), null);
  assert.equal(A.saeubern({ a: { id: 'a', geaendert: 'zwei' } }, K), null);
  assert.equal(A.saeubern([], K), null);
});

test('saeubern schneidet lange Texte nicht still ab, sondern lehnt sie ab', () => {
  assert.equal(A.saeubern({ a: { id: 'a', geaendert: 1, notiz: 'x'.repeat(501) } }, K), null);
});

test('Server: Zugangscode, Zusammenführen zweier Geräte, Löschung, CORS', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-sync-'));
  const token = 'geheimer-test-code-123';
  const server = baueServer({ token, dataDir: dir, log: () => {} });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const origin = 'https://derkannja.github.io';
  const sende = (auth, body, o = origin) => fetch(base + '/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: o, ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }, body: JSON.stringify(body) });
  try {
    assert.equal((await fetch(base + '/api/ping')).status, 200);
    assert.equal((await sende(null, { kaeufe: {}, namen: {} })).status, 401);
    assert.equal((await sende('falsch-falsch-falsch', { kaeufe: {}, namen: {} })).status, 401);

    const luka = {}, lisa = {};
    A.erfasse(luka, [kauf('k1', 10)], 100, K);
    A.erfasse(lisa, [kauf('k2', 20)], 110, K);
    let r = await sende(token, { kaeufe: luka, namen: {} });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('access-control-allow-origin'), origin);
    r = await (await sende(token, { kaeufe: lisa, namen: {} })).json();
    assert.deepEqual(A.lebend(r.kaeufe).map(x => x.id).sort(), ['k1', 'k2']);

    // Luka löscht k1 später, Lisa bekommt das beim nächsten Abgleich
    A.erfasse(luka, [], 200, K);
    r = await (await sende(token, { kaeufe: luka, namen: {} })).json();
    assert.deepEqual(A.lebend(r.kaeufe).map(x => x.id), ['k2']);
    r = await (await sende(token, { kaeufe: lisa, namen: {} })).json();
    assert.deepEqual(A.lebend(r.kaeufe).map(x => x.id), ['k2']);

    // Fremde Herkunft bekommt keine CORS-Erlaubnis
    r = await sende(token, { kaeufe: {}, namen: {} }, 'https://evil.example');
    assert.equal(r.headers.get('access-control-allow-origin'), null);

    // Daten bleiben nach Neustart erhalten
    await new Promise(r => setTimeout(r, 50));
    const server2 = baueServer({ token, dataDir: dir, log: () => {} });
    await new Promise(r => server2.listen(0, '127.0.0.1', r));
    const base2 = `http://127.0.0.1:${server2.address().port}`;
    const r2 = await (await fetch(base2 + '/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ kaeufe: {}, namen: {} }) })).json();
    assert.deepEqual(A.lebend(r2.kaeufe).map(x => x.id), ['k2']);
    server2.close();
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Server verweigert zu kurze Zugangscodes', () => {
  assert.throws(() => baueServer({ token: 'kurz', dataDir: os.tmpdir(), log: () => {} }));
});

test('Kauf ohne Kategorie und Notiz wird vom Server angenommen', () => {
  const r = A.erfasse({}, [{ id: 'a', betrag: 5, waehrung: 'JPY', kategorie: null, notiz: null }], 1, A.KAUF_FELDER);
  assert.ok(A.saeubern(A.paket(r), A.KAUF_FELDER));
  // Altbestand mit leeren Feldern: kein neuer Zeitstempel, trotzdem verschickbar
  const alt = { a: { id: 'a', betrag: 5, kategorie: null, geaendert: 1 } };
  A.erfasse(alt, [{ id: 'a', betrag: 5, kategorie: null }], 9, A.KAUF_FELDER);
  assert.equal(alt.a.geaendert, 1); assert.ok(A.saeubern(A.paket(alt), A.KAUF_FELDER));
});
