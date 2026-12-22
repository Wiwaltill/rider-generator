# Rider Generator

Technical Rider mit Projektdaten, technischem Kontakt, Bühnenraster, Inputliste, Monitorwegen und Anforderungen erstellen. Ein Beispiel lässt sich duplizieren oder durch einen neuen Rider ersetzen. Der Editor speichert automatisch in SQLite. Vor dem Schließen „Gespeichert“ abwarten. Unter „PDF / Drucken“ im Browser A4 und „Als PDF speichern“ wählen und Browser-Kopf- und Fußzeilen ausschalten. Die Vorschau zeigt den Inhalt, die Seitenumbrüche zeigt der Druckdialog.

## Installation

1. PHP 8.2 oder neuer mit PDO SQLite und Sessions bereitstellen. HTTPS aktivieren. Bei einem Proxy muss PHP den HTTPS-Status vom Webserver erhalten.
2. Die Verzeichnisse app und public sowie portal-version.json nebeneinander hochladen. **Nur public/ als Webroot der Domain festlegen.** Daneben storage/ anlegen und dem PHP-Prozess Schreibrechte geben. Bei schreibbarem Elternverzeichnis erstellt PHP den Ordner selbst. Keine Composer- oder npm-Installation nötig.
3. Zugriff bis zum Abschluss der Ersteinrichtung auf den Betreiber beschränken. Wer die Einrichtung zuerst abschließt, wird Administrator. Die Domain öffnen, Firmenname, Benutzername, E-Mail und Passwort eintragen. Der Assistent legt storage/rider.sqlite an. Nach der Einrichtung erscheint bei weiteren Aufrufen die Anmeldung.
4. Zur Sicherung bei gestoppten Schreibzugriffen storage/ privat sichern. Bei manuellen Updates app, public und portal-version.json gemeinsam ersetzen. Die Datenbank enthält Kundeninformationen und den Passwort-Hash.

