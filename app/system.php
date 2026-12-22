<main id="system" class="container py-4">
<a href="./" class="text-decoration-none"><i class="bi bi-arrow-left"></i> Zurück zum Rider</a>
<h1 class="h3 my-3">System</h1>
<?php if(isset($_SESSION['notice'])): ?>
<div class="alert alert-info alert-dismissible" role="status"><?= h($_SESSION['notice']) ?>
<button class="btn-close" data-bs-dismiss="alert" aria-label="Schließen"></button></div>
<?php unset($_SESSION['notice']); endif ?>
<nav class="nav nav-underline mb-4 gap-3" aria-label="Systembereiche">
<a class="nav-link" href="#design">Firmenauftritt</a>
<a class="nav-link" href="#portal">Single Sign-on</a>
<a class="nav-link" href="#updates">Updates</a>
</nav>
<form id="design" class="card shadow-sm p-4 mb-4" method="post" enctype="multipart/form-data" action="?action=design">
<input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
<h2 class="h4">Firmenauftritt</h2>
<p class="text-body-secondary"><?= $central?'Das Portaldesign ist aktiv. Die lokalen Einstellungen bleiben gespeichert.':'Der lokale Firmenauftritt ist aktiv.' ?></p>
<div class="row g-4">
<div class="col-lg-6">
<label class="w-100 mb-3">Firmenname<input class="form-control" name="company" required maxlength="100" value="<?= h($personal['company_name']) ?>"></label>
<label class="w-100">Firmenlogo<input type="file" class="form-control" name="logo" accept="image/png,image/jpeg,image/webp"></label>
<div class="form-text mb-2">PNG, JPEG oder WebP bis 5 MB</div>
<?php if($personal['logo']): ?><label class="mb-2"><input class="form-check-input" type="checkbox" name="remove_logo"> Logo entfernen</label><?php endif ?>
<div class="row g-3">
<?php foreach(['primary_color'=>'Hauptfarbe','header_color'=>'Headerfarbe'] as $field=>$label): ?>
<div class="col-sm-6"><label for="<?= $field ?>"><?= $label ?></label>
<div class="input-group">
<input type="color" class="form-control form-control-color flex-grow-0" aria-label="<?= $label ?> auswählen" data-picker="<?= $field ?>" value="<?= h($personal[$field]) ?>">
<input class="form-control" id="<?= $field ?>" name="<?= $field ?>" value="<?= h($personal[$field]) ?>" required pattern="#[a-fA-F0-9]{6}" maxlength="7">
</div></div>
<?php endforeach ?>
</div>
</div>
<div class="col-lg-6">
<label class="w-100 mb-3">Standarddarstellung<select name="theme" class="form-select">
<?php foreach(['system'=>'System','light'=>'Hell','dark'=>'Dunkel'] as $value=>$label): ?>
<option value="<?= $value ?>" <?= $personal['theme']===$value?'selected':'' ?>><?= $label ?></option>
<?php endforeach ?>
</select></label>
<div class="small text-body-secondary mb-2">Vorschau der lokalen Einstellungen</div>
<div class="border rounded overflow-hidden">
<div class="p-3 fw-bold" id="sampleHeader"><img class="brand-logo" id="sampleLogo" alt="" <?= $personal['logo']?'src="'.h($personal['logo']).'"':'hidden' ?>> <span></span> · Rider Generator</div>
<div class="p-3"><span class="btn" id="sampleButton"><i class="bi bi-file-earmark-pdf-fill"></i> PDF / Drucken</span></div>
</div>
</div></div>
<label class="mt-4"><input class="form-check-input" type="checkbox" name="central" <?= $personal['central']?'checked':'' ?>> Bei aktiver Kopplung Firmenname, Logo, Farben und Standarddarstellung vom Portal übernehmen</label>
<div><button class="btn btn-primary mt-3">Firmenauftritt speichern</button></div>
</form>
<h2 class="h4 mb-3" id="portal">Produktionsportal</h2>
<div class="row g-4">
<div class="col-lg-5">
<section class="card shadow-sm p-4">
<h2 class="h5">Dienst registrieren</h2>
<p>Im Produktionsportal unter „System → Dienste koppeln“ die Startadresse eintragen und die Rücksprungadresse abgleichen.</p>
<dl><dt>Startadresse</dt><dd><code><?= h($base.'/') ?></code></dd>
<dt>Rücksprungadresse</dt><dd><code><?= h($callback) ?></code></dd></dl>
<p class="text-body-secondary mb-0">Unter „Team → Freigegebene Konten“ jedes Konto einzeln freigeben. Jedes Konto erhält einen eigenen Projektbereich.</p>
</section></div>
<div class="col-lg-7">
<form class="card shadow-sm p-4" method="post" id="connection" action="?action=portal">
<div class="d-flex flex-wrap align-items-center gap-2 mb-3">
<h2 class="h5 mb-0 me-auto">Single Sign-on</h2>
<span class="badge text-bg-<?= $enabled?'success':'secondary' ?>"><?= $enabled?'Aktiv':'Deaktiviert' ?></span></div>
<input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
<label class="w-100 mb-3">Portal-Adresse<input class="form-control" name="issuer" type="url" required value="<?= h($config['issuer']??'') ?>"></label>
<label class="w-100 mb-3">Dienst-ID<input class="form-control" name="client" required value="<?= h($config['client']??'') ?>"></label>
<label class="w-100 mb-3">Kopplungsschlüssel<input class="form-control" type="password" autocomplete="new-password" name="secret" <?= $config?'placeholder="Leer lassen für bisherigen Schlüssel"':'required' ?>></label>
<div class="d-flex flex-wrap gap-2">
<button class="btn btn-primary">Prüfen und aktivieren</button>
<?php if($enabled): ?><button class="btn btn-outline-danger" name="operation" value="disable" formnovalidate>Deaktivieren</button><?php endif ?>
</div>
<p class="small mt-3 mb-0 text-body-secondary">Nach der Abmeldung bleibt der <a href="./?local=1">lokale Wartungszugang</a> erreichbar.</p>
</form></div></div><div class="mt-4" id="updates"><?php PortalSuiteUpdater\render($updateState); ?></div>
</main>
