<?php
declare(strict_types=1);
require __DIR__.'/../app/accounts.php';
require __DIR__.'/../app/riders.php';
function check(bool $ok): void {if(!$ok) throw new RuntimeException('Account check failed');}
$db=new PDO('sqlite::memory:');
$db->exec('CREATE TABLE users(id INTEGER PRIMARY KEY,company TEXT NOT NULL,username TEXT UNIQUE,email TEXT UNIQUE,password TEXT NOT NULL,projects TEXT,revision INTEGER DEFAULT 0);
CREATE TABLE identities(issuer TEXT,subject TEXT,uid INTEGER UNIQUE,PRIMARY KEY(issuer,subject));
CREATE TABLE attempts(stamp INTEGER NOT NULL)');
$project=json_decode(file_get_contents(__DIR__.'/../app/example.json'),true);
$legacy=json_encode(['projects'=>[$project],'ids'=>['legacy-0']]);
sql($db,"INSERT INTO users(company,username,email,password,projects) VALUES('Firma','admin','admin@example.org','hash',?),('',NULL,NULL,'!',?)",[$legacy,$legacy]);
$db->exec("INSERT INTO identities VALUES('https://portal.example.org','007',2)");
migrateAccounts($db);
migrateAccounts($db);
$admin=$db->query('SELECT * FROM users WHERE id=1')->fetch();
check($admin['role']==='admin' && $admin['password']==='hash');
check(visibleRiders($db,$admin)['projects']===[$project,$project]);
$identity=['iss'=>'https://portal.example.org','sub'=>'007','name'=>'Anna','username'=>'admin'];
check(provision($db,$identity)===2);
$member=$db->query('SELECT * FROM users WHERE id=2')->fetch();
check($member['role']==='freelancer' && $member['email']===null && visibleRiders($db,$member)['projects']===[$project]);
$identity['sub']='7';
check(provision($db,$identity)===3);
$_POST=['id'=>2,'role'=>'user','active'=>'1'];
changeAccount($db,$admin,'update_user');
check(provision($db,$identity)===3);
$identity['sub']='007';
check(provision($db,$identity)===2);
$member=$db->query('SELECT * FROM users WHERE id=2')->fetch();
check($member['role']==='user' && visibleRiders($db,$member)['rights']['legacy-0']==='edit');
$_POST=['id'=>1,'role'=>'freelancer'];
try {changeAccount($db,$admin,'update_user');check(false);} catch(DomainException){}
echo "Migration, account identity and role checks passed.\n";
