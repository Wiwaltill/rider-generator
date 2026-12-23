# Rider Generator

Technical Rider mit frei platzierbaren Instrumenten und wiederverwendbaren Texten erstellen. Der Editor speichert automatisch in SQLite. Vor dem Schließen „Gespeichert“ abwarten.

Unter **Projekt → Rider-Fassung** wählst du den Aufbau für den aktuellen Rider.

Die Live-Vorschau zeigt die tatsächlichen PDF-Seiten einschließlich Seitenumbrüchen und Fußzeilen. PDF.js 5.6.205 (Apache-2.0) läuft lokal im Browser.

Das Pfeilsymbol öffnet die große Vorschau im aktuellen Browserfenster. Mit **Esc** oder der Schließen-Schaltfläche geht es zurück. In beiden Ansichten passt **↕** das PDF an die sichtbare Seitenhöhe an, ein Klick auf die Prozentzahl an die Seitenbreite. Mit **+** und **−** lässt sich bis 250 % vergrößern und bei Bedarf auch unter 50 % bis zur Seitenhöhe verkleinern. Vergrößerte Seiten lassen sich mit der Maus oder per Wischgeste seitlich verschieben.

- **Kompakt** ist die Voreinstellung. Bühnenplan und Texte folgen der Bausteinreihenfolge. Kurze Texte lassen sich unter PDF-Layout zweispaltig anordnen. Bei mehr Inhalt oder manuellen Seitenumbrüchen folgen weitere Seiten.
- **Langfassung** beginnt mit einem unnummerierten Deckblatt mit Bandlogo und Titel. Auf dem zweiten Blatt beginnt die Zählung mit Seite 1. Dort folgen Einleitung, Kontakte und Inhaltsverzeichnis. Das PDF enthält ein verlinktes Inhaltsverzeichnis mit automatisch berechneten Seitenzahlen. Die Texte folgen einspaltig, der Bühnenplan kommt auf eine eigene Seite am Ende.

Beim Wechsel bleiben Einleitung, zweite Kontaktperson, Layout und Bausteine gespeichert. Einleitung und zweite Kontaktperson erscheinen nur in der Langfassung. Bestehende Rider ohne Auswahl öffnen sich in der Kompaktfassung.

Neue Rider starten mit **Standard** in Helvetica, einspaltig und ohne Zierlinien im Kopfbereich. Bestehende Rider lassen sich unter **PDF-Layout** umstellen. Für Arial im PDF und für Zeichen außerhalb des lateinischen Grundumfangs von Helvetica nutzt der Export Liberation Sans.

Unter **PDF-Layout → Schriften** wählst du Schriftart und Stärke für Titel, Überschriften und Fließtext getrennt. Für die mitgelieferten Schriften gibt es Regular (400) und Bold (700). Liberation Sans, Serif und Mono sind lokal enthalten. Die Auswahl wird im Rider und in der Layoutvorlage gespeichert. Logos und Beschriftungen in der Bühnenplangrafik bleiben unverändert.

Unter **PDF-Layout → Schriftgrößen** kannst du Titel (12–44 pt), Überschriften (9–24 pt) und Fließtext (8–16 pt) in Schritten von 0,5 pt einstellen. Die Werte werden im Rider und in Layoutvorlagen gespeichert. **Schriftgrößen zurücksetzen** stellt die Standardwerte der aktuellen Fassung wieder her. Größere Texte können zusätzliche Seiten benötigen. Die Schriftgrößen in der Bühnenplangrafik und in den laufenden Kopf- und Fußzeilen bleiben gleich.

Über **Eigene Schriften hochladen** kannst du statische und variable TrueType-Dateien (.ttf, maximal 2 MB pro Datei) unter einem eigenen Namen speichern. Wähle mehrere Schnitte einer Familie gemeinsam aus und gib den Familiennamen an. Gewicht und Kursivstil werden aus den TTF-Dateien gelesen. Sind Regular (400) und Bold (700) vorhanden, kannst du beide mit einem Klick für Fließtext sowie Titel und Überschriften übernehmen. Weitere Schnitte lassen sich unter demselben Familiennamen ergänzen. Prüfe, dass die Schrift die benötigten Zeichen enthält und du sie im Browser nutzen, an berechtigte Nutzer weitergeben und als Teilmenge in PDFs einbetten darfst. Die Dateien liegen in der SQLite-Datenbank. Die Bibliothek ist je Konto getrennt. Wer einen Rider sehen darf, kann die vollständigen darin verwendeten Schriftdateien laden.

