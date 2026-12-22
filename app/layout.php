<!doctype html>
<html lang="de" data-default-theme="<?= h($brand['theme']??'system') ?>">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= $systemPage?"System · ":"" ?>Rider Generator · <?= h($user["company"]) ?></title>
<link rel="icon" href="icon.svg">
<link rel="stylesheet" href="bootstrap/bootstrap.min.css">
<link rel="stylesheet" href="bootstrap-icons/bootstrap-icons.css">
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="password-visibility.css">
<?php require __DIR__.'/brand.php'; ?>
<body class="bg-body-tertiary min-vh-100 d-flex flex-column">
<nav class="navbar navbar-expand-xl shadow-sm sticky-top bg-primary d-print-none" data-bs-theme="dark">
<div class="container-xxl">
<a class="navbar-brand fw-bold text-truncate" href="./"><?php if($logo): ?><img src="<?= h($logo) ?>" class="brand-logo" alt="Firmenlogo"><?php else: ?><i class="bi bi-soundwave"></i><?php endif ?> <?= h($user["company"]) ?> · Rider Generator</a>
<button class="navbar-toggler text-white" data-bs-toggle="collapse" data-bs-target="#menu" aria-controls="menu" aria-expanded="false" aria-label="Navigation"><i class="bi bi-list"></i></button>
<div class="collapse navbar-collapse" id="menu">
<a class="nav-link text-white me-auto py-2" href="./"><i class="bi bi-file-earmark-music"></i> Rider bearbeiten</a>
<?php if($local): ?>
<a class="btn text-white <?= $systemPage?'text-decoration-underline':'' ?>" id="settings" href="?page=system" <?= $systemPage?'aria-current="page"':'' ?>><i class="bi bi-gear"></i> System</a>
<?php else: ?>
<div class="dropdown"><button class="btn text-white dropdown-toggle" data-bs-toggle="dropdown">Dienste</button>
<div class="dropdown-menu dropdown-menu-end"><?php foreach($_SESSION['services'] as $link): ?>
<a class="dropdown-item" href="<?= h($link['url']) ?>" target="_blank" rel="noopener noreferrer"><i class="bi bi-<?= h($link['icon']) ?>"></i> <?= h($link['name']) ?></a>
<?php endforeach ?></div></div>
<span class="text-white mx-2"><?= h($_SESSION['identity']['name']) ?></span>
<?php endif ?>
<form method="post" action="?action=logout" class="order-xl-last ms-xl-3"><input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>"><button id="logout" class="btn text-white px-0"><i class="bi bi-box-arrow-right"></i> Abmelden</button></form>
<div class="dropdown">
<button class="btn text-white dropdown-toggle px-0" data-bs-toggle="dropdown" aria-expanded="false"><i id="mode" class="bi bi-circle-half"></i> Darstellung</button>
<div class="dropdown-menu dropdown-menu-end" id="themes"></div></div></div></div></nav>
<?php require __DIR__.($systemPage?'/system.php':'/editor.php'); ?>
<?php require __DIR__.'/portal-updater/footer.php'; PortalSuiteUi\footer('Rider Generator','Wiwaltill/rider-generator',$local?'?page=system#updates':null); ?>
<script src="bootstrap/bootstrap.bundle.min.js"></script>
<script src="password-visibility.js"></script>
<script src="theme.js"></script>
<?php if($systemPage): ?><script src="system.js"></script><script src="updater-ui.js"></script><?php else: ?><script src="app.js"></script><?php endif ?>
</body></html>
