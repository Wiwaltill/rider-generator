<!doctype html>
<html lang="de" data-default-theme="<?= h($brand['theme']??'system') ?>">
<?php if(!$local&&$enabled): ?><meta name="portal-session-watch" content="1"><script src="session-watch.js?v=<?= filemtime(__DIR__.'/../public/session-watch.js') ?>" defer></script><?php endif ?>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= ['overview'=>'Meine Rider','editor'=>'Rider bearbeiten','system'=>'System','updates'=>'Updates','team'=>'Team','texts'=>'Textbausteine','design'=>'Design','profile'=>'Mein Profil','shares'=>'Freigaben'][$page].' · ' ?>Rider Generator · <?= h($user["company"]) ?></title>
<link rel="icon" href="icon.svg?v=<?= filemtime(__DIR__.'/../public/icon.svg') ?>">
<link rel="stylesheet" href="bootstrap/bootstrap.min.css">
<link rel="stylesheet" href="bootstrap-icons/bootstrap-icons.css">
<?php if($page==='editor'): ?><link rel="stylesheet" href="paper.css?v=<?= filemtime(__DIR__.'/../public/paper.css') ?>"><?php endif ?>
<link rel="stylesheet" href="style.css?v=<?= filemtime(__DIR__ . '/../public/style.css') ?>">
<link rel="stylesheet" href="password-visibility.css?v=<?= filemtime(__DIR__.'/../public/password-visibility.css') ?>">
<?php require __DIR__.'/brand.php'; ?>
<body data-account="<?= $user['id'] ?>" data-local="<?= (int)$local ?>" class="bg-body-tertiary min-vh-100 d-flex flex-column">
<nav class="navbar navbar-expand-xl shadow-sm sticky-top d-print-none" aria-label="Hauptnavigation">
    <div class="container-xxl">
        <a class="navbar-brand suite-brand" href="./">
            <?php require_once __DIR__.'/portal-updater/brand.php'; PortalSuiteUi\brand($user['company'],$logo??'','Rider Generator','icon.svg'); ?>
        </a>
        <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#menu" aria-controls="menu" aria-expanded="false" aria-label="Navigation öffnen"><i class="bi bi-list"></i></button>
        <div class="collapse navbar-collapse" id="menu">
            <div class="navbar-nav me-auto">
                <a class="nav-link <?= in_array($page,['overview','editor','shares'],true)?'active':'' ?>" href="./"><i class="bi bi-file-earmark-music"></i> Meine Rider</a>
                <a class="nav-link <?= $page==='texts'?'active':'' ?>" href="?page=texts" id="texts"><i class="bi bi-body-text"></i> Textbausteine</a>
                <a class="nav-link <?= $page==='design'?'active':'' ?>" href="?page=design" id="fontLibraryNav"><i class="bi bi-palette"></i> Design</a>
                <?php if($isAdmin): ?>
                    <a class="nav-link <?= $page==='team'?'active':'' ?>" href="?page=team" id="team" <?= $page==='team'?'aria-current="page"':'' ?>><i class="bi bi-person-gear"></i> Team</a>
                <?php endif ?>
            </div>
            <div class="navbar-nav ms-auto align-items-xl-center gap-xl-2">
                <?php if($isAdmin): ?>
                    <a class="nav-link <?= ($systemPage || $updatesPage)?'active':'' ?>" id="settings" href="?page=system" <?= $systemPage?'aria-current="page"':'' ?>><i class="bi bi-gear"></i> System</a>
                <?php endif ?>
                <?php if(!$local): ?>
                    <div class="dropdown">
                        <button type="button" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-controls="services">
                            <i class="bi bi-grid-3x3-gap-fill" aria-hidden="true"></i> Dienste
                        </button>
                        <ul class="dropdown-menu dropdown-menu-end portal-services-list" id="services" aria-label="Freigegebene Dienste">
                            <li><a class="dropdown-item" href="<?= h($config['issuer']) ?>" target="_blank" rel="noopener noreferrer">
                                <i class="bi bi-house-door" aria-hidden="true"></i> Produktionsportal
                            </a></li>
                            <?php if($_SESSION['services']): ?><li><hr class="dropdown-divider"></li><?php endif ?>
                            <?php foreach($_SESSION['services'] as $link): ?>
                                <li><a class="dropdown-item" href="<?= h($link['url']) ?>" target="_blank" rel="noopener noreferrer">
                                    <i class="bi bi-<?= serviceIcon($link['icon']) ?>" aria-hidden="true"></i>
                                    <span dir="auto"><?= h($link['name']) ?></span>
                                </a></li>
                            <?php endforeach ?>
                        </ul>
                    </div>
                <?php endif ?>
                <div class="dropdown">
                    <button class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Darstellung" title="Darstellung wählen">
                        <i id="mode" class="bi bi-circle-half"></i><span class="d-xl-none">Darstellung</span>
                    </button>
                    <div class="dropdown-menu dropdown-menu-end" id="themes"></div>
                </div>
                <?php $accountName=$user['name']; $avatar=$local?$user['avatar']:($_SESSION['avatar']??null); ?>
                <a class="nav-link <?= $page==='profile'?'active':'' ?>" id="profile" href="?page=profile" aria-label="Mein Profil" title="<?= h($accountName) ?>">
                    <?php if($avatar): ?><img src="<?= h($avatar) ?>" class="avatar" alt=""><?php else: ?>
                    <span class="avatar text-uppercase"><?= h(preg_match('/^./u',$accountName,$initial)?$initial[0]:'') ?></span>
                    <?php endif ?>
                    Profil<span class="visually-hidden"><?= h($accountName) ?></span>
                </a>
                <form method="post" action="?action=logout">
                    <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
                    <button id="logout" class="nav-link" title="Abmelden" aria-label="Abmelden"><i class="bi bi-box-arrow-right"></i><span class="d-xl-none">Abmelden</span></button>
                </form>
            </div>
        </div>
    </div>
