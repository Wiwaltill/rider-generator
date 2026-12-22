<?php
declare(strict_types=1);
require_once __DIR__.'/Portal.php';
$db->exec('CREATE TABLE IF NOT EXISTS portal_config(id INTEGER PRIMARY KEY, issuer TEXT, client TEXT, secret TEXT, generation TEXT, enabled INTEGER, brand TEXT);
CREATE TABLE IF NOT EXISTS identities(issuer TEXT, subject TEXT, uid INTEGER UNIQUE REFERENCES users(id), PRIMARY KEY(issuer,subject))');
$config=$db->query('SELECT * FROM portal_config WHERE id=1')->fetch(PDO::FETCH_ASSOC);
$enabled=!empty($config['enabled']);
$base='https://'.($_SERVER['HTTP_HOST']??'').rtrim(dirname($_SERVER['SCRIPT_NAME']),'/');
$callback=$base.'/portal-login';
// Rebuild the destination from the router's allowlist. Never accept a return URL.
function loginDestination(string $page): string {
    if($page==='overview') return './';
    $query=['page'=>$page];
    if(in_array($page,['editor','shares'],true)){
        $id=$_GET['id']??null;
        if(!is_string($id) || !preg_match('/^[a-z0-9-]{1,48}$/D',$id)) return './';
        $query['id']=$id;
        if($page==='editor' && in_array($_GET['tab']??null,['0','1','2','3','4','5'],true)) $query['tab']=$_GET['tab'];
    }
    $section=$page==='system' && in_array($_GET['section']??null,['portal','settings-brand'],true)?'#'.$_GET['section']:'';
    return './?'.http_build_query($query).$section;
}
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
    $_SESSION=['error'=>$error,'portal_pending'=>$_SESSION['portal_pending']??[], 'destination'=>$_SESSION['destination']??'./'];
    header('Location: ./?local=1',true,303);
    exit;
}
function portalBrand(Portal $portal,string $callback): array {
    $brand=$portal->verify($callback);
    if($brand['logo_url']) $brand['logo']=logoData($portal->logo($brand['logo_url']));
    $brand['refresh_after']=time()+900;
    return $brand;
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
            $brand=portalBrand($portal,$callback);
            if(($_POST['operation']??'')==='test'){
                $_SESSION['notice']='Verbindung erfolgreich geprüft. Die Einstellungen bleiben unverändert.';
                header('Location: ./?page=system',true,303);
                exit;
            }
            $db->prepare('INSERT OR REPLACE INTO portal_config VALUES(1,?,?,?,?,1,?)')
               ->execute([$issuer,$client,$secret,bin2hex(random_bytes(16)),json_encode($brand)]);
            $_SESSION['notice']='Verbindung geprüft. Portalanmeldung aktiv.';
        }catch(InvalidArgumentException|RuntimeException $e){
            $_SESSION['noticeError']=true;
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
$destination=loginDestination($page);
if($isGet && !defined('PORTAL_CALLBACK') && $destination==='./' && isset($_SESSION['destination'])){
    $destination=$_SESSION['destination'];
}
if(defined('PORTAL_CALLBACK')){
    if(!$isGet || !$enabled || !$admin) stopRequest(403,'Portalanmeldung nicht verfügbar.');
    try{
        $portal=portalClient($config);
        $id=$portal->exchange((string)($_GET['state']??''),(string)($_GET['code']??''),$destination);
        $services=$portal->services($id['sub'],$id['services_ticket']);
        $db->exec('BEGIN IMMEDIATE');
        $uid=provision($db,$id);
        $account=sql($db,'SELECT active,auth_version FROM users WHERE id=?',[$uid])->fetch();
        $db->exec('COMMIT');
        if(!$account['active']) portalFailure('Dieses Konto wurde im Rider Generator deaktiviert.');
        session_regenerate_id(true);
        $_SESSION=['portal_pending'=>$_SESSION['portal_pending']??[],'uid'=>$uid,'seen'=>time(),'checked'=>time(),'identity'=>$id,
            'generation'=>$config['generation'],'services'=>$services,'auth_version'=>$account['auth_version']];
        header('Location: '.$destination,true,303);
        exit;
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
            $_SESSION=['destination'=>$destination];
            if(!$isGet || isset($_SERVER['HTTP_X_DIRECTORY_REFRESH']) || isset($_SERVER['HTTP_X_RIDER_SESSION'])) stopRequest(401,'Portalzugang nicht bestätigt.');
            portalFailure('Portalzugang nicht bestätigt. Bitte erneut anmelden.');
        }
    }
}
if($isGet && ($_GET['action']??'')==='session'){
    if(!$logged || !isset($_SERVER['HTTP_X_RIDER_SESSION'])) stopRequest(401,'Anmeldung erforderlich.');
    header('Content-Type: application/json');
    echo json_encode(['account'=>$user['id'],'csrf'=>$_SESSION['csrf']]);
    exit;
}
if($logged){
    if(!isset($_SERVER['HTTP_X_DIRECTORY_REFRESH'])) $_SESSION['seen']=time();
}
elseif($admin && $isGet){
    if(isset($_SERVER['HTTP_X_DIRECTORY_REFRESH'])) stopRequest(401,'Sitzung abgelaufen.');
    $_SESSION['destination']=$destination;
    if(!$enabled || isset($_GET['local'])) return;
    try{
        $url=portalClient($config)->begin($destination);
        header('Location: '.$url,true,303);
        exit;
    }catch(Throwable){
        portalFailure('Portal nicht erreichbar. Bitte später erneut versuchen.');
    }
}
