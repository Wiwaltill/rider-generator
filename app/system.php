<main id="system" class="container py-4">
<a href="./" class="text-decoration-none"><i class="bi bi-arrow-left"></i> Zurück zum Rider</a>
<h1 class="h3 my-3">System</h1>
<?php if(isset($_SESSION['notice'])): ?>
<div class="alert alert-info alert-dismissible" role="status"><?= h($_SESSION['notice']) ?>
<button class="btn-close" data-bs-dismiss="alert" aria-label="Schließen"></button></div>
<?php unset($_SESSION['notice']); endif ?>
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
<form class="card shadow-sm p-4" method="post" action="?action=portal">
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
</form></div></div></main>
