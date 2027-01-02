# callidus Welt

Begehbare 3D-Fassung der Webseite, online unter /welt/ (seit 01.01.2027). Zugang über den Umschalter „Lesen / In 3D begehen“ oben im Header (`src/layouts/BaseLayout.astro`, `.view-switch` in `global.css`).

## Online-Betrieb
- `npm run build` baut erst die Webseite, dann die Welt nach `dist/welt` und zuletzt die Abzüge (`scripts/welt-daten.mjs`). Nur die Welt: `npm run build:welt`. Die Seite wird alle vier Stunden neu gebaut, so bleiben Erdbeben, Raumstation, Temperaturen und Rezeptbilder frisch.
- Kein eigener Server. Gruppen laufen über die Firebase Realtime Database der Spiele (`src/gruppen-netz.js`, Projekt wattrennen-online, Bereich `g/`, dieselben Regeln wie die LUCIDUS-Spielwelt). Das Format in `src/gruppen-daten.js` ist auf diese Regeln zugeschnitten: Namen höchstens 12 Zeichen, Lage höchstens 48. Prüfung an der echten Datenbank: `node tests/welt-netz-echt.mjs`.
- Weltkugel (`globus/`, seit 02.01.2027 online): eigene Fassung von `weltkugel-sauber` ohne Kameras und Flugzeuge, die Messwerte kommen als Abzug (`scripts/welt-quellen/`). Grundsatz: Besucher rufen keinen Messdienst selbst auf. Kameras erst nach Klärung von Island und London und des Datenschutzes bei Straßenbildern, Flugzeuge brauchen einen Server.
- Nur zu Hause gibt es die Vollansicht des Körper-Atlas (`VOLL` in `src/entdecken.js`, Ordner `koerper-atlas` neben dem Projekt). Vor dem Freischalten die Atlas-Texte fachlich prüfen lassen.
- Infopoints (`src/infopoint.js`): derselbe Assistent wie auf der Webseite (`askCallidus`, 30 Fragen am Tag je Browser). Der Platz im Raum wird beim Bauen gesucht, damit er Möbel, Tore und Sternverstecke nicht verstellt. Die Funktion antwortet nur der Webseite und `localhost:4321`, zum Testen also `dist` dort ausliefern (`PORT=4321 node welt-3d/server.mjs --nur-hier`).
- Datenschutz: Abschnitt 30 in `src/data/legal-pages.json`. Neue Dienste oder Datenarten dort nachtragen.

## Aufbau
- Entwickeln: `npx vite --config welt-3d/vite.config.js` im Projektordner, dann http://localhost:4395 (Abzüge kommen aus `dist/welt/daten`, also vorher einmal bauen)
- `src/bau.js` Baukasten, `src/welt.js` Orte, `src/inhalte.js` Tafeln, `src/main.js` Steuerung und Kamera, `src/avatar.js` Figur, `src/himmel.js` Weltraum und Planeten, `src/karussell.js` drehbare Hologramme
- Bücher, Artikel, Wissenskarten, Audios, Kompass und FAQ kommen direkt aus `src/data` der Webseite.
- Von Hand übertragen und bei Änderungen nachzuziehen: Produkte, App-Preise, Mental-Load-Text (`src/inhalte.js`).
- Umsehen: Maus ziehen, Pfeil links/rechts, `R` oder Knopf „Umdrehen“, am Handy rechts wischen.
- Bildqualität: Knopf „Bild“. Automatik startet passend zur Grafikkarte und senkt die Auflösung, wenn es unter 48 Bilder pro Sekunde fällt.
- Fassung 3: warmes Haus statt Plattformen. `src/netz.js` formt Körper, `src/avatar.js` Figur mit Skelett. Lampenlicht wird beim Laden in die Farben gerechnet (`backe` in `src/bau.js`), es gibt keine laufenden Schatten.
- Planeten in der Weltall-Kugel sind anklickbar und bringen in den Raum. Auf Sofas und Sessel kann man sich setzen (`E`).

