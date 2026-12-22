<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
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
if(!in_array($page,['overview','editor','system','updates'],true)) stopRequest(404,'Seite nicht gefunden.');
$systemPage=$page==='system';
$updatesPage=$page==='updates';
PortalSuiteUpdater\maintenance($dir.'/.portal-updater',$updatesPage || isset($_GET['local']) || ($_GET['action']??'')==='login','?page=updates');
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
$user=$db->query('SELECT * FROM users WHERE id=1')->fetch(PDO::FETCH_ASSOC);
$install=!$user;
require dirname(__DIR__).'/app/sso.php';
require dirname(__DIR__).'/app/design.php';
if(($systemPage || $updatesPage) && $logged && !$local) stopRequest(403,'Nur für lokale Administratoren.');
if($updatesPage && $local) require dirname(__DIR__).'/app/updater.php';
if($_SERVER['REQUEST_METHOD']==='POST' && !($updatesPage && $local)){
    if(($_GET['action']??'')==='design' && empty($_POST)) stopRequest(413,'Uploadlimit überschritten. Bitte ein kleineres Logo wählen.');
    if(!hash_equals($_SESSION['csrf'],(string)($_SERVER['HTTP_X_CSRF_TOKEN']??$_POST['csrf']??'')))
        stopRequest(403,'Sitzung abgelaufen. Bitte erneut anmelden.');
    $action=$_GET['action']??'';
    if($action==='logout'){
        $_SESSION=[];session_destroy();header('Location: ./?local=1',true,303);exit;
    }
    if($action==='design'){
        if(!$local) stopRequest(403,'Nur für lokale Administratoren.');
        saveDesign($db,$personal);
    }
    if($action==='portal'){
        if(!$local) stopRequest(403,'Nur für lokale Administratoren.');
        configurePortal($db,$config,$callback);
    }
    if($action==='save'){
        if(!$logged) stopRequest(401,'Anmeldung erforderlich');
        require dirname(__DIR__).'/app/save.php';
        exit;
    }
    $password=(string)($_POST['password']??'');
    if($install && $action==='install'){
        $company=trim((string)($_POST['company']??''));
        $email=strtolower(trim((string)($_POST['email']??'')));
        $username=trim((string)($_POST['username']??''));
        if(!$company || strlen($company)>150 || !filter_var($email,FILTER_VALIDATE_EMAIL)
            || !preg_match('/^[a-zA-Z0-9._-]{2,64}$/D',$username) || strlen($password)<12 || strlen($password)>72){
            $error='Bitte Firma, E-Mail, Benutzernamen und Passwort prüfen.';
        }else{
            $stmt=$db->prepare('INSERT OR IGNORE INTO users(id,company,username,email,password) VALUES(1,?,?,?,?)');
            $stmt->execute([$company,$username,$email,password_hash($password,PASSWORD_DEFAULT)]);
            if(!$stmt->rowCount()) redirectHome();
        }
    }elseif(!$logged && $user && $action==='login'){
        $db->exec('DELETE FROM attempts WHERE stamp < '.(time()-600));
        $db->exec('INSERT INTO attempts SELECT '.time().' WHERE (SELECT COUNT(*) FROM attempts)<10');
        $login=trim((string)($_POST['login']??''));
        if(!$db->query('SELECT changes()')->fetchColumn()) $error='Zu viele Versuche. Bitte in zehn Minuten erneut versuchen.';
        elseif(!password_verify($password,$user['password']) || !in_array(strtolower($login),[$user['email'],strtolower($user['username'])],true))
            $error='Anmeldedaten ungültig.';
        else $db->exec('DELETE FROM attempts');
    }else redirectHome();
    if(!$error){
        session_regenerate_id(true);
        $_SESSION=['uid'=>1,'seen'=>time()];
        if(is_file($dir.'/.portal-updater/update-in-progress.json')){
            header('Location: ./?page=updates',true,303);
            exit;
        }
        redirectHome();
    }
}
if($logged) require dirname(__DIR__).'/app/layout.php';
else require dirname(__DIR__).'/app/login.php';