</nav>
<?php if($updatesPage): ?>
<main id="updates" class="container-xxl flex-grow-1 py-4 narrow">
    <a class="btn btn-outline-secondary mb-3" href="?page=system"><i class="bi bi-arrow-left"></i> System</a>
    <?php PortalSuiteUpdater\render($updateState); ?>
</main>
<?php elseif($systemPage): require __DIR__.'/system.php'; ?>
<?php elseif($page==='design'): require __DIR__.'/font-library.php'; ?>
<?php elseif(in_array($page,['profile','team','shares','texts'],true)): ?>
<main class="container-xxl flex-grow-1 py-4 narrow">
    <?php if(isset($_SESSION['feedback'])): ?>
        <div class="alert alert-<?= h($_SESSION['feedback'][0]) ?> alert-dismissible" role="status"><?= h($_SESSION['feedback'][1]) ?>
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Schließen"></button>
        </div>
    <?php unset($_SESSION['feedback']); endif ?>
    <?php require __DIR__.'/'.$page.'.php'; ?>
</main>
<?php else: require __DIR__.($page==='editor'?'/editor.php':'/overview.php'); ?>

<?php require __DIR__.'/confirmation.php'; ?>
<div id="initial" hidden><?= h(json_encode(visibleRiders($db,$user),JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)) ?></div>
<?php endif ?>
<?php require __DIR__.'/portal-updater/footer.php'; PortalSuiteUi\footer('Rider Generator','Wiwaltill/rider-generator',$isAdmin?'?page=updates':null); ?>
<script src="bootstrap/bootstrap.bundle.min.js"></script>
<script src="toast.js?v=<?= filemtime(__DIR__.'/../public/toast.js') ?>"></script>
<?php if($page==='editor' || $page==='texts'): ?>
<script src="formatting.js?v=<?= filemtime(__DIR__.'/../public/formatting.js') ?>"></script>
<script src="drag-lift.js?v=<?= filemtime(__DIR__.'/../public/drag-lift.js') ?>"></script>
<?php endif ?>
<script src="management.js?v=<?= filemtime(__DIR__.'/../public/management.js') ?>"></script>
<script src="password-visibility.js?v=<?= filemtime(__DIR__.'/../public/password-visibility.js') ?>"></script>
<script src="theme.js?v=<?= filemtime(__DIR__.'/../public/theme.js') ?>"></script>
<?php if($page==='editor' || $page==='overview'): ?>
<script src="rider-design.js?v=<?= filemtime(__DIR__.'/../public/rider-design.js') ?>"></script>
<?php endif ?>
<?php if($page==='editor'): ?>
<div hidden id="library"><?= h(json_encode($library,JSON_THROW_ON_ERROR)) ?></div>
<?php endif ?>
<?php if($page==='design' || $page==='editor'): ?>
<script src="jspdf/jspdf.umd.min.js"></script>
<?php endif ?>
<?php if(in_array($page,['design','editor','texts'],true)): ?>
<script src="fonts.js?v=<?= filemtime(__DIR__.'/../public/fonts.js') ?>"></script>
<?php endif ?>
<?php if($page==='design'): ?>
<script src="font-library.js?v=<?= filemtime(__DIR__.'/../public/font-library.js') ?>"></script>
<?php elseif($page==='editor'): ?>
<script src="frequencies.js?v=<?= filemtime(__DIR__.'/../public/frequencies.js') ?>"></script>
<script src="stage.js?v=<?= filemtime(__DIR__.'/../public/stage.js') ?>"></script>
<script src="preview.js?v=<?= filemtime(__DIR__.'/../public/preview.js') ?>"></script>
<script src="pdf.js?v=<?= filemtime(__DIR__.'/../public/pdf.js') ?>"></script>
<?php endif ?>
<?php if($page==='team' && $enabled): ?><script src="team.js?v=<?= filemtime(__DIR__.'/../public/team.js') ?>"></script><?php elseif($systemPage): ?><script src="system.js?v=<?= filemtime(__DIR__ . '/../public/system.js') ?>"></script><?php elseif($updatesPage): ?><script src="updater-ui.js"></script><?php elseif($page==='editor' || $page==='overview'): ?><script src="app.js?v=<?= filemtime(__DIR__ . '/../public/app.js') ?>"></script><script src="<?= $page ?>.js?v=<?= filemtime(__DIR__ . '/../public/'.$page.'.js') ?>"></script><?php endif ?>
</body></html>
