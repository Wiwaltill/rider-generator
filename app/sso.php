<?php
declare(strict_types=1);
require_once __DIR__.'/Portal.php';
$db->exec('CREATE TABLE IF NOT EXISTS portal_config(id INTEGER PRIMARY KEY, issuer TEXT, client TEXT, secret TEXT, generation TEXT, enabled INTEGER, brand TEXT);
CREATE TABLE IF NOT EXISTS identities(issuer TEXT, subject TEXT, uid INTEGER UNIQUE REFERENCES users(id), PRIMARY KEY(issuer,subject))');
$config=$db->query('SELECT * FROM portal_config WHERE id=1')->fetch(PDO::FETCH_ASSOC);
$enabled=!empty($config['enabled']);
$base='https://'.($_SERVER['HTTP_HOST']??'').rtrim(dirname($_SERVER['SCRIPT_NAME']),'/');
$callback=$base.'/portal-login';
function serviceIcon(string $name): string {
    return [
        'vcard'=>'person-vcard-fill','vcard-cms'=>'person-vcard-fill','vcards'=>'person-vcard-fill',
        'globe'=>'globe','website'=>'globe','production-cloud'=>'cloud-fill',
        'bolt'=>'lightning-charge-fill','cloud'=>'cloud-fill','users'=>'people-fill',
        'calendar'=>'calendar3-fill','folder'=>'folder-fill','film'=>'film','music'=>'music-note-beamed',
        'lightbulb'=>'lightbulb-fill','microphone'=>'mic-fill','plug'=>'plug-fill','server'=>'server',
        'toolbox'=>'tools','tv'=>'tv-fill','school'=>'building-fill',
        'exclamation-triangle'=>'exclamation-triangle-fill','box'=>'box-seam-fill','link'=>'link-45deg',
    ][$name]??'globe';
}
function portalClient(array $config): Portal {
    return new Portal($config['issuer'],$config['client'],$config['secret']);
}
function refreshPortalAvatar(array $config,bool $force): void {
    if(!$force && ($_SESSION['avatar_next']??0)>time()) return;
    $identity=$_SESSION['identity'];
    try{
        $bytes=portalClient($config)->avatar($identity['sub'],$identity['services_ticket']);
        $_SESSION['avatar']=$bytes===null ? null : logoData($bytes);
        $_SESSION['avatar_next']=time()+300;
        unset($_SESSION['avatar_error']);
    }catch(RuntimeException|InvalidArgumentException $e){
        // Keep the last valid image during a temporary portal outage.
        $_SESSION['avatar_next']=time()+60;
        $_SESSION['avatar_error']=true;
    }
}
function portalFailure(string $error): never {
    $_SESSION=['error'=>$error];
    header('Location: ./?local=1',true,303);
    exit;
}
function configurePortal(PDO $db,array|false $config,string $callback): never {
    if(($_POST['operation']??'')==='disable'){
        $db->exec('UPDATE portal_config SET enabled=0');
        $_SESSION['notice']='Portalanmeldung deaktiviert.';
    }else{
        $issuer=trim((string)($_POST['issuer']??''));
        $client=trim((string)($_POST['client']??''));
        $secret=trim((string)($_POST['secret']??''));
        if(!$secret && $config && $config['issuer']===$issuer && $config['client']===$client)
            $secret=$config['secret'];
        try{
            $portal=new Portal($issuer,$client,$secret);
            $brand=$portal->verify($callback);
            if($brand['logo_url']){
                $brand['logo']=logoData($portal->logo($brand['logo_url']));
            }
            $db->prepare('INSERT OR REPLACE INTO portal_config VALUES(1,?,?,?,?,1,?)')
               ->execute([$issuer,$client,$secret,bin2hex(random_bytes(16)),json_encode($brand)]);
            $_SESSION['notice']='Verbindung geprüft. Portalanmeldung aktiv.';
        }catch(InvalidArgumentException|RuntimeException $e){
            $_SESSION['notice']=$e instanceof PDOException?'Speichern fehlgeschlagen.':$e->getMessage();
        }
    }
    header('Location: ./?page=system',true,303);
    exit;
}
$admin=$user;
$logged=false;
$local=false;
$error=$_SESSION['error']??'';
unset($_SESSION['error']);
$isGet=$_SERVER['REQUEST_METHOD']==='GET';
if(defined('PORTAL_CALLBACK')){
    if(!$isGet || !$enabled || !$admin) stopRequest(403,'Portalanmeldung nicht verfügbar.');
    try{
        $portal=portalClient($config);
        $id=$portal->exchange((string)($_GET['state']??''),(string)($_GET['code']??''));
        $services=$portal->services($id['sub'],$id['services_ticket']);
        $db->exec('BEGIN IMMEDIATE');
        $uid=provision($db,$id);
        $account=sql($db,'SELECT active,auth_version FROM users WHERE id=?',[$uid])->fetch();
        $db->exec('COMMIT');
        if(!$account['active']) portalFailure('Dieses Konto wurde im Rider Generator deaktiviert.');
        session_regenerate_id(true);
        $_SESSION=['uid'=>$uid,'seen'=>time(),'checked'=>time(),'identity'=>$id,
            'generation'=>$config['generation'],'services'=>$services,'auth_version'=>$account['auth_version']];
        redirectHome();
    }catch(Throwable){
        portalFailure('Portalanmeldung fehlgeschlagen. Bitte Freigabe prüfen und Anmeldung neu starten.');
    }
}
if($admin && ($_SESSION['seen']??0)>time()-7200){
    if(!isset($_SESSION['identity'])){
        $account=sql($db,'SELECT * FROM users WHERE id=? AND email IS NOT NULL AND active=1 AND auth_version=?',
            [$_SESSION['uid']??0,$_SESSION['auth_version']??-1])->fetch(PDO::FETCH_ASSOC);
        if($account){
            $user=$account;
            $local=$logged=true;
        }
    }else{
        $id=$_SESSION['identity'];
        if($enabled && $_SESSION['generation']===$config['generation'] && $id['services_expires']>time()){
            try{
                if($_SESSION['checked']<=time()-60){
                    $_SESSION['services']=portalClient($config)->services($id['sub'],$id['services_ticket']);
                    $_SESSION['checked']=time();
                }
                $q=$db->prepare('SELECT u.* FROM users u JOIN identities i ON i.uid=u.id WHERE i.issuer=? AND i.subject=? AND u.id=?');
                $q->execute([$config['issuer'],$id['sub'],$_SESSION['uid']]);
                $account=$q->fetch(PDO::FETCH_ASSOC);
                if($account && $account['active'] && $account['auth_version']===($_SESSION['auth_version']??-1)){
                    $user=$account;
                    $user['company']=$admin['company'];
                    $logged=true;
                }
            }catch(Throwable){}
        }
        if(!$logged){
            $_SESSION=[];
            if(!$isGet) stopRequest(401,'Portalzugang nicht bestätigt.');
            portalFailure('Portalzugang nicht bestätigt. Bitte erneut anmelden.');
        }
    }
}
if($logged){
    if(!isset($_SERVER['HTTP_X_DIRECTORY_REFRESH'])) $_SESSION['seen']=time();
}
elseif($admin && $enabled && $isGet && !isset($_GET['local'])){
    try{
        $url=portalClient($config)->begin();
        header('Location: '.$url,true,303);
        exit;
    }catch(Throwable){
        portalFailure('Portal nicht erreichbar. Bitte später erneut versuchen.');
    }
}
