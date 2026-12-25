# Viessmann Optolink ohne Löten (mit 3D-Box für die Vitocal 222-S)

Eine Ergänzung zum Hauptprojekt **[esphome_vitohome](https://github.com/SoulSolistice/esphome_vitohome)**.
Dort steckt die eigentliche Arbeit: Es liest Viessmann-Geräte über die optische Schnittstelle (Optolink) lokal in Home Assistant ein.
Fragen zur Software und zu Datenpunkten sind dort richtig.

Hier geht es nur um zwei Dinge:

1. **Den Lesekopf ohne Löten bauen.** Das sollte auch bei anderen Viessmann-Geräten mit Optolink funktionieren, getestet ist es aber nur an der Vitocal 222-S.
2. **Eine 3D-gedruckte Box**, die nur an die Regelung dieser Wärmepumpe passt. Für andere Geräte braucht man einen eigenen Halter.

**Getestet nur mit:** Vitocal 222-S, Regelung Vitotronic 200 **WO1C** (Geräte-ID `0x204D`, CU401B_S), Protokoll P300.
Andere Anlagen können andere Adressen brauchen.

> **Auf eigene Gefahr.** Kein Projekt von Viessmann. Standardmäßig wird nur gelesen.

<img src="bilder/box_an_der_waermepumpe.jpg" alt="Fertige Sensorbox an der Vitocal 222-S" width="500">

## Ganz ohne Löten

Alles ist nur gesteckt: ESP32 und Widerstände auf dem Steckbrett, die Kabelbuchsen direkt auf den Beinchen der beiden Dioden.
Ein Klecks Heißkleber hält die Dioden im Halter. (Voraussetzung: ESP32 mit schon angelöteten Stiftleisten.)

<img src="bilder/aufbau_loetfrei.jpg" alt="Loetfreier Aufbau an der Regelung" width="500">

*Auf dem Foto: die erste Testversion, noch ohne Deckel.*

## Einkaufsliste

| Teil | Angabe |
|---|---|
| ESP32-C3 | Waveshare ESP32-C3-Zero |
| Infrarot-Diode (Sender, durchsichtig) | SIR 204 EVL, 3 mm, 875 nm |
| Fototransistor (Empfänger, dunkel) | SFH 309 FA, 3 mm |
| Widerstand | 180 Ω (braun-grau-braun) |
| Widerstand | 10 kΩ (braun-schwarz-orange) |
| Steckbrett | 170 Kontakte |
| Kabel | Dupont-Steckkabel Stecker-Buchse, plus eine Drahtbrücke |
| USB-C-Kabel | ein **Datenkabel** (reine Ladekabel gehen nicht) |
| Magnete | 8 Stück Neodym, 4 × 2 mm, für die Taschen in der Blende (mit etwas Sekundenkleber fixiert, schauen rund 0,2 mm heraus) |

![ESP32-C3-Zero](bilder/esp32_c3_zero.jpg)

## 3D-Druck

Datei: [`3d/viessmann-sensorbox.3mf`](3d/viessmann-sensorbox.3mf) (Bambu Studio)

Eigener Entwurf, mit Hilfe von Claude verbessert.

Teile: Gehäuse, Deckel, Blende, drei Steckclips.
Gedruckt mit: PLA, 0,4-mm-Düse, 0,2 mm Schichthöhe, 2 bis 3 Wände, ohne Stützen.

![Zusammengebaute Box](bilder/box_zusammengebaut.jpg)

![Alle Teile auseinandergezogen](bilder/box_explosion.jpg)

## Verkabelung

![Steckplan](bilder/steckplan.png)

| Bauteil | Bein | Kabel | Steckbrett | führt zu |
|---|---|---|---|---|
| IR-Diode | lang (Anode) | orange | a15 | über 180 Ω an 3V3 |
| IR-Diode | kurz (Kathode) | gelb | a6 | GPIO2 (TX) |
| Fototransistor | kurz (Collector, abgeflachte Seite) | braun | a9 | GPIO5 (RX), über 10 kΩ an 3V3 |
| Fototransistor | lang (Emitter) | grün | a2 | GND |

Achtung: Beim SFH 309 FA ist das **kurze** Bein der Collector. Die 5V-Reihe wird nicht benutzt.

## Position an der Regelung

![Die Schnittstelle ohne Box](bilder/waermepumpe_front.jpg)

Links und rechts vom „V“ sitzen zwei Punkte:

- **IR-Diode** vor den linken Punkt (leuchtet nicht)
- **Fototransistor** vor den rechten Punkt (leuchtet grün)

![Nahaufnahme](bilder/optolink_nah.jpg)

## Software

1. In Home Assistant die App **ESPHome Device Builder** installieren.
2. [`esphome/waermepumpe-optolink.yaml`](esphome/waermepumpe-optolink.yaml) und [`esphome/wp_extra.yaml`](esphome/wp_extra.yaml) in den ESPHome-Ordner kopieren.
3. [`esphome/secrets.example.yaml`](esphome/secrets.example.yaml) als Vorlage für die eigene `secrets.yaml` nehmen.
4. Das erste Mal per USB flashen, danach über WLAN.

Die Kommunikation übernimmt [esphome_vitohome](https://github.com/SoulSolistice/esphome_vitohome). Die Dateien hier sind unsere Konfiguration für die Vitocal 222-S als Beispiel.
Für andere Geräte die passenden Datenpunkte aus dem Hauptprojekt nehmen.

Schreiben (Raum-Solltemperaturen) ist in der YAML **auskommentiert**. Wer es aktiviert: selten schreiben, keine Automatik, die ständig schreibt.

## Dashboard-Karten (optional)

Im Ordner `karte/`. Nach `/config/www/waermepumpe/` kopieren und als Ressource (JavaScript-Modul) eintragen.
Die Karten erwarten die Entitätsnamen aus dieser YAML. Zusätzliche Helfer (Tageswerte, COP) sind nicht enthalten.

## Bekannte Einschränkungen

- Die Energiezähler der Regelung ändern sich bei uns nur sehr selten.
- „Heizleistung (Test)“ und „Elektrische Leistung (Test)“ wirken plausibel, sind aber nicht nachgemessen.
- „Verdichter Frequenz“ ist ungeprüft.

## Danke

- [esphome_vitohome](https://github.com/SoulSolistice/esphome_vitohome) (GPL-3.0), Datenpunkt-Katalog und Komponente
- [JuergenLeber/home-assistant-optolink](https://github.com/JuergenLeber/home-assistant-optolink), Schaltungsidee
- [Vitocal Card](https://github.com/Flost42600/vitocal-card) von Flost42600 (MIT), Basis der Übersichtskarte

## Lizenz

[MIT](LICENSE). Ausnahme: [`esphome/wp_extra.yaml`](esphome/wp_extra.yaml) steht unter [GPL-3.0](esphome/LICENSE-GPL-3.0.txt), weil sie aus dem Katalog von esphome_vitohome erzeugt ist. Die Übersichtskarte enthält den MIT-Hinweis der Vitocal Card im Dateikopf.