Bei **variablen TTF-Schriften** mit Gewichtsachse (wght) erscheint unter jeder Auswahl ein Regler für den jeweiligen Wertebereich. Für Titel und Überschriften sind 700 und für Fließtext 400 voreingestellt, begrenzt auf den verfügbaren Bereich. Die Werte werden mit dem Rider und den Layoutvorlagen gespeichert. Andere Achsen bleiben auf ihren Standardwerten. Für den PDF-Export erzeugt der Browser lokal feste Schnitte mit HarfBuzz (harfbuzzjs 1.6.4, Dateien und Lizenzhinweise unter public/harfbuzz). Der Browser-Test für variable Schriften lässt sich mit VARIABLE_TTF und dem Pfad zu einer TTF mit Gewichten von 350 bis 785 aktivieren.

**PDF herunterladen** erstellt direkt im Browser eine A4-Datei. jsPDF und die Schriften liegen lokal unter public/jspdf. Der Export benötigt keinen externen Dienst. Texte sind auswählbar. Der Bühnenplan wird als hochauflösende Grafik eingebettet. Die HTML-Vorschau zeigt den Inhalt und markiert manuelle Seitenumbrüche. Automatische Umbrüche und Seitenzahlen erscheinen im PDF.

## Installation

1. PHP 8.2 oder neuer mit PDO SQLite und Sessions bereitstellen. HTTPS aktivieren. Bei einem Proxy muss PHP den HTTPS-Status vom Webserver erhalten.
2. Die Verzeichnisse app und public sowie portal-version.json nebeneinander hochladen. **Nur public/ als Webroot der Domain festlegen.** Daneben storage/ anlegen und dem PHP-Prozess Schreibrechte geben. Bei schreibbarem Elternverzeichnis erstellt PHP den Ordner selbst. Keine Composer- oder npm-Installation nötig.
3. Zugriff bis zum Abschluss der Ersteinrichtung auf den Betreiber beschränken. Wer die Einrichtung zuerst abschließt, wird Administrator. Die Domain öffnen, Firmenname, Benutzername, E-Mail und Passwort eintragen. Der Assistent legt storage/rider.sqlite an. Nach der Einrichtung erscheint bei weiteren Aufrufen die Anmeldung.
4. Zur Sicherung bei gestoppten Schreibzugriffen storage/ privat sichern. Bei manuellen Updates app, public und portal-version.json gemeinsam ersetzen. Die Datenbank enthält Kundeninformationen und den Passwort-Hash.