Lokal im Projektordner mit `php -S 127.0.0.1:8080 -t public` starten und [im Browser öffnen](http://127.0.0.1:8080/). HTTP ist nur am lokalen PHP-Entwicklungsserver vorgesehen.

## Übersicht und Editor

Unter „Meine Rider“ nach Künstler, Kunde oder Spielstätte suchen und die Liste nach Name, Datum oder Reihenfolge der Erstellung sortieren. „Neuer Rider“ öffnet ein leeres Projekt. Bestehende Rider über ihren Namen öffnen, duplizieren oder nach Bestätigung löschen. Der Editor hat pro Rider eine eigene Adresse. Alte Daten erhalten beim ersten Speichern eine Kennung. Vor dem Update offene Editorfenster speichern und danach neu laden.

## Bausteine

Unter „Bausteine“ Abschnitte anlegen, umbenennen und verschieben. Auch Bühnenplan, Inputliste und Monitorwege lassen sich verschieben. Leere Bereiche werden ausgelassen. Für einen Einseiter z. B. Zufahrt, Anschlüsse und Bestätigung einfügen. Für ausführliche Rider bei Bedarf „Auf neuer Seite beginnen“ setzen. Im Auswahlmenü unter den Vorlagen stehen ausgefüllte Textbausteine aller eigenen Projekte zum Kopieren. Spätere Änderungen betreffen nur die Kopie.

## Produktionsportal

1. Für SSO zusätzlich PHP-cURL, dns_get_record und ausgehendes HTTPS zu einem öffentlichen Portal auf Port 443 bereitstellen. Auf Apache mod_rewrite aktivieren und public/.htaccess mit übertragen. Bei Nginx den Pfad /portal-login intern auf portal-login.php umschreiben und Queryparameter erhalten. Unterpfade entsprechend ergänzen. Callback-Parameter von Zugriffslogs ausschließen.
2. Als lokaler Admin **System** öffnen. Startadresse im Produktionsportal unter **System → Dienste koppeln** eintragen und die angezeigte Rücksprungadresse exakt vergleichen. Unter **Team → Freigegebene Konten** die gewünschten Konten einzeln freigeben.
3. Im Rider Generator Portal-Adresse inklusive ggf. index.php, Dienst-ID und Kopplungsschlüssel eintragen. „Verbindung prüfen und speichern“ wählen. Vorhandene Schlüssel lassen sich ersetzen. Die SQLite-Datei enthält den Schlüssel und muss privat bleiben.
4. Zum Test in einem zweiten Browser die Dienstekachel öffnen. Zum lokalen Wartungszugang nach Abmeldung die Startadresse mit ?local=1 öffnen. Dort kann der lokale Admin die Kopplung deaktivieren. Die App-Abmeldung beendet die Portalsitzung nicht.

## Profil, Team und Freigaben

Im **Profil** können lokale Konten Namen, optionalen Benutzernamen, Profilbild und Passwort ändern. Bei der Passwortänderung wird das aktuelle Passwort benötigt. Die Anmeldung per E-Mail bleibt möglich. SSO-Konten verwalten ihr Profil und Passwort im Produktionsportal.

Unter **Team** können Admins lokale Konten anlegen, Passwörter zurücksetzen, Rollen zuweisen und Zugänge sperren. Das eigene Konto und der letzte aktive lokale Admin sind geschützt. Rollenänderungen und Sperren beenden die betreffende Sitzung beim nächsten Zugriff. Der Abgleich mit dem Portal übernimmt freigegebene Konten bereits vor ihrer ersten Anmeldung. Neue Portalkonten starten als Freelancer. Eine Portal-Adminrolle gewährt keine automatischen Adminrechte im Rider Generator.

| Rolle | Rider bearbeiten | Freigaben und Löschen | Team, System, Updates |
| --- | --- | --- | --- |
| Admin | Alle | Alle | Ja |
| Nutzer | Alle | Eigene | Nein |
| Freelancer | Eigene und mit Bearbeitungsrecht geteilte | Eigene | Nein |

Über das Personensymbol **Freigaben** in der Übersicht können Admins und Eigentümer pro Freelancer „Lesen“, „Bearbeiten“ oder „Kein Zugriff“ festlegen. Lesen erlaubt den PDF-Druck. Der Zugriff auf einen einzelnen Rider ersetzt keine Portalfreigabe.

## Firmenauftritt

Unter **System → Corporate Design** Firmenname, Logo (PNG, JPEG oder WebP bis 5 MB), Hauptfarbe, Headerfarbe und Standarddarstellung einstellen. Wie im Produktionsportal lassen sich beide Farben per Hex-Wert, Farbton, Sättigung, Helligkeit oder Farbvorschlag wählen. Kontrastwerte und Vorschau aktualisieren sich sofort. „Zurücksetzen“ stellt die jeweilige Farbe auf #0D6EFD. Bei der Portal-Kopplung werden die Designwerte einschließlich Logo abgerufen. Der Schalter im Bereich Corporate Design legt fest, ob sie verwendet werden. Die lokalen Werte bleiben in SQLite erhalten. Zum Aktualisieren des Portaldesigns die Verbindung erneut prüfen. Persönliche Darstellungswünsche haben Vorrang. Der Firmenauftritt gilt für die Weboberfläche.

## GitHub-Updates

Als Admin unter **System → Updates** auf der eigenen Seite `?page=updates` die Prüfung manuell starten. Der Updater verwendet ausschließlich stabile Releases von Wiwaltill/rider-generator. Der Tag (z. B. v1.0.0) muss zur Version in portal-version.json passen. Ein Push allein löst keine Installation aus.

PHP 8.2+, ZipArchive, ausgehendes HTTPS zu api.github.com und codeload.github.com sowie Schreibrechte auf die Programmdateien sind erforderlich. Vor der bestätigten Installation sichert der Updater den Programmcode unter storage/.portal-updater außerhalb des Webroots. Diese Sicherung enthält keine Kundendaten. Die SQLite-Datenbank separat sichern. Über den Updatebereich lässt sich die letzte Codeversion wiederherstellen. Datenbankänderungen bleiben bestehen. Bei unterbrochenen Installationen den lokalen Zugang über ?local=1 nutzen und ?page=updates öffnen.

## Speicherung und Aktualisierung

Vor dem Update die SQLite-Datenbank sichern, offene Rider speichern und danach neu anmelden. Beim ersten Aufruf werden bestehende Rider automatisch aus den bisherigen Kontodaten in die Tabelle riders übernommen. Die erste lokale Anmeldung behält die Adminrolle. Bestehende Portalidentitäten starten als Freelancer. Bei doppelten alten Kennungen erhält der zweite Rider eine neue Adresse. Nach der Umstellung gelten die Teamrechte auch für bestehende Projekte. Ein Code-Rollback allein stellt den früheren Datenstand nicht wieder her.

Jeder Rider wird einzeln gespeichert (maximal 4 MB je Anfrage). Parallel geänderte Stände werden abgewiesen. Bei einem Konflikt offene Änderungen manuell sichern und nach Neuladen erneut eintragen. Die Sitzung läuft nach spätestens zwei Stunden Inaktivität ab. Details siehe [SSO-Abgleich](SSO.md).

## Test

Mit PHP, Node.js und lokal verfügbarem Playwright samt Chromium `sh tests/run.sh` ausführen. PHP und CHROME können als Umgebungsvariablen auf die jeweiligen Programme zeigen. Der Test verwendet eine temporäre Kopie, simulierte Portalantworten und Port 18946. Die Datenmigration und Rollen mit `php tests/accounts.php` prüfen. Den API-Client separat mit `php tests/portal.php` und die Update- und Wiederherstellungslogik mit `php tests/updater.php` prüfen.
