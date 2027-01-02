# Ernährungskompass

Ernährungs-App für das Handy: Wochenplan mit Rezepten und Snacks, Einkaufsliste, Tagebuch und Verlauf. Läuft offline, braucht kein Konto und speichert alle Einträge nur auf dem Gerät.

- **Daten:** Alle Einträge liegen in IndexedDB auf dem Gerät. Sichern und Übertragen über Einstellungen → Daten exportieren/importieren. Sicherungsdateien enthalten Gesundheitswerte und gehören nicht in dieses Repository.
- **Fotoanalyse (freiwillig):** Schätzt Nährwerte aus einem Essensfoto über die Claude-API. Nur dafür geht das Foto an Anthropic. Den eigenen API-Schlüssel trägt man in den Einstellungen ein; er bleibt auf dem Gerät, steht nicht in der Sicherung und gehört nie in dieses Repository.
- **Trinken:** Gläser mit einem Tipp eintragen, das Trinkziel steht in den Einstellungen. Erinnerungen laufen über den Kalender des Handys: Die App erstellt dafür eine ICS-Datei mit täglichen Terminen.
- **Android-App (Ordner `android`):** Zeigt dieselbe Web-App und ergänzt ein Trink-Widget und Erinnerungen mit Eintragen-Knöpfen. Gebaut wird mit `android/bauen.sh`, ohne Gradle. Bei Änderungen die Nummer in `android/version.txt` erhöhen. Der Signaturschlüssel liegt außerhalb und gehört nie in dieses Repository.
- **Lokal starten:** `python -m http.server 8137 --bind 127.0.0.1`, dann `http://localhost:8137` öffnen.
- **Update veröffentlichen:** In `version.js` die Nummer um 1 erhöhen und das Datum anpassen. Neue Dateien zusätzlich in die Liste in `sw.js` eintragen.
- **Schrift:** Bricolage Grotesque, SIL Open Font License 1.1 (siehe `schrift/`).
- **Gestaltung:** Abstände, Rundungen und Überschriften folgen den Fibonacci-Zahlen 8, 13, 21, 34, 55; Flächen sind im Verhältnis 1,618 zu 1 geteilt.

Die App ersetzt keine ärztliche Beratung.
