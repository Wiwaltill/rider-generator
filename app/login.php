<!doctype html>
<html lang="de" data-default-theme="<?= h($brand['theme']??'system') ?>">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $install?'Einrichtung':'Anmeldung' ?> · Rider Generator<?= $user?' · '.h($user['company']):'' ?></title>
<link rel="icon" href="icon.svg?v=<?= filemtime(__DIR__.'/../public/icon.svg') ?>">
<link rel="stylesheet" href="bootstrap/bootstrap.min.css">
<link rel="stylesheet" href="bootstrap-icons/bootstrap-icons.css">
<link rel="stylesheet" href="password-visibility.css?v=<?= filemtime(__DIR__.'/../public/password-visibility.css') ?>">
<link rel="stylesheet" href="style.css?v=<?= filemtime(__DIR__.'/../public/style.css') ?>">
<?php require __DIR__.'/brand.php'; ?>
<body class="bg-body-tertiary d-flex flex-column min-vh-100">
<?php require_once __DIR__.'/saml/AuthUi.php'; if(isset($_GET['login']))unset($_SESSION['signed_out']); PortalSuiteUi\AuthUi::header($user['company']??'',$logo??'','Rider Generator','icon.svg'); ?>
<main class="container py-5 login">
<section class="card shadow-sm p-4 suite-auth">
<?php require_once __DIR__.'/saml/AuthUi.php'; if(!empty($_SESSION['signed_out'])): PortalSuiteUi\AuthUi::logoutPanel($enabled?'./?portal_login=1':'./?login=1',$enabled?$config['issuer']:null); else: ?>
<?php PortalSuiteUi\AuthUi::heading($install?'Rider Generator einrichten':'Anmelden','Melde dich mit deinem persönlichen Zugang an.'); ?>

<?php if($error): ?><div class="alert alert-danger" data-initial-toast data-type="danger"><?= h($error) ?></div><?php endif ?>
<?php if($enabled): ?><p>Die Anmeldung erfolgt ausschließlich über das Produktionsportal.</p><a href="./?portal_login=1" class="btn btn-primary">Mit Produktionsportal anmelden</a><?php else: ?>
<form method="post" action="?action=<?= $install?'install':'login' ?>"><input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
<?php if($install): ?>
<p class="text-success"><i class="bi bi-check-circle-fill"></i> PHP, SQLite und Speicherverzeichnis bereit</p>
<p>Lege den lokalen Administrator an. Die Datenbank wurde bereits erstellt.</p>
<label class="mb-3">Firmenname<input class="form-control" name="company" required maxlength="100" autocomplete="organization"></label>
<label class="mb-3">Benutzername<input class="form-control" name="username" required pattern="[a-zA-Z0-9._\-]{2,64}" autocomplete="username"><small>2–64 Zeichen aus A–Z, a–z, Ziffern, Punkt, Bindestrich und Unterstrich</small></label>
<label class="mb-3">Admin-E-Mail<input class="form-control" name="email" type="email" required autocomplete="email"></label>
<?php else: ?>
<label class="my-3">Benutzername oder E-Mail<input class="form-control" name="login" required autocomplete="username"></label>
<?php endif ?>
<label class="mb-3">Passwort<input class="form-control" name="password" type="password" required autocomplete="<?= $install?'new':'current' ?>" <?= $install?'minlength="12" maxlength="72"':'' ?>><?= $install?'<small>Mindestens 12 Zeichen, maximal 72 Bytes</small>':'' ?></label>
<button class="btn btn-primary"><?= $install?'Einrichtung abschließen':'Anmelden' ?></button>
</form><?php endif ?><?php endif ?></section></main>
<?php require __DIR__.'/portal-updater/footer.php'; PortalSuiteUi\footer('Rider Generator','Wiwaltill/rider-generator',null); ?>
<script src="toast.js?v=<?= filemtime(__DIR__.'/../public/toast.js') ?>"></script>
<script src="theme.js?v=<?= filemtime(__DIR__.'/../public/theme.js') ?>"></script>
<script src="password-visibility.js?v=<?= filemtime(__DIR__.'/../public/password-visibility.js') ?>"></script></body></html>
