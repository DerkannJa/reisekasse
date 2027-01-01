// Abgleich-Server der Reisekasse (eigener Container auf dem NAS). Zwei Personen, ein Zugangscode.
// Start: node sync/server.mjs
// Umgebung: SYNC_TOKEN (Pflicht, mindestens 16 Zeichen), DATA_DIR (Standard ./data), PORT (8788),
//           ORIGIN (Standard https://derkannja.github.io, nur diese Seite darf den Server aufrufen).
// Gespeichert wird nur, was die App abgleicht: Käufe und Reisenamen. Nichts sonst.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { KAUF_FELDER, NAME_FELDER, zusammenfuehren, saeubern } from '../js/abgleich.js';

export const VERSION = 'reisekasse-sync-1';
const MAX_BODY = 2 * 1024 * 1024;

export function baueServer({ token, dataDir, origin = 'https://derkannja.github.io', log = console.log }) {
  if (String(token || '').length < 16) throw new Error('SYNC_TOKEN fehlt oder ist kürzer als 16 Zeichen');
  fs.mkdirSync(dataDir, { recursive: true });
  const datei = path.join(dataDir, 'reisekasse.json');
  let stand = { kaeufe: {}, namen: {} };
  try { stand = JSON.parse(fs.readFileSync(datei, 'utf8')); } catch { /* erster Start */ }
  let schreibt = Promise.resolve();
  const sichern = () => {
    const text = JSON.stringify(stand);
    schreibt = schreibt.then(() => {
      const tmp = datei + '.tmp';
      fs.writeFileSync(tmp, text);
      fs.renameSync(tmp, datei);
    }).catch(e => log('Speichern fehlgeschlagen:', e.message));
    return schreibt;
  };

  // Sperre gegen Raten: nach 8 Fehlversuchen je Adresse 15 Minuten Pause, insgesamt nach 40 in 10 Minuten.
  const fehler = new Map(); let weltFehler = []; let weltSperre = 0;
  const tokenOk = (auth) => {
    const a = crypto.createHash('sha256').update(String(auth || '')).digest();
    const b = crypto.createHash('sha256').update(String(token)).digest();
    return crypto.timingSafeEqual(a, b);
  };
  function pruefeAnmeldung(req) {
    const now = Date.now(), ip = req.socket.remoteAddress || '';
    if (now < weltSperre) return 'gesperrt';
    const f = fehler.get(ip);
    if (f && now < f.bis) return 'gesperrt';
    const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    if (m && tokenOk(m[1])) { fehler.delete(ip); return true; }
    const n = (f && now - f.erster < 15 * 60e3 ? f.n : 0) + 1;
    fehler.set(ip, { n, erster: f && now - f.erster < 15 * 60e3 ? f.erster : now, bis: n >= 8 ? now + 15 * 60e3 : 0 });
    weltFehler = weltFehler.filter(t => now - t < 10 * 60e3); weltFehler.push(now);
    if (weltFehler.length > 40) { weltSperre = now + 15 * 60e3; log('Viele Fehlversuche, Anmeldung 15 Min. gesperrt'); }
    if (fehler.size > 5000) fehler.clear();
    return false;
  }

  function antwort(res, code, obj) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(obj));
  }

  const server = http.createServer((req, res) => {
    const erlaubt = req.headers.origin === origin;
    if (erlaubt) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    const url = new URL(req.url, 'http://x');
    if (req.method === 'OPTIONS') { res.writeHead(erlaubt ? 204 : 403); return res.end(); }
    if (req.method === 'GET' && url.pathname === '/api/ping') return antwort(res, 200, { ok: true, version: VERSION });
    if (req.method !== 'POST' || url.pathname !== '/api/sync') return antwort(res, 404, { ok: false, fehler: 'nicht gefunden' });

    const a = pruefeAnmeldung(req);
    if (a === 'gesperrt') return antwort(res, 429, { ok: false, fehler: 'zu viele Versuche' });
    if (!a) return antwort(res, 401, { ok: false, fehler: 'Zugangscode stimmt nicht' });

    let roh = '', zu = false;
    req.on('data', c => { roh += c; if (roh.length > MAX_BODY) { zu = true; req.destroy(); } });
    req.on('end', () => {
      if (zu) return;
      let body;
      try { body = JSON.parse(roh); } catch { return antwort(res, 400, { ok: false, fehler: 'kein gültiges JSON' }); }
      const kaeufe = saeubern(body?.kaeufe, KAUF_FELDER), namen = saeubern(body?.namen, NAME_FELDER);
      if (!kaeufe || !namen) return antwort(res, 400, { ok: false, fehler: 'Daten ungültig' });
      stand = { kaeufe: zusammenfuehren(stand.kaeufe, kaeufe), namen: zusammenfuehren(stand.namen, namen) };
      sichern().then(() => antwort(res, 200, { ok: true, kaeufe: stand.kaeufe, namen: stand.namen }));
    });
    req.on('error', () => {});
  });
  return server;
}

// Direkt gestartet (node sync/server.mjs), nicht beim Import durch Tests
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const token = process.env.SYNC_TOKEN || '';
  const server = baueServer({
    token,
    dataDir: process.env.DATA_DIR || path.resolve('data'),
    origin: process.env.ORIGIN || 'https://derkannja.github.io',
  });
  const port = parseInt(process.env.PORT || '8788', 10);
  server.listen(port, () => console.log('Reisekasse-Abgleich ' + VERSION + ' läuft auf Port ' + port));
}
