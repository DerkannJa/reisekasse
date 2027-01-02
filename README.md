# Reisekasse

Web-App (PWA) ohne Server und ohne Build: Währungen umrechnen, Käufe speichern, vegan essen finden.

- `js/kern.js`: Logik (Umrechnung, Reisen bilden, vegane Einstufung). `js/app.js`: Oberfläche. `js/karte.js`: Vegan-Karte in 20 Sprachen.
- `js/daten.js`: erzeugt mit `tools/daten.mjs` (154 Währungen, Zeitzone zu Land, Startkurse für den ersten Offline-Start).
- **Gestaltung:** `js/muster.js` berechnet je Währung eine Guilloche (Linienrosette wie auf Geldscheinen) und zwei Druckfarben, `stil.css` leitet daraus alle Farben ab. Reisen: je mehr Käufe, desto dichter die Rosette. Dunkel = Schein unter UV-Licht (Auswahl in den Einstellungen, `js/design.js`). `js/noten.js` wählt zum Betrag den passenden Schein (Farbe und Motiv je Nennwert, 30 Währungen; die übrigen bekommen ein Motiv nach Region ohne Nennwert), `js/stich.js` zeichnet die Motive als Kupferstich, `js/stecher.js` lässt das im Hintergrund laufen. Der Euro zeigt bereits die künftige Serie „Flüsse und Vögel“ (Entwurf H, von der EZB am 14.12.2026 gewählt, Ausgabe ab Anfang der 2030er). Die Motive sind freie Zeichnungen mit Aufdruck SPECIMEN, keine Abbildungen echter Scheine. Beträge füllen über die variable Breite der Schrift Anybody ihre Zeile.
- **Reisen:** gleiche Währung, höchstens 14 Tage Pause (einstellbar). Euro im Ausland je Land, daheim je Monat.
- **Land** kommt aus der Zeitzone des Handys, ohne Standortfreigabe.
- **Kurse:** currency-api (täglich), ersatzweise ExchangeRate-API. Offline erfasste oder umdatierte Käufe bekommen den Kurs ihres Kauftags nachgetragen.
- **Restaurants:** OpenStreetMap über drei Overpass-Server, letzte 8 Orte offline gespeichert.
- Daten liegen auf dem Gerät (localStorage). Mit eigenem Server (unten) gleichen sich Käufe und Reisenamen zwischen zwei Geräten ab. Die Merkliste bleibt geräteeigen. Sicherung über die Einstellungen.
- **Abgleich:** `js/abgleich.js` (Zusammenführen je Eintrag, jüngerer Stand gewinnt, Löschungen als Grabstein). `sync/server.mjs` ist der Server, er läuft als Container auf dem NAS (`docker-compose.yml` dort, Zugangscode nur in dieser Datei). In den Einstellungen tragen beide Geräte Adresse und Zugangscode ein. Abgeglichen wird gut eine Sekunde nach jeder Änderung, beim Öffnen und sobald wieder Internet da ist.

## Ändern und veröffentlichen
    node tools/version.mjs        # Pflicht, sonst aktualisieren sich installierte Apps nicht
    node --test tests/kern.test.mjs tests/abgleich.test.mjs tests/muster.test.mjs
    NODE_PATH=$(npm root -g) node tests/oberflaeche.mjs
    NODE_PATH=$(npm root -g) node tests/zweigeraete.mjs    # Abgleich gegen den echten Server
Veröffentlichen heißt: diesen Ordner per HTTPS ausliefern (z. B. GitHub Pages).
