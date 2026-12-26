<?php
declare(strict_types=1);
// Validate a git archive using the actual application adapter and a private staging directory.
if(PHP_SAPI!=='cli' || !isset($argv[1])) exit(1);
$fixture=sys_get_temp_dir().'/rider-stage-'.bin2hex(random_bytes(8));
mkdir($fixture.'/app/portal-updater',0700,true);mkdir($fixture.'/public',0700,true);mkdir($fixture.'/storage',0700,true);
copy(__DIR__.'/../app/updater.php',$fixture.'/app/updater.php');copy(__DIR__.'/../portal-version.json',$fixture.'/portal-version.json');
foreach(glob(__DIR__.'/../app/portal-updater/*') as $source)if(is_file($source))copy($source,$fixture.'/app/portal-updater/'.basename($source));
$dir=$fixture.'/storage';$_SERVER=['REQUEST_METHOD'=>'GET','DOCUMENT_ROOT'=>$fixture.'/public'];
$isAdmin=true;
$_SESSION=['csrf'=>'test'];
require $fixture.'/app/updater.php';
try {
    if(!$updateState['ready']) throw new RuntimeException($updateState['error']);
    $files=PortalSuiteUpdater\update_stage($argv[1],$fixture.'/stage',$updateState['current']);
    foreach($files as $file){
        if(str_starts_with($file,'storage/') || str_starts_with($file,'tests/')) throw new RuntimeException($file);
    }
    echo count($files)." program files staged successfully.\n";
} finally {
    PortalSuiteUpdater\update_remove_tree($fixture);
}
