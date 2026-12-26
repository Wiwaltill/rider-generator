<?php
declare(strict_types=1);
header('X-Robots-Tag: noindex, nofollow');
require_once dirname(__DIR__).'/app/saml/SamlSp.php';
if(defined('PORTAL_CALLBACK'))PortalSuiteSaml\SamlSp::bridge();
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
$styleNonce = base64_encode(random_bytes(18));
header("Content-Security-Policy: style-src 'self' 'nonce-$styleNonce'; img-src 'self' blob: data:; default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
function stopRequest(int $status,string $message): never {
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    exit($message);
}
function h(string $s): string {return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function redirectHome(): never {header('Location: ./',true,303);exit;}
$secure=isset($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off';
if(!$secure && !(PHP_SAPI==='cli-server' && in_array($_SERVER['REMOTE_ADDR'],['127.0.0.1','::1'],true)))
    stopRequest(403,'Bitte HTTPS einrichten.');
if(PHP_VERSION_ID<80200 || !extension_loaded('pdo_sqlite') || !extension_loaded('session'))
    stopRequest(503,'PHP 8.2 oder neuer mit PDO SQLite und Sessions erforderlich.');
umask(0077);
$dir=dirname(__DIR__).'/storage';
if(!is_dir($dir) && !@mkdir($dir,0700) && !is_dir($dir) || !is_writable($dir))
    stopRequest(503,'Bitte Schreibrechte für storage prüfen.');
require_once dirname(__DIR__).'/app/portal-updater/maintenance.php';
$page=$_GET['page']??'overview';
if(!in_array($page,['overview','editor','system','updates','profile','team','shares','texts','design'],true)) stopRequest(404,'Seite nicht gefunden.');
$systemPage=$page==='system';
$updatesPage=$page==='updates';
PortalSuiteUpdater\maintenance($dir.'/.portal-updater',$updatesPage || defined('PORTAL_CALLBACK') || isset($_GET['portal_login']) || isset($_GET['local']) || ($_GET['action']??'')==='login','?page=updates');
if(PHP_SAPI!=='cli' && is_file(dirname(__DIR__).'/app/portal-updater'.'/cleanup.php') && is_file(dirname(__DIR__).'/app/portal-updater'.'/program-files.php'))try{
    require_once dirname(__DIR__).'/app/portal-updater'.'/cleanup.php';
    \PortalSuiteMaintenance\Cleanup::register(['root'=>dirname(__DIR__),'webroot'=>__DIR__,'state'=>$dir.'/.portal-updater','protected_roots'=>[]]);
}catch(\Throwable $ignored){}

set_exception_handler(static function(Throwable $e){
    stopRequest(500,'Serverfehler. Bitte SQLite und Schreibrechte in storage prüfen.');
});
ini_set('session.use_strict_mode','1');
session_name('rider_session');
session_set_cookie_params(['secure'=>$secure,'httponly'=>true,'samesite'=>'Lax','path'=>rtrim(dirname($_SERVER['SCRIPT_NAME']),'/').'/']);
session_start();
$_SESSION['csrf']??=bin2hex(random_bytes(32));
$db=new PDO('sqlite:'.$dir.'/rider.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, company TEXT NOT NULL, username TEXT UNIQUE, email TEXT UNIQUE, password TEXT NOT NULL, projects TEXT, revision INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS attempts(stamp INTEGER NOT NULL)');
require dirname(__DIR__).'/app/accounts.php';
require dirname(__DIR__).'/app/riders.php';
migrateAccounts($db);
$user=$db->query('SELECT * FROM users WHERE id=1')->fetch(PDO::FETCH_ASSOC);
$install=!$user;
require dirname(__DIR__).'/app/sso.php';
require dirname(__DIR__).'/app/design.php';
$isAdmin=$logged && $user['role']==='admin';
if($systemPage && $logged)require dirname(__DIR__).'/app/portal-pairing-adapter.php';
if(($systemPage || $updatesPage || $page==='team') && $logged && !$isAdmin) stopRequest(403,'Nur für Administratoren.');
if($logged && (in_array($page,['texts','editor'],true) || ($_GET['action']??'')==='template')){
    require dirname(__DIR__).'/app/templates.php';
    $library=textLibrary($db,$user);
}
if($updatesPage && $isAdmin) require dirname(__DIR__).'/app/updater.php';
if($_SERVER['REQUEST_METHOD']==='POST' && !($updatesPage && $isAdmin)){
    if(!$logged && !$install && ($_GET['action']??'')!=='login') stopRequest(401,'Sitzung abgelaufen. Bitte erneut anmelden.');
    if(($_GET['action']??'')==='design' && empty($_POST)) stopRequest(413,'Uploadlimit überschritten. Bitte ein kleineres Logo wählen.');
    if(!hash_equals($_SESSION['csrf'],(string)($_SERVER['HTTP_X_CSRF_TOKEN']??$_POST['csrf']??'')))
        stopRequest(403,'Sitzung abgelaufen. Bitte erneut anmelden.');
    $action=$_GET['action']??'';
    if($action==='template'){
        if(!$logged) stopRequest(403,'Bitte anmelden.');
        if(isset($_POST['order'])){
            sortTemplates($db,$user,$library);
            http_response_code(204);
            exit;
        }
        try{
            if(isset($_POST['categoryAction'])){
                $_SESSION['feedback']=['success',changeTextCategory($db,$user)];
            }else{
                $count=changeTemplate($db,$user,$library);
                $_SESSION['feedback']=['success',isset($_POST['delete'])?'Baustein gelöscht.':($count>1?$count.' Bausteine gespeichert.':'Baustein gespeichert.')];
            }
        }catch(DomainException $e){
            $_SESSION['feedback']=['danger',$e->getMessage()];
        }
        header('Location: ./?page=texts',true,303);
        exit;
    }
    if($action==='logout'){
        if($enabled){$_SESSION=['signed_out'=>true];session_regenerate_id(true);header('Location: ./?portal_retry=1',true,303);exit;}
        $_SESSION=['signed_out'=>true];session_regenerate_id(true);header('Location: ./',true,303);exit;
    }
    if($action==='design'){
        if(!$isAdmin) stopRequest(403,'Nur für lokale Administratoren.');
        saveDesign($db,$personal);
    }
    if($action==='portal'){
        if(!$isAdmin) stopRequest(403,'Nur für lokale Administratoren.');
        configurePortal($db,$config,$callback);
    }
    if(in_array($action,['profile','add_user','update_user','share'],true)){
        if(!$logged || (!$isAdmin && !in_array($action,['profile','share'],true))) stopRequest(403,'Keine Berechtigung.');
        $target=$action==='profile'?'profile':($action==='share'?'shares&id='.rawurlencode((string)($_POST['rider']??'')):'team');
        try{
            if($enabled && in_array($action,['profile','add_user','update_user'],true)){
                if($action!=='update_user')throw new DomainException('Lokale Konten und Profildaten sind bei aktivem SSO gesperrt.');
                $identity=sql($db,'SELECT 1 FROM identities WHERE uid=? AND issuer=?',[(int)($_POST['id']??0),$config['issuer']])->fetchColumn();
                if(!$identity || (string)($_POST['password']??'')!=='')throw new DomainException('Dieses Konto wird im Produktionsportal verwaltet.');
            }
            if($action==='share') changeShare($db,$user);
            else changeAccount($db,$user,$action);
            $_SESSION['feedback']=['success','Änderungen gespeichert.'];
        }catch(DomainException|InvalidArgumentException $e){
            $_SESSION['feedback']=['danger',$e->getMessage()];
        }catch(Throwable $e){
            $_SESSION['feedback']=['danger','Speichern fehlgeschlagen. Prüfe, ob E-Mail oder Benutzername bereits vergeben sind.'];
        }
        header('Location: ./?page='.$target,true,303);
        exit;
    }
    if(in_array($action,['save','layoutTemplate','stageTemplate','stageClipboard','riderFonts'],true)){
        if(!$logged) stopRequest(401,'Anmeldung erforderlich');
        require dirname(__DIR__).'/app/save.php';
        exit;
    }
    $password=(string)($_POST['password']??'');
    $loginId=1;
    $authVersion=0;
    if($install && $action==='install'){
        $company=trim((string)($_POST['company']??''));
        $email=strtolower(trim((string)($_POST['email']??'')));
        $username=trim((string)($_POST['username']??''));
        if(!$company || strlen($company)>150 || !filter_var($email,FILTER_VALIDATE_EMAIL)
            || !preg_match('/^[a-zA-Z0-9._-]{2,64}$/D',$username) || !preg_match('/\A.{12,}\z/us',$password) || str_contains($password,"\0") || strlen($password)>72){
            $error='Bitte Firma, E-Mail, Benutzernamen und Passwort prüfen.';
        }else{
            $stmt=$db->prepare('INSERT OR IGNORE INTO users(id,company,username,email,password,name,role) VALUES(1,?,?,?,?,?,\'admin\')');
            $stmt->execute([$company,$username,$email,password_hash($password,PASSWORD_DEFAULT),$username]);
            if(!$stmt->rowCount()) redirectHome();
            require_once dirname(__DIR__).'/app/templates.php';
            installTemplates($db);
            insertExample($db,1);
        }
    }elseif(!$logged && $user && $action==='login'){
        if($enabled)stopRequest(403,'Die lokale Anmeldung ist bei aktiver Portalverbindung gesperrt. Bitte über das SSO anmelden.');
        $login=strtolower(trim((string)($_POST['login']??'')));
        $account=sql($db,'SELECT id,password,auth_version FROM users WHERE active=1 AND email IS NOT NULL AND (email=? COLLATE NOCASE OR username=? COLLATE NOCASE)',[$login,$login])->fetch();
        $loginId=$account['id']??0;
        $authVersion=$account['auth_version']??0;
        $db->exec('DELETE FROM attempts WHERE stamp < '.(time()-600));
        $attempt=sql($db,'INSERT INTO attempts(stamp,uid) SELECT ?,? WHERE (SELECT COUNT(*) FROM attempts WHERE uid=?)<10',[time(),$loginId,$loginId]);
        if(!$attempt->rowCount()) $error='Zu viele Versuche. Bitte in zehn Minuten erneut versuchen.';
        elseif(!$account || !password_verify($password,$account['password'])) $error='Anmeldedaten ungültig.';
        else sql($db,'DELETE FROM attempts WHERE uid=?',[$loginId]);
    }else redirectHome();
    if(!$error){
        session_regenerate_id(true);
        $target=$_SESSION['destination']??'./';
        $_SESSION=['uid'=>$loginId,'auth_version'=>$authVersion,'seen'=>time()];
        if(is_file($dir.'/.portal-updater/update-in-progress.json')){
            header('Location: ./?page=updates',true,303);
            exit;
        }
        header('Location: '.$target,true,303);
        exit;
    }
}
if($logged && !$local && $isGet) refreshPortalAvatar($config,$page==='profile');
if($logged && $page==='shares') $sharedRider=managedRider($db,$user,(string)($_GET['id']??''));
if($logged) require dirname(__DIR__).'/app/layout.php';
else require dirname(__DIR__).'/app/login.php';
