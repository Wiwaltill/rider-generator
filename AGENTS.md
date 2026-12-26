# Arbeitsweise

Beauftragte Änderungen prüfen, angemessen testen, committen und nach Abgleich mit GitHub pushen. Vorhandene Benutzeränderungen erhalten.

## Release-Freigabe

Ohne ausdrücklichen Release-Auftrag keine Versionsänderungen, Tags oder GitHub-Releases erstellen, auch keine Entwürfe. Commit und Push sind keine Release-Freigabe.

## Portal-Integration

Vor Integrationsarbeiten die zentralen Vorgaben lesen und mit dem tatsächlichen Code abgleichen:

- [Agentenübergabe und Abnahme](https://github.com/Wiwaltill/sso/blob/main/integrations/AGENT-HANDOFF.md)
- [Integrationsleitfaden](https://github.com/Wiwaltill/sso/blob/main/integrations/README.md)
- [SAML, Kopplung und SSO-Pflicht](https://github.com/Wiwaltill/sso/blob/main/integrations/saml.md)
- [API-Vertrag](https://github.com/Wiwaltill/sso/blob/main/integrations/portal-api-v1.md)
- [Dienste-Menüs](https://github.com/Wiwaltill/sso/blob/main/integrations/header-menus.md)

Bei aktivem SSO keine lokale Passwortanmeldung, keinen `local=1`-Umweg und keine automatische lokale Freigabe bei Portalausfall. Bestehende Konten, Rider, Rollen, persönliche Freigaben und lokale Passwortdaten erhalten. Eine Kopplung darf nur aktiviert werden, wenn ein freigegebenes aktives Portalkonto bereits die ausdrücklich zugewiesene Rider-Rolle Admin besitzt. Ohne aktive Kopplung bleibt der eigenständige lokale Betrieb möglich.

## Private Angaben

Keine persönlichen Betreiber-Domains, produktiven Instanzadressen, privaten absoluten Rechner- oder Checkout-Pfade und Zugangsdaten veröffentlichen. Beispiele verwenden reservierte Domains wie `example.org`, `example.com`, `example.net` oder `example.test`, relative Pfade oder neutrale Platzhalter. Instanzwerte gehören in private, nicht versionierte Laufzeitkonfiguration. Vor jedem Commit betroffene Dateien und Diff gezielt prüfen. Öffentliche Projektlinks und beabsichtigte Urheberhinweise bleiben zulässig. Unveränderte Drittbibliotheken nicht für generische virtuelle Pfade funktional verändern.

## Programmdateiverzeichnis

Bei Änderungen an Programmdateien zuerst die zum Commit gehörenden neuen Dateien gezielt in den Git-Index aufnehmen, dann `php app/portal-updater/build-manifest.php` ausführen und das erzeugte `app/portal-updater/program-files.php` ebenfalls committen. Nach weiteren erfassten Änderungen erneut erzeugen. `--check` prüft die Aktualität. Das gilt auch bei Release-Vorbereitungen; es ist keine Release-Freigabe. Schutzpfade, unbekannte Dateien und private Statusdaten gemäß den [Regeln zur Hintergrundbereinigung](https://github.com/Wiwaltill/sso/blob/main/integrations/background-cleanup.md) behandeln.
