<?php
declare(strict_types=1);
require_once __DIR__.'/portal-updater/controller.php';
$updateState=PortalSuiteUpdater\run([
    'root'=>dirname(__DIR__), 'webroot'=>dirname(__DIR__).'/public',
    'state'=>$dir.'/.portal-updater','name'=>'Rider Generator',
    'repository'=>'Wiwaltill/rider-generator','manifest'=>'portal-version.json',
    'allowed'=>['app/','public/','portal-version.json','LICENSE','README.md','SSO.md'],
    'protected'=>['storage/','private/','public/uploads/'],
    'required'=>[
        'portal-version.json','app/layout.php','app/accounts.php','app/riders.php','app/profile.php','app/team.php','app/shares.php','app/example.json','app/overview.php','public/editor.js','public/overview.js','app/editor.php','app/login.php','app/system.php',
        'public/preview.js','public/pdfjs/pdf.min.js','public/pdfjs/pdf.worker.min.js','public/pdfjs/LICENSE.txt',
        'public/fonts/Roboto.ttf','public/fonts/Roboto-OFL.txt',
        'public/fonts/NotoSerif.ttf','public/fonts/NotoSerif-OFL.txt',
        'public/fonts/NotoSansMono.ttf','public/fonts/NotoSansMono-OFL.txt',
        'public/harfbuzz/instance.js','public/harfbuzz/harfbuzz-subset.wasm','public/harfbuzz/LICENSE.txt',
        'app/font-library.php','public/font-library.js','app/fonts.php','public/fonts.js','app/save.php','app/brand.php','app/design.php','app/sso.php','app/Portal.php','app/updater.php',
        'public/index.php','public/.htaccess','public/portal-login.php','public/app.js','public/theme.js',
        'app/texts.php','app/templates.php','public/texts.js','public/drag-lift.js','public/stage.js','public/frequencies.js','public/rider-design.js','public/pdf.js',
        'public/jspdf/LiberationSerif-Regular.ttf','public/jspdf/LiberationSerif-Bold.ttf',
        'public/jspdf/LiberationMono-Regular.ttf','public/jspdf/LiberationMono-Bold.ttf',
        'public/jspdf/jspdf.umd.min.js','public/jspdf/LiberationSans-Regular.ttf','public/jspdf/LiberationSans-Bold.ttf',
        'app/confirmation.php','public/toast.js','public/management.js','public/icon.svg','public/password-visibility.js','public/password-visibility.css',
        'public/bootstrap-icons/bootstrap-icons.css','public/bootstrap-icons/fonts/bootstrap-icons.woff2','public/bootstrap-icons/fonts/bootstrap-icons.woff',
        'public/team.js','public/system.js','public/style.css','public/paper.css','public/updater-ui.js',
        'public/bootstrap/bootstrap.min.css','public/bootstrap/bootstrap.bundle.min.js',
        'app/portal-updater/controller.php','app/portal-updater/engine.php','app/portal-updater/view.php',
        'app/portal-updater/maintenance.php','app/portal-updater/footer.php','app/portal-updater/ui.js'
    ],
    'url'=>'?page=updates','is_admin'=>$isAdmin,'csrf_name'=>'csrf','csrf'=>$_SESSION['csrf']
]);
