// Abgleich zwischen zwei Geräten. Reine Logik ohne Oberfläche, getestet in tests/abgleich.test.mjs.
// Der Server (sync/server.mjs) nutzt dieselben Funktionen, damit beide Seiten gleich zusammenführen.
//
// Jeder Datensatz trägt einen Zeitstempel `geaendert`. Gelöschte Datensätze bleiben als Grabstein
// (`geloescht: true`), damit die Löschung auch auf das andere Gerät kommt. Je Datensatz gewinnt der jüngere Stand.

export const KAUF_FELDER = ['zeit', 'tag', 'betrag', 'waehrung', 'land', 'kategorie', 'notiz', 'eigen', 'eigenCode', 'kursOffen', 'kursTag'];
export const NAME_FELDER = ['v'];
export const MAX_DATENSAETZE = 5000;

// Leere Felder (null) gelten als nicht vorhanden: der Server nimmt nur Text, Zahlen und ja/nein an.
const teil = (o, felder) => { const r = {}; for (const f of felder) if (o[f] != null) r[f] = o[f]; return r; };
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Hält `records` (Objekt id -> Datensatz) mit der Liste der aktuellen Einträge deckungsgleich.
// Geänderte oder neue Einträge bekommen den Zeitstempel `jetzt`, verschwundene einen Grabstein.
export function erfasse(records, liste, jetzt, felder) {
  const da = new Set();
  for (const x of liste) {
    da.add(x.id);
    const alt = records[x.id], neu = teil(x, felder);
    if (!alt || alt.geloescht || !gleich(teil(alt, felder), neu)) records[x.id] = { id: x.id, ...neu, geaendert: jetzt };
  }
  for (const id of Object.keys(records)) if (!da.has(id) && !records[id].geloescht) records[id] = { id, geloescht: true, geaendert: jetzt };
  return records;
}

// Fassung zum Verschicken, ohne leere Felder
export function paket(records) {
  return Object.fromEntries(Object.entries(records).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).filter(([, v]) => v != null))]));
}

// Je Datensatz der jüngere Stand. Bei Gleichstand gilt der Stand von `fern`.
export function zusammenfuehren(lokal, fern) {
  const out = { ...lokal };
  for (const [id, r] of Object.entries(fern)) {
    const l = out[id];
    if (!l || (r.geaendert ?? 0) >= (l.geaendert ?? 0)) out[id] = r;
  }
  return out;
}

// Die Einträge, die es noch gibt, ohne Zeitstempel.
export function lebend(records) {
  return Object.values(records).filter(r => !r.geloescht).map(({ geaendert, ...rest }) => rest);
}

// Prüft Datensätze von außen (Server). Liefert eine bereinigte Kopie oder null bei Fehlern.
export function saeubern(records, felder) {
  if (!records || typeof records !== 'object' || Array.isArray(records)) return null;
  const ids = Object.keys(records);
  if (ids.length > MAX_DATENSAETZE) return null;
  const erlaubt = new Set(['id', 'geaendert', 'geloescht', ...felder]);
  const out = {};
  for (const id of ids) {
    const r = records[id];
    if (!/^[\w-]{1,64}$/.test(id) || !r || typeof r !== 'object' || Array.isArray(r)) return null;
    if (r.id !== id || !Number.isFinite(r.geaendert) || r.geaendert < 0) return null;
    const c = { id, geaendert: r.geaendert };
    if (r.geloescht === true) c.geloescht = true;
    else {
      for (const f of felder) {
        const v = r[f];
        if (v === undefined) continue;
        if (typeof v === 'string' && v.length <= 500) c[f] = v;
        else if (typeof v === 'number' && Number.isFinite(v)) c[f] = v;
        else if (typeof v === 'boolean') c[f] = v;
        else return null;
      }
    }
    for (const k of Object.keys(r)) if (!erlaubt.has(k)) return null;
    out[id] = c;
  }
  return out;
}
