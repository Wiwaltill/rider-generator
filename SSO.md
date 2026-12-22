# Produktionsportal – API v1 und Umsetzung

Geprüft an [Portal v1.1.5](https://github.com/Wiwaltill/sso/tree/cff1c4f/integrations), [Tourlabel Creator v1.0.2](https://github.com/Wiwaltill/Tourlabel-Creator/tree/9db840d/app) und [Stromplaner v2.0.2](https://github.com/Wiwaltill/power-planner/tree/e452967/inc). Rider verwendet eine lokale Kopie des Tourlabel-Clients. Die Einbindung erfolgt in app/sso.php und app/system.php.

## Kopplung

Im Portal unter System → Dienste koppeln die Startadresse registrieren. Die App zeigt die vollständige Rücksprungadresse einschließlich Unterpfad an, beispielsweise https://rider.example.org/tool/portal-login. In der App unter System die Portaladresse, Dienst-ID und den Kopplungsschlüssel eintragen. Schlüssel ausschließlich im privaten Backend halten. Lokale Einstellungen bei fehlgeschlagener Prüfung erhalten.

Das Portal verwendet ein eigenes HTTPS-Protokoll. Discovery über GET api=v1, vorhandene URL-Parameter erhalten. Endpunkte an die konfigurierte Instanz binden. Für POST den Schlüssel im Header X-Portal-Key und client_id im formularcodierten Body senden. TLS prüfen, öffentliche Ziele prüfen, DNS an geprüfte IP binden, Zeitlimits setzen und Weiterleitungen ausschließen. Bei connection Version, issuer, client_id und redirect_uri exakt prüfen. Firmenname, Logo, Farben und Standardmodus werden beim Koppeln gespeichert. Über System → Corporate Design lässt sich das lokale Design wählen. Die erste angemeldete Seite lädt das Profilbild über das persönliche Ticket. Weitere Seitenaufrufe aktualisieren es nach fünf Minuten, die Profilseite sofort. Bei einem Abruffehler bleibt das letzte Bild erhalten und der nächste Versuch folgt nach einer Minute. Ohne Bild erscheinen Initialen.

## Anmeldung

1. Unter Team → Freigegebene Konten jedes Konto einschließlich Administratoren persönlich freigeben. Die Kachel führt zur App, die bei aktivem SSO die Anmeldung startet. Ein lokaler Wartungszugang bleibt erhalten.
2. Je Anmeldung state und verifier unabhängig aus je 32 Zufallsbytes als kleingeschriebenes Hex erzeugen. Serverseitig maximal zehn Minuten an Sitzung, Verbindung und erlaubtes internes Rückkehrziel binden. Zum authorization_endpoint mit client_id, state und challenge weiterleiten. Challenge ist der SHA-256-Hexwert des Verifier-Textes.
3. Callback mit state und code prüfen, den Loginversuch einmalig verbrauchen und den Code binnen 60 Sekunden serverseitig mit verifier über exchange einlösen. Callback-Parameter aus der Adresse entfernen, keine vertraulichen Werte protokollieren.
4. iss prüfen und die Identität über (iss, sub als String) eindeutig einem aktiven App-Konto zuordnen. Beide Referenztools legen neue Identitäten mit der Rolle freelancer an. Lokale Rollen bleiben erhalten. Keine automatische Zusammenführung per E-Mail und keine automatische Übernahme von is_admin. Sitzungs-ID erneuern. Nur erlaubte interne GET-Ziele wiederherstellen.
5. services_ticket und services_expires serverseitig halten. Dienste in gelieferter Reihenfolge über services mit sub und Ticket abrufen. Bei Ablauf neue Anmeldung verlangen.

## Entzug und Unterschiede

Der Stromplaner prüft über inc/portal-session-access.php per accounts die Mitgliedschaft. Tourlabel Creator prüft in app/auth.php über services auch das Ticket. Beide verwenden höchstens 60 Sekunden alte Bestätigungen beim nächsten geschützten Aufruf. Tourlabel prüft zusätzlich nach einem Änderungsereignis. Bei fehlender Bestätigung Sitzung beenden und Daten erhalten. Portal-Logout und App-Logout sind getrennt.

Rider prüft beim Login und beim nächsten geschützten Zugriff nach 60 Sekunden über services. Bei Fehler wird die Sitzung beendet. Eine lokale Deaktivierung oder Neukopplung invalidiert bisherige Portalzugänge beim nächsten Zugriff. Portal-Sync per Webhook ist nicht eingerichtet.

## Rückkehr und Bedienung

Der Generator erzeugt das Rückkehrziel aus bekannten Seitennamen und geprüften Rider-IDs, Reitern und Systemabschnitten. Jeder ausstehende Portal-Login erhält sein eigenes Ziel im serverseitigen Sitzungszustand. Beim lokalen Login wird das Ziel ebenfalls serverseitig gehalten. Fremde Rücksprung-URLs werden ignoriert. Alte POST-Anfragen werden nach der Anmeldung nie automatisch wiederholt.

Die Verwaltung aktualisiert Formulare asynchron. Ein abgelaufener Zugang lässt die Eingaben im aktuellen Fenster stehen. Nach der Anmeldung in einem zweiten Fenster wird beim Fokuswechsel derselbe Kontobezug geprüft und das Formular erhält einen aktuellen CSRF-Wert. Speichern bleibt eine bewusste Benutzeraktion. Der automatische Teamabgleich verlängert die Sitzung nicht.

Der lokal gebündelte Meldungsdialog stammt aus dem SSO. Die CSP erlaubt dynamische Markenfarben über einen pro Antwort erzeugten Style-Nonce. Der Updater verwendet den gemeinsamen Kern mit der zusätzlichen Repositorykennung des Rider Generators.

Die Tabelle identities verknüpft (issuer, subject) eindeutig mit einem eigenen users-Datensatz. Das lokale Administratorkonto behält seine bestehenden Daten. Die App-Rolle und einzelne Freigaben steuern den Projektzugriff. Unter Team werden die freigegebenen Konten über accounts eingelesen. Die sichtbare Liste aktualisiert sich alle 15 Sekunden und bei erneutem Fokus, solange keine Bearbeitung läuft. Der Abgleich erhält lokale Rollen und lokale Sperren. Historische Konten ohne aktuelle Freigabe bleiben gekennzeichnet. Der Browser-Test simuliert die Portal-API. HTTPS, Rewrite, tatsächliche Kontofreigaben und Erreichbarkeit müssen in der jeweiligen Installation geprüft werden.
