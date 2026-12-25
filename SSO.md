# Produktionsportal: SAML und ergänzende API

Der Rider Generator verwendet dieselbe lokal gebündelte SAML-SP-Integration wie die übrigen Portal-Tools. Verbindlich sind der [SAML-Leitfaden](https://github.com/Wiwaltill/sso/blob/main/integrations/saml.md), die [Agentenübergabe](https://github.com/Wiwaltill/sso/blob/main/integrations/AGENT-HANDOFF.md), der [API-Vertrag](https://github.com/Wiwaltill/sso/blob/main/integrations/portal-api-v1.md) und die [Menüregeln](https://github.com/Wiwaltill/sso/blob/main/integrations/header-menus.md).

## Einrichtung und Migration

Zuerst das Portal mit PHP 8.3+, OpenSSL, DOM und zlib aktualisieren. Der Rider Generator benötigt PHP 8.2+, PDO SQLite, Sessions sowie für SSO OpenSSL, DOM, zlib, cURL und DNS-Abfragen. Die SAML-Bibliothek und ihre festgelegten Abhängigkeiten liegen unter `app/saml`; Composer auf dem Server ist nicht erforderlich.

Bestehende Kopplungen behalten Portal-Adresse, Dienst-ID und Schlüssel. Die Tabelle `identities` verknüpft unverändert das Paar `(issuer, subject)` mit dem bisherigen `users`-Datensatz. `subject` bleibt ein String. SAML verwendet die vom Portal bestätigte persistente NameID; keine Umwandlung oder Zusammenführung anhand von Namen oder E-Mail-Adressen. Rollen, Rider-Eigentümer, einzelne Projektfreigaben, lokale Sperren und Passwortdaten bleiben erhalten. Vor Aktualisierung einer bereits aktivierten Kopplung unter Team prüfen, dass mindestens ein persönlich freigegebenes Portalkonto im Rider Generator die Rolle Admin hat.

Neue Kopplungen werden unter System eingerichtet. Die HTTPS-ACS-Adresse ist die angezeigte Rücksprungadresse, etwa `https://rider.example.org/tool/portal-login`. Jede Portalidentität braucht eine persönliche Freigabe im Portal. Die App importiert freigegebene Konten auch bei gespeicherter, noch deaktivierter Kopplung. Neue Konten starten als Freelancer; `is_admin` erteilt keine automatische Rider-Adminrolle. Unter Team die gewünschte Rider-Adminrolle ausdrücklich zuweisen, danach unter System die ausschließliche SAML-Anmeldung aktivieren. Ohne aktiven freigegebenen Rider-Admin bleibt die gespeicherte Verbindung deaktiviert.

Bei aktiver Kopplung sind lokale Passwortanmeldungen, `local=1` und bereits bestehende lokale Sitzungen gesperrt. Ein Portalfehler schaltet keinen lokalen Zugang frei. Einrichtungs- und eigenständiger Betrieb ohne aktive Kopplung behalten die lokale Anmeldung. Abmelden aus dem Rider Generator zeigt eine erneute Portalanmeldung an; es beendet nicht die Portal-Sitzung. Nach bewusster Deaktivierung durch einen berechtigten SSO-Admin sind gespeicherte lokale Konten wieder nutzbar.

## Anmeldung

Die authentifizierte Connection bestätigt Portalinstanz, Dienst-ID, eigene Entity-ID, ACS-Adresse und IdP-Zertifikat. Der Client erzeugt einen SAML-AuthnRequest und hält Request-ID, zufälligen RelayState, Vertrauensdaten, Kopplungsbindung, Ablauf und geprüftes Rückkehrziel pro Versuch ausschließlich serverseitig. Mehrere Tabs können getrennte Versuche abschließen.

Die Antwort kommt als HTTP-POST an `/portal-login`. Die SameSite-Lax-POST-Brücke läuft vor dem Sitzungsstart. Sie übernimmt keine Identität und ersetzt kein Sitzungscookie; erst der anschließende gleichseitige POST verarbeitet die Antwort. Das OneLogin PHP-SAML Toolkit prüft Signaturen, Aussteller, Audience, Empfänger, Request-Zuordnung und Ablauf. Der Versuch wird einmalig verbraucht. Unaufgeforderte, abgelaufene und wiederverwendete Antworten werden abgelehnt.

Nach erfolgreicher SAML-Prüfung löst das Backend den kurzlebigen `portal_api_code` mit `client_id`, `sub` und `X-Portal-Key` am Endpunkt `saml-session` ein. Die bestätigte API-Identität muss zur SAML-NameID passen. Die bisherige Kontozuordnung wird weiterverwendet, die aktuelle persönliche Dienstfreigabe über `services` bestätigt, lokale Aktivität geprüft und die Sitzungs-ID erneuert. Nicht gespeicherte POST-Anfragen werden nie automatisch wiederholt.

## Ergänzende Portal-Funktionen

Branding, Kontenabgleich, Dienste-Menü und Avatar bleiben auf der ergänzenden HTTPS-API. Schlüssel und Dienste-Tickets bleiben im Backend. HTTP-Clients prüfen TLS, binden DNS an geprüfte öffentliche IPs, setzen Zeitlimits und folgen keinen authentifizierten Weiterleitungen. Die Dienstliste übernimmt Reihenfolge und persönliche Freigaben des Portals.

Nach spätestens 60 Sekunden wird beim nächsten geschützten Zugriff die Freigabe erneut über `services` bestätigt. Bei Entzug, Kontodeaktivierung, Schlüsselwechsel oder fehlender Bestätigung wird die Sitzung beendet, ohne Konten und Rider zu löschen. Lokale Rollen- und Aktivitätsänderungen machen bestehende Sitzungen über `auth_version` ungültig. Portal-Sync per Webhook ist nicht eingerichtet.

Das interne Rückkehrziel wird aus erlaubten Seitennamen, geprüften Rider-IDs, Reitern und Systemabschnitten erzeugt und pro Anmeldung gespeichert. Fremde Rücksprung-URLs werden ignoriert. Nach Timeout kann dieselbe Seite wieder geöffnet werden. Ungespeicherte Formulare bleiben bei einer abgelaufenen Sitzung im ursprünglichen Fenster erhalten; ein neues Fenster dient zur Anmeldung, anschließend wird Kontobezug und CSRF erneuert.

## Prüfungen

`tests/portal-connection.php` prüft Erstaktivierung, minimale Rollen, Identitätserhalt sowie den Erhalt lokaler Passwortdaten, Rider und Freigaben. `tests/accounts.php` prüft die bestehende Datenmigration. `tests/portal.php` prüft den ergänzenden API-Vertrag. `tests/saml.php` und optional `SSO_ROOT` mit `tests/portal_integration.php` prüfen die Interoperabilität mit dem tatsächlichen Portal in getrennten Prozessen. Die Browser-Fixture signiert synthetische SAML-Antworten mit ausschließlich temporären Testschlüsseln. Keine echten Instanzdaten oder Zugangsdaten verwenden.

Vor produktivem Betrieb zusätzlich HTTPS, die tatsächliche Rewrite-Regel für den POST-Callback einschließlich Unterpfaden und den vorgesehenen Rider-Administrator prüfen. Versionen, Tags und Releases werden nur nach ausdrücklichem Auftrag geändert.