## Fassung 4 (30.12.2026): Gartenhaus, Trainer, Portal, Gruppe
- Zweites Haus „Gartenhaus“ (`src/anbau.js`, steht bei x = 120, wird nach dem Start in kleinen Schritten gebaut): vier Wissensräume nach Kategorien, Küche, Trainingsraum, Treffpunkt, Mein Portal. Zugang durch das Tor in der Sternenhalle, über die Karte oder den Planeten.
- `src/inhalte2.js`: Tagesimpulse (gleiche Regel wie auf der Webseite), Rezepte, Selbst-Checks, Trainer, Gruppe, Portal.
- `src/uebungen.js`: acht Übungen als Gelenkwinkel, `Avatar.turne` hält die Füße am Boden.
- `server-teile.mjs`: nur beim Entwickeln, reicht die Vollansichten von nebenan durch.
- Test mit Handys im WLAN: Doppelklick auf „Welt im WLAN starten.cmd“ (Port 4396). Damit ist die Welt für alle im Heimnetz erreichbar, solange das Fenster offen ist.
- `src/portal.js`: normale Firebase-Anmeldung der Webseite, liest nur. Google-Anmeldung geht nur auf freigegebenen Adressen, also auf localhost, nicht über die WLAN-Adresse.
- `src/entdecken.js` (30.12.2026): Globusraum und Körperraum, zwei einzeln stehende Räume bei z = 120, Zugang durch Tore im Gartenhaus oder die Karte. Die Vollansichten kommen aus den Ordnern `weltkugel-sauber` und `koerper-atlas` (`server-teile.mjs` reicht sie unter `/welt-globus/` und `/welt-atlas/` durch). Solange eine offen ist, pausiert die Welt. Quellenangaben an den Wandtafeln nicht entfernen.
- `src/himmelsraeume.js` (30.12.2026): Sternwarte (Ort 20, Tor in der Sternenhalle) und Atemgarten (Ort 21, Tor im Gartenhaus), beide ohne Decke, bei z = 180. Neue Räume nur bis z = 200, weiter lässt das Gruppenformat keine Plätze zu.
- `src/sterne.js` rechnet Planeten, Mond und Dunkelheit (gegen NASA JPL Horizons geprüft, Abweichung unter 0,3°), `sterne.html` und `src/sternwarte.js` sind die Vollansicht „Durchs Fernrohr“. Sterndaten: d3-celestial, BSD, Lizenztext in `src/stern-daten-lizenz.txt`, muss mitgeliefert werden. Kein Standort wird abgefragt, der Ort wird aus einer Liste gewählt.
- `src/atem.js`: Atemübung, Takt nach der Uhr, damit in einer Gruppe alle Blüten gleich atmen. Keine Heilversprechen.
- `src/schatz.js`: Schatzsuche mit 23 Sternen, Fragen und Urkunde. Allein liegt der Stand im Browser (`callidus-welt-schatz`), in der Gruppe in der Gruppe selbst (jeder schickt seine Funde mit). Drei Verstecke je Raum. Wer Möbel umstellt, muss prüfen, ob sie erreichbar bleiben.
- 31.12.2026: Trainer mit eigenem Körper und Sportkleidung (`art: 'sport'` in `src/avatar.js`), sechs wählbare Dot-Figuren (`src/dots.js`: Dot, Keimling, Tropfen, Wolke, Stern, Planet; folgen dem Skelett, Startfigur ist der Keimling, Mensch bleibt wählbar; neue Arten auch in `ARTEN` in `src/gruppen-daten.js` eintragen). `src/atem-uebungen.js`: neun Atemübungen in drei Stufen (Nummern 20 bis 46), Atemtrainer macht vor, Kamera von vorn (`welt.fest`), in der Gruppe eigener Platz je Person. Sternwarte: Einstellungen eingeklappt (`callidus-welt-sternwarte`). Farben an die Webseite angeglichen (Oliv `#838961`, Creme `#f5f7e9`), Holz und Terrakotta bleiben.
- Gewächshaus (31.12.2026, `src/gewaechshaus.js`, `src/pflanze.js`): Ort 22 bei (-120, 120), Tor in der Küche. Jede erledigte Tagesaufgabe lässt das eigene Bäumchen einen Schritt wachsen, höchstens einen am Tag, 30 Schritte bis zu reifen Früchten, dann in die Sammlung (die letzten sechs stehen auf der Bank) und neu säen. Ausgelassene Tage schaden nie. Drei Sorten. Stand nur im Browser (`callidus-welt-pflanze`), in der Gruppe sieht jeder seine eigene Pflanze. Himmel nach der Uhrzeit des Geräts. Kameraschwenk: `welt.schaue`.
- Die Zeitbande (31.12.2026): Karte und Zeittor im Raum „Apps & Spiele“ (`apps` in `src/welt.js`). Das Spiel öffnet sich im Rahmen in der Welt, Es liegt auf der Webseite unter `/spiel/zeitbande/`.
