# Reisekasse

Web-App (PWA) ohne Server und ohne Build: Währungen umrechnen, Käufe speichern, vegan essen finden.

- `js/kern.js`: Logik (Umrechnung, Reisen bilden, vegane Einstufung). `js/app.js`: Oberfläche. `js/karte.js`: Vegan-Karte in 20 Sprachen.
- `js/daten.js`: erzeugt mit `tools/daten.mjs` (154 Währungen, Zeitzone zu Land, Startkurse für den ersten Offline-Start).
- **Reisen:** gleiche Währung, höchstens 14 Tage Pause (einstellbar). Euro im Ausland je Land, daheim je Monat.
- **Land** kommt aus der Zeitzone des Handys, ohne Standortfreigabe.
- **Kurse:** currency-api (täglich), ersatzweise ExchangeRate-API. Offline erfasste oder umdatierte Käufe bekommen den Kurs ihres Kauftags nachgetragen.
- **Restaurants:** OpenStreetMap über drei Overpass-Server, letzte 8 Orte offline gespeichert.
- Daten liegen nur auf dem Gerät (localStorage), Sicherung über die Einstellungen.

## Ändern und veröffentlichen
    node tools/version.mjs        # Pflicht, sonst aktualisieren sich installierte Apps nicht
    node --test tests/kern.test.mjs
    NODE_PATH=$(npm root -g) node tests/oberflaeche.mjs
Veröffentlichen heißt: diesen Ordner per HTTPS ausliefern (z. B. GitHub Pages).
