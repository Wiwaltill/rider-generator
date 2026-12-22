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
<nav class="navbar navbar-expand-xl shadow-sm sticky-top d-print-none" aria-label="Hauptnavigation">
    <div class="container-xxl">
        <a class="navbar-brand" href="./">
            <?php if($logo): ?><img src="<?= h($logo) ?>" class="brand-logo" alt=""><?php else: ?><i class="bi bi-soundwave"></i><?php endif ?>
            <span class="text-truncate"><?= h($user["company"]) ?> · Rider Generator</span>
        </a>
        <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#menu" aria-controls="menu" aria-expanded="false" aria-label="Navigation öffnen"><i class="bi bi-list"></i></button>
        <div class="collapse navbar-collapse" id="menu">
            <div class="navbar-nav me-auto">
                <a class="nav-link <?= $systemPage?'':'active' ?>" href="./"><i class="bi bi-file-earmark-music"></i> Meine Rider</a>
            </div>
            <div class="navbar-nav ms-auto align-items-xl-center gap-xl-2">
                <?php if($local): ?>
                    <a class="nav-link <?= $systemPage?'active':'' ?>" id="settings" href="?page=system" <?= $systemPage?'aria-current="page"':'' ?>><i class="bi bi-gear"></i> System</a>
                <?php else: ?>
                    <div class="dropdown">
                        <button class="nav-link dropdown-toggle" data-bs-toggle="dropdown"><i class="bi bi-grid"></i> Dienste</button>
                        <div class="dropdown-menu dropdown-menu-end">
                            <?php foreach($_SESSION['services'] as $link): ?>
                            <a class="dropdown-item" href="<?= h($link['url']) ?>" target="_blank" rel="noopener noreferrer"><i class="bi bi-<?= h($link['icon']) ?>"></i> <?= h($link['name']) ?></a>
                            <?php endforeach ?>
                        </div>
                    </div>
                <?php endif ?>
                <div class="dropdown">
                    <button class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Darstellung" title="Darstellung wählen">
                        <i id="mode" class="bi bi-circle-half"></i><span class="d-xl-none">Darstellung</span>
                    </button>
                    <div class="dropdown-menu dropdown-menu-end" id="themes"></div>
                </div>
                <?php $accountName=$local?$user['username']:$_SESSION['identity']['name']; ?>
                <span class="d-flex align-items-center gap-2 py-2" style="color:var(--header-ink)">
                    <span class="avatar text-uppercase"><?= h(preg_match('/^./u',$accountName,$initial)?$initial[0]:'') ?></span>
                    <span class="text-truncate account-name"><?= h($accountName) ?></span>
                </span>
                <form method="post" action="?action=logout">
                    <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
                    <button id="logout" class="nav-link" title="Abmelden" aria-label="Abmelden"><i class="bi bi-box-arrow-right"></i><span class="d-xl-none">Abmelden</span></button>
                </form>
            </div>
        </div>
    </div>
</nav>
<?php require __DIR__.($systemPage?'/system.php':'/editor.php'); ?>
<?php require __DIR__.'/portal-updater/footer.php'; PortalSuiteUi\footer('Rider Generator','Wiwaltill/rider-generator',$local?'?page=system#updates':null); ?>
<script src="bootstrap/bootstrap.bundle.min.js"></script>
<script src="password-visibility.js"></script>
<script src="theme.js"></script>
<?php if($systemPage): ?><script src="system.js"></script><script src="updater-ui.js"></script><?php else: ?><script src="app.js"></script><?php endif ?>
</body></html>
