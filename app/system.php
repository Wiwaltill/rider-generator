<main id="system" class="container-xxl flex-grow-1 py-4 narrow">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 class="h3 mb-0">System</h1>
        <a class="btn btn-outline-primary" href="?page=updates"><i class="bi bi-arrow-repeat"></i> Updates öffnen</a>
    </div>
    <nav class="d-flex flex-wrap gap-2 mb-4" aria-label="Bereiche der Systemeinstellungen">
        <a class="btn btn-sm btn-outline-secondary" href="#settings-brand"><i class="bi bi-palette me-1"></i>Corporate Design</a>
        <a class="btn btn-sm btn-outline-secondary" href="#portal"><i class="bi bi-shield-lock me-1"></i>Single Sign-on</a>
    </nav>
    <?php if(isset($_SESSION['notice'])): ?>
        <div class="alert alert-info alert-dismissible" role="status"><?= h($_SESSION['notice']) ?>
            <button class="btn-close" data-bs-dismiss="alert" aria-label="Schließen"></button>
        </div>
    <?php unset($_SESSION['notice']); endif ?>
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
                        <div class="form-text">PNG, JPEG oder WebP bis 5 MB</div>
                    </div>
                    <div class="d-flex flex-wrap gap-4">
                        <?php foreach(['primary_color'=>'Hauptfarbe','header_color'=>'Headerfarbe'] as $field=>$label): ?>
                            <div>
                                <label for="<?= $field ?>"><?= $label ?></label>
                                <div class="input-group mt-1 color-entry">
                                    <input type="color" class="form-control form-control-color flex-grow-0" aria-label="<?= $label ?> auswählen" data-picker="<?= $field ?>" value="<?= h($personal[$field]) ?>">
                                    <input class="form-control" id="<?= $field ?>" name="<?= $field ?>" value="<?= h($personal[$field]) ?>" required pattern="#[a-fA-F0-9]{6}" maxlength="7">
                                </div>
                            </div>
                        <?php endforeach ?>
                        <label>Darstellung<select name="theme" class="form-select">
                            <?php foreach(['system'=>'System','light'=>'Hell','dark'=>'Dunkel'] as $value=>$label): ?>
                                <option value="<?= $value ?>" <?= $personal['theme']===$value?'selected':'' ?>><?= $label ?></option>
                            <?php endforeach ?>
                        </select></label>
                    </div>
                    <div class="d-flex align-items-center gap-2 rounded px-3 py-2" id="sampleHeader">
                        <img class="brand-logo" id="sampleLogo" alt="" <?= $personal['logo']?'src="'.h($personal['logo']).'"':'hidden' ?>>
                        <strong><span></span> · Rider Generator</strong>
                        <span id="sampleButton" class="ms-auto rounded px-2 py-1 text-nowrap"><i class="bi bi-file-earmark-pdf-fill"></i> PDF</span>
                    </div>
                </fieldset>
                <button class="btn btn-primary align-self-start"><i class="bi bi-floppy"></i> Design speichern</button>
            </form>
        </section>
        <section id="portal" class="card card-body" tabindex="-1">
            <h2 class="h5 mb-3"><i class="bi bi-shield-lock"></i> Single Sign-on
                <?php if($config): ?><span class="badge text-bg-<?= $enabled?'success':'secondary' ?>"><?= $enabled?'Aktiv':'Deaktiviert' ?></span><?php endif ?>
            </h2>
            <p>Lege im Produktionsportal unter „System → Dienste koppeln“ einen Dienst an. Gib unter „Team“ die gewünschten Konten frei und übernimm anschließend die drei Kopplungswerte.</p>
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
                <p class="form-text m-0">Die <a href="./?local=1">lokale Anmeldung</a> bleibt als Notfallzugang erreichbar.</p>
                <div class="d-flex flex-wrap gap-2">
                    <button class="btn btn-primary"><i class="bi bi-link-45deg"></i> Verbindung prüfen und speichern</button>
                    <?php if($enabled): ?><button class="btn btn-outline-danger" name="operation" value="disable" formnovalidate>Deaktivieren</button><?php endif ?>
                </div>
            </form>
        </section>
    </div>
</main>
