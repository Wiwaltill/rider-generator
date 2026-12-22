<?php
declare(strict_types=1);
// Validate a git archive using the actual application adapter and a private staging directory.
if(PHP_SAPI!=='cli' || !isset($argv[1])) exit(1);
$dir=sys_get_temp_dir().'/rider-stage-'.bin2hex(random_bytes(8));
mkdir($dir,0700);
$isAdmin=true;
$_SESSION=['csrf'=>'test'];
require __DIR__.'/../app/updater.php';
try {
    if(!$updateState['ready']) throw new RuntimeException($updateState['error']);
    $files=PortalSuiteUpdater\update_stage($argv[1],$dir.'/stage',$updateState['current']);
    foreach($files as $file){
        if(str_starts_with($file,'storage/') || str_starts_with($file,'tests/')) throw new RuntimeException($file);
    }
    echo count($files)." program files staged successfully.\n";
} finally {
    PortalSuiteUpdater\update_remove_tree($dir);
}