Lokal im Projektordner mit `php -S 127.0.0.1:8080 -t public` starten und [im Browser öffnen](http://127.0.0.1:8080/). HTTP ist nur am lokalen PHP-Entwicklungsserver vorgesehen.

## Übersicht und Editor

Unter „Meine Rider“ nach Künstler, Kunde oder Spielstätte suchen und die Liste nach Name, Datum oder Reihenfolge der Erstellung sortieren. „Neuer Rider“ öffnet ein leeres Projekt. Bestehende Rider über ihren Namen öffnen, duplizieren oder nach Bestätigung löschen. Der Editor hat pro Rider eine eigene Adresse. Alte Daten erhalten beim ersten Speichern eine Kennung. Vor dem Update offene Editorfenster speichern und danach neu laden.

## PDF-Layout je Rider

Beim Hochladen eines Kundenlogos ermittelt der Browser lokal eine passende Akzentfarbe und eine dunkle Grundschrift. Der Bühnenhintergrund bleibt unabhängig davon. Mit **Bühnenhintergrund zurücksetzen** kannst du eine gespeicherte Farbe wieder auf den neutralen Standard setzen. Eigene Schriftfarben bleiben erhalten. Die automatische Übernahme lässt sich vor dem Upload abwählen. Im **PDF-Layout** kannst du für Titel, Überschriften, Fließtext, Akzentfarbe und Bühnenhintergrund jeweils eine von bis zu sechs erkannten Logofarben anklicken. In jeder Reihe steht die runde Originalfarbe in der Mitte. Links findest du bis zu drei dunklere Varianten und rechts bis zu drei hellere. Die hellste Variante mischt 90 % Weiß bei und eignet sich für den Bühnenhintergrund. Ein Häkchen zeigt die Auswahl. Bei Schrift- und Akzentfarben mit geringem Kontrast auf Weiß erscheint ein Hinweis. Für bereits gespeicherte Logos steht **Logofarben übernehmen** bereit.

Im Editor **PDF-Layout** öffnen. Die Kopfzeile bestimmt die Anordnung von Logo und Titel auf der ersten Seite der Kompaktfassung. Die Langfassung hat ein eigenes Deckblatt. „Klassisch“ verwendet eine Linie über der Kopfzeile. „Limette“ stellt das Logo neben den Titel, „Ozean“ darüber. Die Vorlagen wählen Farben und Spaltenaufteilung vor. Alle Werte lassen sich danach einzeln anpassen. Das Kundenlogo bleibt beim Wechsel des Grunddesigns erhalten.

Unter **PDF-Layout → Schriftfarben** lassen sich Titel, Überschriften und Fließtext getrennt über Farbwähler oder Hex-Werte wie `#23583A` einstellen. Die Schriftfarben werden mit dem Rider und den Layoutvorlagen gespeichert. **Schriftfarben zurücksetzen** stellt die Farben des aktuellen Designs wieder her. Auch die Auswahl eines neuen Grunddesigns setzt die individuellen Schriftfarben zurück.

Unter **Meine Layoutvorlagen** einen Kundennamen eintragen und „Vorlage speichern“ wählen. Das persönliche Konto speichert Logo, Logohöhe, Kopfzeile, Namensanzeige, Farben und Spaltenaufteilung. In einem weiteren Rider die Vorlage auswählen und „Übernehmen“ anklicken. Das ersetzt dessen Layout einschließlich Logo und speichert den Rider automatisch. Die Inhalte bleiben erhalten. Wer Zugriff auf den Rider hat, sieht auch das übernommene Logo. Das Löschen der Vorlage ändert bestehende Rider nicht.

Ein PNG, JPEG oder WebP bis 5 MB wählen. Der Browser verkleinert das Bild und speichert es mit dem Rider. Die maximale Logohöhe ist zwischen 10 und 36 mm einstellbar. Auf Folgeseiten steht eine verkleinerte Variante. Enthält das Logo schon den Bandnamen, lässt sich der zusätzliche Produktionsname in der Kopfzeile ausblenden. Ohne Logo bleibt er sichtbar. Kundenfarben und Logo werden beim Duplizieren kopiert. Der Firmenauftritt unter System bleibt unabhängig.

Bei aktivierter Spaltenoption werden aufeinanderfolgende kurze Textbausteine paarweise gesetzt. Lange Abschnitte und Unterschriftslinien bleiben über die volle Breite. Manuelle Seitenumbrüche werden berücksichtigt. Die endgültige Aufteilung zeigt die heruntergeladene PDF-Datei.

## Bühnenplan

Unter **Bühne → Riser** fügst du ein Podest hinter den Instrumenten ein. Wähle es im Plan oder unter **Position** aus und gib Breite, Tiefe und Höhe in ganzen Zentimetern ein. Vorgabe sind 2 × 1 m bei 40 cm Höhe. Die Maße erscheinen im Plan und im PDF. Ohne Bühnenmaße ist die Darstellung schematisch. Mit den Eckgriffen änderst du dann die Symbolgröße unabhängig von den angegebenen Maßen.

Für einen maßstabsgetreuen Plan gib unter **Bühne** die Bühnenbreite und -tiefe in Metern ein und klicke auf **Maße übernehmen**. Ein Rasterfeld entspricht 1 × 1 m. Die Riser folgen ihren tatsächlichen Maßen, auch nach einer Drehung. Wähle einen einzelnen Riser aus und ziehe eine seiner vier Ecken. Breite und Tiefe werden in ganzen Zentimetern aktualisiert, die Höhe bleibt gleich. Für exakte Werte kannst du auch direkt die Maßfelder bearbeiten. Instrumente bleiben Symbole. Die Bühnenmaße werden mit dem Rider und den Bühnenplanvorlagen gespeichert. **Maße entfernen** wechselt zurück zur schematischen Darstellung.

Unter **Bühne → Meine Bühnenplanvorlagen** kannst du den gesamten Plan unter einem Namen für dein Konto speichern. In einem anderen Rider die Vorlage auswählen und **Übernehmen** anklicken. Ein vorhandener Plan wird erst nach Bestätigung ersetzt. Cmd+Z macht das Ersetzen rückgängig. Positionen, Beschriftungen, Größen, Drehungen und Gruppen bleiben erhalten. Änderungen im Rider oder das Löschen einer Vorlage haben keinen Einfluss auf andere Rider.

Unter **Bühne** ein Instrument antippen oder mit der Maus aus der Leiste auf die Fläche ziehen. Anschließend auf der Bühne frei verschieben. Die Pfeiltasten bewegen die ausgewählte Position in kleinen Schritten, mit Umschalt in größeren. Bei fokussiertem Bühnensymbol öffnen Backspace und Entf die Löschbestätigung. Für Bläser stehen neben dem allgemeinen Symbol Saxophon, Posaune, Trompete, Tuba und Klarinette zur Verfügung. Ein Rack lässt sich separat platzieren. Auf der freien Bühne einen Rahmen um die Mittelpunkte der gewünschten Symbole ziehen. Mit Umschalt-, Strg- oder Cmd-Klick einzelne Symbole hinzufügen oder abwählen. Die Auswahl an einem ihrer Symbole verschieben, an einer Ecke proportional skalieren oder am runden Pfeil um den gemeinsamen Mittelpunkt drehen. Umschalt rastet beim Drehen in 15°-Schritten ein. Die Größen bleiben zwischen 50 und 250 %. Cmd+A wählt alle Bühnenelemente aus. Cmd+D dupliziert die Auswahl, ohne die Zwischenablage zu ändern. Cmd+G gruppiert die Auswahl dauerhaft im Rider. Cmd+Umschalt+G löst die ausgewählten Gruppen auf. Unter Windows und Linux Strg statt Cmd verwenden. Ein Klick auf ein Mitglied wählt die ganze Gruppe. Beim Zusammenfassen mehrerer Gruppen entsteht eine gemeinsame Gruppe ohne Untergruppen. Kopien sind unabhängig vom Original. Cmd+C kopiert die Auswahl, Cmd+X schneidet sie aus und Cmd+V fügt sie im selben oder einem anderen bearbeitbaren Rider unter „Bühne“ ein. In einem leeren Plan bleiben die Positionen erhalten. Ausschneiden wird sofort gespeichert und lässt sich mit Cmd+Z rückgängig machen. Die eingefügten Elemente sind sofort ausgewählt. Die Zwischenablage liegt in der aktuellen Anmeldesitzung und gilt auch in anderen Tabs derselben Sitzung. Beim Abmelden wird sie geleert. Ein Klick auf freie Fläche hebt die Auswahl auf.

Cmd+Z macht eine Bühnenänderung rückgängig, Cmd+Umschalt+Z stellt sie wieder her (Windows und Linux mit Strg). Die beiden Pfeilbuttons unter dem Plan haben dieselbe Funktion. In der Beschriftung gelten die normalen Textkürzel. Der Verlauf umfasst bis zu 100 Schritte und bleibt beim Reiterwechsel erhalten. Beim Neuladen beginnt ein neuer Verlauf. Die Beschriftung bleibt in der Vorschau und im PDF waagerecht. Das Publikum befindet sich unten. Bei überlappenden Einträgen die gewünschte Position über die Liste auswählen. „Eigene Position“ eignet sich für zusätzliche Geräte. Längere Beschriftungen stehen in der nummerierten Legende.

Bestehende Pläne aus dem früheren 3 × 3-Raster werden beim Öffnen auf die entsprechenden Positionen der freien Fläche übertragen. Die Beschriftung bleibt erhalten. Der Editor ordnet Symbole anhand des Textes zu. Die neue Darstellung wird beim nächsten Speichern übernommen.

## Textbausteine

Über „Neue Kategorie“ kannst du leere Kategorien für dein Konto anlegen, sortieren und später über das Plus oder per Drag & Drop befüllen. Im Rider erscheinen nur Kategorien mit verfügbaren Textbausteinen.

Unter **Textbausteine** nach Inhalt oder Kategorie suchen, persönliche Vorlagen anlegen, bearbeiten und löschen. Neue Installationen enthalten 55 Teamtexte. Bestehende Bibliotheken erhalten beim ersten Öffnen der Textbausteine oder des Editors die 41 zusätzlichen Vorschläge einmalig. Admins können die Vorschläge bearbeiten und löschen. Angaben in eckigen Klammern bitte vor dem Versand durch die tatsächlichen Werte der Produktion ersetzen. Frühere eigene Bausteine erhalten die Kategorie „Allgemein“. Die Bibliothek zeigt die Bausteine unter den jeweiligen Kategorieüberschriften. Mit dem Plus neben einer Kategorie legst du dort weitere Texte an. Für eine neue Kategorie oben **Textbausteine anlegen** öffnen und den Kategorienamen eingeben. Ein Klick auf eine Zeile öffnet den Baustein. Zum Verschieben **Alle Kategorien** wählen und das Suchfeld leeren. Am Griff links neben der Überschrift verschiebst du die gesamte Kategorie samt Bausteinen. Die Reihenfolge wird für dein Konto gespeichert und auch in der Bausteinauswahl im Rider angezeigt. Die Reihenfolge bereits eingefügter Abschnitte bleibt erhalten. Ziehe einen Baustein am Griff rechts zur gewünschten Einfügelinie oder verwende die Pfeiltasten am fokussierten Griff. Du kannst eigene private Texte in andere Kategorien verschieben. Bei Teamtexten können nur Admins die Kategorie für das ganze Team ändern. Die Sortierung bleibt persönlich und gilt auch im Rider-Editor. Bereits eingefügte Texte bleiben unverändert. Mit **Weiteren Baustein hinzufügen** lassen sich mehrere Texte gleichzeitig anlegen. Jeder Baustein benötigt nur den Text. Bei neuen Bausteinen wird die Kategorie als bearbeitbare Überschrift im Rider übernommen. Kategorie und Teamfreigabe gelten für alle Einträge im Formular. Die Bausteine werden gemeinsam gespeichert und können anschließend einzeln geändert werden.

Mit dem Stift neben der Kategorieüberschrift änderst du den Namen. Der Papierkorb öffnet einen Dialog für die gesamte Kategorie, auch wenn gerade ein Suchfilter aktiv ist. Du kannst die Bausteine nach „Allgemein“ oder in eine andere Kategorie verschieben. Nur mit der zusätzlichen Option zum endgültigen Mitlöschen werden auch die Texte gelöscht. Änderungen sind möglich, wenn du alle sichtbaren Bausteine der Kategorie bearbeiten darfst. Teamtexte ändern sich für das gesamte Team. Private Texte anderer Konten und bereits erstellte Rider bleiben unverändert.

Im Rider unter **Bausteine** nach Kategorie filtern oder in Titel und Inhalt suchen. Ein Klick auf eine Karte fügt den Text direkt in den Rider ein. Suche und Filter bleiben erhalten. Mit dem Stift kannst du die Kopie im Rider bearbeiten. Jeder Text wird in der Auswahlreihenfolge als eigener Absatz eingefügt. Gibt es bereits einen Textabschnitt mit genau diesem Kategorienamen, werden die neuen Absätze dort angehängt. Neue Kategorien erscheinen in der Reihenfolge der ersten Auswahl. Unter **Aus Ridern übernehmen** lassen sich vorhandene Texte kopieren.

Im Rider verschiebst du eine ganze Kategorie einschließlich ihrer Texte und des Seitenumbruchs am Griff neben der Überschrift. Am oberen und unteren Fensterrand scrollt der Editor beim Ziehen automatisch. Die Langfassung setzt den Bühnenplan weiterhin ans Ende. Am Griff neben dem Text kannst du einzelne Bausteine auch in andere Kategorien ziehen. Die Linie zeigt die Einfügestelle. Mit den Pfeiltasten am fokussierten Griff wechselst du am Anfang oder Ende einer Kategorie in die benachbarte Textkategorie. Beim Verschieben des letzten Textes bleibt die leere Kategorie im Editor erhalten. Vorschau und PDF lassen leere Kategorien aus. Der Papierkorb neben dem Text entfernt nach Bestätigung nur diesen Baustein. Beim letzten Text entfällt auch die Überschrift. Der Papierkorb an der Überschrift entfernt den ganzen Abschnitt. Die Bibliothek bleibt unverändert. Neue Texte behalten ihre internen Absätze. Ältere Rider enthalten keine gespeicherten Bausteingrenzen. Der Editor trennt solche Texte an Leerzeilen, soweit sie nicht als zusammenhängender Bibliothekstext erkannt werden. Admins können Texte für das gesamte Team bereitstellen. Bitte technische Angaben wie Signalart und Übergabepunkt vor der Verwendung für den jeweiligen Auftrag prüfen.

„Freitext“ fügt einen leeren Abschnitt ein. Leere Bereiche werden ausgelassen. „Auf neuer Seite beginnen“ erzwingt im PDF einen Seitenumbruch vor dem jeweiligen Abschnitt.

## Funkfrequenzen

Unter **Bausteine → Funkfrequenzen** öffnest du das Freitextfeld für Funkstrecken, In-Ear-Monitoring und Reserven. Es ist ein regulärer Rider-Abschnitt und lässt sich verschieben, bearbeiten oder entfernen.

Unter **Shure Wireless Workbench · Show oder CSV importieren** kannst du eine XML-basierte **.shw**-Showdatei direkt auswählen (bis 20 MB, getestet mit Wireless Workbench 7.1). Die Vorschau enthält die Kanalnamen und Frequenzen aus dem Geräteinventar in MHz. Mehrfach belegte Frequenzen bleiben sichtbar. Weitere Frequenzen aus der Koordination kannst du separat hinzufügen. Prüfe deren Verwendung vor der Übernahme. Scanwerte, Sperrbereiche, Kontaktdaten und Show-Pakete werden nicht importiert.

Alternativ in [Shure Wireless Workbench 7](https://content-files.shure.com/Pubs/wireless-workbench-7/en-US/en-US/reports.html) unter **Reports → Inventory report → Export** eine CSV-Datei erstellen. Im Abschnitt **Funkfrequenzen** den Import öffnen und den Bericht auswählen. Die Datei (bis 2 MB) wird lokal im Browser gelesen. Unterstützt werden Komma, Semikolon und Tabulator als Spaltentrenner. Die Tabelle braucht eine Spalte „Frequency“ oder „Frequenz“. Kanalnamen sind optional. Ohne angegebene Einheit gilt MHz.

Die Vorschau sortiert jede Gruppe aufsteigend nach Frequenz. Beim Anhängen wird die gesamte Auswahl nach MHz sortiert, einschließlich bearbeiteter Frequenzen. Vorhandener Freitext bleibt unverändert. In der Vorschau kannst du jede Funkstrecke einzeln an- oder abwählen und ihren Text bearbeiten. Inventar- und CSV-Einträge sind vorausgewählt, zusätzliche Koordinationswerte aus Showdateien zunächst abgewählt. „Alle auswählen“ gilt jeweils für die zugehörige Gruppe. Bitte Frequenzen, Einheiten, Reserven und Kanalnamen prüfen. **Auswahl an Freitext anhängen** ergänzt den bestehenden Text nur um die markierten Einträge. Nur der übernommene Text wird im Rider gespeichert und in beiden PDF-Fassungen ausgegeben. Der Import führt keine Frequenzkoordination durch.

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

Unter **System → Corporate Design** Firmenname, Logo (PNG, JPEG oder WebP bis 5 MB), Hauptfarbe, Headerfarbe und Standarddarstellung einstellen. Wie im Produktionsportal lassen sich beide Farben per Hex-Wert, Farbton, Sättigung, Helligkeit oder Farbvorschlag wählen. Kontrastwerte und Vorschau aktualisieren sich sofort. „Zurücksetzen“ stellt die jeweilige Farbe auf #0D6EFD. Bei der Portal-Kopplung werden die Designwerte einschließlich Logo abgerufen. Der Schalter im Bereich Corporate Design legt fest, ob sie verwendet werden. Die lokalen Werte bleiben in SQLite erhalten. Bei aktiver Übernahme prüft der nächste angemeldete Seitenaufruf nach 15 Minuten das Portaldesign erneut. Bei einem Abruffehler bleibt der letzte gültige Stand erhalten. Nach fünf Minuten versucht der Generator den Abruf erneut. „Nur prüfen“ testet eingegebene Kopplungsdaten ohne sie zu speichern. Persönliche Darstellungswünsche haben Vorrang. Der Firmenauftritt gilt für die Weboberfläche.

## GitHub-Updates

Als Admin unter **System → Updates** auf der eigenen Seite `?page=updates` die Prüfung manuell starten. Der Updater verwendet ausschließlich stabile Releases von Wiwaltill/rider-generator. Der Tag (z. B. v1.0.0) muss zur Version in portal-version.json passen. Ein Push allein löst keine Installation aus.

PHP 8.2+, ZipArchive, ausgehendes HTTPS zu api.github.com und codeload.github.com sowie Schreibrechte auf die Programmdateien sind erforderlich. Vor der bestätigten Installation sichert der Updater den Programmcode unter storage/.portal-updater außerhalb des Webroots. Diese Sicherung enthält keine Kundendaten. Die SQLite-Datenbank separat sichern. Über den Updatebereich lässt sich die letzte Codeversion wiederherstellen. Datenbankänderungen bleiben bestehen. Bei unterbrochenen Installationen den lokalen Zugang über ?local=1 nutzen und ?page=updates öffnen.

## Speicherung und Aktualisierung

Vor dem Update die SQLite-Datenbank sichern, offene Rider speichern und danach neu anmelden. Beim ersten Aufruf werden bestehende Rider automatisch aus den bisherigen Kontodaten in die Tabelle riders übernommen. Die erste lokale Anmeldung behält die Adminrolle. Bestehende Portalidentitäten starten als Freelancer. Bei doppelten alten Kennungen erhält der zweite Rider eine neue Adresse. Nach der Umstellung gelten die Teamrechte auch für bestehende Projekte. Ein Code-Rollback allein stellt den früheren Datenstand nicht wieder her.

Jeder Rider wird einzeln gespeichert (maximal 4 MB je Anfrage). Parallel geänderte Stände werden abgewiesen. Bei einem Konflikt offene Änderungen manuell sichern und nach Neuladen erneut eintragen. Die Sitzung läuft nach spätestens zwei Stunden Inaktivität ab. Nach der Anmeldung öffnet sich die zuvor angeforderte Seite mit Rider und Reiter oder dem gewählten Systemabschnitt. Bei einem abgelaufenen Zugang während der Bearbeitung über „Erneut anmelden“ ein neues Fenster öffnen. Das ursprüngliche Fenster mit dem Entwurf geöffnet lassen und dort nach der Anmeldung mit demselben Konto ausdrücklich erneut speichern. Ungespeicherte Eingaben bleiben nur im geöffneten Fenster. Details siehe [SSO-Abgleich](SSO.md).

## Test

Mit PHP, Node.js und lokal verfügbarem Playwright samt Chromium `sh tests/run.sh` ausführen. PHP und CHROME können als Umgebungsvariablen auf die jeweiligen Programme zeigen. Der Test verwendet eine temporäre Kopie, simulierte Portalantworten und Port 18946. Die Datenmigration und Rollen mit `php tests/accounts.php` prüfen. Den API-Client separat mit `php tests/portal.php` und die Update- und Wiederherstellungslogik mit `php tests/updater.php` prüfen.
