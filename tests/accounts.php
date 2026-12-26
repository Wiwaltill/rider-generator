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
require __DIR__.'/../app/templates.php';
$db->exec("CREATE TABLE templates(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,content TEXT,shared INTEGER,version INTEGER DEFAULT 0);
INSERT INTO templates(owner,title,content,shared) VALUES(1,'Eigener Text','Test',0)");
$defaults=count(defaultTexts())+count(array_merge(...array_values(productionTexts())));
check(count(textLibrary($db,$admin))===$defaults+1);
check($db->query('SELECT category FROM templates WHERE id=1')->fetchColumn()==='Allgemein');
$db->exec('DELETE FROM templates WHERE id=2');
check(count(textLibrary($db,$admin))===$defaults);
check(count(textLibrary($db,['id'=>2,'role'=>'user']))===$defaults-1);
// An existing library may contain modified, removed and already matching suggestions.
$existing=new PDO('sqlite::memory:');
$existing->exec("CREATE TABLE templates(id INTEGER PRIMARY KEY,owner INTEGER,title TEXT,content TEXT,shared INTEGER,version INTEGER DEFAULT 0,category TEXT NOT NULL);
INSERT INTO templates(owner,title,category,content,shared) VALUES(1,'Licht','Licht','Angepasst',1)");
$sample=productionTexts()['Pausenmusik'][0];
sql($existing,"INSERT INTO templates(owner,title,category,content,shared) VALUES(1,'Pausenmusik','Pausenmusik',?,1)",[$sample]);
installTemplates($existing);
check((int)$existing->query('SELECT count(*) FROM templates')->fetchColumn()===$defaults-count(defaultTexts())+1);
check($existing->query('SELECT content FROM templates WHERE id=1')->fetchColumn()==='Angepasst');
$existing->exec("DELETE FROM templates WHERE category='Pausenmusik'");
installTemplates($existing);
check(!$existing->query("SELECT 1 FROM templates WHERE category='Pausenmusik'")->fetchColumn());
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
$db->exec("CREATE TABLE portal_config(id INTEGER PRIMARY KEY,enabled INTEGER,issuer TEXT);INSERT INTO portal_config VALUES(1,1,'https://portal.example.org');UPDATE users SET role='admin',active=1 WHERE id=2");
$_POST=['id'=>2,'role'=>'user'];
try{changeAccount($db,$admin,'update_user');check(false);}catch(DomainException){}
check($db->query('SELECT role FROM users WHERE id=2')->fetchColumn()==='admin');
echo "Migration, account identity and role checks passed.\n";
