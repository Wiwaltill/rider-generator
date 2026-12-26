<main id="system" class="container-xxl flex-grow-1 py-4 narrow">
    <h1 class="h3">System</h1>
    <nav class="d-flex flex-wrap gap-2 my-3" aria-label="Bereiche der Systemeinstellungen">
        <a class="btn btn-sm btn-outline-secondary" href="#settings-brand"><i class="bi bi-palette-fill me-1"></i>Corporate Design</a>
        <a class="btn btn-sm btn-outline-secondary" href="#portal"><i class="bi bi-shield-lock me-1"></i>Single Sign-on</a>
        <a class="btn btn-sm btn-outline-secondary" href="?page=updates"><i class="bi bi-arrow-repeat me-1"></i>Updates</a>
    </nav>
    <?php
require_once __DIR__.'/portal-pairing/Wizard.php';
 if(isset($_SESSION['notice'])): ?>
        <div class="alert alert-<?= !empty($_SESSION['noticeError'])?'danger':'success' ?> alert-dismissible" role="status"><?= h($_SESSION['notice']) ?>
            <button class="btn-close" data-bs-dismiss="alert" aria-label="Schließen"></button>
        </div>
    <?php unset($_SESSION['notice'],$_SESSION['noticeError']); endif ?>
    <div class="vstack gap-4">
        <section id="settings-brand" class="card card-body" tabindex="-1">
            <h2 class="h5 mb-3"><i class="bi bi-palette"></i> Corporate Design</h2>
            <form id="design" class="vstack gap-3" method="post" enctype="multipart/form-data" action="?action=design">
                <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
                <p class="mb-0"><?= $central?'Firmenname, Logo, Farben und Darstellung kommen aus dem <a href="#portal">Produktionsportal</a>. Die lokalen Einstellungen bleiben gespeichert.':'Du kannst Firmenname, Logo, Farben und Darstellung auch <a href="#portal">aus dem SSO-Portal übernehmen</a>.' ?></p>
                <?php if($central): ?>
                    <div class="brand-sample d-flex align-items-center gap-2 rounded px-3 py-2">
                        <?php if($logo): ?><img src="<?= h($logo) ?>" class="brand-logo" alt="Portal-Logo"><?php endif ?>
                        <strong><?= h($user['company']) ?> · Rider Generator</strong>
                    </div>
                <?php endif ?>
                <label class="form-check m-0"><input class="form-check-input" type="checkbox" name="central" <?= $personal['central']?'checked':'' ?> data-enabled="<?= (int)$enabled ?>"> Bei aktiver Kopplung das Portaldesign übernehmen</label>
                <fieldset class="vstack gap-3" <?= $central?'disabled':'' ?>>
                    <label>Firmenname<input class="form-control" name="company" required maxlength="100" value="<?= h($personal['company_name']) ?>"></label>
                    <div>
                        <?php if($personal['logo']): ?>
                            <img class="logo-preview bg-white rounded border p-1 mb-2" alt="Firmenlogo" src="<?= h($personal['logo']) ?>">
                            <label class="ms-2"><input class="form-check-input" type="checkbox" name="remove_logo"> Logo entfernen</label>
                        <?php endif ?>
                        <label class="w-100">Firmenlogo<input type="file" class="form-control" name="logo" accept="image/png,image/jpeg,image/webp"></label>
                        <div class="form-text">PNG, JPG oder WebP · maximal 5 MB · transparentes PNG empfohlen</div>
                    </div>
                    <div class="row g-3">
                        <?php foreach (['primary_color' => 'Hauptfarbe (Buttons und Akzente)', 'header_color' => 'Headerfarbe'] as $key => $label): ?>
                            <?php $default = '#0d6efd'; ?>
                            <div class="col-md-6" data-color-field data-color-default="<?= h($default) ?>">
                                <label class="form-label" for="<?= $key ?>"><?= $label ?></label>
                                <div class="d-flex align-items-start gap-2">
                                    <details class="brand-picker flex-grow-1">
                                        <summary class="form-control" aria-label="<?= $label ?> auswählen">
                                            <span class="brand-color-chip" data-color-chip></span>
                                            <span data-color-label><?= h(strtoupper($personal[$key])) ?></span>
                                            <i class="bi bi-chevron-down ms-auto" aria-hidden="true"></i>
                                        </summary>
                                        <div class="brand-picker-panel">
                                            <label class="form-label">Hex-Farbcode
                                                <input class="form-control" id="<?= $key ?>" name="<?= $key ?>" value="<?= h(strtoupper($personal[$key])) ?>" pattern="#[0-9A-Fa-f]{6}" maxlength="7" required spellcheck="false" autocomplete="off" data-color-hex>
                                            </label>
                                            <?php foreach (['h' => ['Farbton', 360], 's' => ['Sättigung', 100], 'l' => ['Helligkeit', 100]] as $channel => [$name, $max]): ?>
                                                <label class="form-label small mb-2"><?= $name ?>
                                                    <input type="range" min="0" max="<?= $max ?>" step="1" data-color-channel="<?= $channel ?>">
                                                </label>
                                            <?php endforeach ?>
                                            <div class="brand-swatches mt-3" aria-label="Farbvorschläge">
                                                <?php foreach (['0D6EFD', '203A43', '198754', '6F42C1', 'DC3545', 'FD7E14', 'FFC107', '111111', 'FFFFFF'] as $color): ?>
                                                    <button type="button" class="brand-swatch" data-color-swatch="#<?= $color ?>" aria-label="Farbe #<?= $color ?>" title="#<?= $color ?>"></button>
                                                <?php endforeach ?>
                                            </div>
                                        </div>
                                    </details>
                                    <button class="btn btn-outline-secondary" type="button" aria-label="<?= $label ?> zurücksetzen" data-color-reset>
                                        <i class="bi bi-arrow-counterclockwise" aria-hidden="true"></i>
                                        Zurücksetzen
                                    </button>
                                </div>
                                <div class="small mt-2" data-color-contrast aria-live="polite"></div>
                            </div>
                        <?php endforeach ?>
                    </div>
                    <p class="small text-body-secondary mb-0">Schrift auf Buttons und Header wird automatisch hell oder dunkel gewählt.</p>
                    <label class="form-label mb-0">Standarddarstellung
                        <select class="form-select" name="theme">
                            <?php foreach (['system' => 'System', 'light' => 'Hell', 'dark' => 'Dunkel'] as $value => $label): ?>
                                <option value="<?= $value ?>" <?= $personal['theme'] === $value ? 'selected' : '' ?>><?= $label ?></option>
                            <?php endforeach ?>
                        </select>
                    </label>
                    <div class="brand-preview border rounded overflow-hidden" id="brand-preview">
                        <div class="brand-preview-header d-flex align-items-center gap-2 p-3">
                            <img class="brand-logo" alt="" <?= $personal['logo']?'src="'.h($personal['logo']).'"':'hidden' ?>>
                            <strong class="text-break"><?= h($personal['company_name']) ?> · Rider Generator</strong>
                        </div>
                        <div class="d-flex align-items-center gap-3 p-3">
                            <span class="small">Design-Vorschau</span>
                            <span class="btn btn-primary btn-sm">Beispielbutton</span>
                        </div>
                    </div>
                </fieldset>
                <button type="submit" class="btn btn-primary align-self-start"><i class="bi bi-floppy-fill"></i> Design speichern</button>
            </form>
        </section>
        <section id="portal" class="card card-body" tabindex="-1">
            <h2 class="h5 mb-3"><i class="bi bi-shield-lock"></i> Single Sign-on
                <?php if($config): ?><span class="badge text-bg-<?= $enabled?'success':'secondary' ?>"><?= $enabled?'Aktiv':'Deaktiviert' ?></span><?php endif ?>
            </h2>
            <?php PortalSuitePairing\Wizard::render(); ?>
            <p>Manuelle Einrichtung: Lege im Produktionsportal unter „System → Dienste koppeln“ einen Dienst an. Gib unter „Team“ die gewünschten Konten frei und übernimm anschließend die drei Kopplungswerte.</p>
            <div class="bg-body-tertiary rounded p-3 mb-3 text-break">
                <div class="small text-body-secondary">Startadresse</div>
                <div class="mb-2 user-select-all"><?= h($base.'/') ?></div>
                <div class="small text-body-secondary">Rücksprungadresse</div>
                <div class="user-select-all"><?= h($callback) ?></div>
            </div>
            <form class="vstack gap-3" method="post" id="connection" action="?action=portal">
                <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
                <label>Portal-Adresse<input class="form-control" name="issuer" type="url" required value="<?= h($config['issuer']??'') ?>" placeholder="https://portal.example.org/index.php"></label>
                <label>Dienst-ID<input class="form-control" name="client" autocomplete="off" spellcheck="false" required value="<?= h($config['client']??'') ?>"></label>
                <label>Kopplungsschlüssel<input class="form-control" type="password" autocomplete="new-password" name="secret" <?= $config?'placeholder="Leer lassen, um den bisherigen Schlüssel zu behalten"':'required' ?>></label>
                <label class="form-check"><input class="form-check-input" type="checkbox" name="portal_enabled" <?= $enabled?'checked':'' ?>> Anmeldung ausschließlich über SAML aktivieren</label><p class="form-text m-0">Bei aktivem SSO sind lokale Passwortanmeldungen und local=1 gesperrt. Vorher unter Team mindestens einem freigegebenen Portalkonto die Rider-Rolle Admin zuweisen. Lokale Konten und Passwörter bleiben gespeichert.</p>
                <div class="d-flex flex-wrap gap-2">
                    <button class="btn btn-primary"><i class="bi bi-link-45deg"></i> Verbindung prüfen und speichern</button>
                    <button class="btn btn-outline-secondary" name="operation" value="test">Nur prüfen</button>
                    <?php if($enabled): ?><button class="btn btn-outline-danger" name="operation" value="disable" formnovalidate>Deaktivieren</button><?php endif ?>
                </div>
            </form>
        </section>
    </div>
</main>
